import assert from "node:assert/strict";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export async function extra({
  page,
  context,
  url,
  state,
  click,
  nav,
  fields,
  setPrompts,
}) {
  await page.setViewportSize({ width: 1100, height: 780 });
  const headers = { "X-DM-Request": "1" };
  const api = (path, data) =>
    context.request.post(url + "/api/v1/" + path, { headers, data });
  const preview = page.locator("#sales-bill-preview");
  async function printDocument(expected, size = "A4", landscape = false) {
    await preview.locator("#print-sales-bill").click();
    assert.equal(await page.evaluate(() => window.testPrintCalls.at(-1)), true);
    const pdf = await getDocument({
      data: new Uint8Array(await page.pdf({ preferCSSPageSize: true })),
      useSystemFonts: true,
    }).promise;
    if (expected === "85.75") assert.equal(pdf.numPages, 1);
    const dimensions = (await pdf.getPage(1)).getViewport({ scale: 1 });
    const [width, height] = size === "A5" ? [419.53, 595.28] : [595.28, 841.89];
    assert.ok(
      Math.abs(dimensions.width - (landscape ? height : width)) < 2,
      "PDF width",
    );
    assert.ok(
      Math.abs(dimensions.height - (landscape ? width : height)) < 2,
      "PDF height",
    );
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++)
      text += (await (await pdf.getPage(i)).getTextContent()).items
        .map((x) => x.str)
        .join(" ");
    if (expected) assert.ok(text.includes(expected), expected);
    await pdf.cleanup();
    await preview.locator("#close-sales-bill").click();
  }
  let db;
  await nav(page,"home");
  for (const i of [1,2,0]) {
    await page.locator(".analysis .actions button").nth(i).click();
    assert.ok(await page.locator(".sales-bars > div").count() >= 7);
  }
  await nav(page, "stock");
  await page.locator(".stock-subnav button").last().click();
  await page.locator("#stockAlertLimit").fill("100");
  assert.match(await page.locator("#stockLow").innerText(),/Packing carton/);
  await page.locator("#stockAlertLimit").fill("0");
  assert.doesNotMatch(await page.locator("#stockLow").innerText(),/Packing carton/);
  await click(page, "showStockPanel('all')");
  assert.match(await page.locator("#stockPriceRows").innerText(), /Packing carton/);
  await page.locator("#stockPriceListCategory").selectOption("Packing carton");
  await click(page, "printEmployeePriceList()");
  assert.equal(await preview.locator("th").count(),6);
  assert.equal(await preview.locator("tbody tr").first().locator("td").count(),6);
  await printDocument("Packing carton");
  await click(page, "printReportPDF('stock')");
  await printDocument("Packing carton");
  db = await state(page);
  const price = page.locator("#stockList .sticker-price input").first();
  const printSticker = page.locator('#stockList [data-action^="printA4Sticker"]').first();
  await price.fill("-1");
  await printSticker.click();
  assert.equal(await price.evaluate(input => input.validity.valid), false);
  await price.fill("");
  setPrompts(["1","1"]);
  await printSticker.click();
  await preview.locator(".price").first().waitFor();
  assert.equal(await preview.locator(".price").first().innerText(),"₹" + db.stock[0].sellPrice);
  await preview.locator("#close-sales-bill").click();
  await price.fill("85.75");
  setPrompts(["3", "4"]);
  await printSticker.click();
  await preview.locator(".price").first().waitFor();
  assert.equal(await preview.locator(".cell:not(.empty)").count(),4);
  assert.match(await preview.locator(".price").first().innerText(),/85.75/);
  await page.goBack();
  await page.locator("#stock:visible").waitFor();
  await page.goForward();
  await preview.locator(".cell").first().waitFor();
  assert.equal(await preview.locator(".cell").count(),24);
  await printDocument("85.75");
  assert.equal((await state(page)).stock[0].sellPrice,db.stock[0].sellPrice);
  assert.equal((await state(page)).stickerCursor, 6);
  await click(page, "resetStickerSheet()");
  assert.equal((await state(page)).stickerCursor, 0);
  await click(page, "showStockPanel('update')");
  await fields(page, { barcodeLookup: db.stock[0].barcode });
  await click(page, "lookupBarcode()");
  await fields(page, {
    barcodeAddQty: 2,
    barcodeNewPrice: 110,
    barcodeEditLocation: "Rack B",
  });
  await click(page, "updateByBarcode('" + db.stock[0].id + "')");
  assert.equal((await state(page)).stock[0].qty, 21);
  setPrompts(["1"]);
  await page.evaluate((id) => window.removeStockQuantity(id), db.stock[0].id);
  assert.equal((await state(page)).stock[0].qty, 20);

  await nav(page, "artisan");
  setPrompts(["10"]);
  await click(page, "recordArtisanPayment('" + db.artisanJobs[0].id + "')");
  assert.equal((await state(page)).artisanJobs[0].laborDue, 10);

  await nav(page, "customers");
  await page
    .locator("#customerList .name-link")
    .filter({ hasText: "Example Buyer" })
    .click();
  await click(page, "printCreditNote('" + db.sales[0].id + "',0)");
  await printDocument("Example Buyer", "A5");
  await page.evaluate(() =>
    window.openCustomerProfileForm(encodeURIComponent("Example Buyer")),
  );
  await fields(page, {
    cpPhone: "9999999999",
    cpAddress: "Example street",
    cpNotes: "Customer's note",
  });
  await page.locator("#cpPhoto").setInputFiles("public/logo.webp");
  await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/commands") && r.request().method() === "POST",
    ),
    click(page, "saveCustomerProfile('Example%20Buyer')"),
  ]);
  assert.ok(
    (await state(page)).customers[0].photo.startsWith(
      "data:image/jpeg;base64,",
    ),
  );
  setPrompts(["10", "3"]);
  await page.evaluate(() =>
    window.recordCustomerPayment(encodeURIComponent("Example Buyer")),
  );
  assert.equal((await state(page)).customers[0].due, 70);
  await page.evaluate(() => {
    window.testLinks = [];
    window.open = (url) => {
      window.testLinks.push(url);
      return null;
    };
    window.sendDueWhatsApp(encodeURIComponent("Example Buyer"));
  });
  const share = await page.evaluate(() => window.testLinks.at(-1));
  assert.ok(share.startsWith("https://wa.me/919999999999?text="));
  assert.ok(decodeURIComponent(share).includes("70"));

  await nav(page, "reports");
  await click(page, "printReportPDF('sales')");
  await printDocument("Example Buyer", "A4", true);
  // Invalid payloads and a missing CSRF header must leave the shared data intact.
  let snap = await (await context.request.get(url + "/api/v1/shop")).json();
  const invalid = structuredClone(snap.data);
  invalid.stock[0].qty = -1;
  assert.equal(
    (await api("shop", { revision: snap.revision, data: invalid })).status(),
    400,
  );
  assert.equal(
    (
      await context.request.post(url + "/api/v1/shop", {
        data: { revision: snap.revision, data: snap.data },
      })
    ).status(),
    403,
  );
  assert.equal(
    (await (await context.request.get(url + "/api/v1/revision")).json())
      .revision,
    snap.revision,
  );
  await nav(page, "settings");
  await fields(page, {
    ownerRecoveryPin: "123456",
    ownerRecoveryPinConfirm: "123456",
  });
  await click(page, "saveOwnerRecoveryPin()");
  const temporary = "Temporary-test-password-123";
  await fields(page, {
    oldPassword: process.env.OWNER_PASSWORD,
    newPassword: temporary,
    confirmPassword: temporary,
  });
  await click(page, "changeMyPassword()");
  // Restore the test password using the recovery endpoint, and confirm sessions
  // issued before recovery cannot access the shop afterwards.
  assert.equal(
    (
      await api("recover", {
        pin: "000000",
        password: process.env.OWNER_PASSWORD,
      })
    ).status(),
    400,
  );
  assert.equal(
    (
      await api("recover", {
        pin: "123456",
        password: process.env.OWNER_PASSWORD,
      })
    ).status(),
    201,
  );
  assert.equal((await context.request.get(url + "/api/v1/shop")).status(), 401);
  console.log(
    "Additional checks passed: stock prices, custom stickers, stock adjustments, artisan payments, photos, ledger receipts, WhatsApp draft, reports, A4 sticker layout, password/PIN recovery, and API validation.",
  );
}
