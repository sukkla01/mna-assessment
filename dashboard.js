import { sb, esc, requireStaff } from "./sb.js?v=8";
import { CATEGORY, PROTEIN_RESULTS, PROTEIN_ITEMS, FOLLOWUPS } from "./mna.js?v=8";

const app = document.getElementById("app");
const thaiDate = (offsetDays = 0) => new Date(Date.now() + 7 * 3600e3 - offsetDays * 86400e3).toISOString().slice(0, 10);
const st = { fresh: new Set(), rows: [], from: thaiDate(6), to: thaiDate(0), status: "all", cat: "all", q: "" };

await requireStaff("dashboard.html");

const ICONS = {
  total: `<svg viewBox="0 0 48 48" class="ic-svg"><rect x="11" y="8" width="26" height="34" rx="4" class="draw"/><rect x="18" y="5" width="12" height="7" rx="2" class="draw d2"/><path d="M17 21h14M17 28h14M17 35h8" class="draw d3"/></svg>`,
  pend: `<svg viewBox="0 0 48 48" class="ic-svg"><circle cx="24" cy="24" r="16" class="draw"/><path d="M24 24V14" class="hand-m"/><path d="M24 24l7 4" class="hand-h"/><circle cx="24" cy="24" r="2" class="dot"/></svg>`,
  ok: `<svg viewBox="0 0 48 48" class="ic-svg"><circle cx="24" cy="24" r="17" class="draw"/><path d="M16 24.5l5.5 5.5L33 18.5" class="draw d2 thick"/></svg>`,
  warn: `<svg viewBox="0 0 48 48" class="ic-svg pulse-ic"><path d="M24 7L43 40H5z" class="draw" stroke-linejoin="round"/><path d="M24 19v10" class="draw d2 thick"/><circle cx="24" cy="34.5" r="1.8" class="dot"/></svg>`,
  bad: `<svg viewBox="0 0 48 48" class="ic-svg"><path d="M4 26h9l4-10 6 20 5-14 3 4h13" class="ecg"/></svg>`,
};
const STATS = [
  ["total", "brand", "ทั้งหมด"], ["pend", "pend", "รอเจ้าหน้าที่ประเมิน"],
  ["ok", "ok", "ภาวะโภชนาการปกติ"], ["warn", "warn", "เสี่ยงขาดสารอาหาร"], ["bad", "bad", "ขาดสารอาหาร"],
];

app.innerHTML = `
  <section class="dash-hero">
    <svg class="waves" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="hg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#0d7a72"/><stop offset="1" stop-color="#1aa597"/></linearGradient></defs>
      <rect width="1440" height="220" fill="url(#hg)"/>
      <g class="wave w1"><path d="M0 150 C 240 110 480 190 720 150 S 1200 110 1440 150 S 1920 190 2160 150 S 2640 110 2880 150 V220 H0Z"/></g>
      <g class="wave w2"><path d="M0 170 C 240 140 480 200 720 170 S 1200 140 1440 170 S 1920 200 2160 170 S 2640 140 2880 170 V220 H0Z"/></g>
      <g class="bubbles"><circle cx="1180" cy="60" r="38"/><circle cx="1290" cy="120" r="18"/><circle cx="90" cy="40" r="24"/><circle cx="640" cy="30" r="10"/></g>
    </svg>
    <div class="dash-hero-in">
      <div>
        <div class="hero-kicker">MNA®-SF · ภาวะโภชนาการผู้สูงอายุ</div>
        <h1>รายการประเมิน</h1>
        <div class="live-row"><span class="live-dot" id="liveDot"></span><span id="liveTxt">กำลังเชื่อมต่อแบบเรียลไทม์...</span><span id="upd"></span></div>
      </div>
      <div class="hero-actions"><button class="btn glass sm" id="reload">↻ รีเฟรช</button><button class="btn white sm" id="csv">⬇ ส่งออก Excel</button></div>
    </div>
  </section>
  <div class="grid4 stats-up" id="stats">${STATS.map(([k, cls, label], i) => `
    <div class="stat ${cls}" style="--d:${i * 80}ms"><div class="stat-ic">${ICONS[k]}</div>
      <div><div class="lbl">${label}</div><div class="n" id="n_${k}">0</div></div></div>`).join("")}</div>
  <div class="charts">
    <div class="chart-card"><div class="chart-h">สัดส่วนผล MNA</div><div class="donut-wrap" id="donut"></div></div>
    <div class="chart-card"><div class="chart-h">จำนวนแบบประเมินรายวัน</div><div id="bars"></div></div>
  </div>
  <div class="filters">
    <label>ตั้งแต่<br><input type="date" id="from" value="${st.from}"></label>
    <label>ถึง<br><input type="date" id="to" value="${st.to}"></label>
    <label>สถานะ<br><select id="status"><option value="all">ทั้งหมด</option><option value="pending">รอประเมิน</option><option value="completed">เสร็จแล้ว</option></select></label>
    <label>ผล MNA<br><select id="cat"><option value="all">ทั้งหมด</option>${Object.entries(CATEGORY).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join("")}</select></label>
    <label style="flex:1;min-width:200px">ค้นหา (ชื่อ / HN / โทร / รหัส)<br><input type="text" id="q" style="width:100%"></label>
  </div>
  <div class="err" id="err" hidden></div>
  <div class="toast-wrap" id="toasts"></div>
  <div id="list"><p class="muted">กำลังโหลด...</p></div>`;

const $ = (id) => document.getElementById(id);

async function load() {
  const { data, error } = await sb.from("assessments").select("*")
    .gte("assessment_date", st.from).lte("assessment_date", st.to)
    .order("created_at", { ascending: false }).limit(1000);
  if (error) { $("err").textContent = "โหลดข้อมูลไม่สำเร็จ: " + error.message; $("err").hidden = false; return; }
  $("err").hidden = true;
  st.rows = data || [];
  $("upd").textContent = `· อัปเดตล่าสุด ${new Date().toLocaleTimeString("th-TH")}`;
  render();
}

function filtered() {
  const s = st.q.trim().toLowerCase();
  return st.rows.filter((r) =>
    (st.status === "all" || r.status === st.status) &&
    (st.cat === "all" || r.mna_category === st.cat) &&
    (!s || [r.full_name, r.hn, r.phone, r.ref_code].some((x) => (x || "").toLowerCase().includes(s))));
}

// ---------- ตัวเลขวิ่ง + กราฟ SVG ----------
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function countUp(el, to) {
  const from = Number(el.dataset.v || 0);
  el.dataset.v = to;
  if (from === to) { el.textContent = to; return; }
  if (reduceMotion) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 900;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  el.parentElement.parentElement.classList.remove("bump"); void el.offsetWidth;
  el.parentElement.parentElement.classList.add("bump");
}

let lastSig = "";
function drawCharts(c) {
  const days = [];
  for (let d = new Date(st.from + "T00:00:00"), end = new Date(st.to + "T00:00:00"); d <= end && days.length < 62; d.setDate(d.getDate() + 1))
    days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  const perDay = days.map((k) => st.rows.filter((r) => r.assessment_date === k).length);
  const sig = JSON.stringify([c, perDay]);
  if (sig === lastSig) return;
  lastSig = sig;

  // donut
  const segs = [["ok", c.ok, "#1f8a4c", "ปกติ"], ["warn", c.warn, "#f2a541", "เสี่ยง"], ["bad", c.bad, "#c0352b", "ขาดสารอาหาร"], ["pend", c.pend, "#b7c4c6", "รอประเมิน"]];
  const tot = segs.reduce((a, s) => a + s[1], 0);
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  const arcs = tot ? segs.filter((s) => s[1] > 0).map(([k, v, col], i) => {
    const len = (v / tot) * C, gap = segs.filter((s) => s[1] > 0).length > 1 ? 2 : 0;
    const el = `<circle class="arc" r="${R}" cx="70" cy="70" stroke="${col}" stroke-dasharray="0 ${C}" data-len="${Math.max(0, len - gap)}" data-c="${C}"
      stroke-dashoffset="${-acc}" style="transition-delay:${i * 120}ms"><title>${v}</title></circle>`;
    acc += len; return el;
  }).join("") : "";
  $("donut").innerHTML = `
    <svg viewBox="0 0 140 140" class="donut"><circle r="${R}" cx="70" cy="70" class="track"/>${arcs}
      <text x="70" y="66" class="d-num">${tot}</text><text x="70" y="86" class="d-lbl">ราย</text></svg>
    <ul class="legend">${segs.map(([k, v, col, t]) => `<li><span style="background:${col}"></span>${t}<b>${v}</b></li>`).join("")}</ul>`;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelectorAll("#donut .arc").forEach((a) => a.setAttribute("stroke-dasharray", `${a.dataset.len} ${a.dataset.c}`));
  }));

  // bars
  const W = 520, H = 170, pad = 26, n = days.length, max = Math.max(1, ...perDay);
  const bw = Math.min(34, (W - pad * 2) / n * 0.62), stepX = (W - pad * 2) / n;
  const today = thaiDate(0);
  $("bars").innerHTML = `<svg viewBox="0 0 ${W} ${H + 24}" class="bars" preserveAspectRatio="none">
    <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa597"/><stop offset="1" stop-color="#0d7a72"/></linearGradient>
      <linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc56b"/><stop offset="1" stop-color="#f2a541"/></linearGradient></defs>
    ${[0.25, 0.5, 0.75, 1].map((f) => `<line x1="${pad}" x2="${W - pad}" y1="${H - (H - 20) * f}" y2="${H - (H - 20) * f}" class="grid"/>`).join("")}
    ${days.map((k, i) => {
      const v = perDay[i], h = v ? Math.max(4, (H - 20) * v / max) : 0, x = pad + stepX * i + (stepX - bw) / 2, y = H - h;
      const d = new Date(k + "T00:00:00");
      return `<g class="bar-g" style="--i:${i}">
        <rect x="${x}" y="${H - 3}" width="${bw}" height="3" rx="1.5" class="base"/>
        ${v ? `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="${Math.min(8, bw / 3)}" fill="url(#${k === today ? "bg2" : "bg1"})" class="bar"><title>${d.getDate()}/${d.getMonth() + 1}: ${v} ราย</title></rect>
        <text x="${x + bw / 2}" y="${y - 6}" class="bar-v">${v}</text>` : ""}
        ${n <= 14 || i % Math.ceil(n / 14) === 0 ? `<text x="${x + bw / 2}" y="${H + 16}" class="bar-x${k === today ? " today" : ""}">${d.getDate()}/${d.getMonth() + 1}</text>` : ""}
      </g>`;
    }).join("")}
  </svg>`;
}

function render() {
  const R = st.rows, count = (fn) => R.filter(fn).length;
  const counts = {
    total: R.length, pend: count((r) => r.status === "pending"), ok: count((r) => r.mna_category === "normal"),
    warn: count((r) => r.mna_category === "risk"), bad: count((r) => r.mna_category === "malnourished"),
  };
  for (const k in counts) countUp($("n_" + k), counts[k]);
  drawCharts(counts);

  const rows = filtered();
  $("csv").disabled = !rows.length;
  if (!rows.length) { $("list").innerHTML = `<div class="card empty"><svg viewBox="0 0 120 90" class="empty-svg" aria-hidden="true">
    <rect x="22" y="22" width="76" height="54" rx="8" class="e-box"/><path d="M22 44h22l6 10h20l6-10h22" class="e-line"/>
    <circle cx="44" cy="12" r="3" class="e-dot a"/><circle cx="60" cy="8" r="3" class="e-dot b"/><circle cx="76" cy="12" r="3" class="e-dot c"/></svg>
    <div class="muted">ยังไม่มีรายการในช่วงนี้</div></div>`; return; }
  $("list").innerHTML = `<div class="table-card"><div style="overflow-x:auto"><table class="list"><thead><tr>
    <th>รหัส</th><th>เวลาส่ง</th><th>ชื่อ-สกุล</th><th>HN</th><th>อายุ</th><th>MNA</th><th>ผล</th><th>โปรตีน (ก.)</th><th>สถานะ</th>
    </tr></thead><tbody>${rows.map((r) => {
      const c = r.mna_category && CATEGORY[r.mna_category];
      return `<tr data-id="${esc(r.id)}" class="${st.fresh.has(r.id) ? "fresh" : ""}">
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

// ---------- Realtime: แบบประเมินใหม่ขึ้นทันทีโดยไม่ต้องรีเฟรช ----------
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.16);
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.2);
    });
  } catch { /* เบราว์เซอร์อาจบล็อกเสียงจนกว่าจะคลิกหน้าเว็บ */ }
}
function toast(r) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<div class="t-ic">🔔</div><div><div class="t-title">มีแบบประเมินใหม่</div>
    <div>${esc(r.full_name)} · <span class="code-pill">${esc(r.ref_code)}</span></div></div>`;
  el.onclick = () => { location.href = "view.html?id=" + encodeURIComponent(r.id); };
  $("toasts").prepend(el);
  setTimeout(() => el.classList.add("out"), 9000);
  setTimeout(() => el.remove(), 9600);
}
function setLive(ok) {
  $("liveDot").classList.toggle("on", ok);
  $("liveTxt").textContent = ok ? "เรียลไทม์: รายการใหม่จะขึ้นทันที" : "ไม่ได้เชื่อมต่อเรียลไทม์ (รีเฟรชเองทุก 30 วินาที)";
}
sb.channel("assessments-live")
  .on("postgres_changes", { event: "*", schema: "public", table: "assessments" }, (p) => {
    if (p.eventType === "INSERT" && p.new) {
      st.fresh.add(p.new.id);
      toast(p.new); beep();
      document.title = "🔔 ใหม่ · MNA Dashboard";
      setTimeout(() => { st.fresh.delete(p.new.id); render(); }, 15000);
    }
    load();
  })
  .subscribe((status) => setLive(status === "SUBSCRIBED"));
window.addEventListener("focus", () => { document.title = "MNA Dashboard"; });

load();
setInterval(load, 30000);
