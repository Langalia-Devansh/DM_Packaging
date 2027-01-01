import {customerInvoice} from "./invoice";
import {translate as t} from "./i18n";

export async function prepareBillShare(bill: Record<string,any>, shop: Record<string,any>, number:number, phone:string) {
  return prepareDocumentShare(customerInvoice(bill,shop,number),"DM-Packaging-Bill-"+String(bill.invoiceNo || number)+".pdf",phone);
}

export async function prepareDocumentShare(documentData: {html:string;title:string}, filename:string, phone:string) {
  document.getElementById("pdfShareDialog")?.remove();
  const dialog=document.createElement("dialog");
  dialog.id="pdfShareDialog";
  const title=document.createElement("h3");
  title.textContent=documentData.title;
  const status=document.createElement("p");
  status.textContent=t("PDF તૈયાર થઈ રહી છે");
  const actions=document.createElement("div");
  actions.className="actions";
  const close=document.createElement("button");
  close.textContent=t("બંધ કરો");
  close.onclick=()=>dialog.remove();
  actions.append(close);
  dialog.append(title,status,actions);
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close",()=>dialog.remove());
  const frame=document.createElement("iframe");
  frame.setAttribute("aria-hidden","true");
  frame.style.cssText="position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0";
  document.body.append(frame);
  try {
    const loaded=new Promise<void>(resolve=>frame.onload=()=>resolve());
    frame.srcdoc=documentData.html;
    await loaded;
    const doc=frame.contentDocument!;
    await doc.fonts.ready;
    await Promise.all(Array.from(doc.images,img=>img.decode().catch(()=>{})));
    const {default:html2pdf}=await import("html2pdf.js");
    const options = {margin:12,filename:"bill.pdf",
      html2canvas:{scale:2,backgroundColor:"#ffffff",windowWidth:794},
      jsPDF:{unit:"mm",format:"a4",orientation:"portrait" as const},
      pagebreak:{mode:["css","legacy"],avoid:["tr",".summary","footer"]}
    };
    // html2pdf moves its clone into the parent document. Carry the invoice's
    // stylesheet with it; otherwise the PDF loses the table and logo sizing.
    const source=doc.createElement("div");
    for(const style of doc.querySelectorAll("style")) source.append(style.cloneNode(true));
    source.append(doc.querySelector(".sheet")!.cloneNode(true));
    const blob=await html2pdf().set(options).from(source).outputPdf("blob") as Blob;
    if(!dialog.isConnected) return;
    const file=new File([blob],filename,{type:"application/pdf"});
    status.textContent=t("PDF ડાઉનલોડ કરીને WhatsApp માં જોડો")+" · "+phone;
    const download=document.createElement("button");
    download.textContent=t("PDF ડાઉનલોડ");
    download.onclick=()=>{
      const url=URL.createObjectURL(file), link=document.createElement("a");
      link.href=url;link.download=file.name;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    };
    const whatsapp=document.createElement("button");
    whatsapp.textContent=t("WhatsApp ખોલો");
    whatsapp.onclick=()=>window.open("https://wa.me/"+phone,"_blank","noopener,noreferrer");
    const print=document.createElement("button");
    print.textContent=t("પ્રિન્ટ / PDF");
    print.onclick=()=>{
      const url=URL.createObjectURL(file);
      window.open(url,"_blank","noopener,noreferrer");
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    };
    actions.prepend(download,print);
    if(phone) actions.prepend(whatsapp);
    if(navigator.canShare?.({files:[file]})){
      const share=document.createElement("button");
      share.textContent=t("PDF શેર કરો");
      share.onclick=async()=>{
        try{await navigator.share({files:[file],title:file.name});}
        catch(error){if((error as Error).name!=="AbortError")status.textContent=t("PDF ડાઉનલોડ કરીને WhatsApp માં જોડો")+" · "+phone;}
      };
      actions.prepend(share);
    }
  } catch {
    status.textContent=t("PDF બનાવી શકાઈ નથી. ફરી પ્રયાસ કરો.");
  } finally { frame.remove(); }
}
