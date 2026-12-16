/* =====================================================================
   Safari Garage — Mode Admin
   Atur harga, tambah menu (dengan foto), hapus menu.
   Data menu disimpan di localStorage (browser yang sama).
   ===================================================================== */

const MENU_KEY = "safari_menu_v1";
const PIN_KEY = "safari_admin_pin_v1";
const DEFAULT_PIN = "1234";
const MENU_TAGS = ["", "Best Seller", "Signature", "Customer Favorite", "Must Try", "New"];

/* salinan menu bawaan, untuk fitur "Reset menu" */
const DEFAULT_MENU = JSON.parse(JSON.stringify(MENU_DATA));

const adminState = {
  unlocked: false,
  tab: "omzet",           // omzet | menu | settings
  view: "list",           // list | form
  editingId: null,
  draft: null,
  formError: "",
  pinError: "",
  settingsMsg: "",
  pendingDelete: null,
  confirmResetMenu: false
};

/* ---------- penyimpanan menu ---------- */
function loadSavedMenu() {
  const saved = storeGet(MENU_KEY, null);
  if (saved && Array.isArray(saved.Coffee) && Array.isArray(saved.Bakery)) {
    MENU_DATA.Coffee = saved.Coffee;
    MENU_DATA.Bakery = saved.Bakery;
  }
}

function persistMenu() {
  if (window.cloudSaveMenu) { window.cloudSaveMenu(); return true; }   // Supabase
  const payload = { Coffee: MENU_DATA.Coffee, Bakery: MENU_DATA.Bakery };
  memStore[MENU_KEY] = payload;
  try {
    window.localStorage.setItem(MENU_KEY, JSON.stringify(payload));
    return true;
  } catch (e) {
    return false;
  }
}

function persistMenuOrWarn() {
  if (!persistMenu()) {
    showToast("Penyimpanan browser penuh. Perubahan belum tersimpan permanen.");
    return false;
  }
  return true;
}

if (!window.sbClient) loadSavedMenu();   // tanpa Supabase: pakai localStorage

function getAdminPin() { return storeGet(PIN_KEY, DEFAULT_PIN); }

/* ---------- util ---------- */
function digitsOnly(v) { return String(v || "").replace(/\D/g, ""); }
function fmtDigits(v) {
  const d = digitsOnly(v);
  return d ? Number(d).toLocaleString("id-ID") : "";
}
function slugify(name) {
  const base = String(name || "menu").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (base || "menu") + "-" + Date.now().toString(36);
}
function findMenuItem(id) {
  for (const cat of ["Coffee", "Bakery"]) {
    const item = MENU_DATA[cat].find((x) => x.id === id);
    if (item) return { item, cat };
  }
  return null;
}
function adminScrollTop() {
  const el = document.querySelector(".admin-scroll-area");
  if (el) el.scrollTop = 0;
}

/* foto: kecilkan & kompres supaya muat di penyimpanan browser */
function compressImage(file, maxSide) {
  maxSide = maxSide || 700;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.fillStyle = "#FFFDF9";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let q = 0.85;
        let out = cv.toDataURL("image/jpeg", q);
        while (out.length > 220000 && q > 0.45) {
          q -= 0.1;
          out = cv.toDataURL("image/jpeg", q);
        }
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- PIN ---------- */
function submitAdminPin() {
  const el = document.getElementById("adminPinInput");
  const val = el ? el.value.trim() : "";
  if (val && val === getAdminPin()) {
    adminState.unlocked = true;
    adminState.pinError = "";
    adminState.view = "list";
    adminState.tab = "menu";
  } else {
    adminState.pinError = "PIN salah. Coba lagi.";
  }
  render();
}

function lockAdmin() {
  adminState.unlocked = false;
  if (window.logoutSafariStaff) window.logoutSafariStaff();
  setMode("customer");
}

function changeAdminPin() {
  const cur = (document.getElementById("pinCur") || {}).value || "";
  const nw = (document.getElementById("pinNew") || {}).value || "";
  const cf = (document.getElementById("pinConf") || {}).value || "";
  if (cur !== getAdminPin()) { adminState.settingsMsg = "err:PIN saat ini salah."; render(); return; }
  if (!/^\d{4,8}$/.test(nw)) { adminState.settingsMsg = "err:PIN baru harus 4-8 angka."; render(); return; }
  if (nw !== cf) { adminState.settingsMsg = "err:Konfirmasi PIN tidak sama."; render(); return; }
  storeSet(PIN_KEY, nw);
  adminState.settingsMsg = "ok:PIN berhasil diganti.";
  render();
}

/* ---------- harga cepat ---------- */
function adminQuickPrice(id, raw) {
  const found = findMenuItem(id);
  if (!found) return;
  const price = Number(digitsOnly(raw));
  if (!price) {
    showToast("Harga tidak valid.");
    render();
    return;
  }
  found.item.price = price;
  let msg = `Harga ${found.item.name} diperbarui`;
  if (Number(found.item.strikePrice) && Number(found.item.strikePrice) <= price) {
    found.item.strikePrice = 0;
    msg += " (harga coret dihapus)";
  }
  persistMenuOrWarn();
  showToast(msg);
  render();
}

/* ---------- form tambah / edit ---------- */
function openAdminForm(id) {
  adminState.formError = "";
  if (id) {
    const f = findMenuItem(id);
    if (!f) return;
    adminState.editingId = id;
    adminState.draft = {
      name: f.item.name,
      category: f.cat,
      price: String(f.item.price || ""),
      strike: Number(f.item.strikePrice) > 0 ? String(f.item.strikePrice) : "",
      desc: f.item.fullDesc || f.item.shortDesc || "",
      tag: f.item.tag || "",
      image: f.item.image || ""
    };
  } else {
    adminState.editingId = null;
    adminState.draft = { name: "", category: "Coffee", price: "", strike: "", desc: "", tag: "", image: "" };
  }
  adminState.view = "form";
  render();
  adminScrollTop();
}

function closeAdminForm() {
  adminState.view = "list";
  adminState.draft = null;
  adminState.editingId = null;
  adminState.formError = "";
  render();
}

function adminSetDraft(key, val) {
  if (adminState.draft) adminState.draft[key] = val;
}

function adminPriceInput(el, key) {
  const d = digitsOnly(el.value);
  adminSetDraft(key, d);
  el.value = d ? Number(d).toLocaleString("id-ID") : "";
}

function onAdminPhoto(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (!/^image\//.test(file.type)) {
    showToast("File harus berupa gambar.");
    return;
  }
  showToast("Memproses foto...");
  compressImage(file).then((dataUrl) => {
    if (!adminState.draft) return;
    adminState.draft.image = dataUrl;
    render();
  }).catch(() => showToast("Foto tidak bisa dibaca. Coba file lain."));
}

function removeAdminPhoto() {
  if (!adminState.draft) return;
  adminState.draft.image = "";
  render();
}

function saveAdminForm() {
  const d = adminState.draft;
  if (!d) return;
  const name = d.name.trim();
  const price = Number(digitsOnly(d.price));
  const strike = Number(digitsOnly(d.strike)) || 0;

  let err = "";
  if (!name) err = "Nama menu wajib diisi.";
  else if (!price) err = "Harga wajib diisi.";
  else if (strike && strike <= price) err = "Harga coret harus lebih besar dari harga jual (atau kosongkan).";
  if (err) {
    adminState.formError = err;
    render();
    adminScrollTop();
    return;
  }

  const desc = d.desc.trim();
  const isCoffee = d.category === "Coffee";

  if (adminState.editingId) {
    const f = findMenuItem(adminState.editingId);
    if (!f) { closeAdminForm(); return; }
    const it = f.item;
    it.name = name;
    it.price = price;
    it.strikePrice = strike;
    it.tag = d.tag;
    it.shortDesc = desc;
    it.fullDesc = desc;
    it.image = d.image;
    it.isCoffee = isCoffee;
    if (f.cat !== d.category) {
      MENU_DATA[f.cat].splice(MENU_DATA[f.cat].indexOf(it), 1);
      MENU_DATA[d.category].push(it);
    }
  } else {
    MENU_DATA[d.category].push({
      id: slugify(name),
      name,
      badgeType: "classic",
      subLabel: "",
      price,
      strikePrice: strike,
      rating: "",
      kcal: "",
      tag: d.tag,
      shortDesc: desc,
      fullDesc: desc,
      isCoffee,
      image: d.image
    });
  }

  persistMenuOrWarn();
  const wasEdit = !!adminState.editingId;
  adminState.view = "list";
  adminState.draft = null;
  adminState.editingId = null;
  adminState.formError = "";
  showToast(wasEdit ? "Perubahan menu disimpan" : "Menu baru ditambahkan");
  render();
  adminScrollTop();
}

/* ---------- hapus & reset ---------- */
function askDeleteMenu(id) { adminState.pendingDelete = id; render(); }
function cancelDeleteMenu() { adminState.pendingDelete = null; render(); }
function confirmDeleteMenu() {
  const f = findMenuItem(adminState.pendingDelete);
  adminState.pendingDelete = null;
  if (f) {
    MENU_DATA[f.cat].splice(MENU_DATA[f.cat].indexOf(f.item), 1);
    const out = getSoldOut().filter((x) => x !== f.item.id);
    storeSet(SOLDOUT_KEY, out);
    if (window.cloudSaveSoldOut) window.cloudSaveSoldOut(out);
    persistMenuOrWarn();
    showToast(`${f.item.name} dihapus dari menu`);
  }
  render();
}

function askResetMenu() { adminState.confirmResetMenu = true; render(); }
function cancelResetMenu() { adminState.confirmResetMenu = false; render(); }
function doResetMenu() {
  MENU_DATA.Coffee = JSON.parse(JSON.stringify(DEFAULT_MENU.Coffee));
  MENU_DATA.Bakery = JSON.parse(JSON.stringify(DEFAULT_MENU.Bakery));
  storeSet(SOLDOUT_KEY, []);
  if (window.cloudSaveSoldOut) window.cloudSaveSoldOut([]);
  persistMenuOrWarn();
  adminState.confirmResetMenu = false;
  showToast("Menu dikembalikan ke bawaan");
  render();
}

function setAdminTab(tab) {
  adminState.tab = tab;
  adminState.settingsMsg = "";
  adminState.confirmResetMenu = false;
  render();
}

/* ---------- tampilan ---------- */
const TRASH_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
const EDIT_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>';

function renderAdminLock() {
  return `
    <div class="screen admin-lock">
      <div class="cashier-head">
        <div class="cashier-brand">SAFARI GARAGE</div>
        <h1 class="cashier-title">Mode Admin</h1>
        <div class="cashier-sub">Masukkan PIN untuk melanjutkan</div>
      </div>
      <div class="admin-lock-card">
        <label class="af-label" for="adminPinInput">PIN Admin</label>
        <input id="adminPinInput" data-keep="pin" class="af-input af-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"
          onkeydown="if(event.key==='Enter'){submitAdminPin()}" />
        <div class="signup-error" role="alert">${escapeHtml(adminState.pinError)}</div>
        <button type="button" class="signup-btn" onclick="submitAdminPin()">Masuk</button>
        <button type="button" class="co-btn co-btn-ghost af-full" onclick="setMode('customer')">Kembali ke Pelanggan</button>
      </div>
    </div>`;
}

function renderAdminRow(item, cat) {
  return `
    <div class="am-row">
      <div class="am-top">
        <div class="cm-thumb">${productPhoto(item, 44)}</div>
        <div class="cm-info">
          <div class="cm-name">${escapeHtml(item.name)}</div>
          <div class="cm-price">${cat === "Coffee" ? "Coffee &amp; Drinks" : "Artisan Bakery"}${item.tag ? " &middot; " + escapeHtml(item.tag) : ""}</div>
        </div>
        <button type="button" class="am-icon-btn" aria-label="Edit ${escapeAttr(item.name)}" onclick="openAdminForm('${item.id}')">${EDIT_SVG}</button>
        <button type="button" class="am-icon-btn danger" aria-label="Hapus ${escapeAttr(item.name)}" onclick="askDeleteMenu('${item.id}')">${TRASH_SVG}</button>
      </div>
      <label class="am-price-field">
        <span>Harga jual</span>
        <div class="am-price-input">
          <em>Rp</em>
          <input type="text" inputmode="numeric" value="${fmtDigits(item.price)}" aria-label="Harga ${escapeAttr(item.name)}"
            onfocus="this.select()" onchange="adminQuickPrice('${item.id}', this.value)"
            onkeydown="if(event.key==='Enter'){this.blur()}" />
        </div>
      </label>
    </div>`;
}

function renderAdminMenuTab() {
  const group = (title, cat) => `
    <div class="cm-group-title">${title} <span class="chip-count">(${MENU_DATA[cat].length})</span></div>
    ${MENU_DATA[cat].length
      ? MENU_DATA[cat].map((it) => renderAdminRow(it, cat)).join("")
      : `<div class="cashier-empty"><small>Belum ada menu.</small></div>`}`;
  return `
    <button type="button" class="admin-add-btn" onclick="openAdminForm()">+ Tambah Menu</button>
    <p class="cm-hint">Ubah harga langsung di kolom harga (otomatis tersimpan), atau tekan ikon pensil untuk edit lengkap.</p>
    ${group("Coffee &amp; Drinks", "Coffee")}
    ${group("Artisan Bakery", "Bakery")}`;
}

function renderAdminSettingsTab() {
  const msg = adminState.settingsMsg;
  const isDefaultPin = getAdminPin() === DEFAULT_PIN;
  return `
    ${isDefaultPin ? `<div class="admin-warn">PIN masih bawaan. Ganti sekarang supaya pelanggan tidak bisa masuk ke Admin.</div>` : ""}
    <div class="cm-group-title">Ganti PIN</div>
    <div class="af-card">
      <label class="af-label" for="pinCur">PIN saat ini</label>
      <input id="pinCur" class="af-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" />
      <label class="af-label" for="pinNew">PIN baru (4-8 angka)</label>
      <input id="pinNew" class="af-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" />
      <label class="af-label" for="pinConf">Ulangi PIN baru</label>
      <input id="pinConf" class="af-input" type="password" inputmode="numeric" maxlength="8" autocomplete="off" />
      ${msg ? `<div class="af-msg ${msg.startsWith("ok:") ? "ok" : "err"}">${escapeHtml(msg.slice(msg.indexOf(":") + 1))}</div>` : ""}
      <button type="button" class="co-btn co-btn-main af-full" onclick="changeAdminPin()">Simpan PIN</button>
    </div>

    <div class="cm-group-title">Data menu</div>
    <div class="af-card">
      ${adminState.confirmResetMenu
        ? `<div class="af-msg err">Semua perubahan menu (harga, menu baru, foto) akan hilang dan kembali ke bawaan.</div>
           <div class="co-actions">
             <button type="button" class="co-btn co-btn-ghost" onclick="cancelResetMenu()">Batal</button>
             <button type="button" class="co-btn co-btn-danger" onclick="doResetMenu()">Ya, reset menu</button>
           </div>`
        : `<button type="button" class="co-btn co-btn-ghost af-full" onclick="askResetMenu()">Reset menu ke bawaan</button>`}
    </div>

    <button type="button" class="co-btn co-btn-main af-full" style="margin-top:18px" onclick="lockAdmin()">Kunci &amp; keluar dari Admin</button>`;
}

function renderAdminForm() {
  const d = adminState.draft;
  const isEdit = !!adminState.editingId;
  return `
    <div class="screen cashier-screen">
      <div class="cashier-head">
        <div class="cashier-brand">SAFARI GARAGE</div>
        <h1 class="cashier-title">${isEdit ? "Edit Menu" : "Tambah Menu"}</h1>
        <div class="cashier-sub">${isEdit ? escapeHtml(d.name) : "Isi detail menu baru"}</div>
      </div>
      <div class="admin-scroll-area">
        ${adminState.formError ? `<div class="af-msg err" role="alert">${escapeHtml(adminState.formError)}</div>` : ""}

        <div class="af-label">Foto menu</div>
        <div class="af-photo">
          <div class="af-photo-box">
            ${d.image
              ? `<img src="${escapeAttr(d.image)}" alt="Foto menu" />`
              : `<span>Belum ada foto</span>`}
          </div>
          <div class="af-photo-actions">
            <label class="co-btn co-btn-main af-file-btn">
              ${d.image ? "Ganti Foto" : "Pilih Foto"}
              <input type="file" accept="image/*" onchange="onAdminPhoto(this)" hidden />
            </label>
            ${d.image ? `<button type="button" class="co-btn co-btn-ghost" onclick="removeAdminPhoto()">Hapus</button>` : ""}
            <small>Foto otomatis dikecilkan agar hemat penyimpanan.</small>
          </div>
        </div>

        <label class="af-label" for="afName">Nama menu</label>
        <input id="afName" class="af-input" type="text" value="${escapeAttr(d.name)}" maxlength="40" oninput="adminSetDraft('name', this.value)" />

        <label class="af-label" for="afCat">Kategori</label>
        <select id="afCat" class="af-input" onchange="adminSetDraft('category', this.value)">
          <option value="Coffee" ${d.category === "Coffee" ? "selected" : ""}>Coffee &amp; Drinks</option>
          <option value="Bakery" ${d.category === "Bakery" ? "selected" : ""}>Artisan Bakery</option>
        </select>

        <div class="af-row">
          <div>
            <label class="af-label" for="afPrice">Harga jual (Rp)</label>
            <input id="afPrice" class="af-input" type="text" inputmode="numeric" value="${fmtDigits(d.price)}" oninput="adminPriceInput(this,'price')" />
          </div>
          <div>
            <label class="af-label" for="afStrike">Harga coret (opsional)</label>
            <input id="afStrike" class="af-input" type="text" inputmode="numeric" value="${fmtDigits(d.strike)}" oninput="adminPriceInput(this,'strike')" />
          </div>
        </div>

        <label class="af-label" for="afDesc">Deskripsi (opsional)</label>
        <textarea id="afDesc" class="af-input" rows="3" maxlength="260" oninput="adminSetDraft('desc', this.value)">${escapeHtml(d.desc)}</textarea>

        <label class="af-label" for="afTag">Label</label>
        <select id="afTag" class="af-input" onchange="adminSetDraft('tag', this.value)">
          ${MENU_TAGS.map((t) => `<option value="${escapeAttr(t)}" ${d.tag === t ? "selected" : ""}>${t || "Tanpa label"}</option>`).join("")}
        </select>
        ${isEdit && d.tag && MENU_TAGS.indexOf(d.tag) === -1 ? `<small class="cm-hint">Label lama &ldquo;${escapeHtml(d.tag)}&rdquo; akan diganti kalau kamu pilih label lain.</small>` : ""}

        <div class="co-actions af-save-row">
          <button type="button" class="co-btn co-btn-ghost" onclick="closeAdminForm()">Batal</button>
          <button type="button" class="co-btn co-btn-main" onclick="saveAdminForm()">${isEdit ? "Simpan Perubahan" : "Tambah ke Menu"}</button>
        </div>
      </div>
    </div>`;
}

function renderDeleteMenuModal() {
  const f = adminState.pendingDelete ? findMenuItem(adminState.pendingDelete) : null;
  if (!f) return "";
  return `
    <div class="modal-backdrop" onclick="cancelDeleteMenu()">
      <div class="remove-modal-card" onclick="event.stopPropagation()">
        <div class="remove-modal-title">Hapus menu ini?</div>
        <div class="remove-modal-item">${escapeHtml(f.item.name)}</div>
        <div class="remove-modal-actions">
          <button type="button" class="modal-choice-btn" onclick="cancelDeleteMenu()">Batal</button>
          <div class="modal-v-divider"></div>
          <button type="button" class="modal-choice-btn danger" onclick="confirmDeleteMenu()">Ya, hapus</button>
        </div>
      </div>
    </div>`;
}

function renderAdmin() {
  if (!adminState.unlocked) return renderAdminLock();
  if (adminState.view === "form" && adminState.draft) return renderAdminForm();

  const t = adminState.tab;
  return `
    <div class="screen cashier-screen">
      <div class="cashier-head">
        <div class="cashier-brand">SAFARI GARAGE</div>
        <h1 class="cashier-title">Mode Admin</h1>
        <div class="cashier-sub">${MENU_DATA.Coffee.length + MENU_DATA.Bakery.length} menu aktif</div>
      </div>
      <div class="cashier-tabs" role="tablist">
        <button type="button" role="tab" class="cashier-tab ${t === "omzet" ? "active" : ""}" onclick="setAdminTab('omzet')">Omzet</button>
        <button type="button" role="tab" class="cashier-tab ${t === "menu" ? "active" : ""}" onclick="setAdminTab('menu')">Kelola Menu</button>
        <button type="button" role="tab" class="cashier-tab ${t === "settings" ? "active" : ""}" onclick="setAdminTab('settings')">Pengaturan</button>
      </div>
      <div class="admin-scroll-area">${t === "settings" ? renderAdminSettingsTab() : t === "omzet" ? renderOmzetTab() : renderAdminMenuTab()}</div>
      ${renderDeleteMenuModal()}
    </div>`;
}
