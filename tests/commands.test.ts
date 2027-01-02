import assert from "node:assert/strict";
import { test } from "node:test";
import { executeCommand } from "../server/commands.js";
import { emptyShop, type User } from "../server/model.js";
const owner:User={username:"DMPACKAGING",name:"Owner",role:"owner",permission:"both"};
const sales:User={username:"clerk",name:"Clerk",role:"employee",permission:"sales"};
const stock:User={...sales,permission:"stock"};
function fixture() {
  const data=structuredClone(emptyShop);
  data.stock=[{id:"sku",barcode:"10000001",name:"Box",size:"M",qty:10,buyPrice:40,sellPrice:100,unit:"નંગ"}];
  return data;
}
const sale={customer:"Customer",items:[{stockId:"sku",qty:2,rate:90}],specialDiscountMode:"percent",specialDiscountValue:10,cashPaid:62};
test("artisan corrections reverse inventory and reject corrections after packets are sold",()=>{
  let data=executeCommand(fixture(),owner,"artisans.pack",{name:"Test",stockId:"sku",bunches:1,piecesPerBunch:1000,piecesPerPacket:100,laborRate:2}).data;
  const id=data.artisanJobs[0].id;
  data=executeCommand(data,owner,"artisans.receivePackets",{id,qty:10}).data;
  data=executeCommand(data,owner,"artisans.correct",{id,issued:1,output:8,laborRate:2}).data;
  assert.equal(data.stock[1].qty,8);
  assert.equal(data.artisanJobs[0].laborTotal,16);
  const used=structuredClone(data);used.stock[1].qty=0;
  assert.throws(()=>executeCommand(used,owner,"artisans.correct",{id,remove:true}));
  data=executeCommand(data,owner,"artisans.correct",{id,remove:true}).data;
  assert.equal(data.stock[0].qty,10);
  assert.equal(data.stock[1].qty,0);
  assert.equal(data.artisanJobs[0].cancelled,true);
  assert.throws(()=>executeCommand(data,owner,"artisans.correct",{id,remove:true}));
});
test("artisan bunch issue and partial packet receipts conserve inventory and labour",()=>{
  const input={name:"Artisan",stockId:"sku",bunches:1,piecesPerBunch:1000,piecesPerPacket:100,laborRate:2};
  for(const patch of [{bunches:11},{piecesPerPacket:99},{bunches:0.5}])
    assert.throws(()=>executeCommand(fixture(),owner,"artisans.pack",{...input,...patch}));
  let data=executeCommand(fixture(),owner,"artisans.pack",input).data;
  const id=data.artisanJobs[0].id;
  assert.equal(data.stock[0].qty,9);
  assert.equal(data.stock.length,1);
  data=executeCommand(data,owner,"artisans.receivePackets",{id,qty:4}).data;
  assert.equal(data.stock[1].qty,4);
  assert.equal(data.artisanJobs[0].laborDue,8);
  assert.throws(()=>executeCommand(data,owner,"artisans.receivePackets",{id,qty:7}));
  data=executeCommand(data,owner,"artisans.receivePackets",{id,qty:6}).data;
  assert.equal(data.stock.length,2);
  assert.equal(data.stock[1].qty,10);
  assert.equal(data.stock[1].buyPrice,6);
  assert.equal(data.artisanJobs[0].output,10);
  assert.equal(data.artisanJobs[0].receipts.length,2);
  assert.throws(()=>executeCommand(data,owner,"artisans.receivePackets",{id,qty:1}));
});
test("new invoices snapshot previous dues without adding them to turnover or stock",()=>{
  let data=executeCommand(fixture(),owner,"sales.create",sale).data;
  data=executeCommand(data,owner,"sales.create",sale).data;
  assert.equal(data.sales[1].previousAccountDue,100);
  assert.equal(data.sales[1].total,162);
  assert.equal(data.customers[0].due,200);
  assert.equal(data.stock[0].qty,6);
  assert.equal(data.sales[0].previousAccountDue,0);
  assert.equal(data.sales[1].availableAccountCredit,0);
});
test("excess payment becomes credit, future invoice uses it once, cancellation restores it",()=>{
  let data=executeCommand(fixture(),owner,"customers.save",{name:"Customer"}).data;
  data=executeCommand(data,owner,"payments.customer",{name:"Customer",amount:300,method:"UPI"}).data;
  assert.equal(data.customers[0].creditBalance,300);
  assert.equal(data.accountEntries.reduce((sum,e)=>sum+e.amount,0),300);
  data=executeCommand(data,owner,"sales.create",{...sale,cashPaid:0}).data;
  assert.equal(data.sales[0].creditApplied,162);
  assert.equal(data.sales[0].creditRemaining,138);
  assert.equal(data.customers[0].creditBalance,138);
  assert.equal(data.accountEntries.reduce((sum,e)=>sum+e.amount,0),300);
  const billId=data.sales[0].id;
  data=executeCommand(data,owner,"sales.cancel",{id:billId}).data;
  assert.equal(data.customers[0].creditBalance,300);
  assert.equal(data.stock[0].qty,10);
});
test("customer payment first settles old bills and stores only the excess as credit",()=>{
  let data=executeCommand(fixture(),owner,"sales.create",{...sale,cashPaid:0}).data;
  const next=executeCommand(data,owner,"payments.customer",{name:"Customer",amount:200,method:"Cash"});
  assert.equal(next.result.creditAdded,38);
  assert.equal(next.data.customers[0].creditBalance,38);
  assert.equal(next.data.sales[0].paidAmount,162);
  assert.equal(next.data.accountEntries.reduce((sum,e)=>sum+e.amount,0),200);
});
test("server derives sale amounts, hidden costs, inventory, balances and payment ledger",()=>{
  const {data,result}=executeCommand(fixture(),sales,"sales.create",{...sale,total:1,costTotal:0,by:"forged"});
  const bill=data.sales[0];
  assert.equal(bill.total,162);assert.equal(bill.costTotal,80);assert.equal(bill.by,"clerk");
  assert.equal(data.stock[0].qty,8);assert.equal(data.customers[0].due,100);
  assert.equal(data.accountEntries[0].amount,62);assert.equal(result.id,bill.id);
});
test("duplicate sale lines cannot oversell and rejected commands leave input untouched",()=>{
  const data=fixture(), before=structuredClone(data);
  assert.throws(()=>executeCommand(data,owner,"sales.create",{...sale,items:[{stockId:"sku",qty:6,rate:90},{stockId:"sku",qty:6,rate:90}]}),/exceeds available stock/);
  assert.deepEqual(data,before);
  for(const patch of [{cashPaid:999},{specialDiscountValue:101},{items:[{stockId:"sku",qty:1,rate:101}]}])
    assert.throws(()=>executeCommand(data,owner,"sales.create",{...sale,...patch}));
});
test("payments allocate oldest first and cancellation never reuses an invoice number",()=>{
  let data=executeCommand(fixture(),owner,"sales.create",{...sale,cashPaid:0}).data;
  data=executeCommand(data,owner,"sales.create",{...sale,cashPaid:0}).data;
  const receipt=executeCommand(data,sales,"payments.customer",{name:"Customer",amount:200,method:"UPI"});
  data=receipt.data;
  assert.equal(data.sales[0].paidAmount,162);assert.equal(data.sales[1].paidAmount,38);
  assert.equal(data.customers[0].due,124);assert.equal(receipt.result.allocations.length,2);
  assert.throws(()=>executeCommand(data,owner,"payments.bill",{id:data.sales[1].id,amount:125,method:"Cash"}));
  data=executeCommand(data,owner,"sales.cancel",{id:data.sales[1].id}).data;
  assert.equal(data.stock[0].qty,8);assert.equal(data.accountEntries.length,2);
  data=executeCommand(data,owner,"sales.create",sale).data;
  assert.equal(data.sales[1].invoiceNo,3);
});
test("purchase receipt, correction and removal validate stock and preserve weighted cost",()=>{
  let data=executeCommand(fixture(),owner,"purchases.create",{supplier:"Supplier",date:"2026-12-25",items:[{product:"Box",size:"M",ordered:5,received:4,rate:50}]}).data;
  assert.equal(data.stock[0].qty,14);assert.equal(data.purchaseLosses[0].loss,50);
  assert.equal(data.stock[0].buyPrice,600/14);
  data=executeCommand(data,owner,"purchases.correct",{id:data.purchaseLosses[0].id,received:3}).data;
  assert.equal(data.stock[0].qty,13);assert.equal(data.purchaseLosses[0].loss,100);
  assert.throws(()=>executeCommand(data,owner,"purchases.correct",{id:data.purchaseLosses[0].id,received:6}));
  data.stock[0].qty=1;
  assert.throws(()=>executeCommand(data,owner,"purchases.remove",{id:data.purchaseLosses[0].id}),/already been used/);
});
test("artisan stock and payment calculations reject over-return and overpayment",()=>{
  const job={name:"Artisan",work:"Packing",stockId:"sku",issued:3,returned:1,output:2,laborRate:10,laborPaid:5};
  let data=executeCommand(fixture(),owner,"artisans.create",job).data;
  assert.equal(data.stock[0].qty,8);assert.equal(data.artisanJobs[0].laborDue,15);
  data=executeCommand(data,owner,"artisans.payment",{id:data.artisanJobs[0].id,amount:10}).data;
  assert.equal(data.artisanJobs[0].laborDue,5);
  assert.throws(()=>executeCommand(data,owner,"artisans.payment",{id:data.artisanJobs[0].id,amount:6}));
  assert.throws(()=>executeCommand(fixture(),owner,"artisans.create",{...job,returned:4}));
});
test("employee command permissions are enforced independently of the UI",()=>{
  for(const type of ["settings.save","employees.add","accounts.add","purchases.create","artisans.create"])
    assert.throws(()=>executeCommand(fixture(),sales,type,{}),/Permission denied/);
  assert.throws(()=>executeCommand(fixture(),sales,"stock.remove",{id:"sku",qty:1}),/Permission denied/);
  assert.throws(()=>executeCommand(fixture(),stock,"sales.create",sale),/Permission denied/);
  const data=executeCommand(fixture(),stock,"stock.update",{id:"sku",name:"Box",size:"M",unit:"નંગ",sellPrice:110,buyPrice:1,add:2}).data;
  assert.equal(data.stock[0].buyPrice,40);
});
test("customer rename keeps ledger links and unsafe photos/invalid dates are rejected",()=>{
  let data=executeCommand(fixture(),owner,"sales.create",sale).data;
  data=executeCommand(data,owner,"customers.save",{oldName:"Customer",name:"New name"}).data;
  assert.equal(data.sales[0].customer,"New name");assert.equal(data.customers[0].due,100);
  assert.throws(()=>executeCommand(data,owner,"customers.photo",{name:"New name",field:"photo",photo:"javascript:bad"}));
  assert.throws(()=>executeCommand(data,owner,"accounts.add",{type:"expense",head:data.accountHeads[0],date:"2026-02-31",amount:10}));
});
