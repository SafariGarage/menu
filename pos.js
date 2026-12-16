/* =====================================================================
   Safari Garage — KASIR: buat pesanan langsung (walk-in), bayar Cash/QRIS
   (hitung kembalian otomatis), cetak struk, dan suara pesanan masuk.
   ===================================================================== */

/* ---------- PENGATURAN YANG BISA LU UBAH ---------- */
const ORDER_SOUND_URL = "";      // kosong = bunyi "ding-dong" bawaan. Isi mis. "assets/notif.mp3" untuk ganti suara
const REMINDER_MS = 60000;       // ulangi bunyi tiap 60 dtk selama ada pesanan baru belum diproses. 0 = matikan
const RECEIPT_WIDTH_MM = 80;     // lebar kertas struk: 80 atau 58
const SHOP_NAME = "SAFARI GARAGE";
const SHOP_FOOTER = "Terima kasih, sampai jumpa lagi!";
/* -------------------------------------------------- */

const posState = { qty: {}, name: "", table: "", method: "Cash", cash: "", last: null };

/* ---------- util ---------- */
const posDigits = (v) => Number(String(v || "").replace(/\D/g, "")) || 0;
function posAllItems() {
  const out = [];
  ["Coffee", "Bakery"].forEach((cat) => MENU_DATA[cat].forEach((it) => out.push({ cat, it })));
  return out;
}
function posLines() {
  return posAllItems().filter((x) => posState.qty[x.it.id] > 0)
    .map((x) => ({ name: x.it.name, qty: posState.qty[x.it.id], unitPrice: x.it.price, spec: "" }));
}
function posSubtotal() { return posLines().reduce((s, l) => s + l.qty * l.unitPrice, 0); }
function posFees() { return calcFees(posSubtotal()); }          // subtotal + service + PPN (lihat Pengaturan)
function posTotal() { return posFees().total; }
let posBusy = false;                                              // cegah Simpan kepencet dua kali

/* ---------- style ---------- */
(function () {
  const css = `
  .cashier-tabs{overflow-x:auto}.cashier-tabs .cashier-tab{white-space:nowrap}
  .pos-bell{margin-left:8px;border:0;background:var(--bg-pill);border-radius:999px;padding:3px 9px;font-size:15px;cursor:pointer;vertical-align:middle}
  .pos-box{background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:14px;padding:12px;margin-bottom:12px}
  .pos-box label{display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin:0 0 4px}
  .pos-in{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:#fff;font-size:15px;margin-bottom:8px}
  .pos-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-subtle)}
  .pos-row:last-child{border-bottom:0}.pos-row.is-out{opacity:.45}
  .pos-nm{flex:1;min-width:0;font-weight:700;font-size:14px}.pos-nm small{display:block;font-weight:600;color:var(--text-muted);font-size:12px}
  .pos-step{display:flex;align-items:center;gap:8px}
  .pos-step button{width:32px;height:32px;border-radius:50%;border:0;background:var(--bg-pill);font-size:18px;font-weight:800;cursor:pointer;color:var(--espresso-dark)}
  .pos-step button.plus{background:var(--espresso-dark);color:#fff}.pos-step b{min-width:18px;text-align:center}
  .pos-seg{display:flex;gap:8px;margin-bottom:10px}
  .pos-seg button{flex:1;padding:11px;border-radius:11px;border:2px solid var(--border-subtle);background:#fff;font-weight:800;cursor:pointer}
  .pos-seg button.on{border-color:var(--caramel);background:var(--bg-icon-warm)}
  .pos-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
  .pos-chips button{padding:8px 12px;border-radius:999px;border:1px solid var(--border-subtle);background:#fff;font-weight:700;cursor:pointer}
  .pos-chips button.on{background:var(--espresso-dark);color:#fff}
  .pos-total{display:flex;justify-content:space-between;align-items:baseline;font-weight:800;margin:6px 0}.pos-total strong{font-size:22px}
  .pos-change{padding:12px;border-radius:12px;text-align:center;font-weight:800;background:var(--bg-icon-warm);margin-bottom:10px}
  .pos-change strong{display:block;font-size:26px}.pos-change.bad{background:#fbe3df;color:#B3402F}
  .pos-done{text-align:center;padding:18px 12px}.pos-done h2{margin:6px 0}.pos-done .big{font-size:30px;font-weight:800;margin:4px 0}
  .pos-done .co-btn{width:100%;margin-top:8px}`;
  const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
})();

/* ---------- aksi ---------- */
function posAdd(id, d) { posState.qty[id] = Math.max(0, (posState.qty[id] || 0) + d); render(); }
function posSetName(v) { posState.name = v; }
function posSetTable(v) { posState.table = v; }
function posSetMethod(m) { posState.method = m; render(); }
function posSetCash(v) { posState.cash = String(posDigits(v) || ""); posUpdateChange(); }
function posQuick(n) { posState.cash = String(n); render(); }
function posUpdateChange() {
  const el = document.getElementById("posChange"); if (!el) return;
  const total = posTotal(), got = posDigits(posState.cash), diff = got - total;
  el.className = "pos-change" + (got && diff < 0 ? " bad" : "");
  el.innerHTML = !got ? "Masukkan uang diterima"
    : diff < 0 ? `Uang kurang<strong>${formatRp(-diff)}</strong>`
    : `Kembalian<strong>${formatRp(diff)}</strong>`;
}
function posNew() { posState.qty = {}; posState.name = ""; posState.table = ""; posState.cash = ""; posState.last = null; render(); }

async function posSave() {
  if (posBusy) return;
  const lines = posLines(), fees = posFees(), total = fees.total;
  if (!lines.length) { showToast("Pilih menu dulu."); return; }
  let got = total, change = 0;
  if (posState.method === "Cash") {
    got = posDigits(posState.cash);
    if (got < total) { showToast("Uang diterima kurang " + formatRp(total - got)); return; }
    change = got - total;
  }
  posBusy = true; render();
  try {
    const now = new Date();
    const orderNo = await nextOrderNo(() => {
      const seq = loadOrders().filter((o) => o.source === "pos" && isToday(o.createdAt)).length + 1;
      return "#K-" + String(now.getDate()).padStart(2, "0") + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(seq).padStart(3, "0");
    });
    const order = {
      id: "p" + Date.now() + Math.floor(Math.random() * 1000),
      orderNo,
      guest: posState.name.trim() || "Walk-in",
      table: posState.table.trim() || "Kasir",
      items: lines, total, fees, method: posState.method, paid: true, status: "preparing",
      createdAt: Date.now(), source: "pos", cashReceived: got, change
    };
    const list = loadOrders(); list.push(order); saveOrders(list);
    posState.last = order;
    posBusy = false; render();
    printReceipt(order);
  } finally {
    if (posBusy) { posBusy = false; render(); }
  }
}

/* ---------- struk ---------- */
function receiptHtml(o) {
  const d = new Date(o.createdAt || Date.now());
  const dt = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) + " " + fmtTime(d);
  const rows = (o.items || []).map((it) =>
    `<tr><td colspan="2">${escapeHtml(it.name)}</td></tr><tr><td>&nbsp;&nbsp;${it.qty} x ${formatRp(it.unitPrice)}</td><td class="r">${formatRp(it.qty * it.unitPrice)}</td></tr>`).join("");
  const cash = o.method === "Cash" && o.cashReceived
    ? `<tr><td>Tunai</td><td class="r">${formatRp(o.cashReceived)}</td></tr><tr><td>Kembali</td><td class="r">${formatRp(o.change || 0)}</td></tr>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Struk ${escapeHtml(o.orderNo)}</title><style>
    @page{size:${RECEIPT_WIDTH_MM}mm auto;margin:0}
    body{width:${RECEIPT_WIDTH_MM - 8}mm;margin:0 auto;padding:4mm 0;font:12px/1.35 "Courier New",monospace;color:#000}
    h1{font-size:16px;text-align:center;margin:0}.c{text-align:center}.r{text-align:right}
    table{width:100%;border-collapse:collapse}hr{border:0;border-top:1px dashed #000;margin:6px 0}
    .tot td{font-weight:bold;font-size:14px}</style></head><body>
    <h1>${SHOP_NAME}</h1><div class="c">${dt}</div><hr>
    <div>No : ${escapeHtml(o.orderNo)}</div><div>Nama : ${escapeHtml(o.guest || "-")}</div><div>Meja : ${escapeHtml(o.table || "-")}</div><hr>
    <table>${rows}</table><hr>
    <table>${receiptFeeRows(o)}<tr class="tot"><td>TOTAL</td><td class="r">${formatRp(o.total)}</td></tr>
    <tr><td>Bayar</td><td class="r">${escapeHtml(o.method)}${o.paid ? "" : " (belum lunas)"}</td></tr>${cash}</table><hr>
    <div class="c">${SHOP_FOOTER}</div></body></html>`;
}
function printReceipt(o) {
  const old = document.getElementById("posPrintFrame"); if (old) old.remove();
  const f = document.createElement("iframe");
  f.id = "posPrintFrame"; f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(f);
  const doc = f.contentWindow.document; doc.open(); doc.write(receiptHtml(o)); doc.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { showToast("Gagal membuka cetak struk."); } }, 300);
}
function printOrderReceipt(id) { const o = loadOrders().find((x) => x.id === id); if (o) printReceipt(o); }

/* ---------- tampilan tab "Buat Pesanan" ---------- */
function renderPosTab() {
  if (posState.last) {
    const o = posState.last;
    return `<div class="pos-box pos-done">
      <div style="font-size:38px">&#10003;</div><h2>Pesanan tersimpan</h2>
      <div>${escapeHtml(o.orderNo)} &middot; ${escapeHtml(o.method)}</div>
      <div class="big">${formatRp(o.total)}</div>
      ${o.method === "Cash" ? `<div>Tunai ${formatRp(o.cashReceived)}</div><div class="big" style="color:var(--caramel-deep)">Kembalian ${formatRp(o.change)}</div>` : ""}
      <button type="button" class="co-btn co-btn-ghost" onclick="printOrderReceipt('${o.id}')">Cetak Struk Lagi</button>
      <button type="button" class="co-btn co-btn-main" onclick="posNew()">Pesanan Baru</button></div>`;
  }
  const total = posTotal();
  const block = (title, list) => `<div class="cm-group-title">${title}</div><div class="pos-box">${list.map((it) => {
    const out = isSoldOut(it.id), q = posState.qty[it.id] || 0;
    return `<div class="pos-row ${out ? "is-out" : ""}"><div class="pos-nm">${escapeHtml(it.name)}<small>${formatRp(it.price)}${out ? " &middot; Habis" : ""}</small></div>
      ${out ? "" : `<div class="pos-step">${q ? `<button type="button" onclick="posAdd('${it.id}',-1)">&minus;</button><b>${q}</b>` : ""}<button type="button" class="plus" onclick="posAdd('${it.id}',1)">+</button></div>`}</div>`;
  }).join("")}</div>`;

  let pay = "";
  if (posState.method === "Cash") {
    const cands = [total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000]
      .filter((v, i, a) => v >= total && v > 0 && a.indexOf(v) === i).slice(0, 4);
    const got = posDigits(posState.cash);
    pay = `<label for="posCash">Uang diterima</label>
      <input id="posCash" class="pos-in" data-keep="poscash" inputmode="numeric" placeholder="Rp 0" value="${posState.cash ? posDigits(posState.cash).toLocaleString("id-ID") : ""}" oninput="posSetCash(this.value)">
      <div class="pos-chips">${cands.map((v, i) => `<button type="button" class="${got === v ? "on" : ""}" onclick="posQuick(${v})">${i === 0 ? "Uang pas" : formatRp(v)}</button>`).join("")}</div>
      <div id="posChange" class="pos-change"></div>`;
  } else {
    pay = total > 0
      ? `<div style="max-width:260px;margin:0 auto 8px;border:1px solid var(--border-subtle);border-radius:12px;overflow:hidden">${qrisSvg(total)}</div>
         <div class="pos-change">Pelanggan scan QR di atas (nominal ${formatRp(total)} sudah terisi).<br>Simpan setelah notifikasi pembayaran masuk.</div>`
      : `<div class="pos-change">Pilih menu dulu untuk menampilkan QRIS.</div>`;
  }

  setTimeout(posUpdateChange, 0);
  return `
    <div class="pos-box">
      <label for="posName">Nama pelanggan (opsional)</label>
      <input id="posName" class="pos-in" data-keep="posname" placeholder="mis. Budi" value="${escapeAttr(posState.name)}" oninput="posSetName(this.value)">
      <label for="posTable">Meja / keterangan (opsional)</label>
      <input id="posTable" class="pos-in" data-keep="postable" placeholder="mis. Meja 3 / Bawa pulang" value="${escapeAttr(posState.table)}" oninput="posSetTable(this.value)" style="margin-bottom:0">
    </div>
    ${block("Coffee &amp; Drinks", MENU_DATA.Coffee)}
    ${block("Artisan Bakery", MENU_DATA.Bakery)}
    <div class="cm-group-title">Pembayaran</div>
    <div class="pos-box">
      ${(() => { const f = posFees(); return f.service || f.ppn ? `<div class="pos-total" style="font-weight:600;font-size:13px"><span>Subtotal</span><span>${formatRp(f.subtotal)}</span></div>`
        + (f.servicePct ? `<div class="pos-total" style="font-weight:600;font-size:13px"><span>${escapeHtml(f.serviceLabel)} ${fmtPct(f.servicePct)}%</span><span>${formatRp(f.service)}</span></div>` : "")
        + (f.ppnPct ? `<div class="pos-total" style="font-weight:600;font-size:13px"><span>${escapeHtml(f.ppnLabel)} ${fmtPct(f.ppnPct)}%</span><span>${formatRp(f.ppn)}</span></div>` : "") : ""; })()}
      <div class="pos-total"><span>Total</span><strong>${formatRp(total)}</strong></div>
      <div class="pos-seg">
        <button type="button" class="${posState.method === "Cash" ? "on" : ""}" onclick="posSetMethod('Cash')">Cash</button>
        <button type="button" class="${posState.method === "QRIS" ? "on" : ""}" onclick="posSetMethod('QRIS')">QRIS</button>
      </div>
      ${pay}
      <button type="button" class="co-btn co-btn-pay" style="width:100%" ${posBusy ? "disabled" : ""} onclick="posSave()">${posBusy ? "Menyimpan..." : "Simpan &amp; Cetak Struk"}</button>
    </div>`;
}

/* ---------- SUARA pesanan masuk ---------- */
let audioCtx = null;
const soundOn = () => localStorage.getItem("safari_sound") !== "off";
function unlockAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) {}
}
document.addEventListener("pointerdown", unlockAudio);

function playOrderSound(force) {
  if (!force && !soundOn()) return;
  if (ORDER_SOUND_URL) { try { new Audio(ORDER_SOUND_URL).play(); } catch (e) {} return; }
  unlockAudio(); if (!audioCtx) return;
  [[880, 0], [660, 0.28]].forEach(([freq, at]) => {           // "ding-dong"
    const t = audioCtx.currentTime + at, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.55);
  });
}
function bellLabel() { return soundOn() ? "&#128276;" : "&#128277;"; }
function toggleOrderSound() {
  localStorage.setItem("safari_sound", soundOn() ? "off" : "on");
  if (soundOn()) { playOrderSound(true); showToast("Suara pesanan masuk: ON"); } else showToast("Suara pesanan masuk: OFF");
  render();
}
window.onNewOrders = function (fresh) {                       // dipanggil orders-cloud.js
  playOrderSound();
  showToast("Pesanan baru " + fresh.map((o) => o.orderNo).join(", "));
};
if (REMINDER_MS > 0) {
  setInterval(() => {
    if (state.mode === "kasir" && loadOrders().some((o) => o.status === "new")) playOrderSound();
  }, REMINDER_MS);
}
