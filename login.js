import { sb, esc } from "./sb.js";

const app = document.getElementById("app");
// ลิงก์จากอีเมลเชิญ/รีเซ็ตรหัสผ่าน จะมี type=invite หรือ type=recovery ใน URL
const authHash = (window.__authHash || location.hash).slice(1);
const linkType = new URLSearchParams(authHash).get("type") || new URLSearchParams(location.search).get("type");

function loginView(err = "", info = "") {
  app.innerHTML = `<h1 style="font-size:1.3rem">เข้าสู่ระบบเจ้าหน้าที่</h1>
    <form id="f">
      <label class="field"><span>อีเมล</span><input type="email" id="email" autocomplete="username" required></label>
      <label class="field"><span>รหัสผ่าน</span><input type="password" id="pw" autocomplete="current-password" required></label>
      ${err ? `<div class="err">${esc(err)}</div>` : ""}${info ? `<div class="note">${esc(info)}</div>` : ""}
      <button class="btn block" id="go">เข้าสู่ระบบ</button>
    </form>
    <p style="text-align:center;margin-top:14px"><a href="#" id="forgot">ลืมรหัสผ่าน</a></p>`;
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById("go"); go.disabled = true; go.textContent = "กำลังเข้าสู่ระบบ...";
    const { error } = await sb.auth.signInWithPassword({
      email: document.getElementById("email").value.trim(), password: document.getElementById("pw").value,
    });
    if (error) return loginView("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    await afterLogin();
  };
  document.getElementById("forgot").onclick = async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    if (!email) return loginView("กรอกอีเมลก่อน แล้วกด 'ลืมรหัสผ่าน' อีกครั้ง");
    const redirectTo = location.origin + location.pathname;
    await sb.auth.resetPasswordForEmail(email, { redirectTo });
    loginView("", "ถ้าอีเมลนี้มีบัญชีอยู่ ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว");
  };
}

function setPasswordView(err = "") {
  app.innerHTML = `<h1 style="font-size:1.3rem">ตั้งรหัสผ่าน</h1>
    <p class="muted">ตั้งรหัสผ่านสำหรับเข้า dashboard (อย่างน้อย 8 ตัวอักษร)</p>
    <form id="f">
      <label class="field"><span>รหัสผ่านใหม่</span><input type="password" id="pw" autocomplete="new-password" minlength="8" required></label>
      <label class="field"><span>ยืนยันรหัสผ่าน</span><input type="password" id="pw2" autocomplete="new-password" minlength="8" required></label>
      ${err ? `<div class="err">${esc(err)}</div>` : ""}
      <button class="btn block">บันทึกรหัสผ่าน</button>
    </form>`;
  document.getElementById("f").onsubmit = async (e) => {
    e.preventDefault();
    const pw = document.getElementById("pw").value;
    if (pw.length < 8) return setPasswordView("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
    if (pw !== document.getElementById("pw2").value) return setPasswordView("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return setPasswordView("ตั้งรหัสผ่านไม่สำเร็จ: " + error.message);
    history.replaceState(null, "", location.pathname);
    await afterLogin();
  };
}

async function afterLogin() {
  const { data: ok } = await sb.rpc("is_staff");
  if (!ok) { await sb.auth.signOut(); return loginView("บัญชีนี้ยังไม่ได้รับสิทธิ์เจ้าหน้าที่ กรุณาติดต่อผู้ดูแลระบบ"); }
  location.replace("dashboard.html");
}

(async () => {
  const { data } = await sb.auth.getSession();
  if (data.session && (linkType === "invite" || linkType === "recovery")) return setPasswordView();
  if (data.session) return afterLogin();
  const errDesc = new URLSearchParams(authHash).get("error_description");
  loginView(errDesc ? "ลิงก์หมดอายุหรือใช้ไปแล้ว กรุณากด 'ลืมรหัสผ่าน' เพื่อขอลิงก์ใหม่" : "");
})();
