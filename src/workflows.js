// Compatibility adapter for the workflows in the father's StickerLandscape ZIP.
// React owns the screen components; this module preserves the existing forms,
// calculations and print templates while all business persistence uses the API.
import { request } from "./api";
import { createNavigation } from "./navigation";
import { createDrafts } from "./drafts";
import { renderView, configureViews, disposeViews } from "./react-views";
import { updateDashboard } from "./dashboard";
import { getLanguage, setLanguage, translate, translateDOM, observeTranslations } from "./i18n";
export const handlers = {};
export function mountShop(initial, notify) {
  const alert = (message) => window.alert(translate(String(message)));
  const confirm = (message) => window.confirm(translate(String(message)));
  const prompt = (message, value) => window.prompt(translate(String(message)), value);
  function makeId() {
    return (
      window.crypto?.randomUUID?.() ||
      "dm-" + Date.now() + "-" + Math.random().toString(36).slice(2)
    );
  }
  const safeKey = (s) => encodeURIComponent(s).replace(/'/g, "%27");
  let db = { ...fresh(), ...initial.data },
    session = initial.user,
    revision = initial.revision;
  let pendingPurchaseAttachments = { billPhoto: "", supplierCardPhoto: "" };
  const drafts = createDrafts(session.username);
  function clearDrafts() {
    drafts.clear("sale");
    drafts.clear("purchaseLoss");
  }
  function saveDraft(event) {
    const tab = event.target.closest(".tab")?.id;
    if (tab === "sale") drafts.save(tab, saleDraftItems);
    if (tab === "purchaseLoss") drafts.save(tab, pendingPurchaseItems);
  }
  function restoreDrafts() {
    if (!document.querySelector('[data-tab="sale"]').classList.contains("hidden")) {
      saleDraftItems = drafts.restore("sale");
      $("billAdjustments").open = Boolean($("sSpecialDiscountValue").value || $("sPreviousDue").value);
      $("collectionDetails").open = Boolean($("sCollectedBy").value);
      const customer = $("saleCustomerSelect").value;
      if (customer && $("sCustomer").value === decodeURIComponent(customer)) {
        const billingPhone = $("sPhone").value;
        selectSaleCustomer(customer);
        if (billingPhone) $("sPhone").value = billingPhone;
      }
      const product = document.querySelector(".sale-product");
      const rate = document.querySelector(".sale-rate");
      const value = rate.value;
      saleRowProductChanged(product);
      if (product.value) rate.value = value;
      renderSaleDraftItems();
      syncSalePayment();
    }

  }
  function fresh() {
    return {
      owner: null,
      employees: [],
      stock: [],
      sales: [],
      customers: [],
      purchaseLosses: [],
      artisanJobs: [],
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
      shop: {
        name: "DM PACKAGING",
        address: "",
        phone: "",
        city: "",
        extra: "",
      },
      nextBarcode: 10000001,
    };
  }

  const $ = (id) => document.getElementById(id);
  function compressPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("કૃપા કરીને ફોટો ફાઇલ પસંદ કરો."));
        return;
      }
      let reader = new FileReader();
      reader.onerror = () => reject(new Error("ફોટો વાંચી શકાયો નથી."));
      reader.onload = () => {
        let img = new Image();
        img.onerror = () => reject(new Error("આ ફોટો ખોલી શકાયો નથી."));
        img.onload = () => {
          let scale = Math.min(1, 1200 / Math.max(img.width, img.height)),
            canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas
            .getContext("2d")
            .drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  async function attachPurchasePhoto(type, input) {
    let file = input.files && input.files[0];
    if (!file) return;
    try {
      pendingPurchaseAttachments[type] = await compressPhoto(file);
      let target =
        type === "billPhoto"
          ? "lossBillPhotoPreview"
          : "lossSupplierCardPreview";
      renderView($(target), 
        '✓ ફોટો તૈયાર છે · <button type="button" class="secondary" onclick="openPendingPurchasePhoto(\'' +
        type +
        "')\">ફોટો જુઓ</button>");
    } catch (e) {
      alert(e.message || "ફોટો સેવ કરવામાં મુશ્કેલી આવી.");
      input.value = "";
    }
  }
  function openPendingPurchasePhoto(type) {
    let data = pendingPurchaseAttachments[type];
    if (data) {
      let w = window.open();
      if (w)
        w.document.write(
          `<img src="${data}" style="max-width:100%;height:auto">`,
        );
      else alert("બ્રાઉઝરમાં નવી વિન્ડો ખોલવાની પરવાનગી આપો.");
    }
  }
  async function setCustomerPhoto(encodedName, type, input) {
    let file = input.files && input.files[0];
    if (!file) return;
    let name = decodeURIComponent(encodedName),
      c = db.customers.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!c) {
      alert("ગ્રાહકનું ખાતું મળ્યું નથી.");
      return;
    }
    try {
      await command("customers.photo", {name, field:type, photo:await compressPhoto(file)});
      renderCustomers();
      alert(
        type === "photo"
          ? "ગ્રાહકનો ફોટો સેવ થયો."
          : "વિઝિટિંગ કાર્ડનો ફોટો સેવ થયો.",
      );
    } catch (e) {
      alert(e.message || "ફોટો સેવ કરવામાં મુશ્કેલી આવી.");
    }
  }
  function openSavedPhoto(encodedName, type) {
    let c = db.customers.find(
      (x) =>
        x.name.toLowerCase() === decodeURIComponent(encodedName).toLowerCase(),
    );
    if (!c || !c[type]) return;
    let w = window.open();
    if (w) {
      w.document.write(
        `<meta name="viewport" content="width=device-width,initial-scale=1"><img src="${c[type]}" style="max-width:100%;height:auto">`,
      );
      w.document.close();
    } else alert("બ્રાઉઝરમાં નવી વિન્ડો ખોલવાની પરવાનગી આપો.");
  }
  const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
  function esc(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }

  function openApp() {
    $("app").classList.remove("hidden");
    $("shopName").value = db.shop.name || "DM PACKAGING";
    $("shopAddress").value = db.shop.address || "";
    $("shopPhone").value = db.shop.phone || "";
    $("shopCity").value = db.shop.city || "";
    $("shopExtra").value = db.shop.extra || "";
    $("who").textContent =
      (session.name === "Owner" ? "" : session.name + " · ") + (session.role === "owner" ? "માલિક" : "કર્મચારી");
    $("shopBrand").textContent = db.shop.name || "DM PACKAGING";
    refreshJobStockOptions();
    document
      .querySelectorAll(".ownerOnly")
      .forEach((x) => x.classList.toggle("hidden", session.role !== "owner"));
    document
      .querySelector('[data-tab="stock"]')
      .classList.toggle(
        "hidden",
        session.role !== "owner" &&
          !["stock", "both"].includes(session.permission),
      );
    document
      .querySelector('[data-tab="sale"]')
      .classList.toggle(
        "hidden",
        session.role !== "owner" &&
          !["sales", "both"].includes(session.permission),
      );
    for (const choice of document.querySelectorAll("#sections [data-section]")) {
      const nav = document.querySelector('#nav [data-tab="' + choice.dataset.target + '"]');
      choice.classList.toggle("hidden", nav.classList.contains("hidden"));
    }
    for (const tab of ["sale", "stock"]) {
      const hidden = document.querySelector(`#nav [data-tab="${tab}"]`).classList.contains("hidden");
      document.querySelectorAll(`#home [data-action^="showTab('${tab}')"]`).forEach(button => {
        button.classList.toggle("hidden", hidden);
      });
    }
    render();
  }
  async function logout() {
    if (confirm("લૉગ આઉટ કરવું છે?")) {
      await request("logout", {});
      clearDrafts();
      history.replaceState(null, "", location.pathname);
      location.reload();
    }
  }
  function ensureSaleEntryRow() {
    let host = $("saleEntry");
    if (!host) return;
    let row = host.querySelector("#saleCurrentRow");
    if (!row) {
      addSaleItemRow();
      row = host.querySelector("#saleCurrentRow");
    }
    if (!row) {
      renderView(host, 
        '<div class="lookup sale-row" id="saleCurrentRow"><div class="field"><label>વસ્તુ અને સાઇઝ પસંદ કરો</label><select class="sale-product" onchange="saleRowProductChanged(this)"><option value="">-- વસ્તુ પસંદ કરો --</option>' +
        saleProductOptions() +
        '</select></div><div class="row"><div class="field"><label>જથ્થો</label><input class="sale-qty" type="number" min="1" value="1" oninput="calcSaleTotal()"></div><div class="field"><label>ગ્રાહક દર (₹)</label><input class="sale-rate" type="number" min="0" step="0.01" placeholder="દર" oninput="calcSaleTotal()"></div></div><details class="compact-extra"><summary>MRP અને બચત જુઓ</summary><input class="sale-mrp" type="number" readonly><b class="sale-line-total"></b><div class="sale-saving"></div></details><span class="small sale-available"></span></div>');
      row = host.querySelector("#saleCurrentRow");
    }
    if (row) {
      let sel = row.querySelector(".sale-product");
      if (sel) {
        let current = sel.value;
        renderView(sel, 
          '<option value="">-- વસ્તુ પસંદ કરો --</option>' +
          saleProductOptions(current));
        if (current) sel.value = current;
      }
    }
  }
  let closePreview = null;
  const navigation = createNavigation(session.username, (tab, stock) => {
    $("saleSavedPopupOverlay")?.remove();
    $("saleItemEditOverlay")?.remove();
    closeStockEditModal();
    if (!showTab(tab)) return false;
    if (tab === "stock") showStockPanel(stock);
    return true;
  }, () => closePreview?.());
  function showTab(route, stockPanel) {
    const historyOpen = route === "history";
    const t = historyOpen ? "sale" : route;
    const button = [...document.querySelectorAll("#nav button")].find(b => b.dataset.tab === t);
    if (!button || button.classList.contains("hidden")) return false;
    navigation.navigate(route, stockPanel);
    if (t === "accounts") {
      if (!$("accountDate").value)
        $("accountDate").value = new Date().toISOString().slice(0, 10);
      if (!$("accountMonth").value)
        $("accountMonth").value = new Date().toISOString().slice(0, 7);
    }
    document.querySelectorAll(".tab").forEach((x) => x.classList.add("hidden"));
    $(t).classList.remove("hidden");
    document
      .querySelectorAll("#nav button")
      .forEach((b) => {
        b.classList.toggle("active", b.dataset.tab === t);
        if (b.dataset.tab === t) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
    if (t === "sale") {
      $("newBillPanel").classList.toggle("hidden", historyOpen);
      $("salesHistoryPanel").classList.toggle("hidden", !historyOpen);
      $("newBillTab").setAttribute("aria-pressed", String(!historyOpen));
      $("pastBillsTab").setAttribute("aria-pressed", String(historyOpen));
      if (historyOpen) renderSalesHistory();
    }
    if (t === "stock" && stockPanel) showStockPanel(stockPanel);
    else if (t === "stock") renderStockList();
    if (t === "customers") renderCustomers();
    if (t === "accounts") renderAccounts();
    if (button.closest("#nav").scrollWidth > button.closest("#nav").clientWidth)
      button.scrollIntoView({block:"nearest", inline:"nearest"});
    return true;
  }
  function showStockPanel(which) {
    if (!["update", "add", "all", "alerts"].includes(which)) return;
    navigation.navigate("stock", which);
    const ids = {
      update: "stockUpdatePanel",
      add: "stockAddPanel",
      all: "stockAllPanel",
      alerts: "stockAlertsPanel",
    };
    Object.entries(ids).forEach(([k, id]) =>
      $(id)?.classList.toggle("hidden", k !== which),
    );
    document.querySelectorAll(".stock-subnav button").forEach((b, i) => {
      const key = ["update", "add", "all", "alerts"][i];
      b.classList.toggle("secondary", key !== which);
    });
    if (which === "all") renderStockList();
    if (which === "update" && !matchMedia("(pointer: coarse)").matches) $("barcodeLookup")?.focus({preventScroll:true});
  }
  document
    .querySelectorAll("#nav button")
    .forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  function invoiceNumber(bill) {
    return String(bill.invoiceNo || db.sales.indexOf(bill) + 1).padStart(4, "0");
  }
  function renderSalesHistory() {
    let host = $("salesHistoryList");
    if (!host) return;
    let q = String($("salesHistoryFilter")?.value || "")
      .trim()
      .toLowerCase();
    let rows = [...(db.sales || [])].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );
    if (q)
      rows = rows.filter((x) =>
        [
          x.id,
          invoiceNumber(x),
          x.customer,
          x.phone,
          x.mobile,
          (x.items || [])
            .map((i) => i.product + " " + (i.size || ""))
            .join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    renderView(host, 
      rows
        .map(
          (x) =>
            `<div class="listitem"><div style="flex:1;min-width:0"><b>${esc(x.customer || "રોકડ ગ્રાહક")}</b><div class="small">બિલ: ${esc(invoiceNumber(x))} · ${new Date(x.date).toLocaleDateString("en-IN")}</div><div class="small">${money(x.total)} · ${Number(x.total) > Number(x.paidAmount || 0) ? "બાકી " + money(x.total - (x.paidAmount || 0)) : "પૂર્ણ ચૂકવેલ"}</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="secondary" style="padding:8px 10px" onclick="printBill('${x.id || ""}')">બિલ ફરી પ્રિન્ટ</button><button class="secondary" onclick="shareInvoice('${x.id || ""}')">WhatsApp</button><button class="danger" style="padding:8px 10px" onclick="cancelSaleBill('${x.id || ""}')">બિલ કેન્સલ / ડિલીટ</button></div></div>`,
        )
        .join("") || '<div class="small">શોધ મુજબ કોઈ બિલ મળ્યું નથી.</div>');
  }
  async function cancelSaleBill(id) {
    let index = (db.sales || []).findIndex((s) => String(s.id) === String(id));
    if (index < 0) {
      alert("આ બિલ મળ્યું નથી.");
      return;
    }
    let sale = db.sales[index],
      items =
        Array.isArray(sale.items) && sale.items.length
          ? sale.items
          : [{ product: sale.product, size: sale.size, qty: sale.qty }];
    let restore = [];
    for (let item of items) {
      let st = db.stock.find(
        (x) =>
          (x.name || "").trim().toLowerCase() ===
            (item.product || "").trim().toLowerCase() &&
          (x.size || "").trim().toLowerCase() ===
            (item.size || "").trim().toLowerCase(),
      );
      if (!st) {
        alert(
          `સ્ટોકમાં "${item.product || ""} · ${item.size || ""}" વસ્તુ મળી નથી. સ્ટોકમાં વસ્તુ ફરી ઉમેર્યા પછી જ બિલ કેન્સલ કરી શકશો.`,
        );
        return;
      }
      restore.push({ st, qty: Number(item.qty || 0) });
      if (
        !Number.isFinite(restore[restore.length - 1].qty) ||
        restore[restore.length - 1].qty <= 0
      ) {
        alert("બિલમાં વસ્તુનો જથ્થો યોગ્ય નથી.");
        return;
      }
    }
    let paid = Number(sale.paidAmount || 0);
    let message = `બિલ નંબર ${invoiceNumber(sale)} (${sale.customer || "રોકડ ગ્રાહક"}) કેન્સલ કરવું છે?\n\n${items.map((i) => `${i.product} · ${i.size || ""} : ${i.qty}`).join("\n")}\n\nકુલ ${money(sale.total)}\nમળેલી રકમ ${money(paid)}\n\nબિલ કાયમી ડિલીટ થશે અને ઉપરની બધી વસ્તુઓનો જથ્થો સ્ટોકમાં પાછો ઉમેરાશે.${paid > 0 ? "\n\nનોંધ: મળેલી રકમની પરત ચુકવણી / હિસાબ અલગથી સંભાળવો પડશે." : ""}`;
    if (!confirm(message)) return;
    await command("sales.cancel", {id});
    alert(
      "બિલ કેન્સલ થઈ ગયું છે. બિલ ડિલીટ થયું અને તમામ વસ્તુઓનો જથ્થો સ્ટોકમાં પાછો ઉમેરાયો.",
    );
  }

  function refreshAccountHeads() {
    let type = $("accountType")?.value || "expense",
      sel = $("accountHead");
    if (!sel) return;
    let heads = db.accountHeads || [];
    renderView(sel,  heads
      .map((x) => `<option value="${esc(x)}">${esc(x)}</option>`)
      .join(""));
    if (type === "income") {
      let preferred = heads.find((x) => x === "અન્ય આવક");
      if (preferred) sel.value = preferred;
    } else {
      let preferred = heads.find((x) => x === "ચા / નાસ્તો");
      if (preferred) sel.value = preferred;
    }
  }
  async function saveAccountEntry() {
    let type = $("accountType").value,
      head = $("accountHead").value,
      amount = Number($("accountAmount").value),
      date = $("accountDate").value;
    if (!head || !date || !Number.isFinite(amount) || amount <= 0) {
      alert("ખાતાનું નામ, તારીખ અને યોગ્ય રકમ દાખલ કરો.");
      return;
    }
    await command("accounts.add", {type,head,amount,date,note:$("accountNote").value.trim()});
    $("accountAmount").value = "";
    $("accountNote").value = "";
    renderAccounts();
    alert("આવક / જાવકનો હિસાબ સેવ થયો.");
  }
  async function addAccountHead() {
    let name = $("newAccountHead").value.trim();
    if (!name) {
      alert("ખાતાનું નામ લખો.");
      return;
    }
    if (db.accountHeads.some((x) => x.toLowerCase() === name.toLowerCase())) {
      alert("આ ખાતાનું નામ પહેલેથી છે.");
      return;
    }
    await command("accounts.head", {name});
    $("newAccountHead").value = "";
    refreshAccountHeads();
    alert("ખાતાનું નામ ઉમેરાયું.");
  }
  function renderAccounts() {
    if (!$("accountEntries")) return;
    refreshAccountHeads();
    let month = $("accountMonth")?.value || "",
      entries = (db.accountEntries || [])
        .filter((x) => !month || String(x.date || "").slice(0, 7) === month)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    let income = entries
        .filter((x) => x.type === "income")
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      expense = entries
        .filter((x) => x.type === "expense")
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      cashIn = entries
        .filter((x) => x.type === "income" && x.channel === "Cash")
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      onlineIn = entries
        .filter(
          (x) =>
            x.type === "income" &&
            [
              "UPI",
              "PhonePe",
              "Google Pay",
              "Paytm",
              "Bank Transfer",
              "Other",
            ].includes(x.channel),
        )
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      channels = [
        "UPI",
        "PhonePe",
        "Google Pay",
        "Paytm",
        "Bank Transfer",
        "Other",
      ];
    let channelRows = channels
      .map((c) => {
        let v = entries
          .filter((x) => x.type === "income" && x.channel === c)
          .reduce((a, x) => a + Number(x.amount || 0), 0);
        return v ? `<div class=\"small\">${c}: <b>${money(v)}</b></div>` : "";
      })
      .join("");
    renderView($("accountSummary"), 
      `<div class=\"row\"><div><div class=\"small\">કુલ રોકડ આવક</div><b style=\"color:#16794b\">${money(cashIn)}</b></div><div><div class=\"small\">કુલ ઓનલાઈન આવક</div><b style=\"color:#16794b\">${money(onlineIn)}</b></div><div><div class=\"small\">કુલ આવક / જમા</div><b style=\"color:#16794b\">${money(income)}</b></div><div><div class=\"small\">કુલ જાવક / ખર્ચ</div><b style=\"color:#b42318\">${money(expense)}</b></div><div><div class=\"small\">ચોખ્ખી આવક - ખર્ચ</div><b>${money(income - expense)}</b></div></div><div style=\"margin-top:8px\"><b>ઓનલાઈન માધ્યમ પ્રમાણે</b>${channelRows || '<div class=\"small\">હજુ ઓનલાઈન પેમેન્ટ નોંધાયું નથી.</div>'}</div>`);
    renderView($("accountEntries"), 
      entries
        .map(
          (x) =>
            `<div class="listitem"><div style="flex:1"><b>${esc(x.head)}</b><div class="small">${new Date(x.date + "T00:00:00").toLocaleDateString("en-IN")} · ${x.type === "income" ? "આવક / જમા" : "જાવક / ખર્ચ"}</div>${x.note ? `<div class="small">${esc(x.note)}</div>` : ""}${x.channel ? `<div class="small">માધ્યમ: ${esc(x.channel)}</div>` : ""}</div><b style="color:${x.type === "income" ? "#16794b" : "#b42318"}">${x.type === "income" ? "+" : "−"} ${money(x.amount)}</b><button class="danger" style="padding:7px" onclick="deleteAccountEntry('${x.id}')">ડિલીટ</button></div>`,
        )
        .join("") || '<div class="small">આ સમયગાળામાં કોઈ નોંધ નથી.</div>');
  }
  async function deleteAccountEntry(id) {
    if (!confirm("આ હિસાબની નોંધ ડિલીટ કરવી છે?")) return;
    await command("accounts.remove", {id});
    renderAccounts();
  }
  function printAccountReport() {
    let month = $("accountMonth")?.value || "",
      entries = (db.accountEntries || []).filter(
        (x) => !month || String(x.date || "").slice(0, 7) === month,
      ),
      income = entries
        .filter((x) => x.type === "income")
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      expense = entries
        .filter((x) => x.type === "expense")
        .reduce((a, x) => a + Number(x.amount || 0), 0),
      w = createPrintDocument();
    if (!w) {
      alert("બ્રાઉઝરમાં Pop-up પરવાનગી ચાલુ કરો.");
      return;
    }
    w.document.write(
      `<!doctype html><html lang="gu"><meta charset="utf-8"><title>આવક જાવક રિપોર્ટ</title><style>body{font-family:Arial,sans-serif;padding:20px;color:#18333d}table{width:100%;border-collapse:collapse}td,th{border:1px solid #aaa;padding:8px;text-align:left}.num{text-align:right}</style><h2>DM PACKAGING · આવક–જાવક રિપોર્ટ</h2><p>કુલ આવક: ${money(income)} · કુલ ખર્ચ: ${money(expense)} · તફાવત: ${money(income - expense)}</p><table><tr><th>તારીખ</th><th>ખાતાનું નામ</th><th>વિગત</th><th>પ્રકાર</th><th>રકમ</th></tr>${entries.map((x) => `<tr><td>${new Date(x.date + "T00:00:00").toLocaleDateString("en-IN")}</td><td>${esc(x.head)}</td><td>${esc(x.note || "")}</td><td>${x.type === "income" ? "આવક" : "ખર્ચ"}</td><td class="num">${money(x.amount)}</td></tr>`).join("")}</table><script>window.onload=()=>window.print()<\/script></html>`,
    );
    w.document.close();
  }
  const shopDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
  let dashboardDay;
  function render() {
    if (!session) return;
    refreshSaleCustomerSelect();
    let total = db.sales.reduce((a, s) => a + Number(s.total || 0), 0);
    dashboardDay = shopDay.format(Date.now());
    const todayBills = db.sales.filter(bill => {
      const date = new Date(bill.date);
      return bill.date && Number.isFinite(date.getTime()) && shopDay.format(date) === dashboardDay;
    }).map(bill => ({number: invoiceNumber(bill), total: Number(bill.total || 0)}));
    updateDashboard({records:db.sales, owner:session.role === "owner", todayBills, sales: total, bills: db.sales.length, items: db.stock.length,
      due: db.customers.reduce((sum, customer) => sum + Number(customer.due || 0), 0)});
    renderSalesHistory();
    ensureSaleEntryRow();
    refreshSaleItemOptions();
    renderStockList();
    renderStockAlerts();
    renderCustomers();
    renderPurchaseLosses();
    renderArtisanJobs();
    renderAccounts();
    refreshJobStockOptions();
    let cost = db.sales.reduce((a, x) => a + Number(x.costTotal || 0), 0),
      profit = total - cost,
      discount = db.sales.reduce((a, x) => a + Number(x.discountTotal || 0), 0);
    renderView($("reportSummary"), 
      `<p>કુલ વેચાણ: <b>${money(total)}</b></p><p>કુલ બિલ: <b>${db.sales.length}</b></p><p>ગ્રાહકોને આપેલું કુલ ડિસ્કાઉન્ટ: <b>${money(discount)}</b></p><p>ઉધાર બાકી: <b>${money(db.customers.reduce((a, c) => a + c.due, 0))}</b></p>${session.role === "owner" ? `<hr><p>વેચાયેલા માલની ખરીદ કિંમત: <b>${money(cost)}</b></p><p>અંદાજિત કુલ નફો: <b>${money(profit)}</b></p>` : ""}`);
  }
  let openCustomerLedger = "";
  function toggleCustomerLedger(encoded) {
    let name = decodeURIComponent(encoded);
    openCustomerLedger =
      openCustomerLedger.toLowerCase() === name.toLowerCase() ? "" : name;
    renderCustomers();
  }
  function openCustomerProfileForm(encoded = "") {
    let c = encoded
      ? db.customers.find(
          (x) =>
            x.name.toLowerCase() === decodeURIComponent(encoded).toLowerCase(),
        )
      : null;
    let key = c ? safeKey(c.name) : "";
    renderView($("customerProfilePanel"), 
      `<div class="lookup"><b>${c ? "ગ્રાહકની પ્રોફાઇલ બદલો" : "નવો ગ્રાહક ઉમેરો"}</b><div class="profile-head">${c && c.photo ? `<img class="profile-avatar" src="${c.photo}">` : '<div class="profile-avatar" style="display:grid;place-items:center">👤</div>'}<div class="small">નામ, સંપર્ક, સરનામું અને ફોટો એક જ પ્રોફાઇલમાં સાચવો</div></div><div class="field"><label>ગ્રાહકનું નામ *</label><input id="cpName" value="${esc(c?.name || "")}" placeholder="ગ્રાહકનું નામ"></div><div class="field"><label>મોબાઇલ નંબર</label><input id="cpPhone" inputmode="tel" value="${esc(c?.phone || "")}" placeholder="મોબાઇલ નંબર"></div><div class="field"><label>સરનામું</label><input id="cpAddress" value="${esc(c?.address || "")}" placeholder="શેરી / વિસ્તાર / દુકાન"></div><div class="mini-grid"><div class="field"><label>ગામ</label><input id="cpVillage" value="${esc(c?.village || "")}"></div><div class="field"><label>તાલુકો</label><input id="cpTaluka" value="${esc(c?.taluka || "")}"></div></div><div class="field"><label>જિલ્લો</label><input id="cpDistrict" value="${esc(c?.district || "")}"></div><div class="field"><label>વધારાની નોંધ</label><input id="cpNotes" value="${esc(c?.notes || "")}" placeholder="ખાસ નોંધ / દુકાનની માહિતી"></div><div class="field"><label>ગ્રાહકનો ફોટો</label><input id="cpPhoto" type="file" accept="image/*">${c?.photo ? '<span class="small">હાલનો ફોટો યથાવત રહેશે, નવો પસંદ કરશો તો બદલાશે.</span>' : ""}</div><div class="field"><label>વિઝિટિંગ કાર્ડનો ફોટો</label><input id="cpCard" type="file" accept="image/*"></div><div class="actions"><button onclick="saveCustomerProfile('${key}')">પ્રોફાઇલ સેવ કરો</button><button class="secondary" onclick="$('customerProfilePanel').innerHTML=''">બંધ કરો</button></div></div>`);
    $("customerProfilePanel").scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }
  async function saveCustomerProfile(encoded = "") {
    let old = encoded
        ? db.customers.find(
            (x) =>
              x.name.toLowerCase() ===
              decodeURIComponent(encoded).toLowerCase(),
          )
        : null,
      name = $("cpName").value.trim();
    if (!name) {
      alert("ગ્રાહકનું નામ લખો.");
      return;
    }
    let duplicate = db.customers.find(
      (x) => x.name.toLowerCase() === name.toLowerCase() && x !== old,
    );
    if (duplicate) {
      alert("આ નામનો ગ્રાહક પહેલેથી છે. તેની પ્રોફાઇલ ખોલીને ફેરફાર કરો.");
      return;
    }
    let c = {name, oldName:old?.name, phone:$("cpPhone").value.trim(), address:$("cpAddress").value.trim(), village:$("cpVillage").value.trim(), taluka:$("cpTaluka").value.trim(), district:$("cpDistrict").value.trim(), notes:$("cpNotes").value.trim()};
    try {
      let photo = $("cpPhoto").files[0],
        card = $("cpCard").files[0];
      if (photo) c.photo = await compressPhoto(photo);
      if (card) c.visitingCard = await compressPhoto(card);
      await command("customers.save", c);
      renderView($("customerProfilePanel"), 
        '<div class="notice">✓ ગ્રાહકની પ્રોફાઇલ સેવ થઈ.</div>');
      refreshSaleCustomerSelect();
      renderCustomers();
      if (quickCustomerReturnToSale) {
        quickCustomerReturnToSale = false;
        showTab("sale");
        selectSaleCustomer(safeKey(c.name));
      }
    } catch (e) {
      alert(e.message || "ફોટો સેવ કરવામાં મુશ્કેલી આવી.");
    }
  }
  function renderCustomers() {
    let q = ($("customerFilter")?.value || "").trim().toLowerCase(),
      list = db.customers.filter((c) => customerSearchText(c).includes(q));
    renderView($("customerList"), 
      list
        .map((c) => {
          let bills = db.sales
              .filter(
                (x) =>
                  (x.customer || "").toLowerCase() ===
                  (c.name || "").toLowerCase(),
              )
              .sort((a, b) => new Date(b.date) - new Date(a.date)),
            due = bills.reduce(
              (a, b) =>
                a +
                Math.max(0, Number(b.total || 0) - Number(b.paidAmount || 0)),
              0,
            ),
            paid = bills.reduce((a, b) => a + Number(b.paidAmount || 0), 0),
            isOpen = openCustomerLedger.toLowerCase() === c.name.toLowerCase(),
            key = safeKey(c.name);
          return `<div class="customer-summary"><div style="min-width:0;flex:1;display:flex;align-items:center;gap:9px">${c.photo ? `<img src="${c.photo}" alt="" style="width:42px;height:42px;object-fit:cover;border-radius:50%">` : `<div style="width:42px;height:42px;border-radius:50%;background:var(--secondary);display:grid;place-items:center">👤</div>`}<div><button class="name-link" onclick="toggleCustomerLedger('${key}')">${esc(c.name)}</button><div class="small">${esc(c.phone || "મોબાઇલ નંબર નથી")} · ${bills.length} બિલ</div></div></div><button class="secondary" style="white-space:nowrap;padding:8px 10px" onclick="toggleCustomerLedger('${key}')">${due > 0 ? "બાકી " + money(due) : "જમા / ચૂકવેલ " + money(paid)}　${isOpen ? "▲" : "▼"}</button></div>${
            isOpen
              ? `<div class="ledger"><div class="row"><div><div class="small">કુલ ખરીદી</div><b>${money(bills.reduce((a, b) => a + Number(b.total || 0), 0))}</b></div><div><div class="small">કુલ જમા</div><b style="color:#16794b">${money(paid)}</b></div><div><div class="small">હાલ બાકી</div><b style="color:${due > 0 ? "#b42318" : "#16794b"}">${money(due)}</b></div><div><div class="small">એડવાન્સ ક્રેડિટ</div><b>${money(c.creditBalance || 0)}</b></div></div><div class="small" style="margin-top:8px">${[c.address, c.village, c.taluka, c.district].filter(Boolean).map(esc).join(" · ")}</div>${c.notes ? `<div class="small">નોંધ: ${esc(c.notes)}</div>` : ""}<div class="actions"><button class="secondary" onclick="openCustomerProfileForm('${key}')">પ્રોફાઇલ / વિગતો બદલો</button></div><details class="compact-extra"><summary>📷 ગ્રાહકનો ફોટો / વિઝિટિંગ કાર્ડ ઉમેરો અથવા જુઓ</summary><div class="field"><label>ગ્રાહકનો ફોટો</label><input type="file" accept="image/*" onchange="setCustomerPhoto('${key}','photo',this)"></div>${c.photo ? `<img src="${c.photo}" alt="ગ્રાહકનો ફોટો" style="width:100%;max-width:180px;border-radius:10px" onclick="openSavedPhoto('${key}','photo')"><button class="secondary" onclick="openSavedPhoto('${key}','photo')">ફોટો મોટો જુઓ</button>` : '<div class="small">હજુ ફોટો ઉમેર્યો નથી.</div>'}<div class="field"><label>દુકાન / ગ્રાહકનું વિઝિટિંગ કાર્ડ</label><input type="file" accept="image/*" onchange="setCustomerPhoto('${key}','visitingCard',this)"></div>${c.visitingCard ? `<img src="${c.visitingCard}" alt="વિઝિટિંગ કાર્ડ" style="width:100%;max-width:260px;border-radius:10px" onclick="openSavedPhoto('${key}','visitingCard')"><button class="secondary" onclick="openSavedPhoto('${key}','visitingCard')">કાર્ડ મોટું જુઓ</button>` : '<div class="small">હજુ વિઝિટિંગ કાર્ડ ઉમેર્યું નથી.</div>'}</details><div class="actions"><button class="secondary" onclick="recordCustomerPayment('${key}')">＋ કુલ બાકીમાંથી પેમેન્ટ જમા કરો</button><button class="secondary" onclick="sendDueWhatsApp('${key}')">ખાતાનું PDF / WhatsApp / પ્રિન્ટ</button></div><b style="display:block;margin-top:12px">ખરીદી અને પેમેન્ટનો ઇતિહાસ</b>${
                  bills
                    .map((b) => {
                      let its = b.items || [
                          {
                            product: b.product,
                            size: b.size || "",
                            qty: b.qty,
                            rate: b.rate,
                            total: b.total,
                          },
                        ],
                        billNo = invoiceNumber(b),
                        remaining = Math.max(
                          0,
                          Number(b.total || 0) - Number(b.paidAmount || 0),
                        );
                      return `<div class="ledger-bill"><div class="row"><b>બિલ #${billNo}</b><span class="small">${new Date(b.date).toLocaleDateString("en-IN")}</span></div><div class="small" style="margin:5px 0">${its.map((x) => esc(x.product) + " · " + esc(x.size || "") + " × " + x.qty).join("<br>")}</div><div class="small">કુલ: ${money(b.total)} · જમા: ${money(b.paidAmount || 0)} · બાકી: ${money(remaining)}</div>${(b.payments || []).length ? `<div class="small" style="margin-top:7px"><b>જમા રકમની પહોંચ:</b>${(b.payments || []).map((x, pi) => `<div class="row" style="margin-top:5px;align-items:center"><span>${money(x.amount)} · ${new Date(x.date).toLocaleDateString("en-IN")}</span><span class="actions" style="margin:0;justify-content:flex-end"><button class="secondary" style="padding:6px 8px" onclick="printCreditNote('${b.id}',${pi})">પ્રિન્ટ</button><button class="secondary" style="padding:6px 8px" onclick="whatsAppCreditNote('${b.id}',${pi})">WhatsApp</button></span></div>`).join("")}</div>` : ""}<button class="secondary" style="margin-top:7px;padding:7px 10px" onclick="recordBillPayment('${b.id}')">આ બિલમાં પેમેન્ટ નોંધો</button></div>`;
                    })
                    .join("") || '<div class="small">હજુ કોઈ બિલ નથી.</div>'
                }</div>`
              : ""
          }</div>`;
        })
        .join("") || '<div class="small">આ શોધ પ્રમાણે કોઈ ગ્રાહક મળ્યો નથી.</div>');
  }

  function getSuggestionPool(input) {
    let id = input.id || "",
      all = [];
    const uniq = (a) => [
      ...new Set(
        a
          .filter((x) => x !== undefined && x !== null && String(x).trim())
          .map((x) => String(x).trim()),
      ),
    ];
    if (/customer|sCustomer|cpName/i.test(id))
      all = db.customers.map((x) => x.name);
    else if (/phone|mobile/i.test(id))
      all = [
        ...db.customers.map((x) => x.phone),
        ...db.artisanJobs.map((x) => x.phone),
      ];
    else if (
      /stock|product|barcode|size|lossProduct|jobStock/i.test(id) ||
      input.classList.contains("sale-product")
    )
      all = [...db.stock.flatMap((x) => [x.name, x.size, x.barcode])];
    else if (/supplier/i.test(id))
      all = db.purchaseLosses.map((x) => x.supplier);
    else if (/jobName|artisan/i.test(id))
      all = db.artisanJobs.map((x) => x.name);
    else if (/address|village|taluka|district/i.test(id))
      all = [
        ...db.customers.flatMap((x) => [
          x.address,
          x.village,
          x.taluka,
          x.district,
        ]),
        ...db.artisanJobs.map((x) => x.address),
      ];
    else if (/work/i.test(id)) all = db.artisanJobs.map((x) => x.work);
    else
      all = [
        ...db.customers.map((x) => x.name),
        ...db.stock.flatMap((x) => [x.name, x.size]),
        ...db.purchaseLosses.map((x) => x.supplier),
        ...db.artisanJobs.flatMap((x) => [x.name, x.work]),
      ];
    return uniq(all);
  }
  function hideSuggestions(field) {
    let box = field?.querySelector(".suggest-box");
    if (box?.id === "saleCustomerMatches") box.style.display = "none";
    else box?.remove();
  }
  function showSuggestions(input) {
    let field = input.closest(".field") || input.parentElement;
    if (!field) return;
    hideSuggestions(field);
    let q = input.value.trim().toLocaleLowerCase();
    if (!q) return;
    let matches = getSuggestionPool(input)
      .filter(
        (x) => x.toLocaleLowerCase().includes(q) && x.toLocaleLowerCase() !== q,
      )
      .slice(0, 8);
    if (!matches.length) return;
    let box = document.createElement("div");
    box.className = "suggest-box";
    matches.forEach((value) => {
      let b = document.createElement("button");
      b.type = "button";
      b.className = "suggest-option";
      b.textContent = value;
      b.addEventListener("click", () => {
        input.value = value;
        hideSuggestions(field);
        input.dispatchEvent(new Event("change", { bubbles: true }));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      box.appendChild(b);
    });
    field.appendChild(box);
  }
  document.addEventListener("input", (e) => {
    let t = e.target;
    if (
      t instanceof HTMLInputElement &&
      ["text", "search", "tel"].includes(t.type) &&
      !["loginUser", "loginPass", "sCustomer"].includes(t.id)
    )
      showSuggestions(t);
  });
  document.addEventListener("focusin", (e) => {
    let t = e.target;
    if (
      t instanceof HTMLInputElement &&
      ["text", "search", "tel"].includes(t.type) &&
      t.value.trim() &&
      t.id !== "sCustomer"
    )
      showSuggestions(t);
  });
  document.addEventListener("focusout", (e) => {
    let t = e.target;
    if (t instanceof HTMLInputElement)
      setTimeout(
        () => hideSuggestions(t.closest(".field") || t.parentElement),
        180,
      );
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".field"))
      document.querySelectorAll(".suggest-box").forEach((x) => {
        if (x.id === "saleCustomerMatches") x.style.display = "none";
        else x.remove();
      });
  });
  async function recordBillPayment(id) {
    let b = db.sales.find((x) => x.id === id);
    if (!b) return;
    let due = Math.max(0, Number(b.total) - Number(b.paidAmount || 0));
    if (!due) {
      alert("આ બિલની બધી રકમ મળી ગઈ છે.");
      return;
    }
    let raw = prompt(
      `ગ્રાહકની બાકી ડેબિટ રકમ ${money(due)} છે.\nહવે કેટલી રકમ જમા મળી?`,
      String(due),
    );
    if (raw === null) return;
    let amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) {
      alert("યોગ્ય રકમ દાખલ કરો.");
      return;
    }
    let method = prompt(
      "પેમેન્ટ માધ્યમ પસંદ કરો:\n1 = રોકડ\n2 = UPI\n3 = PhonePe\n4 = Google Pay\n5 = Paytm\n6 = Bank Transfer",
      "1",
    );
    if (method === null) return;
    let methods = {
      1: "Cash",
      2: "UPI",
      3: "PhonePe",
      4: "Google Pay",
      5: "Paytm",
      6: "Bank Transfer",
    };
    if (!methods[method]) {
      alert("યોગ્ય પેમેન્ટ માધ્યમ પસંદ કરો.");
      return;
    }
    const result = await command("payments.bill", {id,amount,method:methods[method]});
    b = db.sales.find(x => x.id === id);
    let idx = result.index;
    alert(
      "ગ્રાહકની જમા (ક્રેડિટ) રકમ નોંધાઈ ગઈ. હવે બાકી ડેબિટ: " +
        money(Math.max(0, b.total - b.paidAmount)),
    );
    if (
      confirm("આ જમા રકમની CREDIT NOTE / પહોંચ WhatsApp અથવા પ્રિન્ટ માટે ખોલવી છે?")
    )
      showCreditReceiptOptions(b.id, idx);
  }
  function getCreditNoteData(billId, paymentIndex) {
    let b = db.sales.find((x) => x.id === billId);
    if (!b) return null;
    let payment = (b.payments || [])[paymentIndex];
    if (!payment) return null;
    let c =
        db.customers.find(
          (x) =>
            (x.name || "").toLowerCase() === (b.customer || "").toLowerCase(),
        ) || {},
      all = db.sales.filter(
        (x) =>
          (x.customer || "").toLowerCase() === (b.customer || "").toLowerCase(),
      ),
      totalDebit = all.reduce((a, x) => a + Number(x.total || 0), 0),
      totalCredit = all.reduce((a, x) => a + Number(x.paidAmount || 0), 0);
    return {
      b,
      payment,
      c,
      totalDebit,
      totalCredit,
      due: Math.max(0, totalDebit - totalCredit),
      receiptNo:
        payment.receiptNo ||
        "CR-" +
          invoiceNumber(b) +
          "-" +
          String(paymentIndex + 1).padStart(2, "0"),
    };
  }
  function showCreditReceiptOptions(billId, paymentIndex) {
    let data = getCreditNoteData(billId, paymentIndex);
    if (!data) return;
    let choice = prompt(
      "જમા રકમની CREDIT NOTE કેવી રીતે આપવી છે?\\n1 = WhatsApp મેસેજ\\n2 = પ્રિન્ટ / PDF\\n3 = બંને",
      "1",
    );
    if (choice === "1") whatsAppCreditNote(billId, paymentIndex);
    else if (choice === "2") printCreditNote(billId, paymentIndex);
    else if (choice === "3") {
      whatsAppCreditNote(billId, paymentIndex);
      printCreditNote(billId, paymentIndex);
    }
  }
  function creditNoteText(data) {
    let { b, payment, c, receiptNo, due } = data,
      dt = new Date(payment.date);
    return `DM PACKAGING\nજમા રકમની પહોંચ\nપહોંચ નં.: ${receiptNo}\nતારીખ: ${dt.toLocaleDateString("en-IN")} ${dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}\nગ્રાહક: ${c.name || b.customer || "-"}\nમોબાઇલ: ${c.phone || b.phone || "-"}\nસંદર્ભ બિલ નં.: ${invoiceNumber(b)}\n\nઆજે જમા થયેલ રકમ (ક્રેડિટ): ${money(payment.amount)}\nચુકવણી બાદ ગ્રાહકના ખાતામાં કુલ બાકી ડેબિટ: ${money(due)}\n\nઆભાર.\n${db.shop.name || "DM PACKAGING"}${db.shop.phone ? " · " + db.shop.phone : ""}`;
  }
  function whatsAppCreditNote(billId, paymentIndex) {
    let data = getCreditNoteData(billId, paymentIndex);
    if (!data) return;
    let phone = String(data.c.phone || data.b.phone || "").replace(/\D/g, "");
    if (phone.length === 10) phone = "91" + phone;
    if (!phone) {
      alert("આ ગ્રાહકનો મોબાઇલ નંબર ઉપલબ્ધ નથી.");
      return;
    }
    window.open(
      "https://wa.me/" + phone + "?text=" + safeKey(creditNoteText(data)),
      "_blank",
    );
  }
  function printCreditNote(billId, paymentIndex) {
    let data = getCreditNoteData(billId, paymentIndex);
    if (!data) return;
    let { b, payment, c, receiptNo, due } = data,
      logo =
        (
          document.querySelector(".top-brand-row .dm-logo") ||
          document.querySelector(".dm-logo")
        )?.src || "",
      w = createPrintDocument();
    if (!w) {
      alert("બ્રાઉઝરમાં Pop-up પરવાનગી ચાલુ કરો, પછી ફરી પ્રયાસ કરો.");
      return;
    }
    let dt = new Date(payment.date),
      billNo = invoiceNumber(b),
      address = [c.address, c.village, c.taluka, c.district]
        .filter(Boolean)
        .map(esc)
        .join(" · ");
    w.document.write(
      `<!doctype html><html lang="gu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DM PACKAGING Credit Note ${esc(receiptNo)}</title><style>@page{size:A5 portrait;margin:7mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,'Noto Sans Gujarati','Noto Sans Devanagari',sans-serif;color:#18232b;font-size:12px;position:relative;-webkit-print-color-adjust:exact;print-color-adjust:exact}.watermark{position:fixed;z-index:0;left:50%;top:52%;width:105mm;height:105mm;object-fit:contain;transform:translate(-50%,-50%);opacity:.055}.sheet{position:relative;z-index:1;border:1px solid #c5a15a;padding:6mm;min-height:135mm;max-height:190mm}.header{display:grid;grid-template-columns:22mm 1fr;gap:5mm;align-items:center;border-bottom:2px solid #c5a15a;padding-bottom:5mm}.logo{width:19mm;height:19mm;object-fit:contain}.shop{text-align:center;font-size:22px;font-weight:900;color:#153b50}.contact{text-align:center;font-size:9px;color:#53616a;margin-top:2mm}.title{text-align:center;color:#a77a24;font-weight:900;font-size:15px;letter-spacing:1px;margin:4mm 0}.meta{display:flex;justify-content:space-between;margin:5mm 0}.customer{border:1px solid #cbd3d8;border-left:3px solid #c5a15a;padding:4mm;margin:5mm 0}.amount{margin:7mm auto 4mm;text-align:center;border:1px solid #c5a15a;background:#fffdf7;padding:6mm 4mm;max-width:125mm}.amount small{display:block;color:#52616a;font-size:11px}.amount b{display:block;font-size:27px;color:#16794b;margin-top:3mm}.balance{text-align:center;margin:5mm 0;color:#a12620;font-weight:800}.note{text-align:center;color:#52616a;margin-top:9mm}.sign{margin:12mm 0 0 auto;width:55mm;border-top:1px solid #34434b;text-align:center;padding-top:2mm;font-size:10px;font-weight:700}.print{display:block;margin:12px auto;padding:9px 18px;background:#153b50;color:#fff;border:0;border-radius:8px}@media print{.print{display:none}}</style></head><body><img class="watermark" src="${logo}" alt=""><main class="sheet"><header class="header"><img class="logo" src="${logo}" alt="DM"><div><div class="shop">${esc(db.shop.name || "DM PACKAGING")}</div><div class="contact">${[db.shop.address, db.shop.city].filter(Boolean).map(esc).join(" · ")}${db.shop.phone ? " · મોબાઇલ: " + esc(db.shop.phone) : ""}</div></div></header><div class="title">જમા રકમની પહોંચ</div><div class="meta"><span><b>પહોંચ નં.:</b> ${esc(receiptNo)}</span><span><b>તારીખ:</b> ${dt.toLocaleDateString("en-IN")} · ${dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div><section class="customer"><b>ગ્રાહક:</b> ${esc(c.name || b.customer || "-")}<br><b>મોબાઇલ:</b> ${esc(c.phone || b.phone || "-")}<br><b>સરનામું:</b> ${address || "-"}<br><b>સંદર્ભ બિલ નં.:</b> ${billNo}</section><section class="amount"><small>અમારી તરફથી રૂ. ${money(payment.amount)} જમા મળેલ છે.</small><b>${money(payment.amount)}</b></section><div class="note">આપનો ખૂબ ખૂબ આભાર.</div><div class="balance">હવે બાકી રહેતી રકમ: ${money(due)}</div><div class="sign">DM PACKAGING તરફથી સહી</div></main><button class="print" onclick="window.focus();window.print()">પ્રિન્ટ કાઢો / PDF સેવ કરો</button><script>window.onload=()=>setTimeout(()=>{window.focus();window.print()},800)<\/script></body></html>`,
    );
    w.document.close();
    try {
      w.focus();
    } catch (e) {}
  }
  async function recordCustomerPayment(encoded) {
    let name = decodeURIComponent(encoded),
      c = db.customers.find(
        (x) => (x.name || "").toLowerCase() === name.toLowerCase(),
      ),
      bills = db.sales
        .filter(
          (s) =>
            (s.customer || "").toLowerCase() === name.toLowerCase() &&
            Number(s.total) > Number(s.paidAmount || 0),
        )
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!c) return;
    let due = bills.reduce(
        (a, b) => a + Math.max(0, Number(b.total) - Number(b.paidAmount || 0)),
        0,
      ),
      raw = prompt(
        `ગ્રાહક ${name}\\nકુલ બાકી રકમ: ${money(due)}\\n\\nઆજે કેટલી રકમ જમા મળી?\\nવધારાની રકમ એડવાન્સ ક્રેડિટ તરીકે રહેશે.`,
        String(due),
      );
    if (raw === null) return;
    let amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0 || amount > due) {
      alert("યોગ્ય રકમ દાખલ કરો.");
      return;
    }
    let method = prompt(
      "પેમેન્ટ માધ્યમ પસંદ કરો:\\n1 = રોકડ\\n2 = UPI\\n3 = PhonePe\\n4 = Google Pay\\n5 = Paytm\\n6 = Bank Transfer",
      "1",
    );
    if (method === null) return;
    let methods = {
      1: "Cash",
      2: "UPI",
      3: "PhonePe",
      4: "Google Pay",
      5: "Paytm",
      6: "Bank Transfer",
    };
    if (!methods[method]) {
      alert("યોગ્ય પેમેન્ટ માધ્યમ પસંદ કરો.");
      return;
    }
    const receipt = await command("payments.customer", {name,amount,method:methods[method]});
    const {receiptNo,date:now,newDue,newCredit,creditAdded,allocations} = receipt;
    alert(
      `ગ્રાહકની જમા રકમ નોંધાઈ ગઈ.\\nજમા: ${money(amount)}\\nહવે કુલ બાકી: ${money(newDue)}\\nએડવાન્સ ક્રેડિટ: ${money(newCredit)}`,
    );
    if (confirm("આ કુલ પેમેન્ટની પહોંચ WhatsApp અથવા PDF/પ્રિન્ટ માટે બનાવવી છે?"))
      showCustomerPaymentReceipt(name, {
        receiptNo,
        date: now,
        amount,
        oldDue: due,
        newDue,
        newCredit, creditAdded,
        allocations,
      });
  }
  function customerPaymentReceiptText(name, data) {
    let c =
      db.customers.find(
        (x) => (x.name || "").toLowerCase() === name.toLowerCase(),
      ) || {};
    return `DM PACKAGING\\nજમા રકમની પહોંચ / PAYMENT RECEIPT\\nપહોંચ નં.: ${data.receiptNo}\\nતારીખ: ${new Date(data.date).toLocaleString("en-IN")}\\nગ્રાહક: ${name}\\nમોબાઇલ: ${c.phone || "-"}\\n\\nઅગાઉની કુલ બાકી: ${money(data.oldDue)}\\nઆજે જમા થયેલ: ${money(data.amount)}\\nહવે બાકી: ${money(data.newDue)}\\nએડવાન્સ ક્રેડિટ: ${money(data.newCredit)}\\n\\nબિલ મુજબ એડજસ્ટમેન્ટ (જૂનામાં જૂનું પહેલાં):\\n${data.allocations.map((x) => "બિલ #" + x.billNo + ": જમા " + money(x.amount) + " · બાકી " + money(x.remaining)).join("\\n")}\\n\\nઆભાર.\\n${db.shop.name || "DM PACKAGING"}${db.shop.phone ? " · " + db.shop.phone : ""}`;
  }
  function showCustomerPaymentReceipt(name, data) {
    let choice = prompt(
      "પેમેન્ટ પહોંચ કેવી રીતે આપવી?\\n1 = WhatsApp મેસેજ\\n2 = પ્રિન્ટ / PDF\\n3 = બંને",
      "1",
    );
    if (choice === "1" || choice === "3") {
      let c =
          db.customers.find(
            (x) => (x.name || "").toLowerCase() === name.toLowerCase(),
          ) || {},
        phone = String(c.phone || "").replace(/\\D/g, "");
      if (phone.length === 10) phone = "91" + phone;
      if (phone)
        window.open(
          "https://wa.me/" +
            phone +
            "?text=" +
            safeKey(customerPaymentReceiptText(name, data)),
          "_blank",
        );
      else alert("ગ્રાહકનો મોબાઇલ નંબર ઉપલબ્ધ નથી. પહોંચ પ્રિન્ટ/PDF કરી શકો છો.");
    }
    if (choice === "2" || choice === "3")
      printCustomerPaymentReceipt(name, data);
  }
  function printCustomerPaymentReceipt(name, data) {
    let c =
        db.customers.find(
          (x) => (x.name || "").toLowerCase() === name.toLowerCase(),
        ) || {},
      w = createPrintDocument();
    if (!w) {
      alert("બ્રાઉઝરમાં Pop-up પરવાનગી ચાલુ કરો.");
      return;
    }
    let lines = data.allocations
      .map(
        (x) =>
          `<tr><td>બિલ #${esc(x.billNo)}</td><td>${money(x.amount)}</td><td>${money(x.remaining)}</td></tr>`,
      )
      .join("");
    w.document.write(
      `<!doctype html><html lang="gu"><meta charset="utf-8"><title>Payment Receipt</title><style>@page{size:A5 portrait;margin:10mm}body{font-family:Arial,'Noto Sans Gujarati',sans-serif;color:#18232b}.sheet{border:1px solid #b68b35;padding:18px}.shop{text-align:center;font-size:24px;font-weight:bold;color:#153b50}.title{text-align:center;font-size:17px;font-weight:bold;margin:18px;color:#9b7022}.line{margin:9px 0}.amount{font-size:22px;font-weight:bold;text-align:center;color:#16794b;margin:20px}table{width:100%;border-collapse:collapse;margin-top:15px}td,th{border:1px solid #ccc;padding:8px;text-align:left}.foot{text-align:right;margin-top:30px}</style><div class="sheet"><div class="shop">${esc(db.shop.name || "DM PACKAGING")}</div><div class="title">જમા રકમની પહોંચ · PAYMENT RECEIPT</div><div class="line">પહોંચ નં.: ${esc(data.receiptNo)}　 તારીખ: ${new Date(data.date).toLocaleDateString("en-IN")}</div><div class="line">ગ્રાહક: <b>${esc(name)}</b>　 મોબાઇલ: ${esc(c.phone || "-")}</div><div class="line">અગાઉની કુલ બાકી: <b>${money(data.oldDue)}</b></div><div class="amount">આજે જમા: ${money(data.amount)}</div><div class="amount">હવે કુલ બાકી: ${money(data.newDue)}</div><div class="amount">એડવાન્સ ક્રેડિટ: ${money(data.newCredit)}</div><b>બિલ મુજબ એડજસ્ટમેન્ટ (જૂનામાં જૂનું પહેલાં)</b><table><tr><th>બિલ</th><th>જમા</th><th>બાકી</th></tr>${lines}</table><div class="foot">ગ્રાહકની સહી __________　 દુકાનની સહી __________</div></div><script>window.onload=()=>setTimeout(()=>window.print(),300)<\\/script></html>`,
    );
    w.document.close();
  }
  async function sendDueWhatsApp(encoded) {
    const name=decodeURIComponent(encoded);
    const customer=db.customers.find(c=>c.name.trim().toLowerCase()===name.trim().toLowerCase());
    if(!customer) return;
    const {customerStatement}=await import("./statement");
    const {prepareDocumentShare}=await import("./share-bill");
    let phone=String(customer.phone||"").replace(/\D/g,"");
    if(phone.length===10) phone="91"+phone;
    if(!/^[1-9]\d{7,14}$/.test(phone)) phone="";
    await prepareDocumentShare(customerStatement(customer,db.sales,db.shop),"DM-Packaging-Statement.pdf",phone);
  }
  async function saveShopDetails() {
    const shop = Object.fromEntries(
      ["name", "address", "phone", "city", "extra"].map((k) => [
        k,
        $("shop" + k[0].toUpperCase() + k.slice(1)).value.trim(),
      ]),
    );
    shop.name ||= "DM PACKAGING";
    await command("settings.save", shop);
    $("shopBrand").textContent = db.shop.name;
    alert("દુકાનની વિગતો સેવ થઈ.");
  }
  async function changeMyPassword() {
    const password = $("newPassword").value;
    if (password !== $("confirmPassword").value)
      return alert("Passwords must match");
    try {
      await request("password", { old: $("oldPassword").value, password });
      for (const id of ["oldPassword", "newPassword", "confirmPassword"])
        $(id).value = "";
      alert("પાસવર્ડ સફળતાપૂર્વક બદલાયો.");
    } catch (e) {
      alert(e.message);
    }
  }
  function togglePasswordVisibility(inputId, button) {
    const field = $(inputId);
    const show = field.type === "password";
    field.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
  }
  async function saveOwnerRecoveryPin() {
    const pin = $("ownerRecoveryPin").value;
    if (pin !== $("ownerRecoveryPinConfirm").value)
      return alert("બંને Recovery PIN સરખા નથી.");
    try {
      await request("recovery-pin", { pin });
      $("ownerRecoveryPin").value = $("ownerRecoveryPinConfirm").value = "";
      alert("Recovery PIN સેવ થયો.");
    } catch (e) {
      alert(e.message);
    }
  }

  function saleProductOptions(selected = "") {
    return (
      db.stock
        .map(
          (st) =>
            `<option value="${esc(st.id)}" ${st.id === selected ? "selected" : ""}>${esc(st.name)} · ${esc(st.size)} · ${st.qty} ${esc(st.unit || "નંગ")}</option>`,
        )
        .join("") || '<option value="">પહેલા સ્ટોકમાં સાઇઝ ઉમેરો</option>'
    );
  }
  function refreshSaleItemOptions() {
    let row = $("saleCurrentRow");
    if (!row) return;
    let sel = row.querySelector(".sale-product");
    if (!sel) return;
    let current = sel.value;
    renderView(sel, 
      '<option value="">-- વસ્તુ પસંદ કરો --</option>' +
      saleProductOptions(current));
    if (current) sel.value = current;
    let st = sel.value !== "" ? db.stock.find(item => item.id === sel.value) : null;
    row.querySelector(".sale-available").textContent = st
      ? `ઉપલબ્ધ: ${st.qty} ${st.unit || "નંગ"}`
      : "";
  }
  let quickCustomerReturnToSale = false;
  function refreshSaleCustomerSelect(selected = "") {
    let select = $("saleCustomerSelect");
    if (!select) return;
    let current = selected || select.value;
    renderView(select, 
      '<option value="">-- ગ્રાહક પસંદ કરો --</option>' +
      db.customers
        .slice()
        .sort((a, b) => (a.name || "").localeCompare(b.name || "", "gu"))
        .map(
          (c) =>
            `<option value="${safeKey(c.name)}">${esc(c.name)}${c.phone ? " · " + esc(c.phone) : ""}</option>`,
        )
        .join(""));
    if (current && db.customers.some((c) => safeKey(c.name) === current))
      select.value = current;
  }
  function customerSearchText(c) {
    return [
      c.name,
      c.phone,
      c.address,
      c.village,
      c.taluka,
      c.district,
      c.notes,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();
  }
  function showCustomerMatches() {
    let input = $("sCustomer"),
      box = $("saleCustomerMatches"),
      q = input.value.trim().toLocaleLowerCase();
    const selected = $("saleCustomerSelect").value;
    if (selected && decodeURIComponent(selected).toLowerCase() !== q) {
      $("saleCustomerSelect").value = "";
      $("saleCustomerSelected").textContent = "";
      for (const id of ["sPhone","sAddress","sVillage","sTaluka","sDistrict"]) $(id).value = "";
    }
    if (!q) {
      box.style.display = "none";
      renderView(box,  "");
      return;
    }
    let matches = db.customers
      .filter((c) => customerSearchText(c).includes(q))
      .slice(0, 10);
    renderView(box, 
      matches
        .map(
          (c) =>
            `<button type="button" class="suggest-option" style="display:block;width:100%;text-align:left" onclick="selectSaleCustomer('${safeKey(c.name)}')"><b>${esc(c.name)}</b><div class="small">${esc([c.phone, c.address, c.village, c.taluka, c.district].filter(Boolean).join(" · ") || "વધુ વિગતો નથી")}</div></button>`,
        )
        .join("") ||
      '<div class="small" style="padding:8px">મેળ ખાતો ગ્રાહક મળ્યો નથી. નવો ગ્રાહક ઉમેરો.</div>');
    box.style.display = "block";
  }
  function selectSaleCustomer(encoded) {
    let c = db.customers.find(
      (x) => x.name.toLowerCase() === decodeURIComponent(encoded).toLowerCase(),
    );
    if (!c) return;
    $("sCustomer").value = c.name;
    $("sPhone").value = c.phone || "";
    $("sAddress").value = c.address || "";
    $("sVillage").value = c.village || "";
    $("sTaluka").value = c.taluka || "";
    $("sDistrict").value = c.district || "";
    $("saleCustomerSelect").value = safeKey(c.name);
    $("saleCustomerMatches").style.display = "none";
    $("saleCustomerSelected").textContent =
      "✓ " +
      [c.phone, c.address, c.village, c.taluka, c.district]
        .filter(Boolean)
        .join(" · ");
    drafts.save("sale", saleDraftItems);
  }
  function clearSaleCustomer() {
    $("sCustomer").value = "";
    $("saleCustomerSelect").value = "";
    ["sPhone", "sAddress", "sVillage", "sTaluka", "sDistrict"].forEach(
      (id) => ($(id).value = ""),
    );
    $("saleCustomerSelected").textContent = "";
    $("saleCustomerMatches").style.display = "none";
    drafts.save("sale", saleDraftItems);
  }
  function openQuickCustomerForm() {
    quickCustomerReturnToSale = true;
    showTab("customers");
    openCustomerProfileForm();
  }
  let saleDraftItems = [];
  function addSaleItemRow(selectedId = "") {
    let host = $("saleEntry");
    if (!host) return;
    renderView(host,  `<div class="lookup sale-row" id="saleCurrentRow"><div class="field"><label>વસ્તુ અને સાઇઝ પસંદ કરો</label><select class="sale-product" onchange="saleRowProductChanged(this)"><option value="">-- વસ્તુ પસંદ કરો --</option>${saleProductOptions(selectedId)}</select></div><div class="row"><div class="field"><label>જથ્થો</label><input class="sale-qty" type="number" min="1" value="1" oninput="calcSaleTotal()"></div><div class="field"><label>ગ્રાહક દર (₹)</label><input class="sale-rate" type="number" min="0" step="0.01" placeholder="દર" oninput="calcSaleTotal()"></div></div><details class="compact-extra" style="margin:5px 0"><summary>MRP અને બચત જુઓ</summary><div class="row"><div class="field"><label>MRP (₹)</label><input class="sale-mrp" type="number" min="0" step="0.01" readonly></div><div class="field"><label>આ વસ્તુની રકમ</label><b class="sale-line-total"></b></div></div><div class="sale-saving"></div></details><span class="small sale-available"></span></div>`);
    let sel = host.querySelector(".sale-product");
    if (selectedId !== "") {
      sel.value = String(selectedId);
      saleRowProductChanged(sel);
    } else {
      rowResetSaleEntry(host);
    }
  }
  function rowResetSaleEntry(host) {
    let row = host.querySelector(".sale-row");
    if (!row) return;
    row.querySelector(".sale-mrp").value = "";
    row.querySelector(".sale-rate").value = "";
    row.querySelector(".sale-line-total").textContent = money(0);
    row.querySelector(".sale-available").textContent = "";
    calcSaleTotal();
  }
  function saleRowProductChanged(sel) {
    let row = sel.closest(".sale-row"),
      st = sel.value !== "" ? db.stock.find(item => item.id === sel.value) : null,
      mrp = st ? Number(st.sellPrice || 0) : 0;
    row.querySelector(".sale-mrp").value = st ? mrp.toFixed(2) : "";
    row.querySelector(".sale-rate").value = st ? mrp.toFixed(2) : "";
    row.querySelector(".sale-available").textContent = st
      ? `ઉપલબ્ધ: ${st.qty} ${st.unit || "નંગ"}`
      : "";
    calcSaleTotal();
  }
  function renderSaleDraftItems() {
    let host = $("saleItems");
    if (!host) return;
    renderView(host, 
      saleDraftItems
        .map(
          (x, i) =>
            `<button type="button" class="record-card" style="display:block;width:100%;text-align:left;background:var(--surface-soft);color:var(--ink);font-weight:500" onclick="editSaleDraftItem(${i})"><b>${i + 1}. ${esc(x.product)} · ${esc(x.size)}</b><div class="small">જથ્થો: ${x.qty} ${esc(x.unit)} · દર: ${money(x.rate)} · રકમ: ${money(x.total)}</div><div class="small" style="color:var(--blue)">સુધારો કરવા અહીં ક્લિક કરો</div></button>`,
        )
        .join("") || '<div class="small">હજુ કોઈ વસ્તુ બિલમાં ઉમેરેલી નથી.</div>');
    calcSaleTotal();
  }
  function commitSaleItem() {
    let row = $("saleCurrentRow");
    if (!row) return;
    let id = row.querySelector(".sale-product").value,
      st = db.stock.find(item => item.id === id),
      qty = Number(row.querySelector(".sale-qty").value),
      mrp = Number(row.querySelector(".sale-mrp").value),
      rate = Number(row.querySelector(".sale-rate").value);
    if (
      !st ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      rate > mrp
    ) {
      alert("વસ્તુ, જથ્થો અને યોગ્ય ગ્રાહક દર દાખલ કરો.");
      return;
    }
    let already = saleDraftItems
      .filter((x) => x.stockId === id)
      .reduce((a, x) => a + x.qty, 0);
    if (qty + already > Number(st.qty || 0)) {
      alert(
        `${st.name} ${st.size}: ઉપલબ્ધ જથ્થો ${st.qty} ${st.unit || "નંગ"} છે.`,
      );
      return;
    }
    saleDraftItems.push({
      stockId: st.id,
      product: st.name,
      size: st.size || "",
      unit: st.unit || "નંગ",
      qty,
      mrp,
      rate,
      discountTotal: Math.max(0, mrp - rate) * qty,
      total: qty * rate,
      costTotal: qty * Number(st.buyPrice || 0),
      profitTotal: qty * (rate - Number(st.buyPrice || 0)),
    });
    renderSaleDraftItems();
    addSaleItemRow();
    drafts.save("sale", saleDraftItems);
  }
  function editSaleDraftItem(i) {
    let x = saleDraftItems[i];
    if (!x) return;
    let overlay = document.createElement("div");
    overlay.id = "saleItemEditOverlay";
    overlay.style =
      "position:fixed;inset:0;background:#0008;z-index:9999;display:grid;place-items:center;padding:18px";
    renderView(overlay,  `<div style="background:white;border-radius:16px;padding:18px;width:min(100%,420px);box-shadow:0 12px 40px #0004"><h3 style="margin:0 0 12px">વસ્તુની વિગતો બદલો</h3><b>${esc(x.product)} · ${esc(x.size)}</b><div class="field"><label>જથ્થો</label><input id="editSaleQty" type="number" min="1" value="${x.qty}"></div><div class="field"><label>ગ્રાહક દર (₹)</label><input id="editSaleRate" type="number" min="0.01" step="0.01" value="${x.rate}"></div><div class="actions"><button type="button" onclick="saveSaleDraftEdit(${i})">સેવ કરો</button><button type="button" class="secondary" onclick="document.getElementById('saleItemEditOverlay').remove()">રદ કરો</button><button type="button" class="danger" onclick="deleteSaleDraftItem(${i})">વસ્તુ દૂર કરો</button></div></div>`);
    document.body.appendChild(overlay);
  }
  function saveSaleDraftEdit(i) {
    let x = saleDraftItems[i],
      qty = Number($("editSaleQty").value),
      rate = Number($("editSaleRate").value),
      st = db.stock.find(item => item.id === x.stockId),
      other = saleDraftItems.reduce(
        (a, z, j) => a + (j !== i && z.stockId === x.stockId ? z.qty : 0),
        0,
      );
    if (
      !Number.isFinite(qty) ||
      qty <= 0 ||
      qty + other > Number(st?.qty || 0) ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      rate > x.mrp
    ) {
      alert("યોગ્ય જથ્થો અને MRP કરતાં વધુ ન હોય એવો દર લખો.");
      return;
    }
    x.qty = qty;
    x.rate = rate;
    x.total = qty * rate;
    x.discountTotal = Math.max(0, x.mrp - rate) * qty;
    x.costTotal = qty * Number(st.buyPrice || 0);
    x.profitTotal = x.total - x.costTotal;
    $("saleItemEditOverlay").remove();
    renderSaleDraftItems();
    drafts.save("sale", saleDraftItems);
  }
  function deleteSaleDraftItem(i) {
    saleDraftItems.splice(i, 1);
    $("saleItemEditOverlay")?.remove();
    renderSaleDraftItems();
    drafts.save("sale", saleDraftItems);
  }
  function removeSaleItemRow(btn) {
    let rows = $("saleItems").querySelectorAll(".sale-row");
    if (rows.length <= 1) {
      alert("ઓછામાં ઓછી એક વસ્તુ રાખવી જરૂરી છે.");
      return;
    }
    btn.closest(".sale-row").remove();
    calcSaleTotal();
  }
  function getSpecialDiscount(subtotal) {
    let mode = $("sSpecialDiscountMode")?.value || "percent",
      value = Math.max(0, Number($("sSpecialDiscountValue")?.value || 0));
    return Math.min(
      subtotal,
      mode === "percent" ? (subtotal * Math.min(100, value)) / 100 : value,
    );
  }
  function syncSalePayment() {
    let cash = Math.max(0, Number($("sCashPaid")?.value || 0)),
      online = Math.max(0, Number($("sOnlinePaid")?.value || 0));
    $("sOnlineMode").closest(".field").classList.toggle("hidden", !online);
    $("sPaid").value = ($("sCashPaid").value || $("sOnlinePaid").value) ? (cash + online).toFixed(2) : "";
    calcSaleTotal();
  }
  function calcSaleTotal() {
    let subtotal = 0,
      mrpTotal = 0,
      itemDiscount = 0;
    let all = [...saleDraftItems];
    let row = $("saleCurrentRow");
    if (row && row.querySelector(".sale-product").value !== "") {
      let q = Math.max(0, Number(row.querySelector(".sale-qty").value)),
        mrp = Math.max(0, Number(row.querySelector(".sale-mrp").value)),
        r = Math.max(0, Number(row.querySelector(".sale-rate").value)),
        line = q * r,
        saving = Math.max(0, (mrp - r) * q);
      row.querySelector(".sale-line-total").textContent = money(line);
      row.querySelector(".sale-saving").textContent =
        "આ વસ્તુમાં ગ્રાહકની બચત: " + money(saving);
      subtotal += line;
      mrpTotal += q * mrp;
      itemDiscount += saving;
    }
    all.forEach((x) => {
      subtotal += x.total;
      mrpTotal += x.qty * x.mrp;
      itemDiscount += x.discountTotal;
    });
    let specialDiscount = getSpecialDiscount(subtotal),
      goodsTotal = Math.max(0, subtotal - specialDiscount),
      previousDue = Math.max(0, Number($("sPreviousDue")?.value || 0)),
      total = goodsTotal + previousDue,
      discountTotal = itemDiscount + specialDiscount;
    const hasFigures = all.length > 0 || Boolean(row?.querySelector(".sale-product")?.value || previousDue || $("sPaid").value);
    for (const id of ["saleSummary", "sSpecialDiscountPreview", "saleDuePreview"])
      $(id)?.classList.toggle("hidden", !hasFigures);
    $("sTotal").value = hasFigures ? total.toFixed(2) : "";
    let preview = $("sSpecialDiscountPreview");
    if (preview)
      preview.textContent = "ખાસ ડિસ્કાઉન્ટ: " + money(specialDiscount);
    let summary = $("saleSummary");
    if ($("saleDuePreview"))
      $("saleDuePreview").textContent =
        "અગાઉની બાકી: " +
        money(previousDue) +
        " · કુલ બાકી રકમ: " +
        money(Math.max(0, total - Number($("sPaid")?.value || 0)));
    if (summary)
      renderView(summary,  `વસ્તુઓની કુલ રકમ: <b>${money(subtotal)}</b> · ખાસ ડિસ્કાઉન્ટ: <b style="color:#16794b">${money(specialDiscount)}</b> · કુલ ડિસ્કાઉન્ટ સહિત MRP બચત: <b style="color:#16794b">${money(discountTotal)}</b> · ચૂકવવાની રકમ: <b>${money(total)}</b>`);
  }
  function collectSaleItems() {
    return saleDraftItems.map((x) => ({ ...x }));
  }
  async function saveSale(printAfter = false) {

    let customer = $("sCustomer").value.trim(),
      phone = $("sPhone").value.trim(),
      address = $("sAddress").value.trim(),
      village = $("sVillage").value.trim(),
      taluka = $("sTaluka").value.trim(),
      district = $("sDistrict").value.trim(),
      items = collectSaleItems();
    if (!customer || !items.length) {
      alert("ગ્રાહકનું નામ અને ઓછામાં ઓછી એક વસ્તુ દાખલ કરો.");
      return;
    }
    let requested = Object.create(null);
    for (let item of items) {
      let st = db.stock.find(stock => stock.id === item.stockId);
      if (!st || item.qty <= 0 || item.rate <= 0 || item.rate > item.mrp) {
        alert(
          "દરેક વસ્તુ માટે યોગ્ય જથ્થો અને દર દાખલ કરો. ગ્રાહકનો દર MRP કરતાં વધુ ન હોવો જોઈએ.",
        );
        return;
      }
      requested[item.stockId] = (requested[item.stockId] || 0) + item.qty;
    }
    for (let [idx, qty] of Object.entries(requested)) {
      let st = db.stock.find(item => item.id === idx);
      if (qty > st.qty) {
        alert(
          `${st.name} ${st.size}: કુલ માંગેલો જથ્થો સ્ટોક કરતાં વધારે છે. ઉપલબ્ધ જથ્થો: ${st.qty}`,
        );
        return;
      }
    }
    let subtotal = items.reduce((a, x) => a + x.total, 0),
      specialDiscountMode = $("sSpecialDiscountMode").value,
      specialDiscountValue = Math.max(
        0,
        Number($("sSpecialDiscountValue").value || 0),
      );
    if (specialDiscountMode === "percent" && specialDiscountValue > 100) {
      alert("ટકાવારી ડિસ્કાઉન્ટ 100%થી વધુ ન હોઈ શકે.");
      return;
    }
    if (specialDiscountMode === "rupees" && specialDiscountValue > subtotal) {
      alert("રૂપિયામાં ડિસ્કાઉન્ટ વસ્તુઓની કુલ રકમ કરતાં વધુ ન હોઈ શકે.");
      return;
    }
    let specialDiscountAmount = getSpecialDiscount(subtotal),
      goodsTotal = Math.max(0, subtotal - specialDiscountAmount),
      previousDue = Math.max(0, Number($("sPreviousDue")?.value || 0)),
      total = goodsTotal + previousDue,
      paidAmount = Number($("sPaid").value || 0);
    if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total) {
      alert("મળેલી રકમ કુલ બિલ કરતાં વધુ અથવા ખોટી ન હોવી જોઈએ.");
      return;
    }
    const sale = await command("sales.create", {
      customer, phone, address, village, taluka, district,
      collectedBy: $("sCollectedBy")?.value.trim() || "",
      items: items.map(({stockId, qty, rate}) => ({stockId, qty, rate})),
      specialDiscountMode, specialDiscountValue, previousDueAdded: previousDue,
      cashPaid: Number($("sCashPaid").value || 0),
      onlinePaid: Number($("sOnlinePaid").value || 0),
      onlineMode: $("sOnlineMode").value,
    });
    total = sale.total;
    $("sCustomer").value = "";
    if ($("sCollectedBy")) $("sCollectedBy").value = "";
    $("sPhone").value = "";
    $("sAddress").value = "";
    $("sVillage").value = "";
    $("sTaluka").value = "";
    $("sDistrict").value = "";
    $("saleCustomerSelect").value = "";
    $("saleCustomerSelected").textContent = "";
    $("sPaid").value = "";
    if ($("sCashPaid")) $("sCashPaid").value = "";
    if ($("sOnlinePaid")) $("sOnlinePaid").value = "";
    if ($("sPreviousDue")) $("sPreviousDue").value = "";
    $("billAdjustments").open = $("collectionDetails").open = false;
    $("sSpecialDiscountMode").value = "percent";
    $("sSpecialDiscountValue").value = "";
    saleDraftItems = [];
    drafts.clear("sale");
    renderView($("saleItems"),  "");
    addSaleItemRow();
    if (printAfter === "ask") {
      showSaleSavedPopup(sale.id, total);
    }
    syncSalePayment();
    window.scrollTo(0, 0);
    if (printAfter === true) {
      printBill(sale.id);
    } else if (printAfter !== "ask") {
      alert(
        "બિલ સફળતાપૂર્વક સેવ થઈ ગયું છે: " +
          money(total) +
          "\nડેશબોર્ડ અથવા વેચાણ વિભાગમાંથી બિલ ફરી પ્રિન્ટ કરી શકશો.",
      );
    }
  }

  function showSaleSavedPopup(saleId, total) {
    document.getElementById("saleSavedPopupOverlay")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "saleSavedPopupOverlay";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.58);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;";
    renderView(overlay,  `<div role="dialog" aria-modal="true" aria-labelledby="saleSavedPopupTitle" style="width:min(420px,100%);background:#fff;color:#172033;border-radius:16px;padding:22px 18px;box-shadow:0 16px 50px rgba(0,0,0,.3);text-align:center;box-sizing:border-box;">
 <div style="font-size:38px;line-height:1.2;margin-bottom:8px">✓</div>
 <div id="saleSavedPopupTitle" style="font-size:20px;font-weight:800;margin-bottom:8px">બિલ સફળતાપૂર્વક સેવ થઈ ગયું છે</div>
 <div style="font-size:17px;margin-bottom:18px">કુલ બિલ: <b>${money(total)}</b></div>
 <div style="font-size:15px;margin-bottom:18px">શું હવે બિલની પ્રિન્ટ કાઢવી છે અથવા PDF સેવ કરવી છે?</div>
 <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
 <button type="button" id="saleSavedPrintBtn" style="flex:1;min-width:135px;border:0;border-radius:9px;padding:13px 12px;background:#1457a6;color:#fff;font-size:16px;font-weight:700">પ્રિન્ટ / PDF</button>
 <button type="button" class="secondary" onclick="shareInvoice('${saleId}')">WhatsApp</button>
 <button type="button" id="saleSavedLaterBtn" style="flex:1;min-width:115px;border:1px solid #cbd5e1;border-radius:9px;padding:13px 12px;background:#f1f5f9;color:#172033;font-size:16px;font-weight:700">પછીથી</button>
 </div></div>`);
    document.body.appendChild(overlay);
    overlay
      .querySelector("#saleSavedLaterBtn")
      .addEventListener("click", () => overlay.remove());
    overlay
      .querySelector("#saleSavedPrintBtn")
      .addEventListener("click", () => {
        overlay.remove();
        printBill(saleId);
      });
  }

  async function shareInvoice(id) {
    const bill = db.sales.find(row => row.id === id);
    if (!bill) return;
    const customer = db.customers.find(c => c.name.trim().toLowerCase() === String(bill.customer).trim().toLowerCase());
    let phone = String(bill.phone || bill.mobile || customer?.phone || "").replace(/[() +.-]/g,"").replace(/^00/,"");
    if (/^\d{10}$/.test(phone)) phone = "91" + phone;
    if (!/^[1-9]\d{7,14}$/.test(phone)) return alert("આ ગ્રાહકનો મોબાઇલ નંબર ઉપલબ્ધ નથી.");
    const { prepareBillShare } = await import("./share-bill");
    await prepareBillShare(bill, db.shop, db.sales.indexOf(bill)+1, phone);
  }
  async function printBill(id) {
    const bill = db.sales.find(row => row.id === id);
    if (!bill) { alert("આ બિલની પ્રિન્ટ વિગતો ઉપલબ્ધ નથી."); return; }
    const origin = history.state;
    const { customerInvoice } = await import("./invoice");
    if (history.state !== origin) return;
    const invoice = customerInvoice(bill, db.shop, db.sales.indexOf(bill)+1);
    const preview = createPrintDocument();
    preview.document.write(invoice.html);
    preview.document.close();
  }
  async function addStock() {
    let name = $("stockCustom").value.trim(),
      size = $("stockSize").value.trim(),
      location = $("stockLocation").value.trim(),
      q = Number($("stockAdd").value),
      unit = $("stockUnit").value,
      buy = Number($("stockBuy").value),
      sell = Number($("stockSell").value);
    if (!name || !size || q < 0 || buy < 0 || sell < 0) {
      alert("વસ્તુ, સાઇઝ અને યોગ્ય ભાવ દાખલ કરો. જથ્થો ન હોય તો 0 રાખી શકો છો.");
      return;
    }
    await command("stock.add", {name,size,location,qty:q,unit,buyPrice:buy,sellPrice:sell});
    $("stockCustom").value = "";
    $("stockSize").value = "";
    $("stockLocation").value = "";
    $("stockAdd").value = "";
    $("stockBuy").value = "";
    $("stockSell").value = "";
    alert(
      q > 0
        ? "સ્ટોક અને ખરીદ/વેચાણ ભાવ સેવ થયા."
        : "સાઇઝ અને ભાવની યાદી સેવ થઈ. હાલ સ્ટોક 0 છે.",
    );
  }
  // Code 39 barcode (numeric/alphanumeric) drawn locally as SVG; scanners commonly support Code 39.
  const C39 = {
    0: "nnnwwnwnn",
    1: "wnnwnnnnw",
    2: "nnwwnnnnw",
    3: "wnwwnnnnn",
    4: "nnnwwnnnw",
    5: "wnnwwnnnn",
    6: "nnwwwnnnn",
    7: "nnnwnnwnw",
    8: "wnnwnnwnn",
    9: "nnwwnnwnn",
    A: "wnnnnwnnw",
    B: "nnwnnwnnw",
    C: "wnwnnwnnn",
    D: "nnnnwwnnw",
    E: "wnnnwwnnn",
    F: "nnwnwwnnn",
    G: "nnnnnwwnw",
    H: "wnnnnwwnn",
    I: "nnwnnwwnn",
    J: "nnnnwwwnn",
    K: "wnnnnnnww",
    L: "nnwnnnnww",
    M: "wnwnnnnwn",
    N: "nnnnwnnww",
    O: "wnnnwnnwn",
    P: "nnwnwnnwn",
    Q: "nnnnnnwww",
    R: "wnnnnnwwn",
    S: "nnwnnnwwn",
    T: "nnnnwnwwn",
    U: "wwnnnnnnw",
    V: "nwwnnnnnw",
    W: "wwwnnnnnn",
    X: "nwnnwnnnw",
    Y: "wwnnwnnnn",
    Z: "nwwnwnnnn",
    "-": "nwnnnnwnw",
    ".": "wwnnnnwnn",
    " ": "nwwnnnwnn",
    $: "nwnwnwnnn",
    "/": "nwnwnnnwn",
    "+": "nwnnnwnwn",
    "%": "nnnwnwnwn",
    "*": "nwnnwnwnn",
  };
  function barcodeSvg(value) {
    let str = "*" + String(value).toUpperCase() + "*",
      x = 0,
      rects = "",
      narrow = 2,
      wide = 5,
      height = 48;
    for (let ch of str) {
      let pat = C39[ch] || C39["0"];
      for (let i = 0; i < pat.length; i++) {
        let w = pat[i] === "w" ? wide : narrow;
        if (i % 2 === 0)
          rects += `<rect x="${x}" y="0" width="${w}" height="${height}"/>`;
        x += w;
      }
      x += narrow;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="-20 0 ${x + 40} ${height}" width="100%" height="48"><g fill="#000">${rects}</g></svg>`;
  }
  // The cursor remembers how many labels were already used, so partial sheets can be reused.
  async function resetStickerSheet() {
    if (confirm("નવી સંપૂર્ણ A4 સ્ટીકર શીટ મૂકી છે? હાલની શીટનું બાકી સ્થાન રીસેટ થશે.")) {
      await command("stickers.position", {position:0});
      alert("નવી A4 શીટ માટે પ્રથમ સ્ટીકરથી પ્રિન્ટ થશે.");
    }
  }
  async function printA4Sticker(id) {
    let s = db.stock.find((x) => x.id === id);
    if (!s) return;
    const priceInput = $("sticker-price-" + id);
    if (!priceInput || !priceInput.reportValidity()) return;
    const stickerPrice = priceInput.value === "" ? Number(s.sellPrice || 0) : priceInput.valueAsNumber;
    // Avery L7159 portrait A4.
    const cellW = 63.5, cellH = 33.9, cols = 3, rows = 8;
    const total = cols * rows;
    let cursor = Math.min(
      total - 1,
      Math.max(0, Number(db.stickerCursor || 0)),
    );
    let defaultStart = cursor + 1;
    let startAsk = prompt(
      `A4 શીટમાં કયા નંબરના ખાના પરથી પ્રિન્ટ શરૂ કરવું?\nઆ સાઇઝમાં એક પેજ પર ${total} સ્ટીકર આવશે.\nહાલનો આગળનો ખાનું નંબર: ${defaultStart}`,
      String(defaultStart),
    );
    if (startAsk === null) return;
    let startNumber = Math.floor(Number(startAsk));
    if (
      !Number.isFinite(startNumber) ||
      startNumber < 1 ||
      startNumber > total
    ) {
      alert(`શરૂઆતનો ખાનું નંબર 1 થી ${total} વચ્ચે લખો.`);
      return;
    }
    let startIndex = startNumber - 1;
    let remaining = total - startIndex;
    let ask = prompt(
      `કેટલા સ્ટીકર પ્રિન્ટ કરવા?\nઆ પેજમાં ${remaining} ખાના બાકી છે.`,
      String(Math.min(5, remaining)),
    );
    if (ask === null) return;
    let qty = Math.floor(Number(ask));
    if (!Number.isFinite(qty) || qty < 1) {
      alert("યોગ્ય સંખ્યા લખો.");
      return;
    }
    if (qty > remaining) {
      alert(`આ સ્થાનથી માત્ર ${remaining} સ્ટીકર બાકી છે. એટલા જ પ્રિન્ટ કરી શકશો.`);
      return;
    }
    const w = createPrintDocument();
    let cells = [];
    for (let i = 0; i < total; i++) {
      if (i < startIndex || i >= startIndex + qty) {
        cells.push('<div class="cell empty"></div>');
        continue;
      }
      cells.push(
        `<div class="cell"><div class="label-content" translate="no">
          <div class="brand"><img src="/logo.webp" alt=""><b>${esc(db.shop.name || "DM PACKAGING")}</b></div>
          <div class="product"><div><div class="name">${esc(s.name)}</div><div class="size">${esc(s.size)}</div></div>
          <strong class="price">${money(stickerPrice)}</strong></div>
          <div class="bars">${barcodeSvg(s.barcode)}</div><div class="code">${esc(s.barcode)}</div>
        </div></div>`,
      );
    }
    w.document.write(`<!doctype html><html><head><title>DM PACKAGING A4 Stickers</title><style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}
.sheet{display:grid;width:210mm;height:296.9mm;grid-template-columns:repeat(${cols},${cellW}mm);grid-template-rows:repeat(${rows},${cellH}mm);gap:0 2.54mm;padding:12.9mm 0 0 7.2mm;background:white;color:black;font:9pt/1.1 Arial,sans-serif}
.cell{display:grid;place-items:center;overflow:hidden}
.label-content{width:63.5mm;height:33.9mm;padding:1.5mm 2.5mm}
.brand,.product{display:flex;align-items:center;gap:1.5mm}
.brand{height:5mm;font-size:8pt;letter-spacing:.2mm;border-bottom:.2mm solid #333}
.brand img{width:4mm;height:4mm;object-fit:contain}
.product{height:10mm;justify-content:space-between}
.product>div{min-width:0}
.name,.size,.brand b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.name{font-weight:bold;font-size:10pt}
.price{font-size:14pt;white-space:nowrap}
.bars svg{display:block;width:100%;height:11mm}
.code{text-align:center;font:9pt/4mm monospace;letter-spacing:.6mm}
@media screen{.sheet{transform-origin:top left}.sheet-scroll{overflow:auto}}
</style></head><body><div class="sheet-scroll"><div class="sheet">${cells.join("")}</div></div></body></html>`);
    w.document.close();

    await command("stickers.position", {position:Math.max(cursor, startIndex + qty)});
    if (db.stickerCursor === total)
      alert(
        `આ A4 શીટના બધા ${total} સ્ટીકર ભરાઈ ગયા. નવી શીટ માટે સ્ટીકર કાઉન્ટર રીસેટ કરો.`,
      );
  }

  function renderStockPicker() {
    const query = $("barcodeLookup").value.trim().toLowerCase();
    const items = db.stock.filter(s => [s.name,s.size,s.barcode].join(" ").toLowerCase().includes(query));
    renderView($("stockPicker"), '<option value="">'+esc(translatedText("વસ્તુ પસંદ કરો"))+'</option>'+items.map(s =>
      '<option value="'+esc(s.id)+'">'+esc(s.name)+' · '+esc(s.size || "")+' · '+esc(s.qty)+' '+esc(s.unit || "")+'</option>'
    ).join(""));
  }
  function lookupBarcode() {
    let query = $("barcodeLookup").value.trim();
    if (!query) {
      renderView($("barcodeResult"), 
        '<p class="small">બારકોડ, વસ્તુનું નામ અથવા સાઇઝ લખો.</p>');
      return;
    }
    let exact = db.stock.find((x) => String(x.barcode) === query);
    let matches = exact
      ? [exact]
      : db.stock.filter((x) =>
          (x.name + " " + (x.size || "") + " " + (x.barcode || ""))
            .toLowerCase()
            .includes(query.toLowerCase()),
        );
    if (!matches.length) {
      renderView($("barcodeResult"), 
        '<p class="small" style="color:#b42318">આ નામ, સાઇઝ અથવા બારકોડ મળ્યો નથી.</p>');
      return;
    }
    if (matches.length === 1) {
      showStockEditForm(matches[0].id);
      return;
    }
    renderView($("barcodeResult"), 
      '<div class="lookup"><b>' +
      matches.length +
      " વસ્તુઓ મળી. યોગ્ય વસ્તુ પસંદ કરો:</b>" +
      matches
        .map(
          (x) =>
            `<button class="secondary" style="display:block;width:100%;text-align:left;margin-top:8px" onclick="showStockEditForm('${x.id}')">${esc(x.name)} · ${esc(x.size)} — સ્ટોક ${x.qty} ${esc(x.unit || "નંગ")} · કોડ ${esc(x.barcode || "")}</button>`,
        )
        .join("") +
      "</div>");
  }
  function showStockEditForm(id, target = "barcodeResult") {
    let s = db.stock.find((x) => x.id === id);
    if (!s) return;
    let oldModal = $("stockEditModal");
    if (oldModal) oldModal.remove();
    let modal = document.createElement("div");
    modal.id = "stockEditModal";
    modal.style.cssText =
      "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;";
    renderView(modal,  `<div class="lookup" style="background:#fff;width:100%;max-width:520px;max-height:88vh;overflow:auto;padding:16px;border-radius:14px;box-shadow:0 8px 35px #0005"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b>વસ્તુની વિગતો બદલો</b><button type="button" class="secondary" onclick="closeStockEditModal()">બંધ કરો ✕</button></div><div class="small">બારકોડ: ${esc(s.barcode)} · હાલનો સ્ટોક: ${s.qty} ${esc(s.unit || "નંગ")}</div><div class="field"><label>વસ્તુનું નામ</label><input id="barcodeEditName" value="${esc(s.name)}"></div><div class="field"><label>સાઇઝ / વિગત</label><input id="barcodeEditSize" value="${esc(s.size || "")}"></div><div class="field"><label>સ્ટોક લોકેશન / ક્યાં રાખ્યો છે</label><input id="barcodeEditLocation" value="${esc(s.location || "")}" placeholder="ઉદાહરણ: Box No. 1, Rack No. 2"></div><div class="field"><label>એકમ</label><select id="barcodeEditUnit">${["નંગ", "પેકેટ", "બંડલ", "રોલ", "કિલો", "ગ્રામ", "ડઝન"].map((u) => `<option value="${u}" ${(s.unit || "નંગ") === u ? "selected" : ""}>${u}</option>`).join("")}</select></div><div class="field"><label>વધારાનો સ્ટોક ઉમેરો</label><input id="barcodeAddQty" type="number" min="0"></div><div class="field"><label>નવી MRP / નિયમિત કિંમત (₹ / એકમ)</label><input id="barcodeNewPrice" type="number" min="0" step="0.01" value="${Number(s.sellPrice || 0)}"></div>${session.role === "owner" ? `<div class="field"><label>નવી ખરીદ કિંમત (₹ / એકમ) · ફક્ત Owner</label><input id="barcodeNewBuyPrice" type="number" min="0" step="0.01" value="${Number(s.buyPrice || 0)}"></div>` : ""}<div class="small">વસ્તુનું નામ, સાઇઝ અથવા એકમ બદલવાથી જૂના બિલમાં લખાયેલી વિગતો બદલાશે નહીં.</div><button onclick="updateByBarcode('${id}')">બધી વિગતો સેવ કરો</button></div>`);
    document.body.appendChild(modal);
  }
  function closeStockEditModal() {
    let m = $("stockEditModal");
    if (m) m.remove();
  }
  async function removeStockQuantity(id) {
    let st = db.stock.find((x) => x.id === id);
    if (!st) return;
    let raw = prompt(
      `${st.name} · ${st.size}\nહાલનો સ્ટોક: ${st.qty} ${st.unit || "નંગ"}\nકેટલો જથ્થો ઘટાડવો છે?`,
      "1",
    );
    if (raw === null) return;
    let qty = Number(raw);
    if (!Number.isFinite(qty) || qty <= 0 || qty > Number(st.qty || 0)) {
      alert("યોગ્ય જથ્થો લખો. ઘટાડવાનો જથ્થો હાલના સ્ટોક કરતાં વધુ ન હોવો જોઈએ.");
      return;
    }
    const removeEmpty = Number(st.qty) === qty && confirm("આ વસ્તુનો સ્ટોક શૂન્ય થયો છે. શું વસ્તુને સ્ટોક યાદીમાંથી પણ સંપૂર્ણ દૂર કરવી છે?");
    await command("stock.remove", {id,qty,removeEmpty});
    renderStockList();
    alert("સ્ટોકનો જથ્થો અપડેટ થયો.");
  }
  function stockSizeSortValue(value) {
    let s = String(value || "")
      .trim()
      .replace(/×/g, "x")
      .replace(/[＊*]/g, "x")
      .replace(/,/g, ".");
    let m = s.match(
      /^\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+(?:\.\d+)?))?\s*$/i,
    );
    return m
      ? [Number(m[1]), Number(m[2]), m[3] === undefined ? 0 : Number(m[3])]
      : null;
  }
  function sortStockSizes(items) {
    let named = [],
      measured = [];
    items.forEach((item, index) => {
      let v = stockSizeSortValue(item.size);
      if (v) measured.push({ item, index, v });
      else named.push({ item, index });
    });
    measured.sort((a, b) => {
      for (let i = 0; i < 3; i++) {
        if (a.v[i] !== b.v[i]) return a.v[i] - b.v[i];
      }
      return a.index - b.index;
    });
    return named.map((x) => x.item).concat(measured.map((x) => x.item));
  }
  let stockFolderFilter = "__all__";
  function selectStockFolder(name) {
    stockFolderFilter = decodeURIComponent(name);
    renderStockList();
  }
  function renderStockList() {
    renderStockPicker();
    let q = ($("stockFilter")?.value || "").trim().toLowerCase(),
      names = [
        ...new Set(
          db.stock.map((s) => (s.name || "અનામ વસ્તુ").trim()).filter(Boolean),
        ),
      ].sort((a, b) => a.localeCompare(b, "gu"));
    let priceCategory = $("stockPriceListCategory");
    if (priceCategory) {
      let previous = priceCategory.value;
      renderView(priceCategory, 
        '<option value="">બધો સ્ટોક</option>' +
        names
          .map((n) => `<option value="${esc(n)}">${esc(n)}</option>`)
          .join(""));
      if (names.includes(previous)) priceCategory.value = previous;
      else if (
        stockFolderFilter !== "__all__" &&
        names.includes(stockFolderFilter)
      )
        priceCategory.value = stockFolderFilter;
    }
    renderStockPriceList();
    renderView($("stockFolders"),  [
      ["__all__", "બધો સ્ટોક", db.stock.length],
      ...names.map((n) => [
        n,
        n,
        db.stock.filter((s) => (s.name || "અનામ વસ્તુ").trim() === n).length,
      ]),
    ]
      .map(
        ([key, label, count]) =>
          `<button type="button" class="${stockFolderFilter === key ? "" : "secondary"}" style="flex:0 0 auto;padding:9px 12px" onclick="selectStockFolder('${safeKey(key)}')">${esc(label)} <span class="tag">${count}</span></button>`,
      )
      .join(""));
    let items = db.stock.filter(
      (s) =>
        (stockFolderFilter === "__all__" ||
          (s.name || "અનામ વસ્તુ").trim() === stockFolderFilter) &&
        (!q ||
          (
            s.name +
            " " +
            (s.size || "") +
            " " +
            (s.barcode || "") +
            " " +
            (s.location || "")
          )
            .toLowerCase()
            .includes(q)),
    );
    items = sortStockSizes(items);
    let totalQty = items.reduce((a, x) => a + Number(x.qty || 0), 0);
    $("stockTotals").textContent =
      `${stockFolderFilter === "__all__" ? "બધો સ્ટોક" : stockFolderFilter} · કુલ ${items.length} પ્રકાર / સાઇઝ · કુલ જથ્થો ${totalQty} એકમ`;
    renderView($("stockList"), 
      items
        .map(
          (s) =>
            `<div class="listitem" style="align-items:center"><div style="flex:1;min-width:0"><b>${esc(s.name)}</b><div class="small">સાઇઝ: ${esc(s.size)} · ${esc(s.unit || "નંગ")}</div><div class="small">MRP / નિયમિત ભાવ: ${money(s.sellPrice || 0)}${session.role === "owner" ? " · ખરીદ: " + money(s.buyPrice || 0) : ""}</div><div class="small">લોકેશન: ${esc(s.location || "લોકેશન ઉમેર્યું નથી")}</div><div class="small barcode">બારકોડ: ${esc(s.barcode || "")}</div><div class="small" style="color:var(--blue);font-weight:700">વિગતો બદલવા નીચેનું બટન દબાવો</div></div><div style="text-align:right;flex:0 0 auto"><b>${s.qty} ${esc(s.unit || "નંગ")}</b><button type="button" class="secondary" style="display:block;margin-top:7px;padding:8px 10px" onclick="showStockEditForm('${s.id}','stockEditPanel')">વિગતો બદલો</button><button type="button" class="danger" style="display:block;margin-top:7px;padding:8px 10px" onclick="removeStockQuantity('${s.id}')">સ્ટોક ઘટાડો / દૂર કરો</button><div class="field sticker-price"><label for="sticker-price-${esc(s.id)}">સ્ટીકર પર છાપવાનો ભાવ (₹)</label><input id="sticker-price-${esc(s.id)}" type="number" min="0" step="0.01" inputmode="decimal" placeholder="${esc(String(s.sellPrice || ""))}"></div><button type="button" class="secondary" style="display:block;margin-top:7px;padding:8px 10px" onclick="printA4Sticker('${s.id}')">A4 સ્ટીકર પ્રિન્ટ</button></div></div>`,
        )
        .join("") || '<div class="small">શોધ પ્રમાણે કોઈ વસ્તુ મળી નથી.</div>');
  }
  function stockPrices(category) {
    return sortStockSizes(db.stock.filter(x => !category || (x.name || "અનામ વસ્તુ").trim() === category));
  }
  function renderStockAlerts() {
    const limit = $("stockAlertLimit");
    if (!limit.validity.valid) { $("stockLow").textContent = ""; }
    const threshold = limit.validity.valid ? limit.valueAsNumber : -1;
    for (const [id,items] of [
      ["stockEmpty",db.stock.filter(s => Number(s.qty) <= 0)],
      ["stockLow",db.stock.filter(s => s.qty > 0 && s.qty <= threshold)]
    ]) {
      renderView($(id), items.map(s => '<div class="listitem"><b translate="no">'+esc(s.name)+' · '+esc(s.size || "")+'</b><span>'+esc(s.qty)+' '+esc(s.unit || "નંગ")+'</span></div>').join("") || '<p>કોઈ વસ્તુ નથી</p>');
    }
  }
  function renderStockPriceList() {
    const items = stockPrices($("stockPriceListCategory").value);
    renderView($("stockPriceRows"), items.map(x =>
      '<div class="row"><span translate="no">' + esc([x.name,x.size].filter(Boolean).join(" · ")) + '</span><b>' + money(x.sellPrice || 0) + '</b></div>'
    ).join("") || '<p>આ વિભાગમાં કોઈ સ્ટોક મળ્યો નથી.</p>');
  }
  function printEmployeePriceList() {
    const selection = $("stockPriceListCategory").value;
    const category = selection || "બધો સ્ટોક";
    const items = stockPrices(selection);
    if (!items.length) {
      alert("આ વિભાગમાં કોઈ સ્ટોક મળ્યો નથી.");
      return;
    }
    let logo =
      (
        document.querySelector(".top-brand-row .dm-logo") ||
        document.querySelector(".dm-logo")
      )?.src || "";
    let rows = items
      .map((x, i) => {
        return `<tr><td>${i + 1}</td><td>${esc(x.name || "-")}</td><td>${esc(x.size || "-")}</td><td>${esc(x.unit || "નંગ")}</td><td class="price">${money(x.sellPrice || 0)}</td><td>${esc(x.location || "લોકેશન નોંધેલ નથી")}</td></tr>`;
      })
      .join("");
    let w = createPrintDocument();
    if (!w) {
      alert("Pop-up પરવાનગી ચાલુ કરો અને ફરી પ્રયાસ કરો.");
      return;
    }
    w.document.write(
      `<!doctype html><html lang="gu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DM PACKAGING - ${esc(category)} ભાવપત્રક</title><style>@page{size:A4 portrait;margin:12mm}body{font-family:Arial,'Noto Sans Gujarati',sans-serif;color:#111}.head{display:grid;grid-template-columns:22mm 1fr;align-items:center;text-align:center;gap:3mm;border-bottom:2px solid #111;padding-bottom:5mm;margin-bottom:6mm}.logo{grid-column:1;grid-row:1 / span 4;width:19mm;height:19mm;object-fit:contain}.head b{grid-column:2;font-size:23px}.head div,.head small{grid-column:2}.head div{font-size:10px}.title{text-align:center;font-size:17px;font-weight:bold;margin:6mm 0 2mm}.date{text-align:right;font-size:10px;margin-bottom:5mm}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #555;padding:7px 5px;text-align:left}th{background:#eee}.price{text-align:right;font-weight:bold;font-size:13px}.print{display:block;margin:18px auto;padding:10px 20px}@media print{.print{display:none}}</style></head><body><div class="head"><img class="logo" src="${logo}" alt="Shop Logo"><b>${esc(db.shop.name || "DM PACKAGING")}</b><div>${esc(db.shop.address || "")} ${esc(db.shop.city || "")} · ${esc(db.shop.phone || "")}</div><small>ભાવપત્રક</small></div><div class="title">${esc(category)} – ભાવપત્રક</div><div class="date">તારીખ: ${new Date().toLocaleDateString("en-IN")}</div><table><thead><tr><th>ક્રમ</th><th>વસ્તુ</th><th>સાઇઝ</th><th>એકમ</th><th>વેચાણ ભાવ (₹)</th><th>લોકેશન</th></tr></thead><tbody>${rows}</tbody></table><button class="print" onclick="window.print()">પ્રિન્ટ કરો / PDF સેવ કરો</button><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`,
    );
    w.document.close();
  }
  async function printReportPDF(kind) {
    let isStock = kind === "stock",
      title = isStock ? "સ્ટોકની સંપૂર્ણ વિગતો" : "વેચાણની સંપૂર્ણ વિગતો",
      body = "",
      logo =
        (
          document.querySelector(".top-brand-row .dm-logo") ||
          document.querySelector(".dm-logo")
        )?.src || "";
    if (isStock) {
      const origin = history.state;
      const stock = (await request("shop")).data.stock;
      if (history.state !== origin) return;
      let rows = stock
        .map(
          (x, i) =>
            `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td>${esc(x.size || "-")}</td><td>${esc(x.unit || "નંગ")}</td><td>${x.qty}</td><td>${money(x.sellPrice)}</td>${session.role === "owner" ? `<td>${money(x.buyPrice)}</td>` : ""}<td>${esc(x.barcode || "")}</td></tr>`,
        )
        .join("");
      body = `<table><thead><tr><th>નં.</th><th>વસ્તુ</th><th>સાઇઝ</th><th>એકમ</th><th>જથ્થો</th><th>વેચાણ ભાવ</th>${session.role === "owner" ? "<th>ખરીદ ભાવ</th>" : ""}<th>બારકોડ</th></tr></thead><tbody>${rows}</tbody></table><h3>કુલ સ્ટોક પ્રકાર: ${stock.length} · કુલ જથ્થો: ${stock.reduce((a, x) => a + Number(x.qty || 0), 0)}</h3>`;
    } else {
      let rows = db.sales
        .slice()
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .map((s, i) => {
          let its = s.items || [
            {
              product: s.product,
              size: s.size || "",
              qty: s.qty,
              rate: s.rate,
              total: s.total,
            },
          ];
          return `<tr><td>${i + 1}</td><td>${new Date(s.date).toLocaleDateString("en-IN")}</td><td>${esc(s.customer)}</td><td>${its.map((x) => esc(x.product) + " " + esc(x.size || "") + " × " + x.qty + " · MRP " + money(x.mrp ?? x.rate) + " · દર " + money(x.rate)).join("<br>")}</td><td>${money(s.discountTotal || 0)}</td><td>${money(s.total)}</td><td>${Number(s.total) > Number(s.paidAmount || 0) ? "બાકી " + money(s.total - (s.paidAmount || 0)) : "પૂર્ણ ચૂકવેલ"}</td></tr>`;
        })
        .join("");
      body = `<table><thead><tr><th>નં.</th><th>તારીખ</th><th>ગ્રાહક</th><th>વસ્તુઓ / જથ્થો / MRP / દર</th><th>ડિસ્કાઉન્ટ</th><th>કુલ</th><th>ચુકવણી</th></tr></thead><tbody>${rows}</tbody></table><h3>કુલ MRP: ${money(db.sales.reduce((a, x) => a + Number(x.mrpTotal || x.total || 0), 0))} · કુલ ડિસ્કાઉન્ટ: ${money(db.sales.reduce((a, x) => a + Number(x.discountTotal || 0), 0))} · કુલ વેચાણ: ${money(db.sales.reduce((a, x) => a + Number(x.total || 0), 0))}</h3>${session.role === "owner" ? `<h3>અંદાજિત કુલ નફો: ${money(db.sales.reduce((a, x) => a + Number(x.total || 0) - Number(x.costTotal || 0), 0))}</h3>` : ""}`;
    }
    let w = createPrintDocument();
    if (!w) {
      alert("Pop-up પરવાનગી ચાલુ કરો અને ફરી પ્રયાસ કરો.");
      return;
    }
    w.document
      .write(`<!doctype html><html lang="gu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DM PACKAGING - ${title}</title><style>@page{size:A4 ${isStock ? "portrait" : "landscape"};margin:${isStock ? "5mm" : "12mm"}}body{font-family:Arial,'Noto Sans Gujarati',sans-serif;color:#111;padding:${isStock ? "0" : "8px"}}.head{text-align:center;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:16px}.head b{font-size:24px}.head:not(.stock-head){display:grid;grid-template-columns:22mm 1fr;align-items:center;text-align:center;gap:3mm;padding-bottom:5mm}.head:not(.stock-head) .print-logo{grid-column:1;grid-row:1 / span 4;width:19mm;height:19mm;margin:0;object-fit:contain}.head:not(.stock-head) b,.head:not(.stock-head)>div,.head:not(.stock-head)>small{grid-column:2}.head:not(.stock-head) b{font-size:22px}.head:not(.stock-head)>div{font-size:9px}.stock-head{display:none}.stock-logo{display:none}.report-meta{text-align:center;margin:0 0 ${isStock ? "2mm" : "5mm"};font-size:${isStock ? "8pt" : "10pt"}}.report-meta b{font-size:${isStock ? "10pt" : "13pt"}}table{width:100%;border-collapse:collapse;font-size:${isStock ? "8px" : "11px"}}th,td{border:1px solid #777;padding:${isStock ? "2px 3px" : "7px"};text-align:left;vertical-align:top}th{background:#eee}h3{text-align:right;margin-top:${isStock ? "5px" : "18px"}}.print{display:block;margin:18px auto;padding:10px 20px}@media print{.print{display:none}}</style></head><body><div class="${isStock ? "head stock-head" : "head"}"><img class="${isStock ? "stock-logo" : "print-logo"}" src="${logo}" alt="DM PACKAGING"><b>${esc(db.shop.name || "DM PACKAGING")}</b>${isStock ? "" : `<div>${esc(db.shop.address || "")} ${esc(db.shop.city || "")} · ${esc(db.shop.phone || "")}</div><div>${title}</div><small>તારીખ: ${new Date().toLocaleDateString("en-IN")}</small>`}</div>${isStock ? `<div class="report-meta"><b>સ્ટોક યાદી · વ્યક્તિગત ઉપયોગ</b><br>તારીખ: ${new Date().toLocaleDateString("en-IN")}</div>` : ""}${body}<button class="print" onclick="window.print()">પ્રિન્ટ કરો / PDF સેવ કરો</button><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
  }
  async function updateByBarcode(id) {
    let s = db.stock.find((x) => x.id === id);
    if (!s) return;
    let name = $("barcodeEditName").value.trim(),
      size = $("barcodeEditSize").value.trim(),
      location = $("barcodeEditLocation").value.trim(),
      unit = $("barcodeEditUnit").value,
      add = Number($("barcodeAddQty").value),
      price = Number($("barcodeNewPrice").value);
    let buyInput = $("barcodeNewBuyPrice"),
      buy = buyInput ? Number(buyInput.value) : Number(s.buyPrice || 0);
    if (
      !name ||
      !size ||
      !Number.isFinite(add) ||
      !Number.isFinite(price) ||
      !Number.isFinite(buy) ||
      add < 0 ||
      price < 0 ||
      buy < 0
    ) {
      alert("વસ્તુનું નામ, સાઇઝ અને યોગ્ય આંકડા દાખલ કરો.");
      return;
    }
    await command("stock.update", {id,name,size,location,unit,add,sellPrice:price,buyPrice:buy});
    closeStockEditModal();
    if ($("barcodeResult")) renderView($("barcodeResult"), "");
    renderStockList();
    alert("✓ " + s.name + " · " + s.size + " ની વિગતો સફળતાપૂર્વક સેવ થઈ.");
  }
  $("sPaid")?.addEventListener("input", calcSaleTotal);
  $("barcodeLookup")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      lookupBarcode();
    }
  });
  async function addEmployee() {
    let name = $("empName").value.trim(),
      username = $("empUser").value.trim(),
      password = $("empPass").value,
      permission = $("empRole").value;
    if (!name || !username || !password) {
      alert("બધી વિગતો ભરો.");
      return;
    }
    if (db.employees.length >= 3) {
      alert("વધુમાં વધુ 3 કર્મચારી એકાઉન્ટ રાખી શકાય.");
      return;
    }
    if (
      username === "DMPACKAGING" ||
      db.employees.some((e) => e.username === username)
    ) {
      alert("આ Username પહેલેથી છે.");
      return;
    }
    await command("employees.add", {name,username,password,permission});
    $("empName").value = $("empUser").value = $("empPass").value = "";
    alert("કર્મચારી ઉમેરાયો.");
  }
  async function resetEmployeePassword(encoded) {
    let u = decodeURIComponent(encoded),
      e = db.employees.find((x) => x.username === u);
    if (!e) return;
    let p = prompt(e.name + " માટે નવો પાસવર્ડ લખો (ઓછામાં ઓછા 4 અક્ષર):");
    if (p === null) return;
    if (p.length < 4) {
      alert("પાસવર્ડ ઓછામાં ઓછા 4 અક્ષરનો હોવો જોઈએ.");
      return;
    }
    await command("employees.password", {username:u,password:p});
    alert("કર્મચારીનો પાસવર્ડ બદલાયો.");
  }
  async function removeEmployee(u) {
    if (confirm("આ કર્મચારી એકાઉન્ટ કાયમ માટે દૂર કરવું છે?")) {
      await command("employees.remove", {username:decodeURIComponent(u)});
      alert("કર્મચારી એકાઉન્ટ દૂર થયું.");
    }
  }
  function exportData() {
    let blob = new Blob([JSON.stringify(db, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dm-packaging-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function importData(input) {
    let file = input.files && input.files[0];
    if (!file) return;
    try {
      let raw = await file.text(),
        data = JSON.parse(raw);
      if (
        !data ||
        typeof data !== "object" ||
        !Array.isArray(data.stock) ||
        !Array.isArray(data.sales) ||
        !Array.isArray(data.customers)
      ) {
        throw new Error("આ DM PACKAGING ની માન્ય JSON બેકઅપ ફાઇલ નથી.");
      }
      if (
        !confirm(
          "આ બેકઅપમાં " +
            data.stock.length +
            " સ્ટોક વસ્તુઓ, " +
            data.sales.length +
            " વેચાણ બિલ અને " +
            data.customers.length +
            " ગ્રાહકો છે. હાલના એપ ડેટાની જગ્યાએ આ બેકઅપનો ડેટા મૂકવો છે? પહેલાં હાલના ડેટાનો બેકઅપ રાખેલો હોવો જોઈએ.",
        )
      ) {
        input.value = "";
        return;
      }
      db = { ...fresh(), ...data };
      delete db.owner;
      db.shop = db.shop || fresh().shop;
      db.employees = db.employees || [];
      db.purchaseLosses = db.purchaseLosses || [];
      db.artisanJobs = db.artisanJobs || [];
      db.stock = db.stock || [];
      db.sales = db.sales || [];
      db.customers = db.customers || [];
      normalizeImport();
      await persist(true);
      clearDrafts();
      alert("✓ બેકઅપ સફળતાપૂર્વક Restore થયો. એપ ફરી ખૂલશે.");
      location.reload();
    } catch (e) {
      alert(e.message || "બેકઅપ Restore કરવામાં મુશ્કેલી આવી.");
    } finally {
      input.value = "";
    }
  }

  function refreshJobStockOptions() {
    for(const prefix of ["packing","job"]) {
      const list=$(prefix+"Options");
      if(list) list.replaceChildren(...db.stock.map(stock=>new Option(stock.name+" · "+stock.size+" · "+stock.qty+" "+(stock.unit||""),stock.name+" · "+stock.size)));
    }
    for (const [selectId, searchId, placeholder] of [
      ["jobStock", "jobStockSearch", "સ્ટોક પસંદ કરો (વૈકલ્પિક)"],
      ["packingStock", "packingStockSearch", "બંચ પસંદ કરો"],
    ]) {
      const select = $(selectId);
      if (!select) continue;
      const selected = select.value;
      const query = "";
      const matches = db.stock.filter(stock =>
        (stock.name+" "+stock.size+" "+(stock.barcode||"")).toLocaleLowerCase().includes(query) || stock.id === selected
      );
      select.replaceChildren(
        new Option(matches.length ? placeholder : "કોઈ વસ્તુ મળી નથી", ""),
        ...matches.map(stock => new Option(
          stock.name+" · "+stock.size+" · ઉપલબ્ધ "+stock.qty+" "+(stock.unit||"નંગ"),
          stock.id
        ))
      );
      select.value = matches.some(stock => stock.id === selected) ? selected : "";
    }
  }
  function chooseArtisanStock(prefix) {
    const input=$(prefix+"StockSearch");
    const stock=db.stock.find(s=>s.name+" · "+s.size===input.value);
    $(prefix+"Stock").value=stock?.id||"";
  }
  function updateLossPreview() {
    let o = Math.max(0, Number($("lossOrdered")?.value || 0)),
      r = Math.max(0, Number($("lossReceived")?.value || 0)),
      rate = Math.max(0, Number($("lossRate")?.value || 0)),
      short = Math.max(0, o - r);
    if ($("lossPreview"))
      $("lossPreview").textContent =
        `ઓછો જથ્થો: ${short} · અંદાજિત ખોટ: ${money(short * rate)}${r > o ? " · નોંધ: મળેલો જથ્થો મંગાવેલા કરતાં વધુ છે." : ""}`;
  }
  let pendingPurchaseItems = [];
  function addPurchaseBillItem() {
    let product = $("lossProduct").value.trim(),
      size = $("lossSize").value.trim(),
      ordered = Number($("lossOrdered").value),
      received = Number($("lossReceived").value),
      rate = Number($("lossRate").value),
      unit = $("lossUnit").value;
    if (
      !product ||
      !size ||
      !Number.isFinite(ordered) ||
      !Number.isFinite(received) ||
      !Number.isFinite(rate) ||
      ordered <= 0 ||
      received < 0 ||
      received > ordered ||
      rate < 0
    ) {
      alert("વસ્તુ, સાઇઝ અને યોગ્ય જથ્થો / ખરીદ ભાવ દાખલ કરો.");
      return;
    }
    pendingPurchaseItems.push({ product, size, ordered, received, rate, unit });
    renderPendingPurchaseItems();
    [
      "lossProduct",
      "lossSize",
      "lossOrdered",
      "lossReceived",
      "lossRate",
    ].forEach((id) => ($(id).value = ""));
    $("lossUnit").value = "નંગ";
    updateLossPreview();
    drafts.save("purchaseLoss", pendingPurchaseItems);
  }
  function renderPendingPurchaseItems() {
    let el = $("pendingPurchaseItems");
    if (!el) return;
    renderView(el,  pendingPurchaseItems.length
      ? "<b>આ બિલમાં ઉમેરેલી વસ્તુઓ</b>" +
        pendingPurchaseItems
          .map(
            (x, i) =>
              `<div class="listitem"><button type="button" class="name-link" style="background:transparent;color:var(--navy);padding:0;text-align:left" onclick="showPendingPurchaseItem(${i})">${esc(x.product)} · ${esc(x.size)}</button><span class="small">મળેલ ${x.received} · ${money(x.rate)}</span><button type="button" class="danger" onclick="removePendingPurchaseItem(${i})">દૂર</button></div>`,
          )
          .join("")
      : '<span class="small">હજુ આ બિલમાં કોઈ વસ્તુ ઉમેરેલી નથી.</span>');
  }
  function showPendingPurchaseItem(i) {
    let x = pendingPurchaseItems[i];
    if (!x) return;
    alert(
      `વસ્તુ: ${x.product}\nસાઇઝ: ${x.size}\nમંગાવેલો જથ્થો: ${x.ordered} ${x.unit}\nમળેલો જથ્થો: ${x.received} ${x.unit}\nઓછો જથ્થો: ${x.ordered - x.received} ${x.unit}\nખરીદ ભાવ: ${money(x.rate)} પ્રતિ ${x.unit}\nખરીદી કુલ: ${money(x.ordered * x.rate)}\nખોટની કિંમત: ${money((x.ordered - x.received) * x.rate)}`,
    );
  }
  function removePendingPurchaseItem(i) {
    pendingPurchaseItems.splice(i, 1);
    renderPendingPurchaseItems();
    drafts.save("purchaseLoss", pendingPurchaseItems);
  }
  async function savePurchaseLoss() {
    let supplier = $("lossSupplier").value.trim(),
      supplierPhone = $("lossSupplierPhone").value.trim(),
      supplierAddress = $("lossSupplierAddress").value.trim(),
      invoice = $("lossInvoice").value.trim(),
      date = $("lossDate").value || new Date().toISOString().slice(0, 10);
    if (!supplier || !pendingPurchaseItems.length) {
      alert("વેપારીનું નામ લખો અને આ બિલમાં ઓછામાં ઓછી એક વસ્તુ ઉમેરો.");
      return;
    }
    const count = pendingPurchaseItems.length;
    const totalReceived = pendingPurchaseItems.reduce((sum,item)=>sum+item.received,0);
    const totalLoss = pendingPurchaseItems.reduce((sum,item)=>sum+(item.ordered-item.received)*item.rate,0);
    await command("purchases.create", {supplier,supplierPhone,supplierAddress,invoice,date,items:pendingPurchaseItems,...pendingPurchaseAttachments});
    pendingPurchaseItems = [];
    drafts.clear("purchaseLoss");
    pendingPurchaseAttachments = {billPhoto:"",supplierCardPhoto:""};
    [
      "lossSupplier",
      "lossSupplierPhone",
      "lossSupplierAddress",
      "lossInvoice",
      "lossProduct",
      "lossSize",
      "lossOrdered",
      "lossReceived",
      "lossRate",
      "lossBillPhoto",
      "lossSupplierCard",
    ].forEach((id) => ($(id).value = ""));
    $("lossUnit").value = "નંગ";
    $("lossBillPhotoPreview").textContent = "";
    $("lossSupplierCardPreview").textContent = "";
    renderPendingPurchaseItems();
    updateLossPreview();
    renderPurchaseLosses();
    renderStockList();
    alert(
      `એક બિલમાં ${count} વસ્તુઓની ખરીદી સેવ થઈ. સ્ટોકમાં ${totalReceived} એકમ ઉમેરાયા. કુલ અંદાજિત ખોટ: ${money(totalLoss)}`,
    );
  }
  function openPurchasePhoto(id, type) {
    let x = db.purchaseLosses.find((p) => p.id === id),
      data = x && x[type];
    if (!data) return;
    let w = window.open();
    if (w) {
      w.document.write(
        `<meta name="viewport" content="width=device-width,initial-scale=1"><img src="${data}" style="max-width:100%;height:auto">`,
      );
      w.document.close();
    } else alert("બ્રાઉઝરમાં નવી વિન્ડો ખોલવાની પરવાનગી આપો.");
  }
  function renderPurchaseLosses() {
    if (!$("purchaseLossList")) return;
    let total = db.purchaseLosses.reduce((a, x) => a + Number(x.loss || 0), 0),
      short = db.purchaseLosses.reduce((a, x) => a + Number(x.short || 0), 0);
    let groups = new Map();
    db.purchaseLosses.forEach((x) => {
      let key = x.groupId || `${x.supplier}|${x.invoice || ""}|${x.date}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(x);
    });
    $("purchaseLossSummary").textContent =
      `કુલ બિલ: ${groups.size} · કુલ વસ્તુઓ: ${db.purchaseLosses.length} · કુલ ઓછો આવેલો જથ્થો: ${short} · કુલ અંદાજિત ખોટ: ${money(total)}`;
    renderView($("purchaseLossList"), 
      [...groups.values()]
        .reverse()
        .map((items) => {
          let x = items[0],
            billLoss = items.reduce((a, p) => a + Number(p.loss || 0), 0);
          return `<div class="record-card"><div class="row"><b>બિલ: ${esc(x.invoice || "-")} · ${esc(x.supplier)}</b><span class="small">${new Date(x.date + "T00:00:00").toLocaleDateString("en-IN")}</span></div><div class="small">મોબાઇલ: ${esc(x.supplierPhone || "-")} · સરનામું: ${esc(x.supplierAddress || "-")}</div><div class="small">કુલ વસ્તુઓ: ${items.length} · આ બિલની ખોટ: <b style="color:#b42318">${money(billLoss)}</b></div>${items.map((p) => `<button type="button" class="secondary" style="display:block;width:100%;text-align:left;margin-top:7px" onclick="showPurchaseLossDetails('${p.id}')">${esc(p.product)} · ${esc(p.size)} — ખરીદ ભાવ ${money(p.rate)} / ${esc(p.unit || "નંગ")}</button>`).join("")}<div class="actions">${items.map((p) => `<button class="secondary" onclick="editPurchaseLossReceived('${p.id}')">${esc(p.product)} જથ્થો સુધારો</button><button class="danger" onclick="removePurchaseLoss('${p.id}')">${esc(p.product)} નોંધ દૂર</button>`).join("")}${x.billPhoto ? `<button class="secondary" onclick="openPurchasePhoto('${x.id}','billPhoto')">ખરીદીનું બિલ જુઓ</button>` : ""}${x.supplierCardPhoto ? `<button class="secondary" onclick="openPurchasePhoto('${x.id}','supplierCardPhoto')">વેપારીનું કાર્ડ જુઓ</button>` : ""}</div></div>`;
        })
        .join("") || '<div class="small">હજુ કોઈ ખરીદીની ખોટ નોંધાઈ નથી.</div>');
  }
  function showPurchaseLossDetails(id) {
    let x = db.purchaseLosses.find((p) => p.id === id);
    if (!x) return;
    alert(
      `વસ્તુ: ${x.product}\nસાઇઝ: ${x.size}\nવેપારી: ${x.supplier}\nબિલ નંબર: ${x.invoice || "-"}\nતારીખ: ${x.date}\nમંગાવેલો જથ્થો: ${x.ordered} ${x.unit || "નંગ"}\nમળેલો જથ્થો: ${x.received} ${x.unit || "નંગ"}\nઓછો જથ્થો: ${x.short} ${x.unit || "નંગ"}\nખરીદ ભાવ: ${money(x.rate)} પ્રતિ ${x.unit || "નંગ"}\nખરીદી કુલ: ${money(Number(x.ordered || 0) * Number(x.rate || 0))}\nખોટની કિંમત: ${money(x.loss)}`,
    );
  }
  async function removePurchaseLoss(id) {
    let p = db.purchaseLosses.find((x) => x.id === id);
    if (!p) return;
    let received = Number(p.received || 0),
      st = db.stock.find(
        (x) =>
          (x.name || "").toLowerCase() === (p.product || "").toLowerCase() &&
          (x.size || "").toLowerCase() === (p.size || "").toLowerCase(),
      );
    if (received > 0 && (!st || Number(st.qty || 0) < received)) {
      alert(
        `આ ખરીદીની નોંધ દૂર કરવા ${received} ${p.unit || "નંગ"} સ્ટોકમાંથી પાછા ઘટાડવા પડશે, પરંતુ હાલ ઉપલબ્ધ સ્ટોક ${st ? Number(st.qty || 0) : 0} છે. માલ વેચાઈ ગયો હોય અથવા વપરાઈ ગયો હોય તો નોંધ દૂર કરી શકાતી નથી.`,
      );
      return;
    }
    if (
      !confirm(`${p.product} · ${p.size}
વેપારી: ${p.supplier}
મળેલો જથ્થો: ${received} ${p.unit || "નંગ"}

આ ખરીદીની નોંધ કાયમી દૂર કરવી છે? તેની સાથે ઉમેરાયેલ જથ્થો પણ સ્ટોકમાંથી ઘટશે.`)
    )
      return;
    await command("purchases.remove", {id});
    renderPurchaseLosses();
    renderStockList();
    alert("ખરીદીની નોંધ દૂર થઈ ગઈ છે અને સ્ટોક તે મુજબ સુધારાયો છે.");
  }
  async function editPurchaseLossReceived(id) {
    let p = db.purchaseLosses.find((x) => x.id === id);
    if (!p) return;
    let current = Number(p.received || 0),
      raw = prompt(
        `${p.product} · ${p.size}\nહાલ નોંધાયેલ મળેલો જથ્થો: ${current} ${p.unit || "નંગ"}\nસાચો મળેલો જથ્થો લખો:`,
        String(current),
      );
    if (raw === null) return;
    let corrected = Number(raw);
    if (
      !Number.isFinite(corrected) ||
      corrected < 0 ||
      corrected > Number(p.ordered || 0)
    ) {
      alert(
        "યોગ્ય જથ્થો લખો. મળેલો જથ્થો શૂન્યથી ઓછો અથવા મંગાવેલા જથ્થા કરતાં વધુ ન હોઈ શકે.",
      );
      return;
    }
    let delta = corrected - current,
      st = db.stock.find(
        (x) =>
          (x.name || "").toLowerCase() === (p.product || "").toLowerCase() &&
          (x.size || "").toLowerCase() === (p.size || "").toLowerCase(),
      );
    if (delta < 0 && st && Number(st.qty || 0) < Math.abs(delta)) {
      alert(
        `આ ખરીદીમાંથી ${Math.abs(delta)} ${p.unit || "નંગ"} ઘટાડવાના છે, પરંતુ હાલ સ્ટોકમાં માત્ર ${st.qty} છે. વેચાણ / વપરાશ થઈ ગયો હોવાથી એટલો સ્ટોક ઘટાડવો શક્ય નથી.`,
      );
      return;
    }
    await command("purchases.correct", {id,received:corrected});
    p = db.purchaseLosses.find(x=>x.id===id);
    renderPurchaseLosses();
    alert(
      `ખરીદીની નોંધ સુધારાઈ. મળેલો જથ્થો: ${corrected} ${p.unit || "નંગ"} · ખોટ: ${money(p.loss)}. સ્ટોક પણ તે મુજબ અપડેટ થયો.`,
    );
  }
  function updateJobPreview() {
    let issued = Math.max(0, Number($("jobIssued")?.value || 0)),
      returned = Math.max(0, Number($("jobReturned")?.value || 0)),
      output = Math.max(0, Number($("jobOutput")?.value || 0)),
      rate = Math.max(0, Number($("jobLaborRate")?.value || 0)),
      paid = Math.max(0, Number($("jobLaborPaid")?.value || 0)),
      labor = output * rate;
    const hasJobFigures = ["jobIssued","jobReturned","jobOutput","jobLaborRate","jobLaborPaid"].some(id => $(id)?.value);
    if ($("jobPreview"))
      $("jobPreview").textContent = !hasJobFigures ? "" :
        `વપરાયેલો માલ: ${Math.max(0, issued - returned)} · કુલ મજૂરી: ${money(labor)} · બાકી મજૂરી: ${money(Math.max(0, labor - paid))}`;
  }
  async function issuePacking() {
    await command("artisans.pack", {name:$("packingName").value,stockId:$("packingStock").value,
      bunches:$("packingBunches").value,piecesPerBunch:$("packingPieces").value,piecesPerPacket:$("packingSize").value,laborRate:$("packingRate").value});
    for (const id of ["packingName","packingStock","packingStockSearch","packingBunches","packingPieces","packingRate"]) $(id).value="";
    $("artisanList").scrollIntoView({block:"start"});
  }
  async function receivePackets(id) {
    const job=db.artisanJobs.find(j=>j.id===id);
    const qty=prompt(translate("મળેલા પેકેટ"),String(job.expected-job.output));
    if(qty!==null) await command("artisans.receivePackets",{id,qty});
  }
  function packingHistory(job) {
    const pending=job.expected-job.output;
    return `<div class="record-card"><b>${esc(job.name)} · ${esc(job.product)} · ${esc(job.size)}</b>
      <div>આપેલો જથ્થો: ${job.issued} · કુલ નંગ: ${job.issued*job.piecesPerBunch} · એક પેકેટમાં નંગ: ${job.piecesPerPacket}</div>
      <div>મળેલા પેકેટ: ${job.output} / ${job.expected} · બાકી પેકેટ: ${pending}</div>
      ${job.receipts.map(r=>`<div class="small">${new Date(r.date).toLocaleDateString("en-IN")} · મળેલા પેકેટ: ${r.qty}</div>`).join("")}
      ${pending ? `<button onclick="receivePackets('${job.id}')">પેકેટ સ્ટોકમાં લો</button>` : ""}
      ${job.laborDue ? `<button class="secondary" onclick="recordArtisanPayment('${job.id}')">મજૂરીની ચુકવણી નોંધો · ${money(job.laborDue)}</button>` : ""}</div>`;
  }
  async function correctArtisan(id, remove=false) {
    const job=db.artisanJobs.find(j=>j.id===id);
    if(remove) {
      if(!confirm(translate("નોંધ રદ કરીને સ્ટોક પરત ગોઠવવો છે?"))) return;
      await command("artisans.correct",{id,remove:true});
      return;
    }
    const name=prompt(translate("કારીગરનું નામ"),job.name);
    if(name===null) return;
    const issued=prompt(translate("આપેલો જથ્થો"),String(job.issued));
    if(issued===null) return;
    const output=prompt(translate("મળેલા પેકેટ"),String(job.output));
    if(output===null) return;
    const returned=job.kind==="packing"?0:prompt(translate("પરત આવેલો માલ"),String(job.returned||0));
    if(returned===null) return;
    const laborRate=prompt(translate("પેકેટ દીઠ મજૂરી"),String(job.laborRate));
    if(laborRate===null) return;
    await command("artisans.correct",{id,name,issued,output,returned,laborRate});
  }
  async function artisanPdf() {
    const query=($("artisanFilter")?.value||"").trim().toLowerCase();
    const jobs=db.artisanJobs.filter(j=>!j.cancelled && (j.name+" "+j.product).toLowerCase().includes(query));
    const {artisanStatement}=await import("./artisan-statement");
    const {prepareDocumentShare}=await import("./share-bill");
    await prepareDocumentShare(artisanStatement(jobs,db.shop),"DM-Artisan-Work-History.pdf","");
  }
  async function saveArtisanJob() {
    let name = $("jobName").value.trim(),
      phone = $("jobPhone").value.trim(),
      address = $("jobAddress").value.trim(),
      work = $("jobWork").value.trim(),
      stockId = $("jobStock").value,
      issued = Number($("jobIssued").value || 0),
      returned = Number($("jobReturned").value || 0),
      output = Number($("jobOutput").value || 0),
      laborRate = Number($("jobLaborRate").value || 0),
      laborPaid = Number($("jobLaborPaid").value || 0),
      st = db.stock.find((x) => x.id === stockId);
    if (!name || !work) {
      alert("કારીગરનું નામ અને કામની વિગત લખો.");
      return;
    }
    if (
      ![issued, returned, output, laborRate, laborPaid].every(
        Number.isFinite,
      ) ||
      issued < 0 ||
      returned < 0 ||
      returned > issued ||
      output < 0 ||
      laborRate < 0 ||
      laborPaid < 0
    ) {
      alert("જથ્થો અને મજૂરીની યોગ્ય વિગતો લખો.");
      return;
    }
    if (issued > 0 && !st) {
      alert("માલ આપ્યો હોય તો સ્ટોકમાંથી વસ્તુ પસંદ કરો.");
      return;
    }
    if (st && issued > Number(st.qty || 0)) {
      alert(`સ્ટોકમાં માત્ર ${st.qty} ${st.unit || "નંગ"} ઉપલબ્ધ છે.`);
      return;
    }
    if (laborPaid > output * laborRate) {
      alert("આપેલી મજૂરી કુલ મજૂરી કરતાં વધુ ન હોઈ શકે.");
      return;
    }
    await command("artisans.create", {name,phone,address,work,stockId,issued,returned,output,laborRate,laborPaid});
    [
      "jobName",
      "jobPhone",
      "jobAddress",
      "jobWork",
      "jobIssued",
      "jobReturned",
      "jobOutput",
      "jobLaborRate",
      "jobLaborPaid",
    ].forEach((id) => ($(id).value = ""));
    $("jobStock").value = "";
    $("jobReturned").value = "";
    $("jobOutput").value = "";
    $("jobLaborRate").value = "";
    $("jobLaborPaid").value = "";
    updateJobPreview();
    alert("કારીગરના કામની નોંધ સેવ થઈ અને આપેલો / પરત આવેલો સ્ટોક અપડેટ થયો.");
  }
  async function recordArtisanPayment(id) {
    let j = db.artisanJobs.find((x) => x.id === id);
    if (!j) return;
    if (Number(j.laborDue || 0) <= 0) {
      alert("આ કામની બધી મજૂરી ચૂકવાઈ ગઈ છે.");
      return;
    }
    let raw = prompt(
      `બાકી મજૂરી ${money(j.laborDue)} છે. હવે કેટલી રકમ આપી?`,
      String(j.laborDue),
    );
    if (raw === null) return;
    let amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0 || amount > j.laborDue) {
      alert("યોગ્ય રકમ દાખલ કરો.");
      return;
    }
    await command("artisans.payment", {id,amount});
    j = db.artisanJobs.find(x=>x.id===id);
    alert("મજૂરીની ચુકવણી નોંધાઈ ગઈ. બાકી: " + money(j.laborDue));
  }
  function renderArtisanJobs() {
    if (!$("artisanList")) return;
    const filteredJobs=db.artisanJobs.filter(job=>!job.cancelled && (job.name+" "+(job.product||"")).toLowerCase().includes(($("artisanFilter")?.value||"").trim().toLowerCase()));
    let labor = filteredJobs.reduce(
        (a, x) => a + Number(x.laborTotal || 0),
        0,
      ),
      due = filteredJobs.reduce((a, x) => a + Number(x.laborDue || 0), 0);
    $("artisanSummary").textContent =
      `કુલ કામની નોંધ: ${filteredJobs.length} · કુલ મજૂરી: ${money(labor)} · બાકી મજૂરી: ${money(due)}`;
    renderView($("artisanList"), 
      db.artisanJobs
        .filter(x=>!x.cancelled && (x.name+" "+(x.product||"")).toLowerCase().includes(($("artisanFilter")?.value||"").trim().toLowerCase()))
        .slice()
        .reverse()
        .map(
          (x) => x.kind === "packing" ? packingHistory(x) :
            `<div class="record-card"><div class="row"><b>${esc(x.name)}</b><span class="small">${new Date(x.date).toLocaleDateString("en-IN")}</span></div><div class="small">મોબાઇલ: ${esc(x.phone || "-")} · સરનામું: ${esc(x.address || "-")}</div><div>${esc(x.work)}</div>${x.product ? `<div class="small">વસ્તુ: ${esc(x.product)} · સાઇઝ: ${esc(x.size)} · આપેલો: ${x.issued} · પરત: ${x.returned} · વપરાયેલો: ${x.used} ${esc(x.unit)}</div>` : ""}<div class="small">તૈયાર: ${x.output} · મજૂરી દર: ${money(x.laborRate)} · કુલ મજૂરી: ${money(x.laborTotal)} · જમા: ${money(x.laborPaid)}</div><b style="color:${x.laborDue > 0 ? "#b42318" : "#16794b"}">બાકી મજૂરી: ${money(x.laborDue)}</b>${x.laborDue > 0 ? `<button class="secondary" style="display:block;margin-top:7px" onclick="recordArtisanPayment('${x.id}')">મજૂરીની ચુકવણી નોંધો</button>` : ""}</div>`,
        )
        .join("") || '<div class="small">હજુ કોઈ કારીગરના કામની નોંધ નથી.</div>');
    const visibleJobs=db.artisanJobs.filter(x=>!x.cancelled && (x.name+" "+(x.product||"")).toLowerCase().includes(($("artisanFilter")?.value||"").trim().toLowerCase())).reverse();
    $("artisanList").querySelectorAll(".record-card").forEach((card,index)=>{
      const job=visibleJobs[index];
      const actions=document.createElement("div");
      actions.className="actions";
      for(const [label,remove] of [["નોંધ સુધારો",false],["નોંધ રદ કરો",true]]) {
        const button=document.createElement("button");
        button.textContent=translate(label);
        button.onclick=()=>correctArtisan(job.id,remove);
        actions.append(button);
      }
      card.append(actions);
    });
  }
  ["lossOrdered", "lossReceived", "lossRate"].forEach((id) =>
    $(id)?.addEventListener("input", updateLossPreview),
  );
  [
    "jobIssued",
    "jobReturned",
    "jobOutput",
    "jobLaborRate",
    "jobLaborPaid",
  ].forEach((id) => $(id)?.addEventListener("input", updateJobPreview));

  const appLang = getLanguage;
  const translatedText = translate;
  const applyAppLanguage = () => translateDOM(document.body);
  const setAppLanguage = setLanguage;
  const appLanguageObserver = observeTranslations(document.body);

  function showBillPrintPreview(
    title,
    content,
    pageRule = "size:A4 portrait;margin:9mm",
  ) {
    if ($("sales-bill-preview")) return;

    const originalTitle = document.title;
    const originalFocus = document.activeElement;
    const originalScroll = { left: window.scrollX, top: window.scrollY };
    const preview = document.createElement("div");
    preview.id = "sales-bill-preview";
    preview.lang = appLang();
    const view = preview.attachShadow({ mode: "open" });
    view.innerHTML = content;
    translateDOM(view);

    // Apply the page size to top-level printing only while the bill is open.
    const pageStyle = document.createElement("style");
    pageStyle.textContent = `body.sales-bill-open > :not(#sales-bill-preview) { display: none !important } @media print { @page { ${pageRule} } body.sales-bill-open { background: white; margin: 0; padding: 0 } }`;

    const printButton = view.querySelector("#print-sales-bill");
    const backButton = view.querySelector("#close-sales-bill");
    closePreview = () => {
      closePreview = null;
      preview.remove();
      pageStyle.remove();
      document.body.classList.remove("sales-bill-open");
      document.title = originalTitle;
      originalFocus?.focus({ preventScroll: true });
      window.scrollTo(originalScroll);
    };
    backButton.addEventListener("click", navigation.back);
    preview.addEventListener("keydown", (event) => {
      if (event.key === "Escape") navigation.back();
    });
    printButton.addEventListener("click", () => window.print());

    view.appendChild(
      Object.assign(document.createElement("style"), {
        textContent:
          ".print-toolbar{position:sticky;top:0;left:0;z-index:5;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;background:white;width:min(100%,100vw);box-sizing:border-box}.print-toolbar button{border:1px solid #31596a;border-radius:6px;background:#17495a;color:white;padding:10px;font-size:15px}@media screen{:host{display:block;box-sizing:border-box;max-width:192mm;margin:auto;padding:12px;background:white;color:#111;color-scheme:light}}@media print{.print-toolbar{display:none}.summary,.balance{break-inside:avoid}}",
      }),
    );
    document.head.append(pageStyle);
    document.body.append(preview);
    document.body.classList.add("sales-bill-open");
    document.title = title;
    window.scrollTo(0, 0);
    backButton.focus({ preventScroll: true });

    // Wait for the printable layout and logo before enabling the user gesture.
    const images = Array.from(view.querySelectorAll("img"), (img) =>
      img.decode(),
    );
    Promise.allSettled([...images, document.fonts?.ready]).then(() => {
      printButton.disabled = false;
    });
  }

  function createPrintDocument() {
    let content = "";
    return {
      document: {
        write(html) {
          content += html;
        },
        close() {
          const doc = new DOMParser().parseFromString(content, "text/html");
          doc
            .querySelectorAll("script,button.print")
            .forEach((x) => x.remove());
          const styles = Array.from(doc.querySelectorAll("style"), (x) =>
            x.textContent
              .replace(/html,body/g, ":host")
              .replace(/\bbody\{/g, ":host{"),
          ).join("\n");
          const markup = "<style>" +
              styles +
              '</style><div class="print-toolbar"><button id="close-sales-bill">પાછા જાઓ</button><button id="print-sales-bill" disabled>પ્રિન્ટ કરો / PDF સેવ કરો</button></div>' +
              doc.body.innerHTML;
          const rule = styles.match(/@page\s*\{([^}]+)\}/)?.[1];
          navigation.openPreview(() => showBillPrintPreview(doc.title, markup, rule));
        },
      },
    };
  }

  function normalizeImport() {
    if (!db) {
      db = fresh();
      void 0;
    }
    if (!Array.isArray(db.accountHeads))
      db.accountHeads = [
        "ચા / નાસ્તો",
        "સ્ટેશનરી",
        "લાઇટ બિલ",
        "દુકાનનું ભાડું",
        "પાણી બિલ",
        "ટ્રાન્સપોર્ટ",
        "મજૂરી",
        "અન્ય ખર્ચ",
        "અન્ય આવક",
      ];
    if (!Array.isArray(db.accountEntries)) db.accountEntries = [];
    if (!db.v110DemoDataCleared) {
      db.v110DemoDataCleared = true;
      void 0;
    }
    db.shop = db.shop || {
      name: "DM PACKAGING",
      address: "",
      phone: "",
      city: "",
      extra: "",
    };
    db.purchaseLosses = db.purchaseLosses || [];
    db.artisanJobs = db.artisanJobs || [];
    db.sales = (db.sales || []).map((x) => ({
      ...x,
      paidAmount: Number(x.paidAmount ?? (x.pay === "Paid" ? x.total : 0)),
      payments: x.payments || [],
    }));
    db.customers = (db.customers || []).map((c) => ({
      ...c,
      due: (db.sales || [])
        .filter(
          (x) =>
            (x.customer || "").toLowerCase() === (c.name || "").toLowerCase(),
        )
        .reduce(
          (a, x) =>
            a + Math.max(0, Number(x.total || 0) - Number(x.paidAmount || 0)),
          0,
        ),
    }));
    void 0;
    // જૂના v1 સ્ટોકને જાળવી રાખીને સાઇઝ વગરના રેકોર્ડ તરીકે ફેરવો.
    if (
      db.stock?.some(
        (x) =>
          !("size" in x) ||
          !("buyPrice" in x) ||
          !("sellPrice" in x) ||
          !x.barcode ||
          !x.id,
      )
    ) {
      let next = Number(db.nextBarcode || 10000001);
      db.stock = db.stock.map((x) => ({
        ...x,
        size: x.size || "સાઇઝ ઉમેરવાની બાકી",
        buyPrice: Number(x.buyPrice || 0),
        sellPrice: Number(x.sellPrice || 0),
        unit: x.unit || "નંગ",
        id: x.id || makeId(),
        barcode: x.barcode || String(next++),
      }));
      db.nextBarcode = next;
      void 0;
    }
    // જૂના બિલને પણ પ્રિન્ટ માટે સ્થિર ID આપો.
    if (db.sales?.some((x) => !x.id)) {
      db.sales = db.sales.map((x) => ({
        ...x,
        id: x.id || makeId(),
      }));
      void 0;
    }
  }
  async function command(type, payload) {
    if (saving) throw Error("Save in progress");
    saving = true;
    document.documentElement.inert = true;
    try {
      const response = await request("commands", {revision,type,payload});
      revision = response.revision;
      db = response.data;
      render();
      return response.result || {};
    } finally {
      saving = false;
      document.documentElement.inert = false;
    }
  }
  let saving = false;
  async function persist(restore = false) {
    if (saving) throw Error("Save in progress");
    saving = true;
    document.documentElement.inert = true;
    try {
      const result = await request("shop", { revision, data: db, restore });
      revision = result.revision;
      db = result.data;
    } catch (error) {
      alert(error.message + " · Reloading the saved records.");
      error.notified = true;
      location.reload();
      throw error;
    } finally {
      saving = false;
      document.documentElement.inert = false;
    }
  }
  let refreshing = false;
  async function checkLatest() {
    if (refreshing || saving || document.hidden || $("sales-bill-preview"))
      return;
    if (dashboardDay !== shopDay.format(Date.now())) render();
    refreshing = true;
    try {
      const { revision: latest } = await request("revision");
      if (latest > revision) {
        if (
          ["home", "sections", "stockAllPanel"].some(id =>
            $(id)?.getClientRects().length
          ) &&
          !saleDraftItems.length &&
          !$("sCustomer").value &&
          !pendingPurchaseItems.length
        ) {
          const fresh = await request("shop");
          if (!saving && fresh.revision > revision) {
            db = fresh.data;
            revision = fresh.revision;
            render();
            notify("");
          }
        } else notify("બીજા ઉપકરણ પર ડેટા બદલાયો છે · New data available.");
      }
    } catch (e) {
      if (e.status === 401) location.reload();
      else notify("સર્વર સાથે જોડાણ તપાસો · Check connection.");
    } finally {
      refreshing = false;
    }
  }
  const timer = setInterval(checkLatest, 30_000);
  window.addEventListener("focus", checkLatest);

  Object.assign(handlers, {
    fresh,
    compressPhoto,
    attachPurchasePhoto,
    openPendingPurchasePhoto,
    setCustomerPhoto,
    openSavedPhoto,
    esc,
    openApp,
    logout,
    ensureSaleEntryRow,
    showTab,
    showStockPanel,
    renderSalesHistory,
    cancelSaleBill,
    refreshAccountHeads,
    saveAccountEntry,
    addAccountHead,
    renderAccounts,
    deleteAccountEntry,
    printAccountReport,
    render,
    toggleCustomerLedger,
    openCustomerProfileForm,
    saveCustomerProfile,
    renderCustomers,
    getSuggestionPool,
    hideSuggestions,
    showSuggestions,
    recordBillPayment,
    getCreditNoteData,
    showCreditReceiptOptions,
    creditNoteText,
    shareInvoice,
    whatsAppCreditNote,
    printCreditNote,
    recordCustomerPayment,
    customerPaymentReceiptText,
    showCustomerPaymentReceipt,
    printCustomerPaymentReceipt,
    sendDueWhatsApp,
    saveShopDetails,
    changeMyPassword,
    togglePasswordVisibility,
    saveOwnerRecoveryPin,
    saleProductOptions,
    refreshSaleItemOptions,
    refreshSaleCustomerSelect,
    customerSearchText,
    showCustomerMatches,
    selectSaleCustomer,
    clearSaleCustomer,
    openQuickCustomerForm,
    addSaleItemRow,
    rowResetSaleEntry,
    saleRowProductChanged,
    renderSaleDraftItems,
    commitSaleItem,
    editSaleDraftItem,
    saveSaleDraftEdit,
    deleteSaleDraftItem,
    removeSaleItemRow,
    getSpecialDiscount,
    syncSalePayment,
    calcSaleTotal,
    collectSaleItems,
    saveSale,
    showSaleSavedPopup,
    printBill,
    addStock,
    barcodeSvg,
    resetStickerSheet,
    printA4Sticker,
    lookupBarcode,
    renderStockPicker,
    showStockEditForm,
    closeStockEditModal,
    removeStockQuantity,
    stockSizeSortValue,
    sortStockSizes,
    selectStockFolder,
    renderStockList,
    renderStockPriceList,
    renderStockAlerts,
    printEmployeePriceList,
    printReportPDF,
    updateByBarcode,
    addEmployee,
    resetEmployeePassword,
    removeEmployee,
    exportData,
    importData,
    refreshJobStockOptions,
    updateLossPreview,
    addPurchaseBillItem,
    renderPendingPurchaseItems,
    showPendingPurchaseItem,
    removePendingPurchaseItem,
    savePurchaseLoss,
    openPurchasePhoto,
    renderPurchaseLosses,
    showPurchaseLossDetails,
    removePurchaseLoss,
    editPurchaseLossReceived,
    updateJobPreview,
    saveArtisanJob,
    issuePacking,
    chooseArtisanStock,
    artisanPdf,
    correctArtisan,
    receivePackets,
    recordArtisanPayment,
    renderArtisanJobs,
    appLang,
    translatedText,
    applyAppLanguage,
    setAppLanguage,
  });
  for (const [name, action] of Object.entries(handlers)) {
    handlers[name] = (...args) => {
      const result = action(...args);
      return result?.catch
        ? result.catch((error) => {
            if (!error.notified)
              alert(error.message || "Unable to finish this action");
          })
        : result;
    };
  }
  configureViews(handlers);
  Object.assign(window, handlers, { $ });
  openApp();
  restoreDrafts();
  document.addEventListener("input", saveDraft);
  document.addEventListener("change", saveDraft);
  const stopNavigation = navigation.start();
  applyAppLanguage();
  return () => {
    document.removeEventListener("input", saveDraft);
    document.removeEventListener("change", saveDraft);
    stopNavigation();
    closePreview?.();
    clearInterval(timer);
    window.removeEventListener("focus", checkLatest);
    appLanguageObserver.disconnect();
    disposeViews();
  };
}
