import {renderToStaticMarkup} from "react-dom/server";
import {customerInvoice} from "./invoice";
import {translate as t} from "./i18n";
type Row=Record<string,any>;
export function artisanStatement(jobs:Row[],shop:Row) {
  const money=(n:unknown)=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  const markup=renderToStaticMarkup(<main className="sheet">
    <header className="invoice-header"><div><h1>{shop.name||"DM PACKAGING"}</h1><h2>{t("કારીગરોના કામનો ઇતિહાસ")}</h2><p>{new Date().toLocaleDateString("en-IN")}</p></div></header>
    {jobs.map(job=><section key={job.id}>
      <h3>{job.name} · {job.product||job.work} · {job.size||""}</h3>
      <table><thead><tr>{["તારીખ","આપેલો જથ્થો","મળેલા પેકેટ","બાકી પેકેટ","કુલ મજૂરી","ચૂકવેલ","બાકી મજૂરી"].map(label=><th key={label}>{t(label)}</th>)}</tr></thead>
        <tbody><tr><td>{new Date(job.date).toLocaleDateString("en-IN")}</td><td>{job.issued}</td><td>{job.output}</td><td>{job.kind==="packing"?job.expected-job.output:"—"}</td><td>{money(job.laborTotal)}</td><td>{money(job.laborPaid)}</td><td>{money(job.laborDue)}</td></tr></tbody></table>
      <p>{t("કામની વિગત")} {job.work||""} {job.piecesPerPacket?job.piecesPerPacket+" pcs/packet":""}</p>
      <table><thead><tr><th>{t("તારીખ")}</th><th>{t("મળેલા પેકેટ")}</th><th>{t("ચૂકવેલ")}</th></tr></thead><tbody>
        {(job.receipts||[]).map((r:Row,i:number)=><tr key={"r"+i}><td>{new Date(r.date).toLocaleString("en-IN")}</td><td>{r.qty}</td><td>—</td></tr>)}
        {Number(job.laborPaid)>(job.laborPayments||[]).reduce((sum:number,p:Row)=>sum+Number(p.amount),0)&&<tr><td>{new Date(job.date).toLocaleDateString("en-IN")}</td><td>—</td><td>{money(job.laborPaid-(job.laborPayments||[]).reduce((sum:number,p:Row)=>sum+Number(p.amount),0))}</td></tr>}
        {(job.laborPayments||[]).map((p:Row,i:number)=><tr key={"p"+i}><td>{new Date(p.date).toLocaleString("en-IN")}</td><td>—</td><td>{money(p.amount)}</td></tr>)}
      </tbody></table>
      {(job.corrections||[]).map((c:Row,i:number)=><p key={i}>{t("નોંધ સુધારો")} · {new Date(c.date).toLocaleString("en-IN")} · {c.issued} → {job.issued} · {c.output} → {job.output}</p>)}
    </section>)}
  </main>);
  const template=customerInvoice({date:new Date().toISOString(),total:0},shop,1);
  return {title:t("કારીગરોના કામનો ઇતિહાસ"),html:template.html.replace("</style>","table th:first-child{width:auto}table{font-size:10px}section{margin-top:14px}</style>").replace(/<body>[\s\S]*<\/body>/,()=>"<body>"+markup+"</body>")};
}
