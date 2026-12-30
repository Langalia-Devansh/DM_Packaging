// Scope unfinished forms to the signed-in user and the current browser tab.
// Only explicitly listed fields are saved. Files, credentials and posted records stay out.
const fields = {
  sale: [
    "sCustomer",
    "sPhone",
    "sCollectedBy",
    "saleCustomerSelect",
    "sSpecialDiscountMode",
    "sSpecialDiscountValue",
    "sPreviousDue",
    "sCashPaid",
    "sOnlinePaid",
    "sOnlineMode",
    ".sale-product",
    ".sale-qty",
    ".sale-rate",
  ],
  purchaseLoss: [
    "lossSupplier",
    "lossSupplierPhone",
    "lossSupplierAddress",
    "lossInvoice",
    "lossDate",
    "lossProduct",
    "lossSize",
    "lossOrdered",
    "lossReceived",
    "lossRate",
    "lossUnit",
  ],
};
const control = (name) =>
  document.querySelector(name.startsWith(".") ? name : "#" + name);

export function createDrafts(user) {
  const key = (tab) => "dmp.draft." + user + "." + tab;
  function save(tab, items) {
    try {
      const values = Object.fromEntries(
        fields[tab].map((name) => [name, control(name).value]),
      );
      const lines =
        tab === "sale"
          ? items.map(({ costTotal, profitTotal, ...line }) => line)
          : items;
      sessionStorage.setItem(
        key(tab),
        JSON.stringify({ values, items: lines }),
      );
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }
  function restore(tab) {
    try {
      const data = JSON.parse(sessionStorage.getItem(key(tab)));
      if (!data || !Array.isArray(data.items) || !data.values) return [];
      for (const name of fields[tab]) {
        if (typeof data.values[name] === "string")
          control(name).value = data.values[name];
      }
      return data.items;
    } catch {
      return [];
    }
  }
  function clear(tab) {
    try {
      sessionStorage.removeItem(key(tab));
    } catch {}
  }
  return { save, restore, clear };
}
