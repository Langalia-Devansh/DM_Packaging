import { renderToStaticMarkup } from "react-dom/server";
import { getLanguage, translate as t } from "./i18n";
type Row = Record<string, any>;

const amount = (n: unknown) => "₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
export function customerInvoice(bill: Row, shop: Row, fallbackNumber: number) {
  const number=String(bill.invoiceNo||fallbackNumber).padStart(4,"0");
  const items: Row[]=bill.items?.length?bill.items:[{product:bill.product,size:bill.size,qty:bill.qty,rate:bill.rate,total:bill.total}];
  const paid=Number(bill.paidAmount||0),due=Math.max(0,Number(bill.total)-paid);
  const address=[bill.address,bill.village,bill.taluka,bill.district].filter(Boolean).join(", ");
  const html=renderToStaticMarkup(<main className="sheet" translate="no">
    <header className="invoice-header"><img src="/logo.webp" alt="DM Packaging"/><div>
      <h1>{shop.name||"DM PACKAGING"}</h1>
      <p>{[shop.address,shop.city,shop.phone].filter(Boolean).join(" · ")}</p>
    </div><h2>{t("SALES INVOICE")}</h2></header>
    <div className="invoice-meta"><span>{t("બિલ નંબર")}: <b>{number}</b></span><span>{t("તારીખ")}: {new Date(bill.date).toLocaleDateString("en-IN")}</span></div>
    <section className="customer"><b>{t("ગ્રાહક")}: {bill.customer||"-"}</b>{bill.phone&&<div>{t("મોબાઇલ")}: {bill.phone}</div>}{address&&<div>{t("સરનામું")}: {address}</div>}</section>
    <div className="table-wrap"><table><thead><tr>
      <th>{t("વસ્તુ")}</th><th>{t("સાઇઝ")}</th><th className="num">{t("જથ્થો")}</th><th className="num">{t("દર")}</th><th className="num">{t("રકમ")}</th>
    </tr></thead><tbody>{items.map((item,index)=><tr key={index}>
      <td>{item.product}</td><td>{item.size||"—"}</td><td className="num">{item.qty}{item.unit?" "+t(item.unit):""}</td><td className="num">{amount(item.rate)}</td><td className="num">{amount(item.total??Number(item.qty)*Number(item.rate))}</td>
    </tr>)}</tbody></table></div>
    <section className="summary">
      {Number(bill.specialDiscountAmount)>0&&<><div><span>{t("વસ્તુઓની કુલ રકમ")}</span><b>{amount(bill.subtotal)}</b></div><div><span>{t("ડિસ્કાઉન્ટ")}</span><b>−{amount(bill.specialDiscountAmount)}</b></div></>}
      {Number(bill.previousDueAdded)>0&&<div><span>{t("અગાઉની બાકી")}</span><b>{amount(bill.previousDueAdded)}</b></div>}
      <div className="grand"><span>{t("કુલ બિલ")}</span><b>{amount(bill.total)}</b></div>
      <div><span>{t("ચૂકવેલ")}</span><b>{amount(paid)}</b></div>
      {Number(bill.creditApplied)>0&&<div><span>{t("એડવાન્સમાંથી એડજસ્ટ")}</span><b>{amount(bill.creditApplied)}</b></div>}
      <div className="balance"><span>{t("બાકી રકમ")}</span><b>{amount(due)}</b></div>
      {bill.previousAccountDue !== undefined && <>
        <div><small>{t("બિલ તારીખે ખાતાની સ્થિતિ")}</small></div>
        <div><span>{t("અન્ય બિલોની બાકી")}</span><b>{amount(bill.previousAccountDue)}</b></div>
        <div><span>{t("બાકી એડવાન્સ ક્રેડિટ")}</span><b>{amount(bill.creditRemaining)}</b></div>
        <div className="balance"><span>{t("ખાતાની કુલ બાકી")}</span><b>{amount(Number(bill.previousAccountDue)+due)}</b></div>
      </>}
    </section>
    <footer>{t("આપના વિશ્વાસ બદલ આભાર")}.</footer>
  </main>);
  return {title:"DM PACKAGING Bill "+number,html:`<!doctype html><html lang="${getLanguage()}"><head><meta charset="utf-8"><title>DM PACKAGING Bill ${number}</title><style>
@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html{color-scheme:light}body{margin:0;font:12px/1.55 Arial,'Noto Sans Gujarati','Noto Sans Devanagari',sans-serif;color:#183142;background:#fff}
.sheet{width:100%;max-width:186mm;margin:0 auto;background:#fff;color:#183142}.invoice-header{display:flex;gap:14px;align-items:center;border-top:5px solid #14576a;border-bottom:1px solid #cbdbe1;padding:10px 0 12px}.invoice-header img{width:36px;height:36px;object-fit:contain;flex:none}.invoice-header>div{min-width:0;flex:1}.invoice-header h1{font-size:19px;line-height:1.2;margin:0 0 5px;overflow-wrap:anywhere}.invoice-header h2{font-size:11px;letter-spacing:1.3px;margin:0;padding:7px 10px;background:#e6f2f4;color:#14576a;border-radius:4px;white-space:nowrap}.invoice-header p{margin:0;color:#526978;overflow-wrap:anywhere}.invoice-meta{display:flex;justify-content:space-between;gap:12px;margin:10px 0;color:#526978}.invoice-meta b{color:#183142}.customer{padding:8px 10px;background:#f2f6f8;border-left:3px solid #14576a;border-radius:3px;line-height:1.7;margin-bottom:12px;overflow-wrap:anywhere}.customer b{font-size:13px}.table-wrap{width:100%}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #9bafb9;padding:6px 7px;text-align:left;overflow-wrap:anywhere}th{background:#e8f0f3;color:#274c5c;font-size:10px;text-transform:uppercase;letter-spacing:.25px}th:first-child{width:35%}tbody tr:nth-child(even){background:#f8fafb}.num{text-align:right}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}.summary{width:310px;max-width:100%;margin:12px 0 0 auto;break-inside:avoid}.summary>div{display:flex;justify-content:space-between;gap:16px;padding:7px 10px}.grand{font-size:16px;border-top:2px solid #14576a;border-bottom:1px solid #cbdbe1;background:#f2f7f8}.balance{border-top:1px solid #cbdbe1;font-size:14px}.balance b{color:#14576a}footer{text-align:center;color:#526978;margin-top:16px;padding-top:8px;border-top:1px solid #d9e3e8;break-inside:avoid}
@media screen and (max-width:600px){.invoice-header{flex-wrap:wrap}.invoice-header h1{font-size:19px}.invoice-header h2{margin-left:50px}.invoice-meta{flex-wrap:wrap}}@media print{.sheet{max-width:none}a{color:inherit}}
</style></head><body>${html}</body></html>`};
}
