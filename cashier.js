/* =====================================================================
   Safari Garage — Mode Kasir + pemilih peran (Pelanggan / Kasir)
   Pesanan dari pelanggan disimpan di localStorage (perangkat/browser yang
   sama). Untuk beda perangkat, perlu backend (lihat catatan di chat).
   ===================================================================== */

const ORDERS_KEY = "safari_orders_v1";
const SOLDOUT_KEY = "safari_soldout_v1";

const cashierState = {
  tab: "orders",        // orders | menu | summary
  filter: "active",     // active | new | preparing | ready | done | cancelled
  confirmReset: false
};

/* ---------- storage (aman kalau localStorage diblok) ---------- */
const memStore = {};
function storeGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return memStore[key] !== undefined ? memStore[key] : fallback;
  }
}
function storeSet(key, val) {
  memStore[key] = val;
  try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

function loadOrders() { return storeGet(ORDERS_KEY, []); }
function saveOrders(list) { storeSet(ORDERS_KEY, list); }

function getSoldOut() { return storeGet(SOLDOUT_KEY, []); }
function isSoldOut(id) { return getSoldOut().indexOf(id) !== -1; }

/* ---------- peran: Pelanggan / Kasir ---------- */
function updateRoleUI() {
  const wrap = document.getElementById("roleSwitch");
  if (!wrap) return;
  wrap.hidden = state.screen === "splash";
  wrap.classList.toggle("is-kasir", state.mode === "kasir");
  wrap.classList.toggle("is-admin", state.mode === "admin");
  wrap.querySelectorAll(".role-opt").forEach((b) => {
    const active = b.dataset.role === state.mode;
    b.classList.toggle("active", active);
    b.setAttribute("aria-checked", active ? "true" : "false");
  });
}

function closeRoleMenu() {
  const menu = document.getElementById("roleMenu");
  const btn = document.getElementById("roleBtn");
  if (menu) menu.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function toggleRoleMenu(ev) {
  if (ev) ev.stopPropagation();
  const menu = document.getElementById("roleMenu");
  const btn = document.getElementById("roleBtn");
  if (!menu || !btn) return;
  const willOpen = menu.hidden;
  menu.hidden = !willOpen;
  btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
}

/* Kasir & Admin sekarang lewat gerbang OTP (otp-gate.js / Supabase) */
function setMode(mode) {
  closeRoleMenu();
  if (mode === "kasir" || mode === "admin") {
    if (typeof window.requestRoleAccessWithOtp !== "function") {
      showToast("Gerbang OTP belum termuat. Cek koneksi / otp-gate.js.");
      return;
    }
    const role = mode === "admin" ? "admin" : "cashier";
    window.requestRoleAccessWithOtp(role, () => {
      // OTP sudah benar -> langsung masuk admin
      if (mode === "admin" && typeof adminState !== "undefined") adminState.unlocked = true;
      applyMode(mode);
      if (window.cloudRefreshOrders) setTimeout(window.cloudRefreshOrders, 300);
    });
    return;
  }
  applyMode(mode);
}

function applyMode(mode) {
  if (typeof adminState !== "undefined" && mode !== "admin") adminState.unlocked = false;
  if (mode === "admin") {
    state.mode = "admin";
    state.screen = "admin";
  } else if (mode === "kasir") {
    state.mode = "kasir";
    state.screen = "cashier";
  } else {
    state.mode = "customer";
    // balik ke alur pelanggan; kalau belum isi nama/meja, ke halaman meja dulu
    state.screen = state.guestName.trim() && state.tableNumber.trim() ? "home" : "signup";
  }
  render();
}

document.addEventListener("click", (e) => {
  const wrap = document.getElementById("roleSwitch");
  if (wrap && !wrap.contains(e.target)) closeRoleMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeRoleMenu();
});

/* ---------- pesanan masuk dari pelanggan ---------- */
function submitOrderToCashier(order) {
  const list = loadOrders();
  list.push({
    id: order.id,
    orderNo: order.orderNo,
    guest: state.guestName.trim() || "Guest",
    table: order.table,
    items: state.cart.map((c) => ({
      name: c.name,
      qty: c.qty,
      unitPrice: c.unitPrice,
      spec: c.specText || ""
    })),
    total: order.totalPaid,
    fees: order.fees || null,
    method: order.method,
    paid: order.method === "QRIS" && typeof getSettings === "function" && getSettings().payment.autoPaid === true,
    status: "new",
    createdAt: Date.now()
  });
  saveOrders(list);
}

const STATUS_LABEL = {
  new: "Baru",
  preparing: "Diproses",
  ready: "Siap diantar",
  done: "Selesai",
  cancelled: "Dibatalkan"
};

/* label pembayaran di struk: ikut status asli dari kasir */
function receiptPayLabel(order) {
  const found = order && order.id ? loadOrders().find((o) => o.id === order.id) : null;
  if (found && found.paid) return "Lunas &#10003;";
  if (order && order.method !== "QRIS") return "Bayar di kasir";
  return "Menunggu konfirmasi";
}

/* status pesanan live di struk pelanggan */
function renderReceiptStatus(order) {
  if (!order || !order.id) return "";
  const found = loadOrders().find((o) => o.id === order.id);
  if (!found) return "";
  return `
    <div class="receipt-live-status status-${found.status}">
      <span>Status pesanan</span>
      <strong>${STATUS_LABEL[found.status] || found.status}</strong>
    </div>`;
}

/* ---------- aksi kasir ---------- */
function findOrder(list, id) { return list.find((o) => o.id === id); }

function advanceOrder(id) {
  const list = loadOrders();
  const o = findOrder(list, id);
  if (!o) return;
  if (o.status === "new") o.status = "preparing";
  else if (o.status === "preparing") o.status = "ready";
  else if (o.status === "ready") {
    if (!o.paid) { showToast("Terima pembayaran dulu sebelum selesai."); return; }
    o.status = "done";
    o.doneAt = Date.now();
  }
  saveOrders(list);
  render();
}

function markPaid(id) {
  const list = loadOrders();
  const o = findOrder(list, id);
  if (!o) return;
  o.paid = true;
  saveOrders(list);
  showToast(`Pembayaran ${o.orderNo} diterima`);
  render();
}

function cancelOrder(id) {
  const list = loadOrders();
  const o = findOrder(list, id);
  if (!o) return;
  o.status = "cancelled";
  saveOrders(list);
  render();
}

function setCashierTab(tab) {
  cashierState.tab = tab;
  cashierState.confirmReset = false;
  render();
}

function setCashierFilter(f) {
  cashierState.filter = f;
  render();
}

function toggleSoldOut(id) {
  const list = getSoldOut();
  const i = list.indexOf(id);
  if (i === -1) list.push(id); else list.splice(i, 1);
  storeSet(SOLDOUT_KEY, list);
  if (window.cloudSaveSoldOut) window.cloudSaveSoldOut(list);
  render();
}

function askResetOrders() {
  cashierState.confirmReset = true;
  render();
}
function cancelResetOrders() {
  cashierState.confirmReset = false;
  render();
}
function doResetOrders() {
  saveOrders([]);
  cashierState.confirmReset = false;
  showToast("Data pesanan dihapus");
  render();
}

/* ---------- tampilan kasir ---------- */
function fmtTime(ts) {
  const d = new Date(ts);
  return String(d.getHours()).padStart(2, "0") + "." + String(d.getMinutes()).padStart(2, "0");
}

function isToday(ts) {
  const a = new Date(ts), b = new Date();
  return a.toDateString() === b.toDateString();
}

function renderOrderCard(o) {
  const itemsHtml = o.items.map((it) => `
    <li>
      <span class="co-qty">${it.qty}x</span>
      <span class="co-item">
        <span class="co-item-name">${escapeHtml(it.name)}</span>
        ${it.spec ? `<span class="co-item-spec">${escapeHtml(it.spec)}</span>` : ""}
      </span>
      <span class="co-item-price">${formatRp(it.unitPrice * it.qty)}</span>
    </li>`).join("");

  let actions = "";
  if (o.status !== "done" && o.status !== "cancelled") {
    const payBtn = !o.paid
      ? `<button type="button" class="co-btn co-btn-pay" onclick="markPaid('${o.id}')">Terima Pembayaran</button>`
      : "";
    const nextLabel = { new: "Proses Pesanan", preparing: "Tandai Siap", ready: "Selesaikan" }[o.status];
    actions = `
      <div class="co-actions">
        ${payBtn}
        <button type="button" class="co-btn co-btn-main" onclick="advanceOrder('${o.id}')">${nextLabel}</button>
        ${o.status === "new" ? `<button type="button" class="co-btn co-btn-ghost" onclick="cancelOrder('${o.id}')">Batalkan</button>` : ""}
      </div>`;
  }

  return `
    <article class="co-card status-${o.status}">
      <header class="co-head">
        <div>
          <div class="co-no">${escapeHtml(o.orderNo)}</div>
          <div class="co-meta">${escapeHtml(o.table)} &middot; ${escapeHtml(o.guest)} &middot; ${fmtTime(o.createdAt)}</div>
        </div>
        <span class="co-status-pill status-${o.status}">${STATUS_LABEL[o.status]}</span>
      </header>
      <ul class="co-items">${itemsHtml}</ul>
      ${typeof orderFeeHtml === "function" ? orderFeeHtml(o) : ""}
      <footer class="co-foot">
        <div class="co-pay-line">
          <span class="co-method">${escapeHtml(o.method)}</span>
          <span class="co-paid ${o.paid ? "is-paid" : "is-unpaid"}">${o.paid ? "Lunas" : "Belum bayar"}</span>
        </div>
        <div class="co-total">${formatRp(o.total)}</div>
      </footer>
      ${actions}
      <div class="co-actions"><button type="button" class="co-btn co-btn-ghost" onclick="printOrderReceipt('${o.id}')">Cetak Struk</button></div>
    </article>`;
}

function renderCashierOrdersTab() {
  const all = loadOrders().slice().sort((a, b) => b.createdAt - a.createdAt);
  const counts = {
    active: all.filter((o) => ["new", "preparing", "ready"].includes(o.status)).length,
    new: all.filter((o) => o.status === "new").length,
    preparing: all.filter((o) => o.status === "preparing").length,
    ready: all.filter((o) => o.status === "ready").length,
    done: all.filter((o) => o.status === "done").length,
    cancelled: all.filter((o) => o.status === "cancelled").length
  };
  const chips = [
    ["active", "Aktif"], ["new", "Baru"], ["preparing", "Diproses"],
    ["ready", "Siap"], ["done", "Selesai"], ["cancelled", "Batal"]
  ];
  const f = cashierState.filter;
  let shown = all;
  if (f === "active") shown = all.filter((o) => ["new", "preparing", "ready"].includes(o.status));
  else shown = all.filter((o) => o.status === f);

  return `
    <div class="cashier-chips">
      ${chips.map(([k, label]) => `
        <button type="button" class="filter-chip ${f === k ? "active" : ""}" onclick="setCashierFilter('${k}')">${label} <span class="chip-count">${counts[k]}</span></button>
      `).join("")}
    </div>
    <div class="cashier-list">
      ${shown.length
        ? shown.map(renderOrderCard).join("")
        : `<div class="cashier-empty">
             <div class="cashier-empty-icon">&#9749;</div>
             <div>${all.length ? "Tidak ada pesanan di kategori ini." : "Belum ada pesanan masuk."}</div>
             <small>Pesanan dari pelanggan akan muncul di sini otomatis.</small>
           </div>`}
    </div>`;
}

function renderCashierMenuTab() {
  const block = (title, list) => `
    <div class="cm-group-title">${title}</div>
    ${list.map((item) => {
      const out = isSoldOut(item.id);
      return `
        <div class="cm-row ${out ? "is-out" : ""}">
          <div class="cm-thumb">${productPhoto(item, 44)}</div>
          <div class="cm-info">
            <div class="cm-name">${escapeHtml(item.name)}</div>
            <div class="cm-price">${formatRp(item.price)}</div>
          </div>
          <button type="button" class="cm-toggle ${out ? "" : "on"}" role="switch" aria-checked="${out ? "false" : "true"}" aria-label="Ketersediaan ${escapeAttr(item.name)}" onclick="toggleSoldOut('${item.id}')">
            <span class="cm-knob"></span>
          </button>
          <span class="cm-state">${out ? "Habis" : "Tersedia"}</span>
        </div>`;
    }).join("")}`;
  return `
    <p class="cm-hint">Matikan menu yang habis. Pelanggan akan melihat label &ldquo;Habis&rdquo; dan tidak bisa memesannya.</p>
    ${block("Coffee &amp; Drinks", MENU_DATA.Coffee)}
    ${block("Artisan Bakery", MENU_DATA.Bakery)}`;
}

function renderCashierSummaryTab() {
  const today = loadOrders().filter((o) => isToday(o.createdAt) && o.status !== "cancelled");
  const paid = today.filter((o) => o.paid);
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  const cash = paid.filter((o) => o.method !== "QRIS").reduce((s, o) => s + o.total, 0);
  const qris = paid.filter((o) => o.method === "QRIS").reduce((s, o) => s + o.total, 0);
  const unpaid = today.filter((o) => !o.paid).reduce((s, o) => s + o.total, 0);

  const sold = {};
  today.forEach((o) => o.items.forEach((it) => { sold[it.name] = (sold[it.name] || 0) + it.qty; }));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return `
    <div class="cs-grid">
      <div class="cs-card cs-wide"><span>Omzet hari ini (lunas)</span><strong>${formatRp(revenue)}</strong></div>
      <div class="cs-card"><span>Pesanan</span><strong>${today.length}</strong></div>
      <div class="cs-card"><span>Belum dibayar</span><strong>${formatRp(unpaid)}</strong></div>
      <div class="cs-card"><span>Cash</span><strong>${formatRp(cash)}</strong></div>
      <div class="cs-card"><span>QRIS</span><strong>${formatRp(qris)}</strong></div>
    </div>
    <div class="cm-group-title">Menu terlaris hari ini</div>
    <div class="cs-top">
      ${top.length
        ? top.map(([name, q], i) => `<div class="cs-top-row"><span class="cs-rank">${i + 1}</span><span class="cs-top-name">${escapeHtml(name)}</span><span class="cs-top-qty">${q} terjual</span></div>`).join("")
        : `<div class="cashier-empty"><small>Belum ada penjualan hari ini.</small></div>`}
    </div>
    <div class="cs-reset">
      ${cashierState.confirmReset
        ? `<span>Hapus semua data pesanan?</span>
           <button type="button" class="co-btn co-btn-ghost" onclick="cancelResetOrders()">Batal</button>
           <button type="button" class="co-btn co-btn-danger" onclick="doResetOrders()">Ya, hapus</button>`
        : `<button type="button" class="co-btn co-btn-ghost" onclick="askResetOrders()">Reset data pesanan</button>`}
    </div>`;
}

function renderCashier() {
  const t = cashierState.tab;
  const newCount = loadOrders().filter((o) => o.status === "new").length;
  const body = t === "pos" ? renderPosTab()
    : t === "menu" ? renderCashierMenuTab()
    : t === "summary" ? renderCashierSummaryTab()
    : renderCashierOrdersTab();

  return `
    <div class="screen cashier-screen">
      <div class="cashier-head">
        <div class="cashier-brand">SAFARI GARAGE</div>
        <h1 class="cashier-title">Mode Kasir <button type="button" class="pos-bell" onclick="toggleOrderSound()" aria-label="Suara pesanan masuk">${bellLabel()}</button></h1>
        <div class="cashier-sub">${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</div>
      </div>
      <div class="cashier-tabs" role="tablist">
        <button type="button" role="tab" class="cashier-tab ${t === "orders" ? "active" : ""}" onclick="setCashierTab('orders')">Pesanan${newCount ? `<span class="tab-badge">${newCount}</span>` : ""}</button>
        <button type="button" role="tab" class="cashier-tab ${t === "pos" ? "active" : ""}" onclick="setCashierTab('pos')">Buat Pesanan</button>
        <button type="button" role="tab" class="cashier-tab ${t === "menu" ? "active" : ""}" onclick="setCashierTab('menu')">Menu</button>
        <button type="button" role="tab" class="cashier-tab ${t === "summary" ? "active" : ""}" onclick="setCashierTab('summary')">Ringkasan</button>
      </div>
      <div class="cashier-scroll-area">${body}</div>
    </div>`;
}

/* pesanan baru / status berubah dari tab lain → segarkan layar yang relevan */
window.addEventListener("storage", (e) => {
  if (typeof MENU_KEY !== "undefined" && e.key === MENU_KEY) loadSavedMenu();
  else if (e.key !== ORDERS_KEY && e.key !== SOLDOUT_KEY) return;
  if (state.screen === "cashier" || state.screen === "confirmed" || state.screen === "home") render();
});
setInterval(() => {
  if (state.screen === "cashier" && cashierState.tab === "orders") render();
}, 5000);
