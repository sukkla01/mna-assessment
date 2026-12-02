import { sb, esc, requireStaff } from "./sb.js";
import { CATEGORY, PROTEIN_RESULTS, PROTEIN_ITEMS, FOLLOWUPS } from "./mna.js";

const app = document.getElementById("app");
const thaiDate = (offsetDays = 0) => new Date(Date.now() + 7 * 3600e3 - offsetDays * 86400e3).toISOString().slice(0, 10);
const st = { rows: [], from: thaiDate(6), to: thaiDate(0), status: "all", cat: "all", q: "" };

await requireStaff("dashboard.html");

app.innerHTML = `
  <div class="page-title"><div><h1>รายการประเมิน</h1><div class="muted">ภาวะโภชนาการผู้สูงอายุ (MNA®-SF)</div></div>
    <div style="display:flex;gap:8px"><button class="btn ghost sm" id="reload">↻ รีเฟรช</button><button class="btn sm" id="csv">⬇ ส่งออก Excel</button></div></div>
  <div class="grid4" id="stats"></div>
  <div class="filters">
    <label>ตั้งแต่<br><input type="date" id="from" value="${st.from}"></label>
    <label>ถึง<br><input type="date" id="to" value="${st.to}"></label>
    <label>สถานะ<br><select id="status"><option value="all">ทั้งหมด</option><option value="pending">รอประเมิน</option><option value="completed">เสร็จแล้ว</option></select></label>
    <label>ผล MNA<br><select id="cat"><option value="all">ทั้งหมด</option>${Object.entries(CATEGORY).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join("")}</select></label>
    <label style="flex:1;min-width:200px">ค้นหา (ชื่อ / HN / โทร / รหัส)<br><input type="text" id="q" style="width:100%"></label>
  </div>
  <div class="err" id="err" hidden></div>
  <p class="muted" id="upd"></p>
  <div id="list"><p class="muted">กำลังโหลด...</p></div>`;

const $ = (id) => document.getElementById(id);

async function load() {
  const { data, error } = await sb.from("assessments").select("*")
    .gte("assessment_date", st.from).lte("assessment_date", st.to)
    .order("created_at", { ascending: false }).limit(1000);
  if (error) { $("err").textContent = "โหลดข้อมูลไม่สำเร็จ: " + error.message; $("err").hidden = false; return; }
  $("err").hidden = true;
  st.rows = data || [];
  $("upd").textContent = `อัปเดตล่าสุด ${new Date().toLocaleTimeString("th-TH")} (รีเฟรชอัตโนมัติทุก 30 วินาที)`;
  render();
}

function filtered() {
  const s = st.q.trim().toLowerCase();
  return st.rows.filter((r) =>
    (st.status === "all" || r.status === st.status) &&
    (st.cat === "all" || r.mna_category === st.cat) &&
    (!s || [r.full_name, r.hn, r.phone, r.ref_code].some((x) => (x || "").toLowerCase().includes(s))));
}

function render() {
  const R = st.rows, count = (fn) => R.filter(fn).length;
  const stat = (cls, label, n) => `<div class="stat ${cls}"><div class="lbl">${label}</div><div class="n">${n}</div></div>`;
  $("stats").innerHTML =
    stat("brand", "ทั้งหมด", R.length) + stat("pend", "⏳ รอเจ้าหน้าที่ประเมิน", count((r) => r.status === "pending")) +
    stat("ok", "ภาวะโภชนาการปกติ", count((r) => r.mna_category === "normal")) +
    stat("warn", "เสี่ยงขาดสารอาหาร", count((r) => r.mna_category === "risk")) +
    stat("bad", "ขาดสารอาหาร", count((r) => r.mna_category === "malnourished"));

  const rows = filtered();
  $("csv").disabled = !rows.length;
  if (!rows.length) { $("list").innerHTML = `<div class="card" style="text-align:center;padding:40px"><div style="font-size:2.2rem">📭</div><div class="muted">ยังไม่มีรายการในช่วงนี้</div></div>`; return; }
  $("list").innerHTML = `<div class="table-card"><div style="overflow-x:auto"><table class="list"><thead><tr>
    <th>รหัส</th><th>เวลาส่ง</th><th>ชื่อ-สกุล</th><th>HN</th><th>อายุ</th><th>MNA</th><th>ผล</th><th>โปรตีน (ก.)</th><th>สถานะ</th>
    </tr></thead><tbody>${rows.map((r) => {
      const c = r.mna_category && CATEGORY[r.mna_category];
      return `<tr data-id="${esc(r.id)}">
        <td><span class="code-pill">${esc(r.ref_code)}</span></td>
        <td>${esc(new Date(r.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" }))}</td>
        <td><strong>${esc(r.full_name)}</strong></td><td>${esc(r.hn || "-")}</td><td>${esc(r.age ?? "-")}</td>
        <td>${r.mna_total != null ? `<strong>${r.mna_total}</strong><span class="muted">/14</span>` : `<span class="muted">-</span>`}</td>
        <td>${c ? `<span class="badge ${c.cls}">${c.short}</span>` : "-"}</td>
        <td>${esc(r.protein_total ?? "-")}</td>
        <td>${r.status === "completed" ? `<span class="badge ok">เสร็จแล้ว</span>` : `<span class="badge pending">รอประเมิน</span>`}</td>
      </tr>`;
    }).join("")}</tbody></table></div></div>`;
}

function exportCSV() {
  const head = ["รหัส", "วันที่ประเมิน", "สถานะ", "ชื่อ-สกุล", "HN", "โทร", "เพศ", "อายุ", "น้ำหนัก", "ส่วนสูง", "BMI", "รอบเอว", "รอบน่อง",
    "A", "B", "C", "D", "E", "คะแนน MNA", "แปลผล MNA", ...PROTEIN_ITEMS.map((i) => i.name), "โปรตีนรวม (ก.)", "แปลผลโปรตีน", "การติดตาม", "ผู้ประเมิน", "จุดบริการ"];
  const lines = filtered().map((r) => [
    r.ref_code, r.assessment_date, r.status === "completed" ? "เสร็จ" : "รอประเมิน", r.full_name, r.hn, r.phone,
    r.sex === "F" ? "หญิง" : r.sex === "M" ? "ชาย" : "", r.age, r.weight, r.height, r.bmi, r.waist, r.calf,
    r.a, r.b, r.c, r.d, r.e, r.mna_total, r.mna_category ? CATEGORY[r.mna_category].label : "",
    ...PROTEIN_ITEMS.map((i) => (r.protein_items || {})[i.key] ?? ""),
    r.protein_total, r.protein_result ? PROTEIN_RESULTS[r.protein_result] : "",
    (r.followups || []).map((k) => FOLLOWUPS[k]).join(" / "), r.assessor_name, r.source]);
  const cell = (v) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // กันสูตรใน Excel
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = "﻿" + [head, ...lines].map((l) => l.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `mna_${st.from}_${st.to}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$("from").onchange = (e) => { st.from = e.target.value; load(); };
$("to").onchange = (e) => { st.to = e.target.value; load(); };
$("status").onchange = (e) => { st.status = e.target.value; render(); };
$("cat").onchange = (e) => { st.cat = e.target.value; render(); };
$("q").oninput = (e) => { st.q = e.target.value; render(); };
$("reload").onclick = load;
$("csv").onclick = exportCSV;
$("list").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) location.href = "view.html?id=" + encodeURIComponent(tr.dataset.id); };

load();
setInterval(load, 30000);
