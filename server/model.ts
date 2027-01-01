import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { isDeepStrictEqual as equal } from "node:util";

export type Row = Record<string, any>;
export type Shop = {
  shop: Row;
  stock: Row[];
  sales: Row[];
  customers: Row[];
  artisanJobs: Row[];
  purchaseLosses: Row[];
  employees: Row[];
  nextBarcode: number;
  nextInvoiceNumber?: number;
  stickerCursor?: number;
  accountHeads: string[];
  accountEntries: Row[];
};
export type User = {
  username: string;
  name: string;
  role: "owner" | "employee";
  permission: string;
};
export const emptyShop: Shop = {
  shop: { name: "DM PACKAGING", address: "", phone: "", city: "", extra: "" },
  stock: [],
  sales: [],
  customers: [],
  artisanJobs: [],
  purchaseLosses: [],
  employees: [],
  nextBarcode: 10000001,
  accountHeads: [
    "ચા / નાસ્તો",
    "સ્ટેશનરી",
    "લાઇટ બિલ",
    "દુકાનનું ભાડું",
    "પાણી બિલ",
    "ટ્રાન્સપોર્ટ",
    "મજૂરી",
    "અન્ય ખર્ચ",
    "અન્ય આવક",
  ],
  accountEntries: [],
};
export function validate(input: unknown): Shop {
  if (!input || typeof input !== "object")
    throw new BadRequestException("Invalid shop");
  const data = { ...structuredClone(emptyShop), ...input } as Shop;
  delete (data as Row).owner;
  for (const key of [
    "stock",
    "sales",
    "customers",
    "employees",
    "artisanJobs",
    "purchaseLosses",
    "accountEntries",
  ] as const) {
    if (
      !Array.isArray(data[key]) ||
      !data[key].every((r) => r && typeof r === "object" && !Array.isArray(r))
    )
      throw new BadRequestException("Invalid " + key);
  }
  if (
    !Array.isArray(data.accountHeads) ||
    !data.accountHeads.every((h) => typeof h === "string")
  )
    throw new BadRequestException("Invalid account heads");
  if (
    !data.shop ||
    typeof data.shop.name !== "string" ||
    !Number.isSafeInteger(data.nextBarcode) ||
    data.employees.length > 3
  )
    throw new BadRequestException("Invalid shop settings");
  for (const row of data.stock)
    if (!Number.isFinite(Number(row.qty)) || Number(row.qty) < 0)
      throw new BadRequestException("Invalid stock quantity");
  for (const customer of data.customers)
    if (customer.creditBalance !== undefined && (!Number.isFinite(Number(customer.creditBalance)) || Number(customer.creditBalance)<0))
      throw new BadRequestException("Invalid customer credit");
  if (data.nextInvoiceNumber !== undefined && (!Number.isSafeInteger(data.nextInvoiceNumber) || data.nextInvoiceNumber < 1))
    throw new BadRequestException("Invalid invoice number");
  for (const key of [
    "stock",
    "sales",
    "purchaseLosses",
    "artisanJobs",
    "accountEntries",
  ] as const) {
    const ids = new Set<string>();
    for (const row of data[key]) {
      if (typeof row.id !== "string" || !row.id || ids.has(row.id))
        throw new BadRequestException("Missing or duplicate " + key + " ID");
      ids.add(row.id);
    }
  }
  for (const bill of data.sales) {
    if (
      !Number.isFinite(Number(bill.total)) ||
      Number(bill.total) < 0 ||
      !Number.isFinite(Number(bill.paidAmount || 0)) ||
      Number(bill.paidAmount || 0) < 0 ||
      Number(bill.paidAmount || 0) > Number(bill.total) + 0.01 ||
      (bill.items !== undefined && !Array.isArray(bill.items)) ||
      (bill.payments !== undefined && !Array.isArray(bill.payments))
    )
      throw new BadRequestException("Invalid invoice");
  }
  // IDs and photo URLs are used in print templates and controls.
  function inspect(value: any, key = "") {
    if (
      [
        "qty",
        "issued",
        "returned",
        "output",
        "buyPrice",
        "sellPrice",
        "rate",
        "mrp",
        "total",
        "amount",
        "paidAmount",
        "previousDueAdded",
        "specialDiscountAmount",
      ].includes(key) &&
      (value === null || !Number.isFinite(Number(value)) || Number(value) < 0)
    )
      throw new BadRequestException("Invalid " + key);
    if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) inspect(v, k);
      return;
    }
    if (typeof value !== "string") return;
    if ((key === "id" || key === "stockId") && !/^[\w-]*$/.test(value))
      throw new BadRequestException("Invalid record ID");
    if (
      /^(photo|visitingCard|billPhoto|supplierCardPhoto)$/.test(key) &&
      value &&
      !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(value)
    )
      throw new BadRequestException("Invalid image");
    if (
      [
        "qty",
        "issued",
        "returned",
        "output",
        "barcode",
        "nextBarcode",
        "stockIndex",
      ].includes(key) &&
      /[<>"']/.test(value)
    )
      throw new BadRequestException("Invalid numeric field");
  }
  inspect(data);
  return data;
}
export function visible(data: Shop, user: User): Shop {
  const copy = { ...structuredClone(emptyShop), ...structuredClone(data) };
  if (user.role === "owner") return copy;
  copy.employees = [];
  copy.artisanJobs = [];
  copy.purchaseLosses = [];
  copy.accountEntries = [];
  for (const s of copy.stock) delete s.buyPrice;
  for (const s of copy.sales) {
    delete s.costTotal;
    delete s.profitTotal;
    for (const i of s.items || []) {
      delete i.costTotal;
      delete i.profitTotal;
    }
  }
  return copy;
}
// Employees submit the same snapshot shape as the owner. Compare by stable IDs,
// preserve private costs, and accept only changes allowed for their role.
export function merge(old: Shop, next: Shop, user: User): Shop {
  if (user.role === "owner") return next;
  const before = visible(old, user);
  const deny = (): never => {
    throw new ForbiddenException("Permission denied");
  };
  const stock = ["stock", "both"].includes(user.permission);
  const sales = ["sales", "both"].includes(user.permission);
  for (const key of Object.keys(next) as (keyof Shop)[]) {
    if (equal(before[key], next[key])) continue;
    if (["customers", "stock", "sales", "accountEntries"].includes(key))
      continue;
    if (stock && ["nextBarcode", "stickerCursor"].includes(key)) continue;
    deny();
  }
  const result = structuredClone(old);
  const changes = new Map<string, number>();
  const paymentEntries: Row[] = [];
  const inventory = (item: Row) =>
    old.stock.find((s) => s.id === item.stockId) ||
    old.stock.find(
      (s) =>
        s.name.toLowerCase() === String(item.product).toLowerCase() &&
        String(s.size).toLowerCase() === String(item.size).toLowerCase(),
    );
  const move = (id: string, qty: number) =>
    changes.set(id, (changes.get(id) || 0) + qty);
  for (const bill of old.sales) {
    if (next.sales.some((b) => b.id === bill.id)) continue;
    if (!sales) deny();
    for (const item of bill.items?.length ? bill.items : [bill]) {
      const sku = inventory(item);
      if (!sku || Number(item.qty) <= 0) deny();
      move(sku!.id, Number(item.qty));
    }
  }
  result.sales = next.sales.map((bill) => {
    const previous = old.sales.find((b) => b.id === bill.id);
    const publicPrevious = before.sales.find((b) => b.id === bill.id);
    let updated: Row;
    if (previous && publicPrevious) {
      updated = { ...previous };
      const editable = [
        "customer",
        "phone",
        "address",
        "village",
        "taluka",
        "district",
        "payments",
        "paidAmount",
        "pay",
      ];
      for (const key of new Set([
        ...Object.keys(publicPrevious),
        ...Object.keys(bill),
      ])) {
        if (equal(publicPrevious[key], bill[key])) continue;
        if (!editable.includes(key)) deny();
        updated[key] = bill[key];
      }
    } else {
      if (!sales || !bill.items?.length) deny();
      let cost = 0;
      for (const item of bill.items) {
        const sku = inventory(item);
        if (
          !sku ||
          !Number.isFinite(item.qty) ||
          item.qty <= 0 ||
          item.rate <= 0 ||
          item.rate > Number(sku.sellPrice) ||
          Math.abs(item.total - item.qty * item.rate) > 0.01
        )
          deny();
        move(sku!.id, -item.qty);
        item.costTotal = Number(sku!.buyPrice || 0) * item.qty;
        item.profitTotal = item.total - item.costTotal;
        cost += item.costTotal;
      }
      const subtotal = bill.items.reduce(
        (sum: number, i: Row) => sum + i.total,
        0,
      );
      if (
        Math.abs(
          bill.total -
            (subtotal -
              Number(bill.specialDiscountAmount || 0) +
              Number(bill.previousDueAdded || 0)),
        ) > 0.01
      )
        deny();
      updated = {
        ...bill,
        by: user.username,
        costTotal: cost,
        profitTotal: bill.total - Number(bill.previousDueAdded || 0) - cost,
      };
    }
    const priorPayments = previous?.payments || [],
      payments = bill.payments || [];
    if (!equal(payments.slice(0, priorPayments.length), priorPayments)) deny();
    const added = payments.slice(priorPayments.length);
    const delta = added.reduce(
      (sum: number, p: Row) => sum + Number(p.amount),
      0,
    );
    if (
      Math.abs(
        Number(bill.paidAmount || 0) -
          Number(previous?.paidAmount || 0) -
          delta,
      ) > 0.01
    )
      deny();
    for (const p of added)
      paymentEntries.push({
        billId: bill.id,
        amount: Number(p.amount),
        channel: p.method,
        date: String(p.date).slice(0, 10),
      });
    return updated;
  });
  if (!stock && next.stock.length !== old.stock.length) deny();
  result.stock = next.stock.map((s) => {
    const prev = old.stock.find((p) => p.id === s.id);
    if (!stock) {
      const publicPrev = before.stock.find((p) => p.id === s.id);
      if (
        !publicPrev ||
        !equal(
          {
            ...publicPrev,
            qty: Number(publicPrev.qty) + (changes.get(s.id) || 0),
          },
          s,
        )
      )
        deny();
    }
    return { ...s, buyPrice: prev?.buyPrice || 0 };
  });
  // Hidden account rows never come from the employee browser. Only append
  // receipts that correspond exactly to newly recorded invoice payments.
  const entries = [...next.accountEntries];
  if (entries.length !== paymentEntries.length) deny();
  for (const p of paymentEntries) {
    const i = entries.findIndex(
      (e) =>
        e.type === "income" &&
        e.source === "customer-payment" &&
        e.billId === p.billId &&
        e.channel === p.channel &&
        e.date === p.date &&
        e.amount === p.amount,
    );
    if (i < 0) deny();
    result.accountEntries.push(entries.splice(i, 1)[0]);
  }
  result.customers = next.customers.map((c) => ({
    ...c,
    due: result.sales
      .filter(
        (s) =>
          String(s.customer).toLowerCase() === String(c.name).toLowerCase(),
      )
      .reduce(
        (sum, s) =>
          sum + Math.max(0, Number(s.total) - Number(s.paidAmount || 0)),
        0,
      ),
  }));
  if (stock) {
    result.nextBarcode = next.nextBarcode;
    result.stickerCursor = next.stickerCursor;
  }
  return result;
}
