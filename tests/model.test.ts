import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyShop,
  merge,
  validate,
  visible,
  type User,
} from "../server/model.js";

const owner: User = {
  username: "owner",
  name: "Owner",
  role: "owner",
  permission: "both",
};
const clerk: User = {
  username: "clerk",
  name: "Clerk",
  role: "employee",
  permission: "sales",
};
const stockClerk: User = { ...clerk, permission: "stock" };
function fixture() {
  const data = structuredClone(emptyShop);
  data.stock = [
    {
      id: "sku-1",
      name: "Box",
      size: "M",
      qty: 10,
      sellPrice: 100,
      buyPrice: 40,
    },
  ];
  data.accountEntries = [
    { id: "old-entry", type: "expense", head: "Rent", amount: 50 },
  ];
  return data;
}
test("owner-only expenses and costs are omitted from employee responses", () => {
  const result = visible(fixture(), clerk);
  assert.equal(result.stock[0].buyPrice, undefined);
  assert.deepEqual(result.accountEntries, []);
  assert.equal(visible(fixture(), owner).stock[0].buyPrice, 40);
});
test("sales employees cannot adjust stock without an invoice", () => {
  const old = fixture(),
    next = visible(old, clerk);
  next.stock[0].qty--;
  assert.throws(() => merge(old, next, clerk), /Permission denied/);
});
test("stock employees retain server-side purchase costs", () => {
  const old = fixture(),
    next = visible(old, stockClerk);
  next.stock[0].qty += 5;
  next.stock[0].buyPrice = 999;
  const result = merge(old, next, stockClerk);
  assert.equal(result.stock[0].qty, 15);
  assert.equal(result.stock[0].buyPrice, 40);
});
test("employees cannot change shop settings or create accounting entries", () => {
  const old = fixture(),
    next = visible(old, clerk);
  next.shop.name = "Other";
  assert.throws(() => merge(old, next, clerk), /Permission denied/);
  next.shop.name = old.shop.name;
  next.accountEntries = [{ id: "fake", type: "income", amount: 999 }];
  assert.throws(() => merge(old, next, clerk), /Permission denied/);
});
test("a sale validates inventory and derives employee costs", () => {
  const old = fixture(),
    next = visible(old, clerk);
  next.stock[0].qty = 8;
  next.sales = [
    {
      id: "bill-1",
      customer: "Customer",
      items: [
        {
          stockId: "sku-1",
          product: "Box",
          size: "M",
          qty: 2,
          rate: 90,
          total: 180,
        },
      ],
      total: 170,
      specialDiscountAmount: 10,
      paidAmount: 0,
      payments: [],
    },
  ];
  const result = merge(old, next, clerk);
  assert.equal(result.sales[0].costTotal, 80);
  assert.equal(result.sales[0].profitTotal, 90);
  assert.equal(result.sales[0].by, "clerk");
  assert.throws(() => merge(old, next, stockClerk), /Permission denied/);
});
test("duplicate IDs, unsafe images, invalid amounts and quantities are rejected", () => {
  for (const change of [
    (d: any) => d.stock.push({ ...d.stock[0] }),
    (d: any) => (d.stock[0].qty = -1),
    (d: any) => (d.stock[0].qty = null),
    (d: any) =>
      d.customers.push({ name: "Customer", photo: "javascript:example" }),
    (d: any) => d.sales.push({ id: "bill", total: 1, paidAmount: 2 }),
  ]) {
    const data = fixture();
    change(data);
    assert.throws(() => validate(data));
  }
});
test("legacy owner passwords are never kept in the shop snapshot", () => {
  assert.equal(
    (validate({ ...fixture(), owner: { password: "legacy" } }) as any).owner,
    undefined,
  );
});
