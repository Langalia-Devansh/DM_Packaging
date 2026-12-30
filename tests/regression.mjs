import { extra } from "./extra.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { chromium } from "playwright";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

const url = process.env.TEST_URL || "http://127.0.0.1:3011";
assert.equal(
  new URL(process.env.DATABASE_URL).pathname,
  "/dm_packaging_qa",
  "Tests require the isolated QA database",
);
const login = async (
  page,
  user = "DMPACKAGING",
  password = process.env.OWNER_PASSWORD,
) => {
  await page.locator("#loginUser").fill(user);
  await page.locator("#loginPass").fill(password);
  await page.locator('form button:not([type="button"])').click();
  await page.locator("#app").waitFor();
};
const state = async (page) => {
  await page.waitForFunction(() => !document.documentElement.inert);
  return (await (await page.request.get(url + "/api/v1/shop")).json()).data;
};
const click = async (scope, action) => {
  await scope
    .locator(
      "[data-action=" +
        JSON.stringify(action) +
        "],[onclick=" +
        JSON.stringify(action) +
        "]",
    )
    .first()
    .click();
};
const nav = (page, tab) =>
  page.locator('#nav:visible [data-tab="' + tab + '"], #sections:visible [data-section="' + tab + '"]').click();
const fields = async (page, values) => {
  for (const [id, value] of Object.entries(values))
    await page.locator("#" + id).fill(String(value));
};
const title = "DM PACKAGING Bill ";

async function checkInvoice(page, number, expected, long = false) {
  const viewer = page.locator("#sales-bill-preview");
  const print = viewer.locator("#print-sales-bill");
  await print.waitFor();
  assert.equal(await page.title(), title + number);
  assert.equal(await page.locator("#app").isVisible(), false);
  const rendered = await viewer.locator(".sheet").innerText();
  for (const value of expected) assert.ok(rendered.includes(value), value);
  await print.click();
  assert.equal(await page.evaluate(() => window.testPrintCalls.at(-1)), true);
  assert.equal(await page.evaluate(() => window.testPopupCalls), 0);
  const bytes = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
  });
  const loadPdf = getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  });
  const pdf = await loadPdf.promise;
  assert.equal(pdf.numPages > 1, long);
  const allPages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const sheet = await pdf.getPage(i);
    const box = sheet.getViewport({ scale: 1 });
    assert.ok(
      Math.abs(box.width - 595.28) <= 2 && Math.abs(box.height - 841.89) <= 2,
      "A4 portrait",
    );
    allPages.push(
      (await sheet.getTextContent()).items.map((item) => item.str).join(" "),
    );
  }
  const text = allPages.join("\n");
  assert.match(rendered, /SALES INVOICE|વેચાણ બિલ|बिक्री बिल/);
  assert.ok(text.includes(expected[0]));
  if (long) assert.ok(text.includes("Last packing item"));
  assert.ok(!text.includes("Save PDF") && !text.includes("PDF સેવ કરો"));
  await loadPdf.destroy();
  await viewer.locator("#close-sales-bill").click();
  await viewer.waitFor({ state: "detached" });
  assert.equal(await page.title(), "DM PACKAGING");
  assert.equal(await page.locator("#app").isVisible(), true);
}

try {
  for (const channel of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ["chrome", "msedge"]) {
    const browser = await chromium.launch({ channel });
    try {
      const context = await browser.newContext({
        viewport: { width: 1100, height: 780 },
        acceptDownloads: true,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      const errors = [];
      let prompts = [];
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.stack);
      });
      page.on("dialog", (d) => {
        console.log("Dialog:", d.message().slice(0, 80));
        return (
          d.type() === "prompt"
            ? d.accept(prompts.shift() || "1")
            : d.type() === "confirm" && /CREDIT NOTE|WhatsApp/.test(d.message())
              ? d.dismiss()
              : d.accept()
        ).catch(() => {});
      });
      await page.addInitScript(() => {
        window.testPopupCalls = 0;
        window.testPrintCalls = [];
        window.open = () => {
          window.testPopupCalls++;
          return null;
        };
        window.print = () =>
          window.testPrintCalls.push(navigator.userActivation.isActive);
      });
      await page.goto(url);
      await login(page);
      const initial = await (
        await context.request.get(url + "/api/v1/shop")
      ).json();
      assert.equal(
        new URL(process.env.DATABASE_URL).pathname,
        "/dm_packaging_qa",
      );
      await context.request.post(url + "/api/v1/shop", {
        headers: { "X-DM-Request": "1" },
        data: {
          revision: initial.revision,
          data: {
            shop: { name: "DM PACKAGING" },
            stock: [],
            customers: [],
            employees: [],
            sales: [],
            purchaseLosses: [],
            artisanJobs: [],
            nextBarcode: 10000001,
          },
        },
      });
      await page.reload();
      await page.locator("#app").waitFor();
      await nav(page, "settings");
      await fields(page, {
        shopAddress: "Test shop address",
        shopCity: "Test city",
      });
      await click(page, "saveShopDetails()");
      await nav(page, "stock");
      await click(page, "showStockPanel('add')");
      await page.goBack();
      await page.locator("#stockUpdatePanel").waitFor();
      await page.goForward();
      await page.locator("#stockAddPanel").waitFor();
      await fields(page, {
        stockCustom: "Packing carton",
        stockSize: "Large",
        stockAdd: 20,
        stockBuy: 50,
        stockSell: 100,
        stockLocation: "Rack A",
      });
      await click(page, "addStock()");
      const sku = (await state(page)).stock[0];
      await click(page, "showStockPanel('update')");
      assert.ok(await page.locator("#stockPicker option").count()>1);
      await page.locator("#barcodeLookup").fill("Packing");
      assert.match(await page.locator("#stockPicker").innerText(),/Packing carton/);
      await page.locator("#stockPicker").selectOption(sku.id);
      await page.locator("#stockEditModal").waitFor();
      await click(page,"closeStockEditModal()");
      await fields(page, { barcodeLookup: sku.barcode });
      await page.locator("#barcodeLookup").press("Enter");
      assert.equal(
        await page.locator("#barcodeEditName").inputValue(),
        "Packing carton",
      );
      await click(page, "closeStockEditModal()");
      await nav(page, "sale");
      // Empty bill and quantity over stock are rejected before persistence.
      await click(page, "saveSale('ask')");
      assert.equal((await state(page)).sales.length, 0);
      assert.equal(await page.locator("#sales-bill-preview").count(), 0);
      await fields(page, { sCustomer: "Example Buyer", sPhone:"9876543210" });
      await page.locator(".sale-product").selectOption({index: 1});
      await page.locator(".sale-qty").fill("21");
      await click(page, "commitSaleItem()");
      assert.equal(await page.locator("#saleItems .record-card").count(), 0);
      await page.locator(".sale-qty").fill("2");
      await page.locator(".sale-rate").fill("90");
      await click(page, "commitSaleItem()");
      await page.locator("#billAdjustments summary").click();
      await fields(page, { sSpecialDiscountValue: 10, sCashPaid: 62 });
      await page.reload();
      await page.locator("#saleItems .record-card").waitFor();
      assert.equal(await page.locator("#sCustomer").inputValue(), "Example Buyer");
      assert.equal(await page.locator("#sCashPaid").inputValue(), "62");
      assert.equal(await page.locator("#sTotal").inputValue(), "162.00");
      await click(page, "saveSale('ask')");
      await page.evaluate(() => { window.open = url => { window.lastBillShare = url; return null; }; });
      await page.locator("#saleSavedPopupOverlay").getByRole("button",{name:"WhatsApp"}).click();
      const shareDialog=page.locator("#pdfShareDialog");
      await shareDialog.getByRole("button",{name:/PDF ડાઉનલોડ|Download PDF/}).waitFor({timeout:30000});
      const [download]=await Promise.all([page.waitForEvent("download"),shareDialog.getByRole("button",{name:/PDF ડાઉનલોડ|Download PDF/}).click()]);
      const bytes=await readFile(await download.path());
      assert.equal(bytes.subarray(0,4).toString(),"%PDF");
      const pdf=await getDocument({data:new Uint8Array(bytes)}).promise;
      assert.ok(pdf.numPages>=1);
      const ops=await (await pdf.getPage(1)).getOperatorList();
      assert.ok(ops.fnArray.includes(OPS.paintImageXObject));
      assert.ok(bytes.length>20000,"PDF should contain the rendered bill");
      const firstPage=await pdf.getPage(1);
      const imageIndex=ops.fnArray.indexOf(OPS.paintImageXObject);
      const pixels=await new Promise(resolve=>firstPage.objs.get(ops.argsArray[imageIndex][0],resolve));
      assert.ok(pixels.width>500 && pixels.height>500);
      await pdf.cleanup();
      await shareDialog.getByRole("button",{name:/WhatsApp ખોલો|Open WhatsApp/}).click();
      const shared = new URL(await page.evaluate(()=>window.lastBillShare));
      assert.equal(shared.pathname,"/919876543210");
      assert.equal(shared.searchParams.has("text"),false);
      await shareDialog.getByRole("button",{name:/બંધ કરો|Close/}).click();
      await page.locator("#saleSavedPrintBtn").click();
      let db = await state(page);
      console.log(
        "Sale saved. Preview state:",
        await page.evaluate(() => {
          const host = document.getElementById("sales-bill-preview");
          return {
            title: document.title,
            host: !!host,
            button: !!host?.shadowRoot?.querySelector("#print-sales-bill"),
          };
        }),
      );
      assert.equal(db.sales[0].total, 162);
      assert.equal(db.customers[0].due, 100);
      assert.equal(db.stock[0].qty, 18);
      await checkInvoice(page, "0001", [
        "Example Buyer",
        "Packing carton",
        "₹162",
        "₹62",
        "₹100",
      ]);
      await nav(page, "sale");
      await page.locator("#pastBillsTab").click();
      await click(
        page.locator("#salesHistoryList"),
        "printBill('" + db.sales[0].id + "')",
      );
      await checkInvoice(page, "0001", ["Example Buyer", "Packing carton"]);
      await page.goForward();
      await page.locator("#sales-bill-preview .sheet").waitFor();
      await page.goBack();
      await page.locator("#sale").waitFor();
      assert.equal(await page.locator("#saleItems .record-card").count(), 0);
      assert.equal((await state(page)).sales.length, 1);
      assert.deepEqual(await state(page), db);

      await nav(page, "sale");
      await fields(page, { sCustomer: "Paid Buyer", sCashPaid: 100 });
      await page.locator(".sale-product").selectOption({index: 1});
      await click(page, "commitSaleItem()");
      await click(page, "saveSale('ask')");
      await page.locator("#saleSavedLaterBtn").click();
      await page.locator("#newBillPanel:visible").waitFor();
      assert.equal(await page.locator("#sCustomer").inputValue(),"");
      assert.equal((await state(page)).sales[1].pay, "Paid");
      assert.equal(await page.locator("#sales-bill-preview").count(), 0);

      await nav(page, "customers");
      await page
        .locator("#customerList .name-link")
        .filter({ hasText: "Example Buyer" })
        .click();
      prompts = ["20", "1"];
      await click(page, "recordBillPayment('" + db.sales[0].id + "')");
      assert.equal((await state(page)).customers[0].due, 80);
      assert.equal((await state(page)).accountEntries.length, 3);
      async function seedCommand(type, payload) {
        const snapshot = await (await context.request.get(url + "/api/v1/shop")).json();
        const response = await context.request.post(url + "/api/v1/commands", {
          headers: {"X-DM-Request":"1"}, data: {revision:snapshot.revision,type,payload}
        });
        assert.ok(response.ok(), await response.text());
        await page.reload();
        await page.locator("#app").waitFor();
      }
      for (const retired of ["staff","purchaseLoss","accounts"])
        assert.equal(await page.locator('[data-tab="'+retired+'"],[data-section="'+retired+'"]').count(),0);
      await seedCommand("purchases.create",{supplier:"Example Supplier",date:"2025-05-01",items:[{product:"Packing carton",size:"Large",ordered:5,received:4,rate:50}]});
      db = await state(page);
      assert.equal(db.purchaseLosses[0].loss, 50);
      assert.equal(db.stock[0].qty, 21);
      await nav(page, "artisan");
      await fields(page, {
        jobName: "Example Artisan",
        jobWork: "Assembly",
        jobIssued: 3,
        jobReturned: 1,
        jobOutput: 2,
        jobLaborRate: 10,
      });
      await page.locator("#jobStock").selectOption(sku.id);
      await click(page, "saveArtisanJob()");
      db = await state(page);
      assert.equal(db.artisanJobs[0].laborDue, 20);
      assert.equal(db.stock[0].qty, 19);
      await seedCommand("employees.add",{name:"Example Employee",username:"test-employee",password:"test-emp-pass",permission:"sales"});
      await page.locator("#languageSelect").selectOption("en");
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      await nav(page, "reports");
      assert.ok(
        (await page.locator("#reportSummary").innerText()).includes("262"),
      );
      const [backup] = await Promise.all([
        page.waitForEvent("download"),
        click(page, "exportData()"),
      ]);
      const original = JSON.parse(await readFile(await backup.path(), "utf8"));
      assert.equal(original.sales.length, 2);
      await click(page, "logout()");
      await login(page, "test-employee", "test-emp-pass");
      assert.equal(
        await page.locator('#nav [data-tab="staff"]').isVisible(),
        false,
      );
      await nav(page, "sale");
      await page.locator("#pastBillsTab").click();
      await click(
        page.locator("#salesHistoryList"),
        "printBill('" + original.sales[0].id + "')",
      );
      await checkInvoice(page, "0001", ["Example Buyer", "₹82", "₹80"]);
      await nav(page, "sale");
      await fields(page, {
        sCustomer: "Employee Buyer",
        sCashPaid: 30,
        sOnlinePaid: 20,
      });
      await page.locator(".sale-product").selectOption({index: 1});
      await click(page, "commitSaleItem()");
      await click(page, "saveSale('ask')");
      await page.locator("#saleSavedLaterBtn").click();
      assert.equal((await state(page)).sales.length, 3);
      await nav(page, "sale");
      await page.locator("#pastBillsTab").click();
      const employeeSale = (await state(page)).sales.at(-1);
      await click(page, "cancelSaleBill('" + employeeSale.id + "')");
      assert.equal((await state(page)).sales.length, 2);
      await click(page, "logout()");
      await login(page);

      const legacy = {
        customer: "Legacy Buyer",
        product: "Legacy Carton",
        size: "M",
        qty: 3,
        rate: 55,
        total: 165,
        pay: "Credit",
        date: "2025-11-01T10:00:00Z",
      };
      const items = Array.from({ length: 100 }, (_, i) => ({
        product: i === 99 ? "Last packing item" : "Long packing item " + i,
        size: "Large",
        qty: 1,
        mrp: 10,
        rate: 10,
        total: 10,
      }));
      original.sales.push(legacy, {
        id: "large-test-bill",
        customer: "Long Invoice Buyer",
        items,
        total: 1000,
        date: "2025-11-02T10:00:00Z",
      });
      await nav(page, "reports");
      await Promise.all([
        page.waitForEvent("load"),
        page
          .locator("#importBackupFile")
          .setInputFiles({
            name: "test-restore.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(original)),
          }),
      ]);
      await page.locator("#app").waitFor();
      await nav(page, "sale");
      db = await state(page);
      await page.locator("#pastBillsTab").click();
      await click(
        page.locator("#salesHistoryList"),
        "printBill('" + db.sales[2].id + "')",
      );
      await checkInvoice(page, "0003", [
        "Legacy Buyer",
        "Legacy Carton",
        "₹165",
      ]);
      await page.setViewportSize({ width: 390, height: 844 });
      await click(
        page.locator("#salesHistoryList"),
        "printBill('large-test-bill')",
      );
      await checkInvoice(
        page,
        "0004",
        ["Long Invoice Buyer", "Last packing item"],
        true,
      );
      const phone = await browser.newContext({
        viewport: { width: 390, height: 844 },
      });
      const other = await phone.newPage();
      await other.goto(url);
      await login(other);
      await nav(other, "sale");
      await other.locator("#pastBillsTab").click();
      assert.equal((await state(other)).sales.length, 4);
      assert.deepEqual(await state(other), await state(page));
      await click(
        other.locator("#salesHistoryList"),
        "printBill('large-test-bill')",
      );
      await other.waitForFunction(() =>
        document.querySelector("#sales-bill-preview")?.shadowRoot?.querySelectorAll(".sheet tbody tr").length === 100,
      );
      const snapshot = await (
        await phone.request.get(url + "/api/v1/shop")
      ).json();
      const body = { revision: snapshot.revision, data: snapshot.data };
      const post = (request) =>
        request.post(url + "/api/v1/shop", {
          headers: { "X-DM-Request": "1" },
          data: body,
        });
      assert.equal((await post(context.request)).status(), 201);
      assert.equal((await post(phone.request)).status(), 409);
      await phone.close();
      await page.reload();
      await page.locator("#app").waitFor();
      await extra({
        page,
        context,
        url,
        state,
        click,
        nav,
        fields,
        setPrompts: (p) => {
          prompts = p;
        },
      });
      assert.deepEqual(errors, []);
      console.log(
        channel +
          ": passed employee sale/cancellation, cash/online receipts, sale validation, all bill entry points, payment and legacy invoices, one-page and multipage A4 PDFs, mobile-size preview, and core regression checks",
      );
    } catch (error) {
      console.error(error);
      throw error;
    } finally {
      await browser.close();
    }
  }
} finally {
}
