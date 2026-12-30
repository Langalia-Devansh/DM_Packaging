export type Period = "day" | "week" | "month";
type Item = {product?:string; size?:string; qty?:number};
export type Sale = Item & {date:string; total:number; customer?:string; previousDueAdded?:number; costTotal?:number; paidAmount?:number; items?:Item[]; payments?:{date:string; amount:number; method?:string}[]};
const india = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"});
export function shopDate(value:string | number) {
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? india.format(d) : "";
}
function shift(day:string, offset:number) {
  const d = new Date(day+"T00:00:00Z");
  d.setUTCDate(d.getUTCDate()+offset);
  return d.toISOString().slice(0,10);
}
function add(map:Map<string,number>,key:string,value:number) {
  map.set(key,(map.get(key) || 0)+value);
}
export function summarize(sales:Sale[], period:Period, anchor:string) {
  const d = new Date(anchor+"T00:00:00Z");
  const start = period==="month" ? anchor.slice(0,7)+"-01" : period==="week" ? shift(anchor,-((d.getUTCDay()+6)%7)) : anchor;
  const days = period==="day" ? 1 : period==="week" ? 7 : new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  const end = shift(start,days);
  const inPeriod = (date:string) => date>=start && date<end;
  const chart = new Map<string,number>();
  for(let i=0;i<(period==="day"?24:days);i++) chart.set(period==="day"?String(i).padStart(2,"0"):shift(start,i),0);
  const items = new Map<string,number>(), customers = new Map<string,number>();
  let turnover=0,profit=0,missingCost=false,cash=0,online=0,other=0,count=0;
  for(const sale of sales) {
    const date = shopDate(sale.date);
    const net = Number(sale.total)-Number(sale.previousDueAdded || 0);
    if(date.slice(0,7)===anchor.slice(0,7) && sale.customer) add(customers,sale.customer.trim().toLowerCase(),net);
    if(inPeriod(date)) {
      count++; turnover+=net;
      if(sale.costTotal==null) missingCost=true;
      else profit+=net-Number(sale.costTotal);
      const bucket = period==="day" ? new Date(new Date(sale.date).getTime()+19800000).toISOString().slice(11,13) : date;
      add(chart,bucket,net);
      for(const item of sale.items?.length ? sale.items : [sale]) add(items,[item.product,item.size].filter(Boolean).join(" · "),Number(item.qty || 0));
    }
    let recorded=0;
    for(const receipt of sale.payments || []) {
      recorded+=Number(receipt.amount);
      if(!inPeriod(shopDate(receipt.date))) continue;
      if(receipt.method==="Cash") cash+=Number(receipt.amount);
      else if(["UPI","PhonePe","Google Pay","Paytm","Bank Transfer"].includes(receipt.method || "")) online+=Number(receipt.amount);
      else other+=Number(receipt.amount);
    }
    if(inPeriod(date)) other+=Math.max(0,Number(sale.paidAmount || 0)-recorded);
  }
  const top=(entries:Map<string,number>)=>Array.from(entries).sort((a,b)=>b[1]-a[1])[0];
  const buyer=top(customers);
  if(buyer) buyer[0]=sales.find(s=>s.customer?.trim().toLowerCase()===buyer[0])?.customer || buyer[0];
  return {start,end:shift(end,-1),count,turnover,profit:missingCost?null:profit,cash,online,other,item:top(items),buyer,chart:Array.from(chart)};
}
