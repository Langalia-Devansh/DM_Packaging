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
      <h2>{t("SALES INVOICE")}</h2>
    </div></header>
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
      <div className="balance"><span>{t("બાકી રકમ")}</span><b>{amount(due)}</b></div>
    </section>
    <footer>{t("આપના વિશ્વાસ બદલ આભાર")}.</footer>
  </main>);
  return {title:"DM PACKAGING Bill "+number,html:`<!doctype html><html lang="${getLanguage()}"><head><meta charset="utf-8"><title>DM PACKAGING Bill ${number}</title><style>
@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,'Noto Sans Gujarati','Noto Sans Devanagari',sans-serif;color:#172b36;background:#fff;font-size:11px;color-scheme:light}
.sheet{background:#fff;color:#172b36;padding:0}.invoice-header{display:flex;gap:18px;align-items:center;border-bottom:2px solid #22566a;padding-bottom:16px}.invoice-header img{width:64px;height:64px;object-fit:contain}.invoice-header h1{font-size:23px;margin:0 0 5px}.invoice-header h2{font-size:12px;letter-spacing:1px;margin:8px 0 0;color:#4b6673}.invoice-header p{margin:0;line-height:1.5;overflow-wrap:anywhere}.invoice-meta{display:flex;justify-content:space-between;gap:12px;margin:20px 0}.customer{padding:12px;background:#f3f6f8;border-radius:6px;line-height:1.7;margin-bottom:18px;overflow-wrap:anywhere}.customer b{font-size:13px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border-bottom:1px solid #d8e1e7;padding:9px 6px;text-align:left;overflow-wrap:anywhere}th{background:#edf2f5;font-size:10px}th:first-child{width:34%}.num{text-align:right}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}.summary{width:310px;max-width:100%;margin:18px 0 0 auto;break-inside:avoid}.summary>div{display:flex;justify-content:space-between;gap:16px;padding:7px 0}.grand{font-size:16px;border-top:2px solid #22566a}.balance{border-top:1px solid #d8e1e7;font-size:14px}footer{text-align:center;color:#536674;margin-top:28px;padding-top:14px;border-top:1px solid #d8e1e7;break-inside:avoid}
@media screen and (max-width:600px){.invoice-header h1{font-size:18px}.invoice-header img{width:44px;height:44px}.invoice-header{gap:10px}.invoice-meta{font-size:11px;flex-wrap:wrap;gap:6px 14px}.invoice-meta span{white-space:nowrap}td,th{padding:7px 3px;font-size:9px}.customer{font-size:10px}.summary{width:100%}}@media print{.sheet{width:100%}a{color:inherit}}
</style></head><body>${html}</body></html>`};
}
