/* =====================================================================
   Safari Garage — QRIS DINAMIS
   Nominal total pesanan otomatis terisi di QRIS, jadi pelanggan tinggal
   scan lalu bayar (tidak perlu mengetik harga).
   ===================================================================== */

/* QRIS statis bawaan (stiker QRIS BCA). Bisa diganti dari Admin -> Pengaturan -> Pembayaran,
   jadi file ini tidak perlu diedit lagi kalau pindah rekening. */
const QRIS_STATIC = "00020101021126650013ID.CO.BCA.WWW011893600014000214862102150008850021486210303UKE51440014ID.CO.QRIS.WWW0215ID20232959909490303UKE5204599553033605802ID5923SUTERA PETINDO ABADI CV6007TANGSEL61051532662070703A0163041622";

/* QRIS yang dipakai sekarang: dari pengaturan admin kalau ada & valid, kalau tidak pakai bawaan */
function qrisActiveStatic() {
  try {
    if (typeof getSettings === "function") {
      const q = getSettings().payment.qris;
      if (q && qrisCheck(q).ok) return q;
    }
  } catch (e) {}
  return QRIS_STATIC;
}

function qrisCrc16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/* pecah teks QRIS (format TLV: 2 digit tag + 2 digit panjang + isi). null kalau formatnya rusak */
function qrisParse(str) {
  const out = []; let i = 0;
  while (i < str.length) {
    if (i + 4 > str.length) return null;
    const tag = str.substr(i, 2), len = str.substr(i + 2, 2);
    if (!/^\d\d$/.test(tag) || !/^\d\d$/.test(len)) return null;
    const n = Number(len);
    if (i + 4 + n > str.length) return null;
    out.push({ tag, val: str.substr(i + 4, n) });
    i += 4 + n;
  }
  return out;
}

/* periksa teks QRIS statis. Return { ok, error, name, city } */
function qrisCheck(raw) {
  const s = String(raw || "").replace(/[\r\n\t]+/g, "").trim();   // spasi di tengah (nama merchant) harus tetap
  if (!s) return { ok: false, error: "Teks QRIS masih kosong." };
  if (s.indexOf("000201") !== 0) return { ok: false, error: "Teks QRIS harus diawali 000201. Pastikan yang disalin hasil scan stiker QRIS, bukan link atau gambar." };
  const tlv = qrisParse(s);
  if (!tlv) return { ok: false, error: "Teks QRIS terpotong atau ada karakter yang salah. Salin ulang secara utuh." };
  const get = (t) => { const x = tlv.find((y) => y.tag === t); return x ? x.val : ""; };
  if (get("01") !== "11") return { ok: false, error: get("01") === "12" ? "Ini QRIS dinamis (sudah ada nominal). Pakai QRIS statis dari stiker toko." : "Jenis QRIS tidak dikenali." };
  if (get("58") !== "ID") return { ok: false, error: "Kode negara QRIS harus ID." };
  if (!get("59")) return { ok: false, error: "Nama merchant tidak ditemukan di teks QRIS." };
  if (tlv[tlv.length - 1].tag !== "63") return { ok: false, error: "Kode pengaman (CRC) di akhir teks tidak ditemukan." };
  if (tlv.some((x) => x.tag === "54")) return { ok: false, error: "QRIS ini sudah memuat nominal. Pakai QRIS statis (tanpa nominal)." };
  if (qrisCrc16(s.slice(0, -4)) !== s.slice(-4).toUpperCase()) return { ok: false, error: "Kode pengaman (CRC) tidak cocok. Teks QRIS kemungkinan salah salin." };
  return { ok: true, s, name: get("59"), city: get("60") };
}

/* teks QRIS dengan nominal (rupiah bulat) */
function qrisPayload(amount) {
  const amt = String(Math.round(Number(amount) || 0));
  const tlv = qrisParse(qrisActiveStatic()).filter((x) => x.tag !== "63" && x.tag !== "54");
  tlv.forEach((x) => { if (x.tag === "01") x.val = "12"; });          // 11 = statis -> 12 = dinamis
  const at = tlv.findIndex((x) => Number(x.tag) > 54);                // tag nominal (54) tepat sebelum tag 55+
  tlv.splice(at === -1 ? tlv.length : at, 0, { tag: "54", val: amt });
  let s = tlv.map((x) => x.tag + String(x.val.length).padStart(2, "0") + x.val).join("") + "6304";
  return s + qrisCrc16(s);
}

/* gambar QR (SVG) dari teks */
function qrisSvg(amount, sizePx) {
  if (typeof qrcode !== "function") return '<div style="padding:18px;text-align:center;font-size:13px">QR belum termuat. Cek koneksi internet lalu muat ulang halaman.</div>';
  const qr = qrcode(0, "M");
  qr.addData(qrisPayload(amount));
  qr.make();
  const n = qr.getModuleCount(), q = 4;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += "M" + (c + q) + " " + (r + q) + "h1v1h-1z";
  const w = sizePx ? ` width="${sizePx}" height="${sizePx}"` : ' style="width:100%;height:auto;display:block"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}"${w} shape-rendering="crispEdges" role="img" aria-label="QRIS"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/* tombol "Download QRIS" di checkout: simpan QR bernominal jadi gambar PNG
   (pelanggan yang bayar dari HP yang sama bisa upload gambar ini di aplikasi bank) */
window.downloadQris = function () {
  try {
    const total = (typeof calcFees === "function" ? calcFees(getCartSubtotal()).total : getCartSubtotal());
    const svg = qrisSvg(total, 640);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = 640; cv.height = 640;
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 640, 640); ctx.drawImage(img, 0, 0, 640, 640);
      const a = document.createElement("a");
      a.href = cv.toDataURL("image/png"); a.download = "QRIS-Safari-Garage-" + total + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      showToast("QRIS tersimpan. Buka aplikasi bank/e-wallet, pilih upload dari galeri.");
    };
    img.onerror = () => showToast("Gagal menyimpan QRIS.");
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  } catch (e) { showToast("Gagal menyimpan QRIS."); }
};
