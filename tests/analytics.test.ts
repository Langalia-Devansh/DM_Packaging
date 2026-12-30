import assert from "node:assert/strict";
import test from "node:test";
import {summarize} from "../src/analytics.ts";

test("Indian day, Monday week, month ranking, turnover and payment dates",()=>{
  const sales=[
    {date:"2026-11-30T18:31:00Z",customer:"A",product:"Box",qty:3,total:120,previousDueAdded:20,costTotal:40,paidAmount:90,payments:[
      {date:"2026-12-01T08:00Z",method:"Cash",amount:60},{date:"2026-12-09T08:00Z",method:"UPI",amount:30}]},
    {date:"2026-12-03T09:00Z",customer:"B",total:150,costTotal:100,items:[{product:"Bag",qty:5}]}
  ];
  const d=summarize(sales,"day","2026-12-01");
  assert.deepEqual([d.turnover,d.profit,d.cash,d.online,d.buyer,d.item],[100,60,60,0,["B",150],["Box",3]]);
  assert.deepEqual(d.chart[0],["00",100]);
  const w=summarize(sales,"week","2026-12-02");
  assert.deepEqual([w.start,w.end,w.turnover,w.item],["2026-11-30","2026-12-06",250,["Bag",5]]);
  const m=summarize(sales,"month","2026-12-01");
  assert.deepEqual([m.chart.length,m.online,m.profit],[31,30,110]);
  assert.equal(summarize(sales,"day","2026-12-09").online,30);
  assert.equal(summarize([{date:"2026-12-01",total:4,paidAmount:4}],"month","2026-12-31").other,4);
});
