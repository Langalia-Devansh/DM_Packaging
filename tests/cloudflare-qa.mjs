import assert from "node:assert/strict";
assert.equal(new URL(process.env.DATABASE_URL).pathname, "/dm_packaging_qa");
const headers = {
  "Content-Type": "application/json",
  "X-DM-Request": "1",
  "Cf-Access-Authenticated-User-Email": "sonidevansh784@gmail.com",
};
const base = "http://127.0.0.1:8787/api/v1/";
const login = await fetch(base + "login", {
  method: "POST", headers,
  body: JSON.stringify({ username: "DMPACKAGING", password: process.env.OWNER_PASSWORD }),
});
assert.equal(login.status, 200);
headers.Cookie = login.headers.get("set-cookie").split(";")[0];
const read = async () => {
  const response = await fetch(base + "shop", { headers });
  assert.equal(response.status, 200);
  return response.json();
};
const initial = await read();
async function command(type, payload) {
  const current = await read();
  const response = await fetch(base + "commands", {
    method: "POST", headers, body: JSON.stringify({ revision: current.revision, type, payload }),
  });
  const body = await response.json();
  assert.ok(response.ok, JSON.stringify(body));
  return body;
}
const name = "Cloudflare QA " + Date.now();
await command("stock.add", { name, size: "Small", unit: "Piece", qty: 10, buyPrice: 2, sellPrice: 5 });
const stock = (await read()).data.stock.find(row => row.name === name);
const sale = await command("sales.create", {
  customer: "Cloudflare QA", date: "2026-12-31",
  items: [{ stockId: stock.id, qty: 2, rate: 5 }], cashPaid: 10,
});
assert.equal((await read()).data.stock.find(row => row.id === stock.id).qty, 8);
assert.equal((await read()).data.sales.length, initial.data.sales.length + 1);
await command("sales.cancel", { id: sale.result.id });
assert.equal((await read()).data.stock.find(row => row.id === stock.id).qty, 10);
assert.equal((await read()).data.sales.length, initial.data.sales.length);
console.log("Workers runtime passed login, session persistence, stock addition, billing deduction and cancellation.");
