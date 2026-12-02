import QRCode from "https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm";
import { esc, requireStaff } from "./sb.js?v=9";

await requireStaff("qr.html");
const app = document.getElementById("app");
app.innerHTML = `
  <div class="card no-print" style="max-width:600px;margin-top:16px">
    <h2>สร้าง QR สำหรับคนไข้</h2>
    <label class="field"><span>ชื่อจุดบริการ (ไม่บังคับ) เช่น OPD-อายุรกรรม, คลินิกผู้สูงอายุ</span>
      <input type="text" id="site" maxlength="40"></label>
    <p class="muted">ใช้แยกว่าคนไข้สแกนจากจุดไหน ข้อมูลจะแสดงเป็น "จุดบริการ" ในรายละเอียดและไฟล์ส่งออก</p>
    <button class="btn" id="print">พิมพ์ป้าย QR</button>
  </div>
  <div style="text-align:center;padding:20px">
    <h1>สแกนเพื่อทำแบบประเมินภาวะโภชนาการ</h1>
    <p style="font-size:1.2rem">ใช้กล้องมือถือสแกน QR แล้วกรอกตามขั้นตอน</p>
    <img id="img" alt="QR แบบประเมิน" style="width:360px;max-width:90%">
    <p style="font-size:1.2rem"><strong id="siteLabel"></strong></p>
    <p class="muted" style="word-break:break-all" id="url"></p>
  </div>`;

async function update() {
  const site = document.getElementById("site").value.trim();
  const u = new URL("form.html", location.href);
  if (site) u.searchParams.set("site", site);
  document.getElementById("url").textContent = u.toString();
  document.getElementById("siteLabel").innerHTML = esc(site);
  document.getElementById("img").src = await QRCode.toDataURL(u.toString(), { width: 600, margin: 2 });
}
document.getElementById("site").oninput = update;
document.getElementById("print").onclick = () => window.print();
update();
