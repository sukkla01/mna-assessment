import { sb, esc } from "./sb.js?v=9";

const app = document.getElementById("app");
// ลิงก์จากอีเมลเชิญ/รีเซ็ตรหัสผ่าน จะมี type=invite หรือ type=recovery ใน URL
const authHash = (window.__authHash || location.hash).slice(1);
const linkType = new URLSearchParams(authHash).get("type") || new URLSearchParams(location.search).get("type");

const IC = {
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  shield: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
};
const pwField = (id, label, ac, extra = "") => `<label class="auth-field"><span>${label}</span>
  <div class="auth-input pw">${IC.lock}<input type="password" id="${id}" autocomplete="${ac}" placeholder="••••••••" required ${extra}>
  <button type="button" class="eye" data-for="${id}" aria-label="แสดงรหัสผ่าน">${IC.eye}</button></div></label>`;
function bindEyes() {
  app.querySelectorAll(".eye").forEach((b) => b.onclick = () => {
    const i = document.getElementById(b.dataset.for); const show = i.type === "password";
    i.type = show ? "text" : "password"; b.innerHTML = show ? IC.eyeOff : IC.eye;
    b.setAttribute("aria-label", show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"); i.focus();
  });
}
const busy = (btn, text) => { btn.disabled = true; btn.innerHTML = `<span class="spin"></span>${text}`; };
const msg = (err, info) => (err ? `<div class="err" role="alert">⚠️ <span>${esc(err)}</span></div>` : "") + (info ? `<div class="note">✉️ <span>${esc(info)}</span></div>` : "");
const secure = `<p class="auth-secure">${IC.shield}เชื่อมต่อแบบเข้ารหัส · เฉพาะเจ้าหน้าที่ที่ได้รับเชิญ</p>`;

function loginView(err = "", info = "", email = "") {
  app.innerHTML = `<h1>ยินดีต้อนรับกลับ 👋</h1>
    <p class="sub">เข้าสู่ระบบเพื่อดู dashboard ผลการประเมิน</p>
    <form id="f" novalidate>
      <label class="auth-field"><span>อีเมล</span>
        <div class="auth-input">${IC.mail}<input type="email" id="email" autocomplete="username" inputmode="email" placeholder="name@hospital.go.th" required value="${esc(email)}"></div></label>
      ${pwField("pw", "รหัสผ่าน", "current-password")}
      <div class="auth-row"><a href="#" id="forgot">ลืมรหัสผ่าน?</a></div>
      ${msg(err, info)}
      <button class="btn auth-btn" id="go">เข้าสู่ระบบ</button>
    </form>${secure}`;
  bindEyes();
  const emailEl = document.getElementById("email");
  (email ? document.getElementById("pw") : emailEl).focus({ preventScroll: true });
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    const em = emailEl.value.trim(), pw = document.getElementById("pw").value;
    if (!em || !pw) return loginView("กรุณากรอกอีเมลและรหัสผ่าน", "", em);
    busy(document.getElementById("go"), "กำลังเข้าสู่ระบบ...");
    const { error } = await sb.auth.signInWithPassword({ email: em, password: pw });
    if (error) return loginView(/fetch|network/i.test(error.message) ? "เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง", "", em);
    await afterLogin(em);
  };
  document.getElementById("forgot").onclick = async (e) => {
    e.preventDefault();
    const em = emailEl.value.trim();
    if (!em) return loginView("กรอกอีเมลก่อน แล้วกด 'ลืมรหัสผ่าน?' อีกครั้ง");
    const redirectTo = location.origin + location.pathname;
    await sb.auth.resetPasswordForEmail(em, { redirectTo });
    loginView("", "ถ้าอีเมลนี้มีบัญชีอยู่ ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว", em);
  };
}

function setPasswordView(err = "") {
  app.innerHTML = `<h1>ตั้งรหัสผ่าน 🔑</h1>
    <p class="sub">ตั้งรหัสผ่านสำหรับเข้า dashboard (อย่างน้อย 8 ตัวอักษร)</p>
    <form id="f">
      ${pwField("pw", "รหัสผ่านใหม่", "new-password", 'minlength="8"')}
      ${pwField("pw2", "ยืนยันรหัสผ่าน", "new-password", 'minlength="8"')}
      ${msg(err)}
      <button class="btn auth-btn" id="go">บันทึกรหัสผ่าน</button>
    </form>${secure}`;
  bindEyes();
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    const pw = document.getElementById("pw").value;
    if (pw.length < 8) return setPasswordView("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
    if (pw !== document.getElementById("pw2").value) return setPasswordView("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
    busy(document.getElementById("go"), "กำลังบันทึก...");
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return setPasswordView("ตั้งรหัสผ่านไม่สำเร็จ: " + error.message);
    history.replaceState(null, "", location.pathname);
    await afterLogin();
  };
}

async function afterLogin(email = "") {
  const { data: ok } = await sb.rpc("is_staff");
  if (!ok) { await sb.auth.signOut(); return loginView("บัญชีนี้ยังไม่ได้รับสิทธิ์เจ้าหน้าที่ กรุณาติดต่อผู้ดูแลระบบ", "", email); }
  location.replace("dashboard.html");
}

(async () => {
  const { data } = await sb.auth.getSession();
  if (data.session && (linkType === "invite" || linkType === "recovery")) return setPasswordView();
  if (data.session) return afterLogin();
  const errDesc = new URLSearchParams(authHash).get("error_description");
  loginView(errDesc ? "ลิงก์หมดอายุหรือใช้ไปแล้ว กรุณากด 'ลืมรหัสผ่าน' เพื่อขอลิงก์ใหม่" : "");
})();
