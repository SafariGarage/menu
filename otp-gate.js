/* =====================================================================
   Safari Garage — Gerbang OTP untuk mode Kasir & Admin (Supabase Auth)
   Kode OTP 6 digit dikirim ke email staf yang terdaftar di tabel
   public.staff_access (lihat supabase-setup.sql).
   ===================================================================== */

/* >>>>>>>>>>>>>>>>  ISI 2 BARIS INI (dari Supabase)  <<<<<<<<<<<<<<<<<<<
   Supabase Dashboard -> Project Settings -> API
     - Project URL        -> https://bpugsxrrfcltgrxizwyy.supabase.co
     - anon public key    -> sb_publishable_0I8UUIpB2cHbjQ02DpMmqQ_yJfWsvii
   (JANGAN pakai service_role key di sini!)                              */
const SUPABASE_URL = "https://bpugsxrrfcltgrxizwyy.supabase.co";        // contoh: https://abcdxyz.supabase.co
const SUPABASE_ANON_KEY = "sb_publishable_0I8UUIpB2cHbjQ02DpMmqQ_yJfWsvii"; // diawali eyJ...
/* >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>> */

(function initSafariOtpGate() {
  const configured =
    SUPABASE_URL.indexOf("http") === 0 &&
    SUPABASE_ANON_KEY.indexOf("ISI_") !== 0 &&
    window.supabase && typeof window.supabase.createClient === "function";
  if (configured) window.sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  let pendingRole = null, pendingCallback = null, pendingEmail = null, resendTimer = null;

  const inp = "width:100%; box-sizing:border-box; padding:11px; border-radius:10px; border:1px solid rgba(255,255,255,0.2); background:#09090b; color:#fff; font-size:15px;";
  document.body.insertAdjacentHTML("beforeend", `
    <div id="safariOtpOverlay" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.68); z-index:99999; align-items:center; justify-content:center; padding:16px; backdrop-filter:blur(4px);">
      <div style="width:100%; max-width:380px; background:#18181b; color:#fafafa; border:1px solid rgba(255,255,255,0.14); border-radius:16px; padding:24px; box-shadow:0 20px 45px rgba(0,0,0,0.45); font-family:inherit;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <span style="font-size:12px; font-weight:700; letter-spacing:1px; text-transform:uppercase; padding:4px 10px; border-radius:999px; background:rgba(245,158,11,0.18); color:#fbbf24;">LOGIN STAF</span>
          <button type="button" id="otpCloseBtn" aria-label="Tutup" style="background:none; border:none; color:#a1a1aa; font-size:22px; cursor:pointer; line-height:1;">&times;</button>
        </div>
        <h3 id="otpModalTitle" style="margin:0 0 14px; font-size:19px; font-weight:700;">Masuk Mode Kasir</h3>
        <label for="otpUser" style="display:block; font-size:12px; color:#d4d4d8; margin-bottom:6px;">Username</label>
        <input id="otpUser" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="contoh: rido" style="${inp} margin-bottom:12px;" />
        <label for="otpCodeInput" style="display:block; font-size:12px; color:#d4d4d8; margin-bottom:6px;">Kode OTP</label>
        <div style="display:flex; gap:8px; margin-bottom:12px;">
          <input id="otpCodeInput" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="${inp} flex:1; min-width:0; text-align:center; letter-spacing:6px; font-weight:700;" />
          <button type="button" id="otpSendBtn" style="padding:0 14px; border-radius:10px; border:none; background:#f59e0b; color:#111; font-weight:700; font-size:13px; cursor:pointer; white-space:nowrap;">Kirim OTP</button>
        </div>
        <button type="button" id="otpVerifyBtn" style="width:100%; padding:12px 14px; border-radius:10px; border:none; background:#22c55e; color:#052e16; font-weight:700; font-size:14px; cursor:pointer;">Login</button>
        <p id="otpStatusMsg" style="margin:12px 0 0; font-size:12px; color:#fbbf24; min-height:18px; text-align:center; line-height:1.4;"></p>
      </div>
    </div>`);

  const $ = (id) => document.getElementById(id);
  const overlay = $("safariOtpOverlay"), userIn = $("otpUser"), codeIn = $("otpCodeInput");
  const sendBtn = $("otpSendBtn"), verifyBtn = $("otpVerifyBtn"), statusMsg = $("otpStatusMsg");
  const roleLabel = () => (pendingRole === "admin" ? "admin" : "kasir");

  function setStatus(t, err) { statusMsg.style.color = err ? "#f87171" : "#fbbf24"; statusMsg.textContent = t; }
  function mask(e) { const [a, b] = e.split("@"); return a.slice(0, 1) + "***@" + b; }

  function startCooldown(sec) {
    let left = sec;
    sendBtn.disabled = true; sendBtn.style.opacity = "0.6";
    clearInterval(resendTimer);
    const tick = () => {
      if (left <= 0) { clearInterval(resendTimer); sendBtn.disabled = false; sendBtn.style.opacity = "1"; sendBtn.textContent = "Kirim ulang"; return; }
      sendBtn.textContent = left + "d"; left -= 1;
    };
    tick(); resendTimer = setInterval(tick, 1000);
  }

  // Cari email staf dari username (hanya kalau username terdaftar untuk peran itu)
  async function lookupEmail(username) {
    const { data, error } = await window.sbClient.rpc("staff_lookup", {
      p_username: username, p_mode: pendingRole === "admin" ? "admin" : "kasir"
    });
    if (error) { setStatus("Gagal cek username: " + error.message, true); return null; }
    if (!data) {
      setStatus('"' + username + '" bukan ' + roleLabel() + " atau tidak terdaftar sebagai " + roleLabel() + ".", true);
      return null;
    }
    return data;
  }

  sendBtn.addEventListener("click", async () => {
    if (!window.sbClient) return;
    const username = userIn.value.trim();
    if (!username) { setStatus("Isi username dulu.", true); return; }
    sendBtn.disabled = true; setStatus("Mengecek username...");
    const email = await lookupEmail(username);
    if (!email) { sendBtn.disabled = false; return; }
    pendingEmail = email;
    setStatus("Mengirim OTP...");
    const { error } = await window.sbClient.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) { sendBtn.disabled = false; setStatus("Gagal kirim OTP: " + error.message, true); return; }
    codeIn.focus();
    setStatus("OTP terkirim ke " + mask(email) + ". Cek inbox / spam.");
    startCooldown(60);
  });

  async function doLogin() {
    const token = codeIn.value.trim();
    if (!userIn.value.trim()) { setStatus("Isi username dulu.", true); return; }
    if (!pendingEmail) { setStatus('Tekan "Kirim OTP" dulu.', true); return; }
    if (token.length < 6) { setStatus("Masukkan 6 digit kode OTP.", true); return; }
    verifyBtn.disabled = true; setStatus("Memverifikasi...");
    const { error } = await window.sbClient.auth.verifyOtp({ email: pendingEmail, token, type: "email" });
    if (error) { verifyBtn.disabled = false; setStatus("Kode OTP salah atau kadaluwarsa.", true); return; }
    const { data: ok } = await window.sbClient.rpc("is_authorized_staff", { required_role: pendingRole });
    verifyBtn.disabled = false;
    if (!ok) { await window.sbClient.auth.signOut(); setStatus("Akun ini tidak punya izin " + roleLabel() + ".", true); return; }
    overlay.style.display = "none";
    const cb = pendingCallback; pendingCallback = null;
    if (typeof cb === "function") cb(pendingRole);
  }
  verifyBtn.addEventListener("click", doLogin);
  codeIn.addEventListener("keydown", (e) => { if (e.key === "Enter") doLogin(); });
  $("otpCloseBtn").addEventListener("click", () => { overlay.style.display = "none"; pendingCallback = null; });

  /* Dipanggil setMode() di cashier.js. role: "cashier" | "admin" */
  window.requestRoleAccessWithOtp = async function (role, onSuccess) {
    pendingRole = role === "admin" ? "admin" : "cashier";
    pendingCallback = onSuccess; pendingEmail = null;
    $("otpModalTitle").textContent = role === "admin" ? "Masuk Mode Admin" : "Masuk Mode Kasir";
    userIn.value = ""; codeIn.value = "";
    clearInterval(resendTimer); sendBtn.disabled = false; sendBtn.style.opacity = "1"; sendBtn.textContent = "Kirim OTP";
    setStatus("");
    if (!window.sbClient) {
      overlay.style.display = "flex";
      setStatus("Supabase belum disetel. Isi SUPABASE_URL & SUPABASE_ANON_KEY di otp-gate.js.", true);
      return false;
    }
    try { // sudah login di perangkat ini & punya izin? langsung masuk
      const { data: { session } } = await window.sbClient.auth.getSession();
      if (session) {
        const { data: ok } = await window.sbClient.rpc("is_authorized_staff", { required_role: pendingRole });
        if (ok) { pendingCallback = null; if (typeof onSuccess === "function") onSuccess(pendingRole); return true; }
      }
    } catch (e) {}
    overlay.style.display = "flex";
    userIn.focus();
    return false;
  };

  window.logoutSafariStaff = async function () { if (window.sbClient) await window.sbClient.auth.signOut(); };
})();
