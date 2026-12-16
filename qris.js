/* =====================================================================
   Safari Garage — QRIS DINAMIS
   Nominal total pesanan otomatis terisi di QRIS, jadi pelanggan tinggal
   scan lalu bayar (tidak perlu mengetik harga).
   ===================================================================== */

/* QRIS statis toko (hasil baca dari stiker QRIS BCA). Jangan diubah kecuali ganti QRIS. */
const QRIS_STATIC = "00020101021126650013ID.CO.BCA.WWW011893600014000214862102150008850021486210303UKE51440014ID.CO.QRIS.WWW0215ID20232959909490303UKE5204599553033605802ID5923SUTERA PETINDO ABADI CV6007TANGSEL61051532662070703A0163041622";

/* true  = pesanan QRIS dari HP pelanggan langsung dianggap LUNAS (berisiko dipesan tanpa bayar)
   false = pesanan QRIS masuk "Belum bayar", kasir tekan "Terima Pembayaran" setelah cek notifikasi bank */
const QRIS_AUTO_PAID = false;

function qrisCrc16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/* teks QRIS dengan nominal (rupiah bulat) */
function qrisPayload(amount) {
  const amt = String(Math.round(Number(amount) || 0));
  let s = QRIS_STATIC.slice(0, -8);                       // buang "6304"+CRC lama
  s = s.replace("010211", "010212");                      // 11 = statis -> 12 = dinamis
  const tag54 = "54" + String(amt.length).padStart(2, "0") + amt;
  s = s.replace("5802ID", tag54 + "5802ID");              // tag nominal tepat sebelum kode negara
  s += "6304";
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
    const total = getCartSubtotal();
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
