/* =====================================================================
   Safari Garage — ADMIN: tab Omzet (hari ini, per bulan, per hari)
   Omzet = pesanan LUNAS yang tidak dibatalkan.
   ===================================================================== */
const OZ = { month: "", data: {}, loading: false, err: "", at: 0 };

(function () {
  const s = document.createElement("style");
  s.textContent = `.oz-month{display:flex;align-items:center;justify-content:space-between;margin:2px 0 12px}
  .oz-month button{width:38px;height:38px;border-radius:50%;border:0;background:var(--bg-pill);font-size:20px;cursor:pointer}
  .oz-month button:disabled{opacity:.35}.oz-month strong{font-size:16px}
  .oz-day{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:center;padding:6px 0;font-size:13px}
  .oz-bar{height:8px;border-radius:6px;background:var(--bg-pill);overflow:hidden}.oz-bar i{display:block;height:100%;background:var(--caramel)}
  .oz-note{font-size:11px;color:var(--text-muted);margin:10px 2px}`;
  document.head.appendChild(s);
})();

function ozNow() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
OZ.month = ozNow();

async function ozFetch(ym) {
  const [y, m] = ym.split("-").map(Number), a = new Date(y, m - 1, 1), b = new Date(y, m, 1);
  const map = (o, at) => ({ at, total: Number(o.total) || 0, ppn: Number(o.fees && o.fees.ppn) || 0, service: Number(o.fees && o.fees.service) || 0, method: o.method, paid: !!o.paid, status: o.status, items: o.items || [] });
  if (!window.sbClient) return loadOrders().filter((o) => o.createdAt >= a && o.createdAt < b).map((o) => map(o, new Date(o.createdAt)));
  const out = []; let from = 0;
  for (;;) {
    const { data, error } = await window.sbClient.from("orders").select("status,paid,created_at,data")
      .gte("created_at", a.toISOString()).lt("created_at", b.toISOString()).order("created_at").range(from, from + 999);
    if (error) throw error;
    data.forEach((r) => out.push(map(Object.assign({}, r.data, { status: r.status, paid: r.paid }), new Date(r.created_at))));
    if (data.length < 1000) break; from += 1000;
  }
  return out;
}
const ozInTab = () => typeof state !== "undefined" && state.mode === "admin" && adminState.unlocked && adminState.tab === "omzet" && adminState.view !== "form";

async function loadOmzet() {
  if (OZ.loading) return; OZ.loading = true;
  try {
    const cur = ozNow();
    OZ.data[cur] = await ozFetch(cur);
    if (OZ.month !== cur) OZ.data[OZ.month] = await ozFetch(OZ.month);
    OZ.err = ""; OZ.at = Date.now();
  } catch (e) { OZ.err = (e && e.message) || String(e); }
  OZ.loading = false;
  if (ozInTab()) render();
}
function ozShift(d) {
  const [y, m] = OZ.month.split("-").map(Number), n = new Date(y, m - 1 + d, 1);
  const ym = n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0");
  if (ym > ozNow()) return;
  OZ.month = ym; OZ.at = 0; render(); loadOmzet();
}
setInterval(() => { if (ozInTab()) loadOmzet(); }, 20000);

function renderOmzetTab() {
  if (!OZ.at && !OZ.loading) setTimeout(loadOmzet, 0);
  const cur = ozNow(), curRows = OZ.data[cur] || [], rows = OZ.data[OZ.month] || [];
  const good = (r) => r.paid && r.status !== "cancelled";
  const sum = (l) => l.reduce((s, r) => s + r.total, 0);
  const today = curRows.filter((r) => good(r) && r.at.toDateString() === new Date().toDateString());
  const mo = rows.filter(good);
  const unpaid = rows.filter((r) => !r.paid && r.status !== "cancelled");
  const avg = mo.length ? Math.round(sum(mo) / mo.length) : 0;
  const qris = sum(mo.filter((r) => r.method === "QRIS")), cash = sum(mo.filter((r) => r.method !== "QRIS"));
  const ppnSum = mo.reduce((s, r) => s + r.ppn, 0), svcSum = mo.reduce((s, r) => s + r.service, 0);

  const byDay = {};
  mo.forEach((r) => { const d = r.at.getDate(); byDay[d] = (byDay[d] || 0) + r.total; });
  const days = Object.keys(byDay).map(Number).sort((a, b) => b - a), max = Math.max(1, ...Object.values(byDay));
  const [y, m] = OZ.month.split("-").map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  const sold = {};
  mo.forEach((r) => r.items.forEach((it) => { sold[it.name] = (sold[it.name] || 0) + it.qty; }));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return `
    ${OZ.err ? `<div class="oz-note" style="color:#B3402F">Gagal memuat omzet: ${escapeHtml(OZ.err)}</div>` : ""}
    <div class="cs-grid">
      <div class="cs-card cs-wide"><span>Omzet hari ini</span><strong>${formatRp(sum(today))}</strong></div>
      <div class="cs-card"><span>Pesanan hari ini</span><strong>${today.length}</strong></div>
      <div class="cs-card"><span>Update</span><strong style="font-size:13px">${OZ.loading ? "memuat..." : OZ.at ? fmtTime(OZ.at) : "-"}</strong></div>
    </div>
    <div class="oz-month" style="margin-top:16px">
      <button type="button" onclick="ozShift(-1)" aria-label="Bulan sebelumnya">&lsaquo;</button><strong>${label}</strong>
      <button type="button" onclick="ozShift(1)" ${OZ.month >= cur ? "disabled" : ""} aria-label="Bulan berikutnya">&rsaquo;</button>
    </div>
    <div class="cs-grid">
      <div class="cs-card cs-wide"><span>Omzet bulan ${label}</span><strong>${formatRp(sum(mo))}</strong></div>
      <div class="cs-card"><span>Jumlah pesanan</span><strong>${mo.length}</strong></div>
      <div class="cs-card"><span>Rata-rata / pesanan</span><strong>${formatRp(avg)}</strong></div>
      <div class="cs-card"><span>QRIS</span><strong>${formatRp(qris)}</strong></div>
      <div class="cs-card"><span>Cash</span><strong>${formatRp(cash)}</strong></div>
      ${ppnSum ? `<div class="cs-card"><span>Termasuk PPN</span><strong>${formatRp(ppnSum)}</strong></div>` : ""}
      ${svcSum ? `<div class="cs-card"><span>Termasuk service</span><strong>${formatRp(svcSum)}</strong></div>` : ""}
      <div class="cs-card cs-wide" style="background:var(--bg-card);color:inherit"><span style="color:var(--text-muted)">Belum dibayar bulan ini</span><strong style="font-size:18px">${formatRp(sum(unpaid))}</strong></div>
    </div>
    <div class="cm-group-title">Omzet per hari</div>
    <div class="cs-top" style="padding:6px 12px">
      ${days.length ? days.map((d) => `<div class="oz-day"><span>${d} ${new Date(y, m - 1, d).toLocaleDateString("id-ID", { month: "short" })}</span><div class="oz-bar"><i style="width:${Math.round(byDay[d] / max * 100)}%"></i></div><strong>${formatRp(byDay[d])}</strong></div>`).join("")
        : `<div class="cashier-empty"><small>${OZ.loading ? "Memuat..." : "Belum ada omzet di bulan ini."}</small></div>`}
    </div>
    <div class="cm-group-title">Menu terlaris bulan ini</div>
    <div class="cs-top">
      ${top.length ? top.map(([n, q], i) => `<div class="cs-top-row"><span class="cs-rank">${i + 1}</span><span class="cs-top-name">${escapeHtml(n)}</span><span class="cs-top-qty">${q} terjual</span></div>`).join("")
        : `<div class="cashier-empty"><small>Belum ada penjualan.</small></div>`}
    </div>
    <p class="oz-note">Omzet dihitung dari pesanan yang sudah lunas dan tidak dibatalkan, termasuk PPN dan service charge kalau aktif. Tombol "Reset data pesanan" di Kasir akan ikut menghapus data omzet.</p>`;
}
