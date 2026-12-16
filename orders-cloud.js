/* =====================================================================
   Safari Garage — Pesanan & status "habis" lewat Supabase
   - HP pelanggan  : kirim pesanan -> tabel orders, lalu pantau statusnya
   - Kasir / Admin : lihat semua pesanan masuk, ubah status / bayar / batal
   ===================================================================== */
(function () {
  const sb = () => window.sbClient;
  if (!sb()) return;                                  // tanpa Supabase: tetap pakai localStorage

  const isStaffMode = () => typeof state !== "undefined" && (state.mode === "kasir" || state.mode === "admin");
  const snap = new Map();                             // id -> JSON terakhir yang ada di cloud
  let inflight = 0, lastPushAt = 0, seenInit = false;
  const seen = new Set();

  function rerender() {
    if (typeof state === "undefined") return;
    if (state.screen === "cashier" && typeof cashierState !== "undefined" && cashierState.tab === "pos") return;
    if (state.screen === "cashier" || state.screen === "confirmed" || state.screen === "home") render();
  }

  /* ---------- PELANGGAN: kirim pesanan ke cloud ---------- */
  const origSubmit = window.submitOrderToCashier;
  window.submitOrderToCashier = function (order) {
    origSubmit(order);                                // simpan lokal (struk) seperti biasa
    if (isStaffMode()) return;                        // kasir: dikirim lewat saveOrders di bawah
    const o = loadOrders().find((x) => x.id === order.id);
    if (!o) return;
    sb().from("orders").insert({ id: o.id, status: o.status, paid: !!o.paid, data: o }).then((r) => {
      if (r.error) showToast("Pesanan gagal terkirim ke kasir: " + r.error.message);
    });
  };

  /* ---------- PELANGGAN: pantau status pesanannya ---------- */
  async function pollCustomerStatus() {
    if (isStaffMode()) return;
    const list = loadOrders();
    const ids = list.filter((o) => o.status !== "done" && o.status !== "cancelled").map((o) => o.id);
    if (!ids.length) return;
    const { data, error } = await sb().rpc("order_status", { p_ids: ids });
    if (error || !data) return;
    let changed = false;
    data.forEach((r) => {
      const o = list.find((x) => x.id === r.id);
      if (o && (o.status !== r.status || !!o.paid !== !!r.paid)) {
        o.status = r.status; o.paid = !!r.paid;
        if (r.status === "done") o.doneAt = o.doneAt || Date.now();
        changed = true;
      }
    });
    if (changed) { storeSet(ORDERS_KEY, list); rerender(); }
  }

  /* ---------- KASIR / ADMIN: ambil semua pesanan ---------- */
  async function pollStaffOrders() {
    if (!isStaffMode() || inflight || Date.now() - lastPushAt < 2500) return;
    const { data, error } = await sb().from("orders").select("status,paid,data")
      .order("created_at", { ascending: false }).limit(500);
    if (error || !data) return;
    const list = data.map((r) => Object.assign({}, r.data, { status: r.status, paid: !!r.paid }));
    snap.clear();
    list.forEach((o) => snap.set(o.id, JSON.stringify(o)));
    if (seenInit) {                                   // pesanan baru dari pelanggan -> bunyi
      const fresh = list.filter((x) => !seen.has(x.id) && x.status === "new");
      if (fresh.length && window.onNewOrders) window.onNewOrders(fresh);
    }
    list.forEach((x) => seen.add(x.id)); seenInit = true;
    const before = JSON.stringify(loadOrders());
    if (before !== JSON.stringify(list)) { storeSet(ORDERS_KEY, list); rerender(); }
  }

  /* ---------- KASIR / ADMIN: simpan perubahan ke cloud ---------- */
  const origSave = window.saveOrders;
  window.saveOrders = function (list) {
    origSave(list);
    if (!isStaffMode()) return;
    const rows = [], keep = new Set();
    list.forEach((o) => {
      keep.add(o.id);
      const j = JSON.stringify(o);
      if (snap.get(o.id) !== j) rows.push({ id: o.id, status: o.status, paid: !!o.paid, data: o, _j: j });
    });
    const gone = [...snap.keys()].filter((id) => !keep.has(id));
    if (!rows.length && !gone.length) return;
    inflight++; lastPushAt = Date.now();
    (async () => {
      try {
        if (rows.length) {
          const r = await sb().from("orders").upsert(rows.map(({ _j, ...x }) => x));
          if (r.error) throw r.error;
          rows.forEach((x) => snap.set(x.id, x._j));
        }
        if (gone.length) {
          const d = await sb().from("orders").delete().in("id", gone);
          if (d.error) throw d.error;
          gone.forEach((id) => snap.delete(id));
        }
      } catch (e) {
        showToast("Gagal simpan ke Supabase: " + ((e && e.message) || e));
      } finally { inflight--; lastPushAt = Date.now(); }
    })();
  };

  /* ---------- STATUS "HABIS" ---------- */
  window.cloudSaveSoldOut = function (list) {
    if (!isStaffMode()) return;
    sb().from("app_state").upsert({ key: "soldout", value: list }).then((r) => {
      if (r.error) showToast("Gagal simpan status habis: " + r.error.message);
    });
  };
  async function pollSoldOut() {
    const { data, error } = await sb().from("app_state").select("value").eq("key", "soldout").maybeSingle();
    if (error || !data || !Array.isArray(data.value)) return;
    if (JSON.stringify(getSoldOut()) !== JSON.stringify(data.value)) { storeSet(SOLDOUT_KEY, data.value); rerender(); }
  }

  setInterval(pollStaffOrders, 4000);
  setInterval(pollCustomerStatus, 5000);
  setInterval(pollSoldOut, 8000);
  pollSoldOut();
  window.cloudRefreshOrders = pollStaffOrders;
})();
