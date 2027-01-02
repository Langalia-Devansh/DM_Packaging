import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { validate, type Shop, type Row, type User } from "./model.js";

const fail = (message: string): never => { throw new BadRequestException(message); };
const number = (value: unknown, positive = false) => {
  if (value === null || typeof value === "boolean" || (typeof value === "object")) fail("Enter a valid amount or quantity");
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0 || (positive && n === 0)) fail("Enter a valid amount or quantity");
  return n;
};
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const required = (value: unknown) => text(value) || fail("Complete all required fields");
const same = (a: unknown, b: unknown) => text(a).toLowerCase() === text(b).toLowerCase();
const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const find = (rows: Row[], id: unknown): Row => rows.find(row => row.id === id) || fail("Record not found");
const methods = new Set(["Cash", "UPI", "PhonePe", "Google Pay", "Paytm", "Bank Transfer", "Other"]);
function method(value: unknown) { const m = required(value); if (!methods.has(m)) fail("Select a valid payment method"); return m; }
function date(value: unknown) {
  const d = required(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d) fail("Enter a valid date");
  return d;
}
function due(db: Shop) {
  for (const c of db.customers) c.due = money(db.sales.filter(b => same(b.customer, c.name)).reduce((sum, b) => sum + Math.max(0, b.total - (b.paidAmount || 0)), 0));
}
function sku(db: Shop, item: Row) {
  return db.stock.find(s => s.id === item.stockId) || db.stock.find(s => same(s.name, item.product) && same(s.size, item.size));
}
function receive(db: Shop, item: Row, amount: number, rate: number) {
  let stock = sku(db, item);
  if (!stock) {
    stock = { id: randomUUID(), barcode: String(db.nextBarcode++), name: required(item.product), size: required(item.size), qty: 0, unit: item.unit || "નંગ", buyPrice: rate, sellPrice: 0 };
    db.stock.push(stock);
  }
  const next = Number(stock.qty) + amount;
  stock.buyPrice = next > 0 ? (Number(stock.qty) * Number(stock.buyPrice || 0) + amount * rate) / next : rate;
  stock.qty = next;
  stock.unit = item.unit || stock.unit;
  return stock;
}
function payment(db: Shop, bill: Row, amount: number, payMethod: string, now: string, receiptNo: string, consolidated = false, fromCredit = false) {
  const p = { amount: money(amount), method: payMethod, date: now, receiptNo, ...(consolidated ? {consolidated: true} : {}) };
  bill.payments ||= [];
  bill.payments.push(p);
  bill.paidAmount = money(Number(bill.paidAmount || 0) + amount);
  bill.pay = bill.paidAmount >= bill.total ? "Paid" : bill.paidAmount > 0 ? "Partial" : "Credit";
  if (!fromCredit) db.accountEntries.push({id: randomUUID(), type: "income", head: "ગ્રાહક પાસેથી પેમેન્ટ", amount: p.amount, date: now.slice(0,10), note: "બિલ " + String(bill.invoiceNo || bill.id.slice(-8)) + " · " + bill.customer, channel: payMethod, source: "customer-payment", billId: bill.id});
  return p;
}

/** Only commands derive inventory, invoice totals, costs and balances. The caller
 * holds the shop row lock and commits this result together with account changes. */
export function executeCommand(current: Shop, user: User, type: string, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail("Invalid command payload");
  const p = input as Row, db = structuredClone(current), now = new Date().toISOString();
  const isOwner = user.role === "owner";
  const stockActions = ["stock.add", "stock.update", "stock.remove", "stickers.position"];
  const salesActions = ["sales.create", "sales.cancel", "payments.bill", "payments.customer", "customers.save", "customers.photo"];
  if (!isOwner && !(
    stockActions.includes(type) && ["stock", "both"].includes(user.permission) ||
    salesActions.includes(type) && ["sales", "both"].includes(user.permission)
  )) throw new ForbiddenException("Permission denied");
  let result: Row = {};
  switch (type) {
    case "stock.add": {
      const name = required(p.name), size = required(p.size), qty = number(p.qty), sell = number(p.sellPrice);
      const old = db.stock.find(s => same(s.name, name) && same(s.size, size));
      const buy = isOwner ? number(p.buyPrice) : Number(old?.buyPrice || 0);
      const row = receive(db, {product:name,size,unit:text(p.unit)}, qty, buy);
      row.sellPrice = old ? sell || row.sellPrice : sell;
      if (p.location) row.location = text(p.location);
      result = {id: row.id}; break;
    }
    case "stock.update": {
      const row = find(db.stock, p.id), name = required(p.name), size = required(p.size);
      if (db.stock.some(s => s.id !== row.id && same(s.name, name) && same(s.size, size))) fail("An item with this name and size already exists");
      Object.assign(row, {name, size, location:text(p.location), unit:required(p.unit), qty:number(row.qty) + number(p.add), sellPrice:number(p.sellPrice)});
      if (isOwner) row.buyPrice = number(p.buyPrice);
      break;
    }
    case "stock.remove": {
      const row = find(db.stock, p.id), amount = number(p.qty, true);
      if (amount > row.qty) fail("Requested quantity exceeds available stock");
      row.qty -= amount;
      if (row.qty === 0 && p.removeEmpty === true) db.stock = db.stock.filter(s => s.id !== row.id);
      break;
    }
    case "stickers.position": {
      const position = number(p.position);
      if (!Number.isSafeInteger(position) || position > 10000) fail("Invalid sticker position");
      db.stickerCursor = position; break;
    }
    case "sales.create": {
      const customer = required(p.customer);
      if (!Array.isArray(p.items) || !p.items.length) fail("Enter a customer name and at least one item");
      if (!p.items.every((i: unknown)=>i && typeof i === "object" && !Array.isArray(i))) fail("Invalid sale item");
      const requested = new Map<string, number>();
      const items = p.items.map((i: Row) => {
        const stock = sku(db, i) || fail("Item not found"), qty = number(i.qty, true), rate = number(i.rate, true), mrp = number(stock.sellPrice);
        if (rate > mrp) fail("Customer price must not exceed MRP");
        requested.set(stock.id, (requested.get(stock.id) || 0) + qty);
        const total = money(qty * rate), costTotal = money(qty * Number(stock.buyPrice || 0));
        return {stockId:stock.id, product:stock.name, size:stock.size, unit:stock.unit, qty, rate, mrp, total, discountTotal:money(qty * (mrp-rate)), costTotal, profitTotal:money(total-costTotal)};
      });
      for (const [id, qty] of requested) { const s = find(db.stock,id); if (qty > s.qty) fail("Requested quantity exceeds available stock"); s.qty -= qty; }
      const subtotal = money(items.reduce((sum: number, i: Row) => sum + i.total, 0));
      const specialDiscountMode = p.specialDiscountMode === "rupees" ? "rupees" : "percent", value = number(p.specialDiscountValue);
      if (specialDiscountMode === "percent" && value > 100) fail("Percentage discount must not exceed 100");
      const discount = money(specialDiscountMode === "percent" ? subtotal * value / 100 : value);
      if (discount > subtotal) fail("Discount must not exceed the items total");
      const previousDue = number(p.previousDueAdded), total = money(subtotal - discount + previousDue);
      const cash = number(p.cashPaid), online = number(p.onlinePaid);
      if (money(cash+online) > total) fail("Received amount must not exceed the bill total");
      let invoiceNo = db.nextInvoiceNumber || 1;
      for (const [index, previous] of db.sales.entries()) {
        previous.invoiceNo ??= index + 1;
        invoiceNo = Math.max(invoiceNo, previous.invoiceNo + 1);
      }
      db.nextInvoiceNumber = invoiceNo+1;
      const cost = money(items.reduce((sum: number, i: Row) => sum+i.costTotal, 0));
      const bill: Row = {id:randomUUID(), invoiceNo, customer, phone:text(p.phone), address:text(p.address), village:text(p.village), taluka:text(p.taluka), district:text(p.district), collectedBy:text(p.collectedBy), items, product:items[0].product, size:items[0].size, qty:items[0].qty, rate:items[0].rate, total, subtotal, specialDiscountMode, specialDiscountValue:value, specialDiscountAmount:discount, previousDueAdded:previousDue, discountTotal:money(discount+items.reduce((sum: number,i: Row)=>sum+i.discountTotal,0)), costTotal:cost, profitTotal:money(total-previousDue-cost), pay:total===0?"Paid":"Credit", paidAmount:0, payments:[],date:now,by:user.username};
      bill.previousAccountDue = money(db.sales.filter(b => same(b.customer,customer)).reduce((sum,b)=>sum+Math.max(0,Number(b.total)-Number(b.paidAmount||0)),0));
      bill.availableAccountCredit = Number(db.customers.find(c=>same(c.name,customer))?.creditBalance || 0);
      db.sales.push(bill);
      let c = db.customers.find(c => same(c.name, customer));
      if (!c) { c = {name:customer,due:0}; db.customers.push(c); }
      for (const key of ["phone","address","village","taluka","district"]) if (bill[key]) c[key] = bill[key];
      if (cash) payment(db,bill,cash,"Cash",now,"RC-"+randomUUID());
      if (online) payment(db,bill,online,method(p.onlineMode || "UPI"),now,"ON-"+randomUUID());
      const creditUsed = money(Math.min(Number(c.creditBalance||0),Math.max(0,total-Number(bill.paidAmount||0))));
      if (creditUsed) {
        c.creditBalance = money(Number(c.creditBalance)-creditUsed);
        bill.creditApplied = creditUsed;
        payment(db,bill,creditUsed,"Advance credit",now,"AC-"+randomUUID(),false,true);
      }
      bill.creditRemaining = Number(c.creditBalance||0);
      result = {id:bill.id,total}; break;
    }
    case "sales.cancel": {
      for (const [index, previous] of db.sales.entries()) {
        previous.invoiceNo ??= index + 1;
        db.nextInvoiceNumber = Math.max(db.nextInvoiceNumber || 1, previous.invoiceNo + 1);
      }
      const bill = find(db.sales,p.id);
      const customerAccount=db.customers.find(c=>same(c.name,bill.customer));
      if (customerAccount && bill.creditApplied) customerAccount.creditBalance=money(Number(customerAccount.creditBalance||0)+Number(bill.creditApplied));
      for (const i of bill.items?.length ? bill.items : [bill]) {
        const stock = sku(db,i) || fail("Add the item back to stock before cancelling this bill");
        stock.qty = number(stock.qty) + number(i.qty,true);
      }
      db.sales = db.sales.filter(b => b.id !== bill.id);
      break; // Received payments remain as in the original app; refunds are separate.
    }
    case "payments.bill": {
      const bill = find(db.sales,p.id), amount = number(p.amount,true);
      if (amount > money(bill.total-(bill.paidAmount||0))) fail("Payment must not exceed the outstanding balance");
      payment(db,bill,amount,method(p.method),now,"CR-"+randomUUID());
      result = {index:bill.payments.length-1,due:money(bill.total-bill.paidAmount)}; break;
    }
    case "payments.customer": {
      const name = required(p.name), amount = number(p.amount,true), payMethod = method(p.method);
      const bills = db.sales.filter(b => same(b.customer,name) && b.total>(b.paidAmount||0)).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
      const oldDue = money(bills.reduce((sum,b)=>sum+b.total-(b.paidAmount||0),0));
      const customerAccount=db.customers.find(c=>same(c.name,name)) || fail("Customer account not found");
      let remaining = amount;
      const receiptNo = "CR-"+randomUUID(), allocations: Row[] = [];
      for (const bill of bills) {
        const applied = Math.min(remaining,money(bill.total-(bill.paidAmount||0)));
        if (applied<=0) continue;
        payment(db,bill,applied,payMethod,now,receiptNo,true);
        allocations.push({billId:bill.id,billNo:String(bill.invoiceNo || db.sales.indexOf(bill)+1).padStart(4,"0"),amount:applied,remaining:money(bill.total-bill.paidAmount)});
        remaining = money(remaining-applied);
      }
      if (remaining) {
        customerAccount.creditBalance=money(Number(customerAccount.creditBalance||0)+remaining);
        db.accountEntries.push({id:randomUUID(),type:"income",head:"ગ્રાહકની એડવાન્સ જમા",amount:remaining,date:now.slice(0,10),note:name,channel:payMethod,source:"customer-advance",receiptNo});
      }
      result = {receiptNo,date:now,amount,oldDue,newDue:money(Math.max(0,oldDue-amount)),creditAdded:remaining,newCredit:Number(customerAccount.creditBalance||0),allocations}; break;
    }
    case "customers.save": {
      const name = required(p.name), old = db.customers.find(c => same(c.name,p.oldName));
      if (db.customers.some(c => c!==old && same(c.name,name))) fail("A customer with this name already exists");
      const c = old || {name,due:0};
      if (old) for (const b of db.sales) if (same(b.customer,c.name)) b.customer=name;
      c.name=name;
      for (const k of ["phone","address","village","taluka","district","notes"]) c[k]=text(p[k]);
      for (const k of ["photo","visitingCard"]) if (p[k] !== undefined) c[k]=p[k];
      if (!old) db.customers.push(c);
      break;
    }
    case "customers.photo": {
      const c = db.customers.find(c => same(c.name,p.name)) || fail("Customer account not found");
      if (!["photo","visitingCard"].includes(p.field)) fail("Invalid photo field");
      c[p.field]=p.photo; break;
    }
    case "accounts.add": {
      if (!["income","expense"].includes(p.type) || !db.accountHeads.includes(p.head)) fail("Invalid account");
      db.accountEntries.push({id:randomUUID(),type:p.type,head:p.head,amount:number(p.amount,true),date:date(p.date),note:text(p.note),createdAt:now}); break;
    }
    case "accounts.remove": {
      find(db.accountEntries,p.id); db.accountEntries=db.accountEntries.filter(e=>e.id!==p.id); break;
    }
    case "accounts.head": {
      const name=required(p.name); if (db.accountHeads.some(h=>same(h,name))) fail("An account with this name already exists");
      db.accountHeads.push(name); break;
    }
    case "settings.save": {
      db.shop={name:required(p.name),address:text(p.address),phone:text(p.phone),city:text(p.city),extra:text(p.extra)}; break;
    }
    case "employees.add": {
      if (db.employees.length>=3) fail("Maximum three employee accounts allowed");
      const username=required(p.username);
      if (username===user.username || db.employees.some(e=>e.username===username)) fail("Username already exists");
      db.employees.push({name:required(p.name),username,password:required(p.password),permission:p.permission,role:"employee"}); break;
    }
    case "employees.password": {
      const e=db.employees.find(e=>e.username===p.username) || fail("Employee not found"); e.password=required(p.password); break;
    }
    case "employees.remove": {
      db.employees=db.employees.filter(e=>e.username!==p.username); break;
    }
    case "purchases.create": {
      const supplier=required(p.supplier), purchaseDate=date(p.date), groupId=randomUUID();
      if (!Array.isArray(p.items)||!p.items.length) fail("Add at least one purchase item");
      if (!p.items.every((i: unknown)=>i && typeof i === "object" && !Array.isArray(i))) fail("Invalid purchase item");
      for (const item of p.items) {
        const product=required(item.product),size=required(item.size),ordered=number(item.ordered,true),received=number(item.received),rate=number(item.rate);
        if (received>ordered) fail("Received quantity exceeds ordered quantity");
        const row: Row={id:randomUUID(),groupId,supplier,supplierPhone:text(p.supplierPhone),supplierAddress:text(p.supplierAddress),invoice:text(p.invoice),date:purchaseDate,product,size,unit:text(item.unit)||"નંગ",ordered,received,short:ordered-received,rate,loss:money((ordered-received)*rate),billPhoto:p.billPhoto||"",supplierCardPhoto:p.supplierCardPhoto||"",createdAt:now};
        if (received>0) row.stockId=receive(db,row,received,rate).id;
        db.purchaseLosses.push(row);
      }
      break;
    }
    case "purchases.correct":
    case "purchases.remove": {
      const row=find(db.purchaseLosses,p.id), received=type==="purchases.remove"?0:number(p.received);
      if (received>row.ordered) fail("Received quantity exceeds ordered quantity");
      const delta=received-row.received, stock=sku(db,row);
      if (delta<0 && (!stock || stock.qty < -delta)) fail("Cannot remove this quantity because goods have already been used");
      if (delta>0) row.stockId=receive(db,row,delta,row.rate).id;
      if (delta<0 && stock) {
        const next=stock.qty+delta;
        if (type==="purchases.remove") stock.buyPrice=next>0?Math.max(0,(stock.qty*Number(stock.buyPrice||0)+delta*row.rate)/next):0;
        stock.qty=next;
        if (type==="purchases.remove" && next===0) db.stock=db.stock.filter(s=>s.id!==stock.id);
      }
      row.received=received; row.short=row.ordered-received; row.loss=money(row.short*row.rate);
      if (type==="purchases.remove") db.purchaseLosses=db.purchaseLosses.filter(r=>r.id!==row.id);
      break;
    }
    case "artisans.correct": {
      const job=find(db.artisanJobs,p.id);
      if(job.cancelled) fail("This entry has already been cleared");
      const remove=p.remove===true;
      const issued=remove?0:number(p.issued), output=remove?0:number(p.output);
      const returned=remove?0:number(p.returned ?? job.returned ?? 0);
      const rate=remove?0:number(p.laborRate ?? job.laborRate);
      if(returned>issued) fail("Returned quantity exceeds issued quantity");
      if(job.kind==="packing" && (!Number.isSafeInteger(issued)||!Number.isSafeInteger(output)||issued*job.piecesPerBunch%job.piecesPerPacket || output>issued*job.piecesPerBunch/job.piecesPerPacket))
        fail("Enter valid whole packet quantities");
      if(!remove && output*rate<job.laborPaid) fail("Total labour cannot be lower than recorded payments");
      const source=db.stock.find(s=>s.id===job.stockId);
      const sourceDelta=Number(job.issued)-Number(job.returned||0)-issued+returned;
      if(sourceDelta && !source) fail("Restore the original stock item before correcting this entry");
      if(source && source.qty+sourceDelta<0) fail("Insufficient source stock for this correction");
      if(job.kind==="packing" && output!==job.output) {
        const packet=db.stock.find(s=>s.id===job.packetStockId);
        const delta=output-job.output;
        if(!packet || packet.qty+delta<0) fail("Finished packets have already been used. Restore them before correcting this entry");
        packet!.qty+=delta;
      }
      if(source) source.qty+=sourceDelta;
      job.corrections ||= [];
      job.corrections.push({date:now,issued:job.issued,output:job.output,returned:job.returned||0,laborRate:job.laborRate,removed:remove});
      Object.assign(job,{issued,output,returned,used:issued-returned,laborRate:rate,laborTotal:money(output*rate),laborDue:money(Math.max(0,output*rate-job.laborPaid)),cancelled:remove});
      if(job.kind==="packing") job.expected=issued*job.piecesPerBunch/job.piecesPerPacket;
      if(!remove && p.name) job.name=required(p.name);
      break;
    }
    case "artisans.pack": {
      const stock=find(db.stock,p.stockId), name=required(p.name);
      const issued=number(p.bunches,true), pieces=number(p.piecesPerBunch,true), pack=number(p.piecesPerPacket,true);
      const totalPieces=issued*pieces;
      if (![issued,pieces,pack,totalPieces].every(Number.isSafeInteger) || totalPieces % pack !== 0)
        fail("Enter whole quantities that make complete packets");
      if (stock.qty<issued) fail("Not enough bunches in stock");
      stock.qty-=issued;
      db.artisanJobs.push({id:randomUUID(),kind:"packing",name,date:now,stockId:stock.id,product:stock.name,size:stock.size,
        issued,piecesPerBunch:pieces,piecesPerPacket:pack,expected:totalPieces/pack,output:0,receipts:[],
        packetCost:Number(stock.buyPrice||0)*pack/pieces,laborRate:number(p.laborRate),laborTotal:0,laborPaid:0,laborDue:0});
      break;
    }
    case "artisans.receivePackets": {
      const job=find(db.artisanJobs,p.id), qty=number(p.qty,true);
      if(job.kind!=="packing" || !Number.isSafeInteger(qty) || qty>job.expected-job.output)
        fail("Quantity exceeds pending packets or is not a whole number");
      const product=job.product+" ("+job.piecesPerPacket+" pcs/packet)";
      const existing=db.stock.find(s=>s.id===job.packetStockId) || db.stock.find(s=>same(s.name,product)&&same(s.size,job.size));
      if(existing && (existing.id===job.stockId || existing.unit!=="પેકેટ")) fail("Finished stock has a conflicting unit");
      const packet=receive(db,{stockId:existing?.id,product,size:job.size,unit:"પેકેટ"},qty,job.packetCost+job.laborRate);
      job.packetStockId=packet.id;
      job.output+=qty;
      job.receipts.push({qty,date:now});
      job.laborTotal=money(job.output*job.laborRate);
      job.laborDue=money(job.laborTotal-job.laborPaid);
      break;
    }
    case "artisans.create": {
      const name=required(p.name),work=required(p.work),issued=number(p.issued),returned=number(p.returned),output=number(p.output),laborRate=number(p.laborRate),laborPaid=number(p.laborPaid);
      const stock=db.stock.find(s=>s.id===p.stockId),laborTotal=money(output*laborRate);
      if (returned>issued || issued>0 && (!stock||stock.qty<issued)) fail("Enter valid issued and returned quantities");
      if (laborPaid>laborTotal) fail("Labour paid must not exceed total labour cost");
      if (stock) stock.qty=stock.qty-issued+returned;
      db.artisanJobs.push({id:randomUUID(),name,phone:text(p.phone),address:text(p.address),work,stockId:stock?.id||"",product:stock?.name||"",size:stock?.size||"",unit:stock?.unit||"નંગ",issued,returned,used:issued-returned,output,laborRate,laborPaid,laborTotal,laborDue:money(laborTotal-laborPaid),date:now}); break;
    }
    case "artisans.payment": {
      const job=find(db.artisanJobs,p.id),amount=number(p.amount,true);
      if (amount>job.laborDue) fail("Payment must not exceed the outstanding balance");
      job.laborPaid=money(job.laborPaid+amount);job.laborDue=money(job.laborTotal-job.laborPaid);
      job.laborPayments ||= [];job.laborPayments.push({amount,date:now}); break;
    }
    default: fail("Unknown business operation");
  }
  due(db);
  return {data:validate(db), result};
}
