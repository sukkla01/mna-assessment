import { sb, esc, requireStaff } from "./sb.js?v=9";
import { CATEGORY, PROTEIN_RESULTS, PROTEIN_ITEMS, FOLLOWUPS } from "./mna.js?v=9";

const app = document.getElementById("app");
const thaiDate = (offsetDays = 0) => new Date(Date.now() + 7 * 3600e3 - offsetDays * 86400e3).toISOString().slice(0, 10);
const st = { fresh: new Set(), rows: [], from: thaiDate(6), to: thaiDate(0), status: "all", cat: "all", q: "", spotId: null };
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
let soundOn = store.get("mna_sound", "1") === "1";

await requireStaff("dashboard.html");

const COLORS = { normal: "#1f8a4c", risk: "#e8962a", malnourished: "#c0352b", pending: "#9aa9ab" };
const FU_SHORT = { advice: "ให้คำแนะนำโภชนาการ", followup1m: "นัดติดตาม 1 เดือน", refer: "ส่งต่อแพทย์/นักกำหนดอาหาร" };
const catOf = (r) => r.mna_category || "pending";
const catLabel = (r) => (r.mna_category ? CATEGORY[r.mna_category].label : "ข้อมูลไม่ครบ");
const catShort = (r) => (r.mna_category ? CATEGORY[r.mna_category].short : "ข้อมูลไม่ครบ");

// ปิดชื่อเพื่อความเป็นส่วนตัว: "นางประไพ ทดสอบสด" → "ประ**** ทด*****"
let showFull = false;
function maskName(full) {
  const parts = String(full || "").trim().replace(/^(นางสาว|นาง|นาย|ด\.ญ\.|ด\.ช\.|เด็กหญิง|เด็กชาย|น\.ส\.|mrs?\.?|ms\.?|miss)\s*/i, "").split(/\s+/).filter(Boolean);
  if (!parts.length) return "****";
  const cut = (w, n) => { let out = "", c = 0; for (const ch of w) { const mark = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(ch); if (!mark && c === n) break; if (!mark) c++; out += ch; } return out; };
  const bases = (w) => Array.from(w).filter((ch) => !/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(ch)).length;
  const keep = (w, n) => cut(w, Math.max(1, Math.min(n, bases(w) - 1))); // ชื่อสั้นจะโชว์น้อยลง ไม่ให้เห็นทั้งคำ
  return [keep(parts[0], 3) + "****", ...parts.slice(1).map((w) => keep(w, 2) + "*****")].join(" ");
}
const nm = (r) => (showFull ? r.full_name : maskName(r.full_name));
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return "เมื่อสักครู่";
  if (s < 3600) return `${Math.round(s / 60)} นาทีที่แล้ว`;
  if (s < 86400) return `${Math.floor(s / 3600)} ชม.ที่แล้ว`;
  return new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}
const hhmm = (iso) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
const sexAge = (r) => [r.sex === "F" ? "หญิง" : r.sex === "M" ? "ชาย" : "", r.age != null ? `${r.age} ปี` : ""].filter(Boolean).join(" · ");

function ring(r, size = 132, stroke = 12) {
  const R = (size - stroke) / 2, C = 2 * Math.PI * R, v = r.mna_total, p = v == null ? 0 : v / 14;
  return `<svg class="lv-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="--c:${COLORS[catOf(r)]}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="tr" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${R}" class="pr" stroke-width="${stroke}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="${size > 80 ? size / 2 - size * 0.05 : size / 2 + 2}" class="num" style="font-size:${size * 0.3}px" data-to="${v ?? ""}">${v == null ? "–" : 0}</text>
    ${size > 80 ? `<text x="50%" y="${size / 2 + size * 0.25}" class="den">/ 14</text>` : ""}</svg>`;
}
function animateRings(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll(".lv-ring .pr").forEach((c) => c.setAttribute("stroke-dashoffset", c.dataset.off));
    root.querySelectorAll(".lv-ring .num[data-to]").forEach((t) => { if (t.dataset.to !== "") tween(t, Number(t.dataset.to), 900); });
  }));
}
function tween(el, to, dur = 900) {
  const from = Number(el.dataset.v || 0); el.dataset.v = to;
  if (reduceMotion || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

app.innerHTML = `
  <section class="lv-hero">
    <svg class="lv-hero-bg" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="lvg" x1="0" x2="1"><stop offset="0" stop-color="#083f3b"/><stop offset=".55" stop-color="#0d6f68"/><stop offset="1" stop-color="#139587"/></linearGradient>
        <linearGradient id="ecg" x1="0" x2="1"><stop offset="0" stop-color="#7ff0de" stop-opacity="0"/><stop offset=".5" stop-color="#7ff0de"/><stop offset="1" stop-color="#7ff0de" stop-opacity="0"/></linearGradient></defs>
      <rect width="1200" height="200" fill="url(#lvg)"/>
      <g class="lv-grid-lines">${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="200"/>`).join("")}${[50, 100, 150].map((y) => `<line x1="0" y1="${y}" x2="1200" y2="${y}"/>`).join("")}</g>
      <path class="lv-ecg" d="M0 178 H260 l12-22 14 36 14-30 10 16 H560 l10-16 14 28 12-24 8 12 H900 l12-22 14 36 14-30 10 16 H1200" stroke="url(#ecg)"/>
    </svg>
    <div class="lv-hero-in">
      <div>
        <div class="lv-kicker"><span class="live-dot" id="liveDot"></span><span id="liveTxt">กำลังเชื่อมต่อ...</span></div>
        <div class="lv-hosp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V8l8-5 8 5v13"/><path d="M10 21v-5h4v5M12 8v5M9.5 10.5h5"/></svg>โรงพยาบาลศรีสังวรสุโขทัย</div>
        <h1>ศูนย์ติดตามภาวะโภชนาการผู้สูงอายุ</h1>
        <div class="lv-sub">แบบประเมินที่คนไข้ส่งเข้ามาจะแสดงที่นี่ทันที · <span id="upd"></span></div>
      </div>
      <div class="lv-hero-r">
        <div class="lv-clock" id="clock">--:--</div>
        <div class="lv-tools">
          <button class="lv-tool" id="eye" title="แสดง/ซ่อนชื่อเต็ม">🙈</button>
          <button class="lv-tool" id="sound" title="เสียงแจ้งเตือน"></button>
          <button class="lv-tool" id="tv" title="โหมดจอใหญ่">⛶</button>
          <button class="lv-tool" id="reload" title="รีเฟรช">↻</button>
        </div>
      </div>
    </div>
  </section>

  <section class="lv-today" id="today"></section>

  <section class="lv-main">
    <div class="lv-spot" id="spot"></div>
    <aside class="lv-queue">
      <div class="lv-h"><span>🚩 ต้องติดตาม</span><small id="qCount"></small></div>
      <div id="queue"></div>
    </aside>
  </section>

  <section class="lv-feed-card">
    <div class="lv-h"><span>📡 รายการวันนี้</span><small id="feedCount"></small></div>
    <div class="lv-feed" id="feed"></div>
  </section>

  <div class="charts lv-charts">
    <div class="chart-card"><div class="chart-h">สัดส่วนผล MNA (ช่วงที่เลือก)</div><div class="donut-wrap" id="donut"></div></div>
    <div class="chart-card"><div class="chart-h">จำนวนแบบประเมินรายวัน</div><div id="bars"></div></div>
  </div>

  <div class="lv-all">
    <div class="lv-h"><span>🗂️ รายการทั้งหมด</span><button class="btn sm ghost" id="csv">⬇ ส่งออก Excel</button></div>
    <div class="filters">
      <label>ตั้งแต่<br><input type="date" id="from" value="${st.from}"></label>
      <label>ถึง<br><input type="date" id="to" value="${st.to}"></label>
      <label>ผล MNA<br><select id="cat"><option value="all">ทั้งหมด</option>${Object.entries(CATEGORY).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join("")}</select></label>
      <label style="flex:1;min-width:200px">ค้นหา (ชื่อ / HN / โทร / รหัส)<br><input type="text" id="q" style="width:100%"></label>
    </div>
    <div class="err" id="err" hidden></div>
    <div id="list"><p class="muted">กำลังโหลด...</p></div>
  </div>
  <div class="toast-wrap" id="toasts"></div>
  <div class="lv-flash" id="flash"></div>
  <div class="lv-alert" id="lvAlert" hidden role="alertdialog" aria-live="assertive"></div>`;

const $ = (id) => document.getElementById(id);

// ---------- โหลดข้อมูล ----------
async function load() {
  const { data, error } = await sb.from("assessments").select("*")
    .gte("assessment_date", st.from).lte("assessment_date", st.to)
    .order("created_at", { ascending: false }).limit(1000);
  if (error) { $("err").textContent = "โหลดข้อมูลไม่สำเร็จ: " + error.message; $("err").hidden = false; return; }
  $("err").hidden = true;
  st.rows = data || [];
  $("upd").textContent = `อัปเดต ${new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
  render();
}
const todayRows = () => st.rows.filter((r) => r.assessment_date === thaiDate(0) || (r.created_at && new Date(new Date(r.created_at).getTime() + 7 * 3600e3).toISOString().slice(0, 10) === thaiDate(0)));

// ---------- วันนี้ ----------
const TODAY = [
  ["all", "แบบประเมินวันนี้", "brand", () => true, `<path d="M9 4h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M10 9h4M10 13h4M10 17h2"/>`],
  ["bad", "ขาดสารอาหาร", "bad", (r) => r.mna_category === "malnourished", `<path d="M3 12h4l2-5 4 10 2-5h6"/>`],
  ["warn", "เสี่ยงขาดสารอาหาร", "warn", (r) => r.mna_category === "risk", `<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>`],
  ["ok", "ภาวะโภชนาการปกติ", "ok", (r) => r.mna_category === "normal", `<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>`],
];
$("today").innerHTML = TODAY.map(([k, label, cls, , ic], i) => `
  <div class="lv-tile ${cls}" style="--d:${i * 70}ms"><div class="lv-tile-ic"><svg viewBox="0 0 24 24">${ic}</svg></div>
    <div><div class="lv-tile-n" id="t_${k}">0</div><div class="lv-tile-l">${label}</div></div><div class="lv-spark" id="s_${k}"></div></div>`).join("");

// ---------- Spotlight: รายล่าสุด ----------
function spotHTML(r) {
  if (!r) return `<div class="lv-idle"><svg viewBox="0 0 200 200" class="lv-radar" aria-hidden="true">
      <circle cx="100" cy="100" r="80"/><circle cx="100" cy="100" r="55"/><circle cx="100" cy="100" r="30"/>
      <path class="sweep" d="M100 100 L100 20 A80 80 0 0 1 169 60 Z"/><circle cx="100" cy="100" r="5" class="core"/></svg>
    <h3>รอคนไข้ส่งแบบประเมิน</h3><p class="muted">เมื่อมีคนไข้สแกน QR และส่งแบบประเมิน ข้อมูลจะเด้งขึ้นที่นี่ทันที</p></div>`;
  const cat = catOf(r), need = r.weight ? Math.round(r.weight * 0.8 * 10) / 10 : null;
  const fu = (r.followups || []).map((k) => `<li>${esc(FU_SHORT[k] || FOLLOWUPS[k] || k)}</li>`).join("");
  return `<div class="lv-spot-in ${cat}">
    <div class="lv-spot-top"><span class="lv-tag">${st.fresh.has(r.id) ? "🔔 เข้ามาใหม่" : "รายล่าสุด"}</span>
      <span class="muted"><span class="ago" data-t="${esc(r.created_at)}">${ago(r.created_at)}</span> · ${hhmm(r.created_at)} น.</span>
      <span class="code-pill">${esc(r.ref_code)}</span></div>
    <div class="lv-spot-body">
      <div class="lv-spot-ring">${ring(r)}<div class="lv-cat ${cat}">${esc(catLabel(r))}</div></div>
      <div class="lv-spot-info">
        <h2>${esc(nm(r))}</h2>
        <div class="muted">${esc(sexAge(r))}${r.hn ? ` · HN ${esc(r.hn)}` : ""}${r.phone ? ` · ☎ ${esc(r.phone)}` : ""}</div>
        <div class="lv-metrics">
          <div><small>BMI</small><b>${r.bmi ?? "–"}</b></div>
          <div><small>น้ำหนัก/ส่วนสูง</small><b>${r.weight ?? "–"}<span>/</span>${r.height ?? "–"}</b></div>
          <div><small>โปรตีนเมื่อวาน</small><b>${r.protein_total ?? "–"}<span> ก.</span></b></div>
          <div><small>ควรได้อย่างน้อย</small><b>${need ?? "–"}<span> ก.</span></b></div>
        </div>
        ${r.protein_result ? `<div class="lv-pres ${r.protein_result}">${esc(PROTEIN_RESULTS[r.protein_result])}</div>` : ""}
        ${fu ? `<ul class="lv-fu">${fu}</ul>` : ""}
        <a class="btn sm lv-open" href="view.html?id=${encodeURIComponent(r.id)}">เปิดดูรายละเอียด →</a>
      </div>
    </div></div>`;
}
function renderSpot(r, incoming = false) {
  const el = $("spot");
  const id = r ? r.id : null;
  if (!incoming && id === st.spotId && el.dataset.sig === sigOf(r)) return;
  st.spotId = id; el.dataset.sig = sigOf(r);
  el.innerHTML = spotHTML(r);
  el.classList.remove("incoming"); void el.offsetWidth;
  if (incoming) el.classList.add("incoming");
  el.style.setProperty("--glow", r ? COLORS[catOf(r)] : "#1aa597");
  animateRings(el);
}
const sigOf = (r) => (r ? [r.id, r.mna_total, r.status, r.updated_at, st.fresh.has(r.id)].join("|") : "none");

// ---------- คิวที่ต้องติดตาม ----------
function renderQueue() {
  const sev = { malnourished: 0, risk: 1 };
  const q = st.rows.filter((r) => r.mna_category === "malnourished" || r.mna_category === "risk")
    .sort((a, b) => sev[catOf(a)] - sev[catOf(b)] || new Date(b.created_at) - new Date(a.created_at));
  $("qCount").textContent = q.length ? `${q.length} ราย` : "";
  $("queue").innerHTML = q.length ? q.slice(0, 7).map((r) => `
    <a class="lv-q ${catOf(r)}${st.fresh.has(r.id) ? " fresh" : ""}" href="view.html?id=${encodeURIComponent(r.id)}">
      <span class="lv-q-bar"></span>
      <div class="lv-q-b"><b>${esc(nm(r))}</b><small>${esc(catShort(r))}${r.mna_total != null ? ` · ${r.mna_total}/14` : ""} · <span class="ago" data-t="${esc(r.created_at)}">${ago(r.created_at)}</span></small></div>
      <span class="lv-q-go">›</span></a>`).join("") + (q.length > 7 ? `<div class="muted lv-more">และอีก ${q.length - 7} ราย ดูในรายการทั้งหมด</div>` : "")
    : `<div class="lv-q-empty"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/><path d="m16 24 6 6 10-12"/></svg><div>ไม่มีรายที่ต้องติดตามในช่วงนี้</div></div>`;
}

// ---------- ฟีดวันนี้ ----------
function renderFeed() {
  const rows = todayRows();
  $("feedCount").textContent = rows.length ? `${rows.length} ราย` : "";
  const feed = $("feed");
  if (!rows.length) { feed.innerHTML = `<div class="lv-feed-empty">ยังไม่มีแบบประเมินวันนี้ — ระบบกำลังรอรับข้อมูลแบบเรียลไทม์ <span class="lv-dots"><i></i><i></i><i></i></span></div>`; return; }
  feed.innerHTML = rows.map((r, i) => `
    <a class="lv-item ${catOf(r)}${st.fresh.has(r.id) ? " fresh" : ""}" href="view.html?id=${encodeURIComponent(r.id)}" style="--i:${Math.min(i, 12)}">
      <div class="lv-time"><b>${hhmm(r.created_at)}</b><small class="ago" data-t="${esc(r.created_at)}">${ago(r.created_at)}</small></div>
      <span class="lv-node"></span>
      <div class="lv-item-b"><b>${esc(nm(r))}</b><small>${esc(sexAge(r))}${r.hn ? ` · HN ${esc(r.hn)}` : ""}</small></div>
      <div class="lv-mini">${ring(r, 46, 5)}</div>
      <span class="badge ${r.mna_category ? CATEGORY[r.mna_category].cls : "pending"}">${esc(catShort(r))}</span>
    </a>`).join("");
  animateRings(feed);
}

// ---------- กราฟ ----------
let lastSig = "";
function drawCharts(c) {
  const days = [];
  for (let d = new Date(st.from + "T00:00:00"), end = new Date(st.to + "T00:00:00"); d <= end && days.length < 62; d.setDate(d.getDate() + 1))
    days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  const perDay = days.map((k) => st.rows.filter((r) => r.assessment_date === k).length);
  const sig = JSON.stringify([c, perDay]);
  if (sig === lastSig) return;
  lastSig = sig;
  const segs = [["ok", c.ok, COLORS.normal, "ปกติ"], ["warn", c.warn, COLORS.risk, "เสี่ยง"], ["bad", c.bad, COLORS.malnourished, "ขาดสารอาหาร"]];
  const tot = segs.reduce((a, s) => a + s[1], 0), R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  const live = segs.filter((s) => s[1] > 0);
  const arcs = live.map(([, v, col], i) => {
    const len = (v / tot) * C, gap = live.length > 1 ? 2 : 0;
    const el = `<circle class="arc" r="${R}" cx="70" cy="70" stroke="${col}" stroke-dasharray="0 ${C}" data-len="${Math.max(0, len - gap)}" data-c="${C}" stroke-dashoffset="${-acc}" style="transition-delay:${i * 120}ms"><title>${v}</title></circle>`;
    acc += len; return el;
  }).join("");
  $("donut").innerHTML = `<svg viewBox="0 0 140 140" class="donut"><circle r="${R}" cx="70" cy="70" class="track"/>${arcs}
      <text x="70" y="66" class="d-num">${tot}</text><text x="70" y="86" class="d-lbl">ราย</text></svg>
    <ul class="legend">${segs.map(([, v, col, t]) => `<li><span style="background:${col}"></span>${t}<b>${v}</b></li>`).join("")}</ul>`;
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll("#donut .arc").forEach((a) => a.setAttribute("stroke-dasharray", `${a.dataset.len} ${a.dataset.c}`))));
  const W = 520, H = 170, pad = 26, n = days.length, max = Math.max(1, ...perDay);
  const bw = Math.min(34, (W - pad * 2) / n * 0.62), stepX = (W - pad * 2) / n, today = thaiDate(0);
  $("bars").innerHTML = `<svg viewBox="0 0 ${W} ${H + 24}" class="bars" preserveAspectRatio="none">
    <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aa597"/><stop offset="1" stop-color="#0d7a72"/></linearGradient>
      <linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc56b"/><stop offset="1" stop-color="#f2a541"/></linearGradient></defs>
    ${[0.25, 0.5, 0.75, 1].map((f) => `<line x1="${pad}" x2="${W - pad}" y1="${H - (H - 20) * f}" y2="${H - (H - 20) * f}" class="grid"/>`).join("")}
    ${days.map((k, i) => {
      const v = perDay[i], h = v ? Math.max(4, (H - 20) * v / max) : 0, x = pad + stepX * i + (stepX - bw) / 2, y = H - h, d = new Date(k + "T00:00:00");
      return `<g class="bar-g" style="--i:${i}"><rect x="${x}" y="${H - 3}" width="${bw}" height="3" rx="1.5" class="base"/>
        ${v ? `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="${Math.min(8, bw / 3)}" fill="url(#${k === today ? "bg2" : "bg1"})" class="bar"><title>${d.getDate()}/${d.getMonth() + 1}: ${v} ราย</title></rect>
        <text x="${x + bw / 2}" y="${y - 6}" class="bar-v">${v}</text>` : ""}
        ${n <= 14 || i % Math.ceil(n / 14) === 0 ? `<text x="${x + bw / 2}" y="${H + 16}" class="bar-x${k === today ? " today" : ""}">${d.getDate()}/${d.getMonth() + 1}</text>` : ""}</g>`;
    }).join("")}</svg>`;
}

// ---------- ตารางรวม ----------
function filtered() {
  const s = st.q.trim().toLowerCase();
  return st.rows.filter((r) => (st.cat === "all" || r.mna_category === st.cat) &&
    (!s || [r.full_name, r.hn, r.phone, r.ref_code].some((x) => (x || "").toLowerCase().includes(s))));
}
function renderTable() {
  const rows = filtered();
  $("csv").disabled = !rows.length;
  if (!rows.length) { $("list").innerHTML = `<div class="card empty"><div class="muted">ยังไม่มีรายการในช่วงนี้</div></div>`; return; }
  $("list").innerHTML = `<div class="table-card"><div style="overflow-x:auto"><table class="list"><thead><tr>
    <th>รหัส</th><th>เวลาส่ง</th><th>ชื่อ-สกุล</th><th>HN</th><th>อายุ</th><th>MNA</th><th>ผล</th><th>โปรตีน (ก.)</th></tr></thead><tbody>${rows.map((r) => {
      const c = r.mna_category && CATEGORY[r.mna_category];
      return `<tr data-id="${esc(r.id)}" class="${st.fresh.has(r.id) ? "fresh" : ""}"><td><span class="code-pill">${esc(r.ref_code)}</span></td>
        <td>${esc(new Date(r.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" }))}</td>
        <td><strong>${esc(nm(r))}</strong></td><td>${esc(r.hn || "-")}</td><td>${esc(r.age ?? "-")}</td>
        <td>${r.mna_total != null ? `<strong>${r.mna_total}</strong><span class="muted">/14</span>` : `<span class="muted">-</span>`}</td>
        <td>${c ? `<span class="badge ${c.cls}">${c.short}</span>` : "-"}</td><td>${esc(r.protein_total ?? "-")}</td></tr>`;
    }).join("")}</tbody></table></div></div>`;
}

function render() {
  const R = st.rows, count = (fn) => R.filter(fn).length;
  drawCharts({ ok: count((r) => r.mna_category === "normal"), warn: count((r) => r.mna_category === "risk"), bad: count((r) => r.mna_category === "malnourished") });
  const T = todayRows();
  for (const [k, , , fn] of TODAY) {
    const el = $("t_" + k), v = T.filter(fn).length;
    if (Number(el.dataset.v || 0) !== v) { tween(el, v); const tile = el.closest(".lv-tile"); tile.classList.remove("bump"); void tile.offsetWidth; tile.classList.add("bump"); }
    // spark: 7 วันล่าสุด
    const days = Array.from({ length: 7 }, (_, i) => thaiDate(6 - i)), vals = days.map((d) => R.filter((r) => r.assessment_date === d && fn(r)).length), mx = Math.max(1, ...vals);
    $("s_" + k).innerHTML = `<svg viewBox="0 0 70 24" preserveAspectRatio="none"><polyline points="${vals.map((v2, i) => `${i * 11.5 + 1},${22 - (v2 / mx) * 18}`).join(" ")}"/></svg>`;
  }
  const latest = [...R].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  renderSpot(latest);
  renderQueue(); renderFeed(); renderTable();
}

// ---------- CSV ----------
function exportCSV() {
  const head = ["รหัส", "วันที่ประเมิน", "ชื่อ-สกุล", "HN", "โทร", "เพศ", "อายุ", "น้ำหนัก", "ส่วนสูง", "BMI", "รอบเอว", "รอบน่อง",
    "A", "B", "C", "D", "E", "คะแนน MNA", "แปลผล MNA", ...PROTEIN_ITEMS.map((i) => i.name), "โปรตีนรวม (ก.)", "แปลผลโปรตีน", "การติดตาม", "ผู้ประเมิน", "จุดบริการ"];
  const lines = filtered().map((r) => [r.ref_code, r.assessment_date, r.full_name, r.hn, r.phone,
    r.sex === "F" ? "หญิง" : r.sex === "M" ? "ชาย" : "", r.age, r.weight, r.height, r.bmi, r.waist, r.calf, r.a, r.b, r.c, r.d, r.e, r.mna_total,
    r.mna_category ? CATEGORY[r.mna_category].label : "", ...PROTEIN_ITEMS.map((i) => (r.protein_items || {})[i.key] ?? ""),
    r.protein_total, r.protein_result ? PROTEIN_RESULTS[r.protein_result] : "", (r.followups || []).map((k) => FOLLOWUPS[k]).join(" / "), r.assessor_name, r.source]);
  const cell = (v) => { let s = v === null || v === undefined ? "" : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = "﻿" + [head, ...lines].map((l) => l.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `mna_${st.from}_${st.to}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- ปุ่ม/ตัวกรอง ----------
$("from").onchange = (e) => { st.from = e.target.value; load(); };
$("to").onchange = (e) => { st.to = e.target.value; load(); };
$("cat").onchange = (e) => { st.cat = e.target.value; renderTable(); };
$("q").oninput = (e) => { st.q = e.target.value; renderTable(); };
$("reload").onclick = () => { $("reload").classList.add("spin"); load().finally(() => setTimeout(() => $("reload").classList.remove("spin"), 500)); };
$("csv").onclick = exportCSV;
$("eye").onclick = () => {
  showFull = !showFull;
  $("eye").textContent = showFull ? "👁" : "🙈";
  $("eye").classList.toggle("off", !showFull);
  $("spot").dataset.sig = ""; render();
};
$("list").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) location.href = "view.html?id=" + encodeURIComponent(tr.dataset.id); };
const paintSound = () => { $("sound").textContent = soundOn ? "🔔" : "🔕"; $("sound").classList.toggle("off", !soundOn); };
paintSound();
$("sound").onclick = () => { soundOn = !soundOn; store.set("mna_sound", soundOn ? "1" : "0"); paintSound(); if (soundOn) beep(); };
$("tv").onclick = async () => {
  const on = !document.body.classList.contains("tv");
  document.body.classList.toggle("tv", on);
  try { if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) await document.exitFullscreen(); } catch { /* บางเบราว์เซอร์ไม่รองรับ */ }
};
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) document.body.classList.remove("tv"); });

// นาฬิกา + "กี่นาทีที่แล้ว"
const tick = () => {
  $("clock").textContent = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  document.querySelectorAll(".ago[data-t]").forEach((el) => { el.textContent = ago(el.dataset.t); });
};
tick(); setInterval(tick, 15000);

// ---------- Realtime ----------
function beep() {
  if (!soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [784, 1047, 1319].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.13;
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.start(t); o.stop(t + 0.3);
    });
  } catch { /* เบราว์เซอร์อาจบล็อกเสียงจนกว่าจะคลิกหน้าเว็บ */ }
}
function toast(r) {
  const el = document.createElement("div");
  el.className = "toast lv-toast " + catOf(r);
  el.innerHTML = `<div class="t-ic">🔔</div><div><div class="t-title">แบบประเมินใหม่ · ${esc(catShort(r))}</div>
    <div>${esc(nm(r))} · <span class="code-pill">${esc(r.ref_code)}</span></div></div>`;
  el.onclick = () => { location.href = "view.html?id=" + encodeURIComponent(r.id); };
  $("toasts").prepend(el);
  setTimeout(() => el.classList.add("out"), 9000);
  setTimeout(() => el.remove(), 9600);
}
function flash(r) {
  const f = $("flash");
  f.style.setProperty("--c", COLORS[catOf(r)]);
  f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
}
let blink;
function titleBlink(name) {
  clearInterval(blink);
  let on = false;
  blink = setInterval(() => { document.title = (on = !on) ? `🔔 ใหม่: ${name}` : "MNA Dashboard"; }, 1200);
}
window.addEventListener("focus", () => { clearInterval(blink); document.title = "MNA Dashboard"; });
document.addEventListener("click", () => { clearInterval(blink); document.title = "MNA Dashboard"; }, { once: false });

function setLive(ok) {
  $("liveDot").classList.toggle("on", ok);
  $("liveTxt").textContent = ok ? "LIVE · เชื่อมต่อเรียลไทม์" : "ออฟไลน์ · รีเฟรชอัตโนมัติทุก 30 วินาที";
}
// ---------- Pop-up แจ้งเตือนกลางจอ ----------
let alertCount = 0, alertTimer;
function closeAlert() { const a = $("lvAlert"); a.classList.remove("show"); clearTimeout(alertTimer); setTimeout(() => { if (!a.classList.contains("show")) { a.hidden = true; alertCount = 0; } }, 350); }
function showAlert(r) {
  const a = $("lvAlert"), cat = catOf(r);
  alertCount = a.hidden ? 1 : alertCount + 1;
  a.style.setProperty("--c", COLORS[cat]);
  a.innerHTML = `<div class="lv-alert-box ${cat}">
    <div class="lv-alert-burst" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join("")}</div>
    <div class="lv-alert-bell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg></div>
    <div class="lv-alert-k">มีคนไข้ส่งแบบประเมินเข้ามา${alertCount > 1 ? ` <span>+${alertCount - 1} รายก่อนหน้า</span>` : ""}</div>
    <div class="lv-alert-name">${esc(nm(r))}</div>
    <div class="muted">${esc(sexAge(r))}${r.hn ? ` · HN ${esc(r.hn)}` : ""} · <span class="code-pill">${esc(r.ref_code)}</span></div>
    <div class="lv-alert-res">${ring(r, 96, 9)}<div><div class="lv-cat ${cat}">${esc(catLabel(r))}</div>
      ${r.bmi ? `<div class="muted" style="margin-top:6px">BMI ${r.bmi} · โปรตีน ${r.protein_total ?? "-"} ก.</div>` : ""}</div></div>
    <div class="lv-alert-act"><button class="btn ghost" id="laClose">ปิด</button><a class="btn" href="view.html?id=${encodeURIComponent(r.id)}">เปิดดูรายละเอียด</a></div>
    <div class="lv-alert-bar"><i></i></div></div>`;
  a.hidden = false; void a.offsetWidth; a.classList.add("show");
  animateRings(a);
  $("laClose").onclick = closeAlert;
  a.onclick = (e) => { if (e.target === a) closeAlert(); };
  clearTimeout(alertTimer); alertTimer = setTimeout(closeAlert, 15000);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAlert(); });

function onInsert(r) {
  st.fresh.add(r.id);
  if (!st.rows.some((x) => x.id === r.id)) st.rows.unshift(r);
  render();
  renderSpot(r, true);
  showAlert(r); beep(); flash(r); titleBlink(nm(r));
  setTimeout(() => { st.fresh.delete(r.id); render(); }, 60000);
}
sb.channel("assessments-live")
  .on("postgres_changes", { event: "*", schema: "public", table: "assessments" }, (p) => {
    if (p.eventType === "INSERT" && p.new && p.new.id) onInsert(p.new);
    else if (p.eventType === "UPDATE" && p.new && p.new.id) {
      const i = st.rows.findIndex((x) => x.id === p.new.id);
      if (i >= 0) { st.rows[i] = { ...st.rows[i], ...p.new }; render(); }
    }
    clearTimeout(window.__lvSync); window.__lvSync = setTimeout(load, 1500); // ซิงก์ข้อมูลให้ตรงกับฐานข้อมูล
  })
  .subscribe((status) => setLive(status === "SUBSCRIBED"));

load();
setInterval(load, 30000);
