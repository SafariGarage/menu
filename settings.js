/* =====================================================================
   Safari Garage — PENGATURAN TOKO (tab Admin -> Pengaturan)
   1. Staf        : tambah kasir/admin, ganti email OTP, nonaktifkan (tabel staff_access)
   2. Pajak       : PPN & service charge, ikut masuk total, struk, omzet
   3. Pembayaran  : ganti teks QRIS, atur pesanan QRIS dari HP langsung lunas / tunggu kasir
   Plus: nomor pesanan berurutan dari Supabase (#DDMM-001).
   Pengaturan disimpan di Supabase (tabel app_state, key "settings") dan
   dibaca semua perangkat. Tanpa Supabase, tersimpan di perangkat ini saja.
   ===================================================================== */

const SETTINGS_KEY = "safari_settings_v1";
const SETTINGS_DEFAULT = {
  fees: {
    service: { on: false, label: "Service Charge", pct: 5 },
    ppn: { on: false, label: "PPN", pct: 11 }
  },
  payment: { qris: "", autoPaid: false }   // qris kosong = pakai QRIS bawaan (qris.js)
};

function settingsClean(raw) {
  const d = JSON.parse(JSON.stringify(SETTINGS_DEFAULT));
  raw = raw && typeof raw === "object" ? raw : {};
  const f = raw.fees || {}, p = raw.payment || {};
  ["service", "ppn"].forEach((k) => {
    const x = f[k] || {};
    d.fees[k].on = x.on === true;
    const pct = Number(x.pct);
    if (isFinite(pct) && pct >= 0 && pct <= 100) d.fees[k].pct = Math.round(pct * 100) / 100;
    if (typeof x.label === "string" && x.label.trim()) d.fees[k].label = x.label.trim().slice(0, 24);
  });
  d.payment.autoPaid = p.autoPaid === true;
  d.payment.qris = typeof p.qris === "string" ? p.qris : "";
  return d;
}

let APP_SETTINGS = settingsClean(storeGet(SETTINGS_KEY, null));
function getSettings() { return APP_SETTINGS; }

/* ---------- hitung pajak & service ----------
   Service charge dihitung dari subtotal, PPN dihitung dari (subtotal + service). */
function fmtPct(n) { return String(n).replace(".", ","); }

function calcFees(subtotal, cfg) {
  const f = cfg || getSettings().fees;
  const sPct = f.service.on ? f.service.pct : 0;
  const pPct = f.ppn.on ? f.ppn.pct : 0;
  const service = Math.round(subtotal * sPct / 100);
  const ppn = Math.round((subtotal + service) * pPct / 100);
  return {
    subtotal, service, ppn, total: subtotal + service + ppn,
    servicePct: sPct, ppnPct: pPct,
    serviceLabel: f.service.label, ppnLabel: f.ppn.label
  };
}

/* baris rincian di checkout pelanggan */
function feeRowsHtml(f) {
  let h = "";
  if (f.servicePct > 0) h += `<div class="summary-calc-row"><span>${escapeHtml(f.serviceLabel)} (${fmtPct(f.servicePct)}%)</span><span>${formatRp(f.service)}</span></div>`;
  if (f.ppnPct > 0) h += `<div class="summary-calc-row"><span>${escapeHtml(f.ppnLabel)} (${fmtPct(f.ppnPct)}%)</span><span>${formatRp(f.ppn)}</span></div>`;
  return h;
}

/* baris rincian di struk cetak (tabel) */
function receiptFeeRows(o) {
  const f = o && o.fees;
  if (!f || (!f.service && !f.ppn)) return "";
  let h = `<tr><td>Subtotal</td><td class="r">${formatRp(f.subtotal)}</td></tr>`;
  if (f.service) h += `<tr><td>${escapeHtml(f.serviceLabel)} ${fmtPct(f.servicePct)}%</td><td class="r">${formatRp(f.service)}</td></tr>`;
  if (f.ppn) h += `<tr><td>${escapeHtml(f.ppnLabel)} ${fmtPct(f.ppnPct)}%</td><td class="r">${formatRp(f.ppn)}</td></tr>`;
  return h;
}

/* rincian kecil di kartu pesanan kasir */
function orderFeeHtml(o) {
  const f = o && o.fees;
  if (!f || (!f.service && !f.ppn)) return "";
  const parts = [`Subtotal ${formatRp(f.subtotal)}`];
  if (f.service) parts.push(`${escapeHtml(f.serviceLabel)} ${formatRp(f.service)}`);
  if (f.ppn) parts.push(`${escapeHtml(f.ppnLabel)} ${formatRp(f.ppn)}`);
  return `<div class="co-fees">${parts.join(" &middot; ")}</div>`;
}

/* ---------- nomor pesanan berurutan (Supabase) ----------
   Format #DDMM-001, mulai 001 lagi tiap hari (jam Jakarta), sama untuk HP pelanggan & kasir.
   Kalau Supabase belum disetel / gangguan -> pakai penomoran lama (fallback) supaya pesanan tetap masuk. */
async function nextOrderNo(fallback) {
  if (!window.sbClient) return fallback();
  try {
    const r = await Promise.race([
      window.sbClient.rpc("next_order_no"),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000))
    ]);
    if (r && !r.error && typeof r.data === "string" && r.data) return r.data;
  } catch (e) {}
  return fallback();
}

/* ---------- sinkron ke Supabase ---------- */
function onSettingsChanged() {
  if (typeof state === "undefined") return;
  const posOpen = state.screen === "cashier" && typeof cashierState !== "undefined" && cashierState.tab === "pos";
  if (state.screen === "checkout" || (state.screen === "cashier" && !posOpen)) render();
}

async function pullSettings() {
  if (!window.sbClient) return false;
  try {
    const { data, error } = await window.sbClient.from("app_state").select("value").eq("key", "settings").maybeSingle();
    if (error || !data || !data.value) return false;
    const next = settingsClean(data.value);
    if (JSON.stringify(next) !== JSON.stringify(APP_SETTINGS)) {
      APP_SETTINGS = next; storeSet(SETTINGS_KEY, next);
      return true;
    }
  } catch (e) {}
  return false;
}
/* dipanggil sebelum pesanan dikirim, supaya tarif terbaru yang dipakai (maks 2,5 detik) */
window.refreshSettings = function () {
  return Promise.race([pullSettings(), new Promise((r) => setTimeout(() => r(false), 2500))]);
};
setInterval(() => { pullSettings().then((c) => c && onSettingsChanged()); }, 20000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) pullSettings().then((c) => c && onSettingsChanged());
});
pullSettings().then((c) => c && onSettingsChanged());

async function saveSettingsPatch(mutate) {
  await pullSettings();                                   // mulai dari data terbaru
  const next = JSON.parse(JSON.stringify(APP_SETTINGS));
  mutate(next);
  const clean = settingsClean(next);
  if (window.sbClient) {
    try {
      const r = await window.sbClient.from("app_state").upsert({ key: "settings", value: clean });
      if (r.error) return { ok: false, error: r.error.message };
    } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
  }
  APP_SETTINGS = clean; storeSet(SETTINGS_KEY, clean);
  return { ok: true };
}

/* ---------- style ---------- */
(function () {
  const s = document.createElement("style");
  s.textContent = `
  .co-fees{margin:6px 0 0;font-size:11px;color:var(--text-muted);font-weight:600}
  .st-row{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--border-subtle)}
  .st-row:last-child{border-bottom:0}.st-row.off{opacity:.55}
  .st-info{flex:1;min-width:0}.st-name{font-weight:800;font-size:14px}.st-mail{font-size:12px;color:var(--text-muted);word-break:break-all}
  .st-pill{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:var(--bg-pill);color:var(--espresso-mid);vertical-align:middle}
  .st-pill.admin{background:var(--espresso-dark);color:#FFFDF9}.st-pill.off{background:#F7E0DC;color:#B3402F}.st-pill.me{background:var(--bg-icon-warm);color:var(--caramel-deep)}
  .st-acts{display:flex;gap:6px;flex:none}.st-acts .co-btn{flex:none;padding:8px 12px;font-size:12px}
  .st-opt{display:block;width:100%;text-align:left;margin:0 0 8px;padding:12px;border-radius:12px;border:2px solid var(--border-subtle);background:#fff;cursor:pointer;font:inherit;color:inherit}
  .st-opt strong{display:block;font-size:14px}.st-opt small{display:block;margin-top:3px;font-size:12px;color:var(--text-muted);line-height:1.4}
  .st-opt.on{border-color:var(--caramel);background:var(--bg-icon-warm)}
  .st-fee-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px}
  .st-fee-head strong{font-size:14px}
  .st-qr{width:150px;margin:8px auto;border:1px solid var(--border-subtle);border-radius:10px;overflow:hidden}
  .st-center{text-align:center;font-size:12px;color:var(--text-muted)}
  .st-prev{margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--bg-icon-warm);font-size:12px;line-height:1.55}
  .st-help{font-size:12px;color:var(--text-muted);line-height:1.5;margin:10px 2px 0}
  .st-help summary{cursor:pointer;font-weight:700;color:var(--espresso-mid)}
  .st-ta{font-family:ui-monospace,Menlo,monospace;font-size:12px;word-break:break-all}`;
  document.head.appendChild(s);
})();

/* =====================================================================
   UI ADMIN
   ===================================================================== */
const SET = {
  sub: "staff",            // staff | fees | pay | more
  msg: "",                 // "ok:..." / "err:..."
  staff: [], staffLoaded: false, staffLoading: false, staffErr: "", me: "",
  form: null, formErr: "", confirmToggle: null, busy: false,
  fees: null,              // draft pajak
  qrisDraft: "", qrisConfirm: null
};

function setInSettings(sub) {
  return typeof state !== "undefined" && state.mode === "admin" && state.screen === "admin" &&
    typeof adminState !== "undefined" && adminState.tab === "settings" && adminState.view !== "form" && SET.sub === sub;
}
function setMsgHtml() {
  const m = SET.msg;
  return m ? `<div class="af-msg ${m.indexOf("ok:") === 0 ? "ok" : "err"}" role="status">${escapeHtml(m.slice(m.indexOf(":") + 1))}</div>` : "";
}
function setNeedSql(err, part) {
  return /does not exist|schema cache|42883|PGRST202/i.test(String(err && (err.message || err.code) || err))
    ? `Fungsi di Supabase belum terpasang. Jalankan ulang supabase-setup.sql (bagian ${part}).` : null;
}

function setSettingsSub(sub) {
  SET.sub = sub; SET.msg = ""; SET.form = null; SET.formErr = "";
  SET.confirmToggle = null; SET.fees = null; SET.qrisConfirm = null; SET.qrisDraft = "";
  if (typeof adminState !== "undefined") adminState.confirmResetMenu = false;
  render();
}

/* ------------------------------ STAF ------------------------------ */
async function loadStaff() {
  if (!window.sbClient || SET.staffLoading) return;
  SET.staffLoading = true;
  try {
    const s = await window.sbClient.auth.getSession();
    SET.me = ((s.data && s.data.session && s.data.session.user.email) || "").toLowerCase();
    const { data, error } = await window.sbClient.rpc("staff_list");
    if (error) throw error;
    SET.staff = data || []; SET.staffErr = "";
  } catch (e) {
    SET.staffErr = setNeedSql(e, 9) || (e && e.message) || String(e);
  }
  SET.staffLoaded = true; SET.staffLoading = false;
  if (setInSettings("staff")) render();
}

function openStaffForm(id) {
  SET.msg = ""; SET.formErr = ""; SET.confirmToggle = null;
  const s = id ? SET.staff.find((x) => x.id === id) : null;
  SET.form = s
    ? { id: s.id, username: s.username || "", email: s.email || "", role: s.role, active: s.is_active, self: !!SET.me && String(s.email).toLowerCase() === SET.me }
    : { id: null, username: "", email: "", role: "cashier", active: true, self: false };
  render();
}
function closeStaffForm() { SET.form = null; SET.formErr = ""; render(); }
function staffDraft(k, v) { if (SET.form) SET.form[k] = v; }

async function saveStaff() {
  const f = SET.form;
  if (!f || SET.busy) return;
  const username = f.username.trim().toLowerCase(), email = f.email.trim().toLowerCase();
  let err = "";
  if (!/^[a-z0-9_.-]{3,20}$/.test(username)) err = "Username 3-20 karakter: huruf kecil, angka, titik, strip, atau underscore.";
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err = "Format email tidak valid.";
  if (err) { SET.formErr = err; render(); return; }
  SET.busy = true; SET.formErr = ""; render();
  const { error } = await window.sbClient.rpc("staff_save", {
    p_id: f.id, p_username: username, p_email: email, p_role: f.role, p_active: f.active
  });
  SET.busy = false;
  if (error) { SET.formErr = setNeedSql(error, 9) || error.message; render(); return; }
  const wasNew = !f.id;
  SET.form = null;
  SET.msg = "ok:" + (wasNew ? `Staf "${username}" ditambahkan. Dia login lewat kode OTP yang dikirim ke ${email}.` : "Data staf disimpan.");
  await loadStaff(); render();
}

function askToggleStaff(id) {
  const s = SET.staff.find((x) => x.id === id);
  if (!s) return;
  if (s.is_active) { SET.confirmToggle = id; render(); } else doToggleStaff(id);
}
function cancelToggleStaff() { SET.confirmToggle = null; render(); }
async function doToggleStaff(id) {
  const s = SET.staff.find((x) => x.id === id);
  if (!s || SET.busy) return;
  SET.confirmToggle = null; SET.busy = true; SET.msg = ""; render();
  const { error } = await window.sbClient.rpc("staff_save", {
    p_id: s.id, p_username: s.username, p_email: s.email, p_role: s.role, p_active: !s.is_active
  });
  SET.busy = false;
  SET.msg = error ? "err:" + error.message : "ok:" + (s.is_active ? `"${s.username}" dinonaktifkan, langsung tidak bisa masuk.` : `"${s.username}" diaktifkan lagi.`);
  await loadStaff(); render();
}

function renderStaffForm() {
  const f = SET.form;
  return `
    <div class="af-card" style="margin-bottom:14px">
      <div class="cm-group-title" style="margin-bottom:0">${f.id ? "Ubah staf" : "Tambah staf"}</div>
      ${SET.formErr ? `<div class="af-msg err" role="alert">${escapeHtml(SET.formErr)}</div>` : ""}
      <label class="af-label" for="stUser">Username (dipakai di layar login)</label>
      <input id="stUser" data-keep="st-user" class="af-input" type="text" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="mis. budi" value="${escapeAttr(f.username)}" oninput="staffDraft('username', this.value)" />
      <label class="af-label" for="stMail">Email penerima kode OTP</label>
      <input id="stMail" data-keep="st-mail" class="af-input" type="email" autocapitalize="none" spellcheck="false" placeholder="nama@gmail.com" value="${escapeAttr(f.email)}" ${f.self ? "disabled" : ""} oninput="staffDraft('email', this.value)" />
      ${f.self ? `<small class="cm-hint">Email akunmu sendiri tidak bisa diganti dari sini (nanti kamu terkunci). Minta admin lain.</small>` : ""}
      <label class="af-label" for="stRole">Peran</label>
      <select id="stRole" class="af-input" ${f.self ? "disabled" : ""} onchange="staffDraft('role', this.value)">
        <option value="cashier" ${f.role === "cashier" ? "selected" : ""}>Kasir (hanya mode Kasir)</option>
        <option value="admin" ${f.role === "admin" ? "selected" : ""}>Admin (Kasir + Admin)</option>
      </select>
      <div class="co-actions af-save-row">
        <button type="button" class="co-btn co-btn-ghost" onclick="closeStaffForm()">Batal</button>
        <button type="button" class="co-btn co-btn-main" ${SET.busy ? "disabled" : ""} onclick="saveStaff()">${SET.busy ? "Menyimpan..." : "Simpan"}</button>
      </div>
    </div>`;
}

function renderStaffTab() {
  if (!window.sbClient) return `<div class="admin-warn">Kelola staf butuh Supabase. Isi SUPABASE_URL &amp; SUPABASE_ANON_KEY di otp-gate.js dulu.</div>`;
  if (!SET.staffLoaded && !SET.staffLoading) setTimeout(loadStaff, 0);
  const rows = SET.staff.map((s) => {
    const self = !!SET.me && String(s.email).toLowerCase() === SET.me;
    const asking = SET.confirmToggle === s.id;
    return `
      <div class="st-row ${s.is_active ? "" : "off"}">
        <div class="st-info">
          <div class="st-name">${escapeHtml(s.username || "(tanpa username)")}<span class="st-pill ${s.role === "admin" ? "admin" : ""}">${s.role === "admin" ? "Admin" : "Kasir"}</span>${s.is_active ? "" : `<span class="st-pill off">Nonaktif</span>`}${self ? `<span class="st-pill me">Kamu</span>` : ""}</div>
          <div class="st-mail">${escapeHtml(s.email)}</div>
          ${asking ? `<div class="af-msg err">Nonaktifkan "${escapeHtml(s.username || s.email)}"? Dia langsung tidak bisa masuk.</div>` : ""}
        </div>
        <div class="st-acts">
          ${asking
            ? `<button type="button" class="co-btn co-btn-ghost" onclick="cancelToggleStaff()">Batal</button><button type="button" class="co-btn co-btn-danger" onclick="doToggleStaff('${escapeAttr(s.id)}')">Ya</button>`
            : `<button type="button" class="co-btn co-btn-ghost" onclick="openStaffForm('${escapeAttr(s.id)}')">Ubah</button>${self ? "" : `<button type="button" class="co-btn co-btn-ghost" onclick="askToggleStaff('${escapeAttr(s.id)}')">${s.is_active ? "Matikan" : "Aktifkan"}</button>`}`}
        </div>
      </div>`;
  }).join("");
  return `
    ${setMsgHtml()}
    ${SET.form ? renderStaffForm() : `<button type="button" class="admin-add-btn" onclick="openStaffForm()">+ Tambah Staf</button>`}
    <p class="cm-hint">Staf masuk lewat username + kode OTP yang dikirim ke emailnya. Staf yang dinonaktifkan langsung tidak bisa masuk.</p>
    ${SET.staffErr ? `<div class="af-msg err">${escapeHtml(SET.staffErr)}</div>` : ""}
    <div class="af-card" style="padding-top:8px">
      ${SET.staffLoading && !SET.staff.length ? `<div class="cashier-empty"><small>Memuat...</small></div>`
        : rows || (SET.staffLoaded && !SET.staffErr ? `<div class="cashier-empty"><small>Belum ada staf.</small></div>` : "")}
    </div>`;
}

/* ------------------------------ PAJAK & BIAYA ------------------------------ */
function feesInit() {
  if (SET.fees) return;
  const f = getSettings().fees;
  SET.fees = {
    service: { on: f.service.on, label: f.service.label, pct: String(f.service.pct).replace(".", ",") },
    ppn: { on: f.ppn.on, label: f.ppn.label, pct: String(f.ppn.pct).replace(".", ",") }
  };
}
function parsePct(v) { const n = Number(String(v).replace(",", ".").trim()); return isFinite(n) ? n : NaN; }
function feesDraftCfg() {
  const c = (k) => ({ on: SET.fees[k].on, label: SET.fees[k].label || "", pct: Math.max(0, Math.min(100, parsePct(SET.fees[k].pct) || 0)) });
  return { service: c("service"), ppn: c("ppn") };
}
function feePreviewHtml() {
  const f = calcFees(50000, feesDraftCfg());
  if (!f.servicePct && !f.ppnPct) return `Contoh pesanan ${formatRp(50000)}: tanpa pajak / service, total ${formatRp(f.total)}.`;
  return `Contoh pesanan ${formatRp(f.subtotal)}` +
    (f.servicePct ? `<br>+ ${escapeHtml(f.serviceLabel)} ${fmtPct(f.servicePct)}% = ${formatRp(f.service)}` : "") +
    (f.ppnPct ? `<br>+ ${escapeHtml(f.ppnLabel)} ${fmtPct(f.ppnPct)}% = ${formatRp(f.ppn)}` : "") +
    `<br><strong>Total ${formatRp(f.total)}</strong>`;
}
function feeToggle(k) { feesInit(); SET.fees[k].on = !SET.fees[k].on; SET.msg = ""; render(); }
function feeField(k, field, v) {
  feesInit();
  SET.fees[k][field] = field === "pct" ? String(v).replace(/[^0-9.,]/g, "") : v;
  const el = document.getElementById("feePreview");
  if (el) el.innerHTML = feePreviewHtml();
}
async function saveFees() {
  feesInit();
  if (SET.busy) return;
  for (const k of ["service", "ppn"]) {
    const d = SET.fees[k], name = k === "ppn" ? "PPN" : "Service charge";
    if (!d.label.trim()) { SET.msg = `err:Nama ${name} tidak boleh kosong.`; render(); return; }
    if (d.on) {
      const n = parsePct(d.pct);
      if (!(n > 0 && n <= 100)) { SET.msg = `err:Persen ${name} harus lebih dari 0 dan maksimal 100 (atau matikan ${name}).`; render(); return; }
    }
  }
  SET.busy = true; SET.msg = ""; render();
  const cfg = {};
  ["service", "ppn"].forEach((k) => {
    const d = SET.fees[k], n = parsePct(d.pct);
    cfg[k] = { on: d.on, label: d.label.trim(), pct: isFinite(n) ? n : getSettings().fees[k].pct };
  });
  const r = await saveSettingsPatch((s) => { s.fees = cfg; });
  SET.busy = false;
  if (r.ok) { SET.fees = null; SET.msg = "ok:Tersimpan. Pesanan baru langsung memakai tarif ini di semua perangkat."; }
  else SET.msg = "err:Gagal menyimpan: " + r.error;
  render();
}

function renderFeeCard(k, title, hint) {
  const d = SET.fees[k];
  return `
    <div class="af-card" style="margin-bottom:12px">
      <div class="st-fee-head">
        <strong>${title}</strong>
        <button type="button" class="cm-toggle ${d.on ? "on" : ""}" role="switch" aria-checked="${d.on}" aria-label="${title}" onclick="feeToggle('${k}')"><span class="cm-knob"></span></button>
      </div>
      <small class="cm-hint" style="margin:4px 0 0;display:block">${hint}</small>
      <div class="af-row">
        <div>
          <label class="af-label" for="fee-${k}-label">Nama di struk</label>
          <input id="fee-${k}-label" data-keep="fee-${k}-label" class="af-input" type="text" maxlength="24" value="${escapeAttr(d.label)}" oninput="feeField('${k}','label',this.value)" />
        </div>
        <div>
          <label class="af-label" for="fee-${k}-pct">Persen (%)</label>
          <input id="fee-${k}-pct" data-keep="fee-${k}-pct" class="af-input" type="text" inputmode="decimal" value="${escapeAttr(d.pct)}" oninput="feeField('${k}','pct',this.value);this.value=this.value.replace(/[^0-9.,]/g,'')" />
        </div>
      </div>
    </div>`;
}

function renderFeesTab() {
  feesInit();
  return `
    ${setMsgHtml()}
    ${renderFeeCard("service", "Service charge", "Biaya layanan, dihitung dari subtotal menu.")}
    ${renderFeeCard("ppn", "PPN / pajak", "Dihitung dari subtotal + service charge (kalau service aktif).")}
    <div id="feePreview" class="st-prev">${feePreviewHtml()}</div>
    <button type="button" class="co-btn co-btn-main af-full" ${SET.busy ? "disabled" : ""} onclick="saveFees()">${SET.busy ? "Menyimpan..." : "Simpan Pajak & Biaya"}</button>
    <p class="st-help">Berlaku untuk pesanan baru (HP pelanggan &amp; Buat Pesanan di kasir), dan ikut masuk ke total, struk, dan omzet. Pesanan yang sudah masuk tidak berubah. Kalau dua-duanya mati, baris pajak tidak tampil di checkout.</p>
    ${window.sbClient ? "" : `<p class="st-help">Tanpa Supabase, pengaturan ini hanya tersimpan di perangkat ini.</p>`}`;
}

/* ------------------------------ PEMBAYARAN ------------------------------ */
function qrisActiveInfo() {
  const custom = getSettings().payment.qris;
  const c = custom ? qrisCheck(custom) : null;
  if (c && c.ok) return { custom: true, name: c.name, city: c.city };
  const d = qrisCheck(QRIS_STATIC);
  return { custom: false, name: d.name || "-", city: d.city || "" };
}
function qrisInput(v) { SET.qrisDraft = v; }
function qrisAskSave() {
  const c = qrisCheck(SET.qrisDraft);
  if (!c.ok) { SET.msg = "err:" + c.error; SET.qrisConfirm = null; render(); return; }
  if (c.s === qrisActiveStatic()) { SET.msg = "err:QRIS ini sama dengan yang sedang aktif."; render(); return; }
  SET.msg = ""; SET.qrisConfirm = c; render();
}
function qrisCancel() { SET.qrisConfirm = null; render(); }
async function qrisDoSave() {
  const c = SET.qrisConfirm;
  if (!c || SET.busy) return;
  SET.busy = true; render();
  const r = await saveSettingsPatch((s) => { s.payment.qris = c.s; });
  SET.busy = false; SET.qrisConfirm = null;
  if (r.ok) { SET.qrisDraft = ""; SET.msg = `ok:QRIS diganti ke ${c.name}. Pembayaran QRIS berikutnya masuk ke rekening ini.`; }
  else SET.msg = "err:Gagal menyimpan: " + r.error;
  render();
}
async function qrisUseDefault() {
  if (SET.busy) return;
  SET.busy = true; render();
  const r = await saveSettingsPatch((s) => { s.payment.qris = ""; });
  SET.busy = false;
  SET.msg = r.ok ? "ok:Kembali memakai QRIS bawaan." : "err:Gagal menyimpan: " + r.error;
  render();
}
async function setAutoPaid(on) {
  if (SET.busy || getSettings().payment.autoPaid === on) return;
  SET.busy = true; SET.msg = ""; render();
  const r = await saveSettingsPatch((s) => { s.payment.autoPaid = on; });
  SET.busy = false;
  SET.msg = r.ok ? "ok:" + (on ? "Pesanan QRIS dari HP sekarang langsung Lunas." : "Pesanan QRIS dari HP sekarang menunggu konfirmasi kasir.") : "err:Gagal menyimpan: " + r.error;
  render();
}

function renderPayTab() {
  const info = qrisActiveInfo(), auto = getSettings().payment.autoPaid, c = SET.qrisConfirm;
  return `
    ${setMsgHtml()}
    <div class="cm-group-title">QRIS toko</div>
    <div class="af-card">
      <div class="st-center" style="margin-top:12px">QRIS aktif <span class="st-pill ${info.custom ? "me" : ""}">${info.custom ? "Kustom" : "Bawaan"}</span></div>
      <div style="text-align:center;font-weight:800;font-size:15px;margin-top:4px">${escapeHtml(info.name)}${info.city ? ` <span style="font-weight:600;color:var(--text-muted)">&middot; ${escapeHtml(info.city)}</span>` : ""}</div>
      <div class="st-qr">${qrisSvg(10000)}</div>
      <div class="st-center">Contoh QR dengan nominal ${formatRp(10000)}</div>
      ${c ? `
        <div class="af-msg err" style="margin-top:14px">Ganti QRIS ke <strong>${escapeHtml(c.name)}</strong>${c.city ? ` (${escapeHtml(c.city)})` : ""}? Semua pembayaran QRIS berikutnya akan masuk ke rekening ini. Pastikan nama merchantnya benar.</div>
        <div class="co-actions">
          <button type="button" class="co-btn co-btn-ghost" onclick="qrisCancel()">Batal</button>
          <button type="button" class="co-btn co-btn-danger" ${SET.busy ? "disabled" : ""} onclick="qrisDoSave()">${SET.busy ? "Menyimpan..." : "Ya, ganti QRIS"}</button>
        </div>`
      : `
        <label class="af-label" for="qrisText">Ganti QRIS (tempel teks hasil scan stiker QRIS baru)</label>
        <textarea id="qrisText" data-keep="qris-text" class="af-input st-ta" rows="4" spellcheck="false" placeholder="00020101021126..." oninput="qrisInput(this.value)">${escapeHtml(SET.qrisDraft)}</textarea>
        <button type="button" class="co-btn co-btn-main af-full" onclick="qrisAskSave()">Periksa &amp; Ganti QRIS</button>
        ${info.custom ? `<button type="button" class="co-btn co-btn-ghost af-full" ${SET.busy ? "disabled" : ""} onclick="qrisUseDefault()">Pakai QRIS bawaan lagi</button>` : ""}
        <details class="st-help"><summary>Cara dapat teks QRIS</summary>
          Scan stiker QRIS toko pakai aplikasi pembaca QR biasa (kamera / Google Lens), bukan aplikasi bank. Salin teks hasilnya yang diawali <b>000201</b>, lalu tempel di atas. Sistem mengecek formatnya dan menampilkan nama merchant sebelum diganti.
        </details>`}
    </div>

    <div class="cm-group-title">Pesanan QRIS dari HP pelanggan</div>
    <div class="af-card" style="padding-top:14px">
      <button type="button" class="st-opt ${auto ? "" : "on"}" onclick="setAutoPaid(false)">
        <strong>Tunggu konfirmasi kasir (disarankan)</strong>
        <small>Pesanan masuk &ldquo;Belum bayar&rdquo;. Kasir tekan Terima Pembayaran setelah cek notifikasi bank.</small>
      </button>
      <button type="button" class="st-opt ${auto ? "on" : ""}" onclick="setAutoPaid(true)">
        <strong>Langsung Lunas</strong>
        <small>Pesanan QRIS dari HP langsung dianggap lunas. Praktis, tapi pelanggan bisa memesan tanpa benar-benar membayar, dan omzet ikut tercatat.</small>
      </button>
      <small class="cm-hint" style="margin:0">Berlaku untuk pesanan baru. Pesanan dari kasir (Buat Pesanan) tidak terpengaruh.</small>
    </div>`;
}

/* ------------------------------ LAINNYA ------------------------------ */
function renderMoreTab() {
  return `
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
    <button type="button" class="co-btn co-btn-main af-full" style="margin-top:18px" onclick="lockAdmin()">Keluar dari Admin</button>`;
}

/* ------------------------------ panel utama ------------------------------ */
function renderSettingsPanel() {
  const chips = [["staff", "Staf"], ["fees", "Pajak & Biaya"], ["pay", "Pembayaran"], ["more", "Lainnya"]];
  const body = SET.sub === "fees" ? renderFeesTab()
    : SET.sub === "pay" ? renderPayTab()
    : SET.sub === "more" ? renderMoreTab()
    : renderStaffTab();
  return `
    <div class="cashier-chips" style="margin-top:2px">
      ${chips.map(([k, l]) => `<button type="button" class="filter-chip ${SET.sub === k ? "active" : ""}" onclick="setSettingsSub('${k}')">${l}</button>`).join("")}
    </div>
    ${body}`;
}
