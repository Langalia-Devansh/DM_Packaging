import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.TEST_URL || "http://127.0.0.1:3011";
assert.equal(new URL(process.env.DATABASE_URL).pathname, "/dm_packaging_qa");
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url);
  await page.locator("#loginUser").waitFor();
  await page.locator(".login-language select").selectOption("en");
  assert.match(await page.locator("form").innerText(), /Sign in to manage your shop/);
  await page.reload();
  await page.locator("#loginPass").fill(process.env.OWNER_PASSWORD);
  await page.locator(".login-submit").click();
  await page.locator("#app").waitFor();
  await page.setViewportSize({width:360,height:800});
  await page.locator('[data-section="labels"]').click();
  await page.locator("#stockAllPanel:visible").waitFor();
  await page.goBack();
  await page.locator('[data-section="history"]').click();
  assert.ok(await page.locator("#salesHistoryFilter").evaluate(el => document.activeElement === el));
  await page.locator('#nav [data-tab="sections"]').click();
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#sections:visible [data-section="stock"]').click();
  await page.locator('#stock:visible').waitFor();
  await page.goBack();
  await page.locator('#sections:visible [data-section="sale"]').click();
  await page.locator('#sale:visible').waitFor();
  for (const id of ['sCashPaid','sOnlinePaid','sPreviousDue','sTotal','sPaid']) assert.equal(await page.locator('#'+id).inputValue(),'');
  await page.goBack();
  await page.locator('#sections:visible [data-section="home"]').click();
  const summary = page.locator(".daily-sales summary");
  await summary.click();
  const amounts = await page.locator(".daily-sales li").allTextContents();
  const number = text => Number(text.split("₹").pop().replaceAll(",", ""));
  assert.equal(number(await summary.locator("strong").innerText()), amounts.reduce((sum, row) => sum + number(row), 0));
  const missing = new Set();
  for (const lang of ["en", "hi", "gu", "en"]) {
    await page.locator("#languageSelect").selectOption(lang);
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    for (const tab of ["sections", "home", "sale", "stock", "customers", "artisan", "settings", "reports"]) {
      await page.locator(`#nav:visible [data-tab="${tab}"], #sections:visible [data-section="${tab}"]`).click();
      await page.waitForTimeout(30);
      if (lang !== "gu") {
        const texts = await page.locator(`#${tab}`).evaluate(el => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          const found = []; let node;
          while ((node = walker.nextNode())) {
            if (node.parentElement.closest("[translate=no],script,style") || !node.parentElement.getClientRects().length) continue;
            if (/[\u0A80-\u0AFF]/.test(node.textContent)) found.push(node.textContent.trim());
          }
          for (const input of el.querySelectorAll("[placeholder]")) if (/[\u0A80-\u0AFF]/.test(input.placeholder)) found.push(input.placeholder);
          return found;
        });
        texts.forEach(text => missing.add(text));
      }
    }
  }
  for (const width of [760, 390]) {
    await page.setViewportSize({width,height:850});
    const buttons = await page.locator(".report-actions button").evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()));
    assert.equal(buttons.length, 4);
    const columns = width === 390 ? 1 : 2;
    for (const [index, button] of buttons.entries()) {
      assert.equal(button.width, buttons[0].width);
      if (index >= columns) {
        assert.equal(button.x, buttons[index-columns].x);
        assert.ok(button.top > buttons[index-columns].bottom);
      }
    }
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#nav [data-tab="sale"]').click();
  await page.goBack();
  await page.locator("#reports").waitFor();
  await page.goForward();
  await page.locator("#sale").waitFor();
  await mkdir("test-results", {recursive:true});
  await page.screenshot({path:"test-results/ui-desktop.png", fullPage:true});
  await page.setViewportSize({width:390, height:844});
  await page.screenshot({path:"test-results/ui-mobile.png", fullPage:true});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Mobile page must not overflow horizontally");
  await page.reload();
  await page.locator("#app").waitFor();
  assert.equal(await page.locator("#languageSelect").inputValue(), "en");
  page.once("dialog", async dialog => {
    assert.equal(dialog.message(), "Sign out?");
    await dialog.accept();
  });
  await page.locator(".logout-btn").click();
  await page.locator("#loginUser").waitFor();
  assert.equal(await page.locator(".login-language select").inputValue(), "en");
  assert.deepEqual(errors, [], "Browser console errors");
  assert.deepEqual([...missing], [], "Untranslated Gujarati UI text");
  console.log("Language persistence, screen coverage, logout dialog and mobile layout passed.");
} finally { await browser.close(); }
