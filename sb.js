import { SUPABASE_URL, SUPABASE_KEY } from "./config.js?v=9";

// supabase-js โหลดเป็นไฟล์เดียว (UMD) จาก <script defer> ใน HTML เพื่อลดจำนวนรอบการโหลด
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

export function esc(v) {
  return v === null || v === undefined ? "" : String(v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ใช้ในหน้าเจ้าหน้าที่: ต้อง login และเป็น staff (RLS ป้องกันข้อมูลอีกชั้น)
export async function requireStaff(active) {
  const { data } = await sb.auth.getSession();
  if (!data.session) { location.replace("login.html"); throw new Error("redirect"); }
  // เช็กสิทธิ์เจ้าหน้าที่แบบไม่บล็อกหน้า (ข้อมูลจริงถูกป้องกันด้วย RLS อยู่แล้ว) ให้หน้าเริ่มโหลดข้อมูลได้ทันที
  sb.rpc("is_staff").then(async ({ data: ok }) => {
    if (ok === false) { await sb.auth.signOut(); location.replace("login.html"); }
  });
  document.body.classList.add("staff"); // หน้าเจ้าหน้าที่ใช้ตัวอักษรเล็กกว่าหน้าคนไข้
  const bar = document.createElement("header");
  bar.className = "topbar no-print";
  const link = (href, t) => `<a href="${href}" class="nav ${active === href ? "active" : ""}">${t}</a>`;
  bar.innerHTML = `<div class="wrap-wide"><a class="brand" href="dashboard.html" style="text-decoration:none"><span class="lg">🥗</span><span>MNA Dashboard</span></a>
    ${link("dashboard.html", "📋 รายการ")}${link("qr.html", "🔳 QR คนไข้")}
    <span class="spacer"></span><span class="who">${esc(data.session.user.email)}</span>
    <button class="btn sm ghost" id="logout">ออกจากระบบ</button></div>`;
  document.body.prepend(bar);
  bar.querySelector("#logout").onclick = async () => { await sb.auth.signOut(); location.replace("login.html"); };
  return data.session;
}

// กลุ่มตัวเลือกปุ่มใหญ่: คืน HTML, ใช้คู่กับ bindChoices
export function choicesHTML(name, options, value, showScore = false) {
  return `<div class="choices" role="radiogroup">${options.map((o) => `
    <label class="choice${value === o.v ? " on" : ""}">
      <input type="radio" name="${esc(name)}" value="${esc(o.v)}" ${value === o.v ? "checked" : ""}>
      <span>${esc(o.t)}</span>${showScore ? `<span class="score">${esc(o.v)} คะแนน</span>` : ""}
    </label>`).join("")}</div>`;
}

// ฟังการเลือก radio ทั้งหมดใน root; cast แปลงค่า
export function bindChoices(root, onPick) {
  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.type !== "radio") return;
    root.querySelectorAll(`input[name="${CSS.escape(t.name)}"]`).forEach((i) => i.closest(".choice").classList.toggle("on", i.checked));
    const v = /^-?\d+(\.\d+)?$/.test(t.value) ? Number(t.value) : t.value;
    onPick(t.name, v);
  });
}
