import {renderToStaticMarkup} from "react-dom/server";
import {customerInvoice} from "./invoice";
import {translate as t} from "./i18n";
type Row=Record<string,any>;
const amount=(n:number)=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
export function customerStatement(customer:Row,sales:Row[],shop:Row) {
  const bills=sales.map((bill,index):Row=>({...bill,invoiceNo:bill.invoiceNo||index+1})).filter(b=>String(b.customer).trim().toLowerCase()===String(customer.name).trim().toLowerCase());
  const total=bills.reduce((sum,b)=>sum+Number(b.total),0),paid=bills.reduce((sum,b)=>sum+Number(b.paidAmount||0),0);
  const due=bills.reduce((sum,b)=>sum+Math.max(0,Number(b.total)-Number(b.paidAmount||0)),0);
  const template=customerInvoice({date:new Date().toISOString(),customer:customer.name,total:0},shop,1);
  const markup=renderToStaticMarkup(<main className="sheet" translate="no">
    <header className="invoice-header"><img src="/logo.webp" alt="DM Packaging"/><div><h1>{shop.name||"DM PACKAGING"}</h1><p>{[shop.address,shop.city,shop.phone].filter(Boolean).join(" · ")}</p></div><h2>{t("ખાતાનું નિવેદન")}</h2></header>
    <div className="invoice-meta">{t("તારીખ")}: {new Date().toLocaleDateString("en-IN")}</div>
    <section className="customer"><b>{customer.name}</b><div>{customer.phone}</div><div>{[customer.address,customer.village,customer.taluka,customer.district].filter(Boolean).join(", ")}</div></section>
    <table><thead><tr><th>{t("બિલ નંબર")}</th><th>{t("તારીખ")}</th><th>{t("કુલ બિલ")}</th><th>{t("ચૂકવેલ")}</th><th>{t("બાકી રકમ")}</th></tr></thead><tbody>{bills.map(b=><tr key={b.id}><td>{String(b.invoiceNo).padStart(4,"0")}</td><td>{new Date(b.date).toLocaleDateString("en-IN")}</td><td className="num">{amount(b.total)}</td><td className="num">{amount(b.paidAmount)}</td><td className="num">{amount(Math.max(0,b.total-(b.paidAmount||0)))}</td></tr>)}</tbody></table>
    <section className="summary"><div><span>{t("કુલ બિલ")}</span><b>{amount(total)}</b></div><div><span>{t("ચૂકવેલ")}</span><b>{amount(paid)}</b></div><div><span>{t("બાકી એડવાન્સ ક્રેડિટ")}</span><b>{amount(customer.creditBalance||0)}</b></div><div className="balance"><span>{t("ખાતાની કુલ બાકી")}</span><b>{amount(due)}</b></div></section>
    <footer>{t("આપના વિશ્વાસ બદલ આભાર")}</footer>
  </main>);
  return {title:t("ખાતાનું નિવેદન"),html:template.html.replace(/<body>[\s\S]*<\/body>/,()=>"<body>"+markup+"</body>")};
}

