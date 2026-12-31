import assert from "node:assert/strict";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import api from "../netlify/functions/api.mjs";
import { pool } from "../build/server/app.js";

assert.equal(new URL(process.env.DATABASE_URL).pathname, "/dm_packaging_qa");
const url = "http://127.0.0.1:3011";
const server = spawn(process.execPath, ["build/server/main.js"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "3011" },
  stdio: "ignore",
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (let i = 0; i < 40; i++) {
    if (await fetch(url).then(r => r.ok).catch(() => false)) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  const handler = async event => {
    const response = await api(new Request(url + event.path, { method: event.httpMethod, headers: event.headers, body: event.body }), { ip: "127.0.0.1" });
    return { statusCode: response.status, body: await response.text(), cookie: response.headers.get("set-cookie") };
  };
  const login = await handler({
    path: "/.netlify/functions/api/v1/login", httpMethod: "POST",
    headers: { "content-type": "application/json", "x-dm-request": "1", "x-forwarded-proto": "https" },
    body: JSON.stringify({ username: "DMPACKAGING", password: process.env.OWNER_PASSWORD }),
    requestContext: { identity: { sourceIp: "127.0.0.1" } },
  }, {});
  assert.equal(login.statusCode, 200);
  const cookie = login.cookie.split(";")[0];
  const call = (path, body) => handler({
    path: "/api/v1/" + path, httpMethod: body ? "POST" : "GET",
    headers: { cookie, "content-type": "application/json", "x-dm-request": "1" },
    body: body && JSON.stringify(body), requestContext: { identity: { sourceIp: "127.0.0.1" } },
  }, {});
  const snapshot = JSON.parse((await call("shop")).body);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(url);
  await page.locator("#loginPass").fill(process.env.OWNER_PASSWORD);
  await page.locator(".login-submit").click();
  await page.locator("#app").waitFor();
  await page.locator('[data-section="stock"]').click();
  await page.locator("#stockAllPanel:visible").waitFor();
  const name = "Sync check " + Date.now();
  const command = { revision: snapshot.revision, type: "stock.add",
    payload: { name, size: "Small", unit: "Piece", qty: 8, buyPrice: 2, sellPrice: 5 } };
  const update = await call("commands", command);
  assert.equal(update.statusCode, 201);
  assert.equal((await call("commands", command)).statusCode, 409);
  const checked = await page.waitForResponse(r => r.url().endsWith("/api/v1/revision"), { timeout: 38000 });
  assert.equal((await checked.json()).revision, snapshot.revision + 1);
  await page.locator("#stockList").getByText(name, { exact: false }).first().waitFor({ timeout: 5000 });
  const current = JSON.parse((await call("shop")).body);
  assert.equal(current.data.stock.find(item => item.name === name).qty, 8);
  assert.deepEqual(current.data.sales, snapshot.data.sales);
  console.log("Netlify API login, stock update, stale write rejection and mobile refresh passed.");
} finally {
  await browser.close();
  server.kill();
  await pool.end();
}
