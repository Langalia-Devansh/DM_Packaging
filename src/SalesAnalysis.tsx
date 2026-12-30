import {useState} from "react";
import {useDashboard} from "./dashboard";
import {summarize,shopDate,type Period} from "./analytics";
const money=(n:number)=>"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2});
export function SalesAnalysis(){
  const {records,owner}=useDashboard();
  const [period,setPeriod]=useState<Period>("day");
  const [date,setDate]=useState("");
  const anchor=date || shopDate(Date.now());
  const report=summarize(records,period,anchor);
  const max=Math.max(1,...report.chart.map(([,v])=>v));
  const lifetimeTurnover=records.reduce((sum,s)=>sum+Number(s.total)-Number(s.previousDueAdded || 0),0);
  const fullCosts=records.every(s=>s.costTotal!=null);
  const lifetimeProfit=lifetimeTurnover-records.reduce((sum,s)=>sum+Number(s.costTotal || 0),0);
  const cards=[
    ["ચોખ્ખું વેચાણ",money(report.turnover)],["વેચાણ બિલ",report.count],
    ...(owner?[["કુલ સ્થૂળ નફો",report.profit===null?"—":money(report.profit)]]:[]),
    ["રોકડ જમા",money(report.cash)],["ઓનલાઈન જમા",money(report.online)],
    ...(report.other?[["અન્ય જમા",money(report.other)]]:[]),
    ["સૌથી વધુ વેચાયેલી વસ્તુ",report.item?report.item.join(" · "):"—"],
    ["મહિનાનો ટોચનો ગ્રાહક",report.buyer?report.buyer[0]+" · "+money(report.buyer[1]):"—"]
  ];
  return <section className="panel analysis"><h3>વેચાણ વિશ્લેષણ</h3>
    <div className="actions">{(["day","week","month"] as const).map((p,i)=><button key={p} aria-pressed={p===period} className={p===period?"":"secondary"} onClick={()=>setPeriod(p)}>{["દિવસ","અઠવાડિયું","મહિનો"][i]}</button>)}</div>
    <label className="field">તારીખ<input type="date" value={anchor} onChange={e=>setDate(e.target.value)}/></label>
    <p className="small">{report.start} – {report.end}</p>
    <div className="dashboard-metrics">{cards.map(([label,value])=><div className="card" key={label}><div className="k">{label}</div><b>{value}</b></div>)}</div>
    <h4>વેચાણનો ગ્રાફ</h4><div className="sales-bars">{report.chart.map(([key,value])=><div key={key} title={key+" · "+money(value)} style={{height:Math.max(value>0?2:0,value/max*100)+"%"}}/>)}</div>
    <div className="chart-axis"><span>{report.chart[0][0]}</span><span>{money(max)}</span><span>{report.chart.at(-1)?.[0]}</span></div>
    <div className="listitem"><span>કુલ ટર્નઓવર</span><b>{money(lifetimeTurnover)}</b></div>
    {owner && <div className="listitem"><span>આજ સુધીનો સ્થૂળ નફો</span><b>{fullCosts?money(lifetimeProfit):"—"}</b></div>}
    <details><summary>ગ્રાફની વિગતો</summary>{report.chart.map(([key,value])=><div className="listitem" key={key}>{key}<b>{money(value)}</b></div>)}</details>
  </section>
}
