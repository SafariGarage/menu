/* =====================================================================
   Safari Garage — Menu tersimpan di Supabase (tabel menu_items)
   Admin tambah/ubah/hapus -> langsung tampil di semua perangkat,
   tanpa edit repo/GitHub. Foto diupload ke bucket "menu-images".
   ===================================================================== */
(function () {
  const TABLE = "menu_items", BUCKET = "menu-images";
  const sb = () => window.sbClient;
  let saving = false, queued = false, refreshTimer = null;

  function canRerender() {
    if (typeof state === "undefined") return false;
    if (state.screen === "admin") return typeof adminState === "undefined" || adminState.view !== "form";
    return state.screen === "home" || state.screen === "cashier";
  }

  async function loadCloudMenu() {
    if (!sb()) return;
    const { data, error } = await sb().from(TABLE).select("id,category,sort_order,data").order("sort_order");
    if (error || !data || !data.length) return;           // kosong -> pakai menu bawaan
    const out = { Coffee: [], Bakery: [] };
    data.forEach((r) => { if (out[r.category]) out[r.category].push(r.data); });
    MENU_DATA.Coffee = out.Coffee;
    MENU_DATA.Bakery = out.Bakery;
    if (canRerender()) render();
  }

  async function saveCloudMenu() {
    if (saving) { queued = true; return; }
    saving = true;
    try {
      for (const cat of ["Coffee", "Bakery"]) {
        for (const it of MENU_DATA[cat]) {            // foto baru -> upload ke Storage
          if (typeof it.image === "string" && it.image.indexOf("data:") === 0) {
            const blob = await (await fetch(it.image)).blob();
            const path = it.id + "-" + Date.now() + ".jpg";
            const up = await sb().storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: true });
            if (up.error) throw up.error;
            it.image = sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
          }
        }
      }
      const rows = []; let n = 0;
      ["Coffee", "Bakery"].forEach((cat) => MENU_DATA[cat].forEach((it) => rows.push({ id: it.id, category: cat, sort_order: n++, data: it })));
      const up = await sb().from(TABLE).upsert(rows);
      if (up.error) throw up.error;
      const ex = await sb().from(TABLE).select("id");
      const keep = new Set(rows.map((r) => r.id));
      const gone = (ex.data || []).map((r) => r.id).filter((id) => !keep.has(id));
      if (gone.length) { const d = await sb().from(TABLE).delete().in("id", gone); if (d.error) throw d.error; }
      showToast("Menu tersimpan — langsung tampil di semua perangkat");
    } catch (e) {
      showToast("Gagal simpan ke Supabase: " + ((e && e.message) || e));
    } finally {
      saving = false;
      if (queued) { queued = false; saveCloudMenu(); }
    }
  }
  window.cloudSaveMenu = saveCloudMenu;

  if (sb()) {
    loadCloudMenu();
    sb().channel("menu-live")
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => { if (!saving) loadCloudMenu(); }, 500);
      })
      .subscribe();
  }
})();
