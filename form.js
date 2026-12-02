import { sb, esc, choicesHTML, bindChoices } from "./sb.js?v=9";
import { QUESTIONS, PROTEIN_ITEMS, CATEGORY, PROTEIN_RESULTS, ageFromBirth, proteinTotal, scoreMNA, proteinNeed, suggestProteinResult, autoFollowups } from "./mna.js?v=10";
const FU_PATIENT = { advice: "ปรับการกินให้ครบ 5 หมู่ และเพิ่มอาหารโปรตีน เช่น ไข่ นม เนื้อสัตว์", followup1m: "กลับมาประเมินซ้ำอีกครั้งใน 1 เดือน", refer: "ควรพบแพทย์หรือนักกำหนดอาหารเพื่อประเมินเพิ่มเติม" };
const QK = ["a", "b", "c", "d", "e"];
const qLabel = (k) => QUESTIONS[k].plain || QUESTIONS[k].label;
const qOpts = (k) => QUESTIONS[k].options.map((o) => ({ v: o.v, t: o.p || o.t }));

const STEPS = ["ข้อมูลทั่วไป", "คำถามสุขภาพ", "อาหารเมื่อวาน", "ตรวจทาน"];
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const NOW_BE = new Date().getFullYear() + 543;
// รวม วัน/เดือน/ปี พ.ศ. เป็น YYYY-MM-DD (ค.ศ.) ถ้าเป็นวันที่จริง
function composeBirth() {
  const d = Number(f.bd_d), m = Number(f.bd_m), y = Number(f.bd_y) - 543;
  if (!d || !m || !f.bd_y) return "";
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return "invalid";
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
const thaiDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y + 543}`; };
const sel = (k, ph, opts) => `<select data-bd="${k}" aria-label="${ph}"><option value="">${ph}</option>${opts.map(([v, t]) =>
  `<option value="${v}" ${String(f["bd_" + k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
// ไอคอนอาหาร: วาดอาหารอยู่ในภาชนะตามหน่วยที่ใช้นับ (ช้อนกินข้าว / ทัพพี / แก้ว / ฟอง)
const spoon = (food) => `<svg viewBox="3 7 58 48" xmlns="http://www.w3.org/2000/svg">
  <path d="M38 33 L60 45" stroke="#9fb0b4" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M38 33 L60 45" stroke="#dfe7e9" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="24" cy="30" rx="20" ry="13" fill="#c9d4d7"/>
  <ellipse cx="24" cy="29" rx="18" ry="11" fill="#eef3f4"/>
  ${food}</svg>`;
const ladle = (food) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <path d="M40 40 L58 58" stroke="#c49a6c" stroke-width="6" stroke-linecap="round"/>
  <path d="M40 40 L58 58" stroke="#ddb88c" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="26" cy="27" rx="22" ry="19" fill="#c49a6c"/>
  <ellipse cx="26" cy="26" rx="19.5" ry="16.5" fill="#e6c79f"/>
  ${food}</svg>`;
const glass = (liquid, top) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <path d="M15 8 H49 L45 58 Q44.6 61 41.5 61 H22.5 Q19.4 61 19 58 Z" fill="#eaf3f5" stroke="#a9bcc1" stroke-width="2"/>
  <path d="M17.6 22 H46.4 L43.2 57 Q43 59 41 59 H23 Q21 59 20.8 57 Z" fill="${liquid}"/>
  <ellipse cx="32" cy="22" rx="14.4" ry="2.6" fill="${top}"/>
  <path d="M22 26 L24 54" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></svg>`;

const FOOD_ICONS = {
  meat: spoon(`
    <path d="M11 28 q2-7 9-6 q4 1 3 6 q-1 5-7 5 q-6 0-5-5z" fill="#a4582a"/>
    <path d="M22 25 q4-6 11-4 q5 2 3 7 q-2 5-9 4 q-6-1-5-7z" fill="#8a4520"/>
    <path d="M14 26 q3-2 6 0 M25 24 q4-2 8 1" stroke="#c97a45" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M17 33 q5-4 12-1 q4 2 1 5 q-6 3-12 0 q-3-2-1-4z" fill="#b8693a"/>`),
  tofu: spoon(`
    <g stroke="#cdb36a" stroke-width="1.2" stroke-linejoin="round">
      <path d="M9 27 l7-4 l8 3 l-7 4z" fill="#fff8dc"/><path d="M9 27 v6 l8 3 v-6z" fill="#f3e3a8"/><path d="M17 30 v6 l7-4 v-6z" fill="#e8d28c"/>
      <path d="M23 24 l7-4 l8 3 l-7 4z" fill="#fff8dc"/><path d="M23 24 v6 l8 3 v-6z" fill="#f3e3a8"/><path d="M31 27 v6 l7-4 v-6z" fill="#e8d28c"/>
      <path d="M17 33 l6-3 l7 2.5 l-6 3.5z" fill="#fff8dc"/><path d="M24 36 v4 l6-3.5 v-4z" fill="#e8d28c"/><path d="M17 33 v4 l7 3 v-4z" fill="#f3e3a8"/>
    </g>`),
  beans: spoon(`
    ${[[12,28,"#9b2d2d"],[17,24,"#3f7a35"],[23,27,"#2a2a2a"],[29,23,"#9b2d2d"],[34,27,"#3f7a35"],[18,31,"#2a2a2a"],[26,32,"#9b2d2d"],[31,31,"#3f7a35"],[13,33,"#3f7a35"],[22,22,"#9b2d2d"],[36,31,"#2a2a2a"]]
      .map(([x,y,c],i)=>`<ellipse cx="${x}" cy="${y}" rx="3.4" ry="2.4" fill="${c}" transform="rotate(${(i*37)%90-45} ${x} ${y})"/><ellipse cx="${x-1}" cy="${y-0.8}" rx="1" ry=".6" fill="#fff" opacity=".45"/>`).join("")}`),
  egg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="32" cy="57" rx="14" ry="3" fill="#000" opacity=".08"/>
    <path d="M32 6 C46 6 52 30 52 40 C52 52 43 58 32 58 C21 58 12 52 12 40 C12 30 18 6 32 6Z" fill="#f4e2c8" stroke="#d8bf9b" stroke-width="1.5"/>
    <ellipse cx="24" cy="24" rx="4" ry="8" fill="#fff" opacity=".6" transform="rotate(20 24 24)"/></svg>`,
  eggwhite: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="32" cy="56" rx="22" ry="4" fill="#000" opacity=".08"/>
    <path d="M8 34 C8 20 20 12 32 12 C44 12 56 20 56 34 C56 46 45 54 32 54 C19 54 8 46 8 34Z" fill="#ffffff" stroke="#d5dde0" stroke-width="1.8"/>
    <ellipse cx="32" cy="33" rx="11" ry="9" fill="#eef1f2" stroke="#e1e6e8" stroke-width="1.2"/>
    <path d="M16 26 q4-8 13-9" stroke="#e8edef" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  rice: ladle(`
    <path d="M10 30 Q12 14 26 13 Q40 14 42 30 Q34 36 26 36 Q18 36 10 30Z" fill="#ffffff" stroke="#e3e3dc" stroke-width="1.2"/>
    ${[[16,24],[20,19],[25,16],[30,19],[34,24],[22,28],[28,26],[18,30],[33,30],[26,31],[24,22],[37,28],[14,28]]
      .map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="2" ry="1" fill="#e9e9e1" transform="rotate(${(i*53)%180} ${x} ${y})"/>`).join("")}`),
  vegCooked: ladle(`
    <path d="M10 30 q4-10 14-9 q-6 5-4 12z" fill="#2f6b2a"/>
    <path d="M18 34 q2-14 16-14 q-4 7-6 15z" fill="#3c8a33"/>
    <path d="M28 33 q4-12 14-8 q-6 4-7 10z" fill="#2f6b2a"/>
    <circle cx="16" cy="22" r="4.5" fill="#4f9a3f"/><circle cx="13" cy="19" r="3" fill="#5aa94a"/><circle cx="19" cy="18.5" r="3.2" fill="#5aa94a"/>
    <rect x="15" y="24" width="2.6" height="7" rx="1.2" fill="#8bbf6a"/>
    <circle cx="34" cy="17" r="3.4" fill="#e9862f"/><circle cx="30" cy="28" r="2.6" fill="#e9862f"/>
    <path d="M22 26 q3-1 5 2" stroke="#9fd07f" stroke-width="1.4" fill="none"/>`),
  vegRaw: ladle(`
    <path d="M8 30 C10 14 22 10 30 14 C24 18 22 24 26 34 C18 36 10 34 8 30Z" fill="#7cc95a"/>
    <path d="M12 28 C16 22 20 18 28 15" stroke="#c8ecb3" stroke-width="1.4" fill="none"/>
    <path d="M24 34 C24 20 34 12 44 20 C40 22 38 28 40 34 C34 37 28 37 24 34Z" fill="#5db544"/>
    <path d="M28 32 C30 26 34 21 41 20" stroke="#bfe6a6" stroke-width="1.3" fill="none"/>
    <circle cx="20" cy="31" r="5.5" fill="#e04b3a"/><circle cx="20" cy="31" r="3.6" fill="#f07a68"/>
    <circle cx="19" cy="30" r=".8" fill="#ffe3a8"/><circle cx="21.5" cy="32" r=".8" fill="#ffe3a8"/>
    <path d="M33 26 h8" stroke="#f2f7d6" stroke-width="3.5" stroke-linecap="round"/>`),
  milk: glass("#ffffff", "#f6fafb"),
  soymilk: glass("#f0dfb8", "#f6e9c9"),
};

const app = document.getElementById("app");
const source = (new URLSearchParams(location.search).get("site") || "").slice(0, 40);

const f = {
  consent: false, full_name: "", hn: "", phone: "", sex: null, birth_date: "", bd_d: "", bd_m: "", bd_y: "",
  patient_weight: "", patient_height: "", calf: "", wh_unknown: false, a: null, b: null, c: null, d: null, e: null, protein_items: {},
};
let step = 0;

function validate(s) {
  if (s === 0) {
    if (!f.consent) return "กรุณาติ๊กยินยอมให้เก็บข้อมูลก่อน";
    if (f.full_name.trim().length < 2) return "กรุณากรอกชื่อ-สกุล";
    if (!f.sex) return "กรุณาเลือกเพศ";
    if (!f.bd_d || !f.bd_m || !f.bd_y) return "กรุณาเลือกวันเกิดให้ครบ (วัน เดือน ปี)";
    if (f.birth_date === "invalid" || ageFromBirth(f.birth_date) === null) return "วันเกิดไม่ถูกต้อง เช่น เดือนนี้ไม่มีวันที่ 31";
    if (!f.wh_unknown) {
      const w = Number(f.patient_weight), h = Number(f.patient_height);
      if (!f.patient_weight || !f.patient_height) return "กรุณากรอกน้ำหนักและส่วนสูง (ใส่ค่าประมาณได้)";
      if (w < 20 || w > 250) return "น้ำหนักไม่ถูกต้อง (20–250 กก.)";
      if (h < 100 || h > 220) return "ส่วนสูงไม่ถูกต้อง (100–220 ซม.)";
      if (f.calf && (Number(f.calf) < 15 || Number(f.calf) > 60)) return "เส้นรอบวงน่องไม่ถูกต้อง (15–60 ซม.)";
    }
  }
  if (s === 1 && QK.some((k) => f[k] === null)) return "กรุณาตอบให้ครบทุกข้อ";
  return "";
}

function bmiInfo() {
  if (f.wh_unknown) return "";
  const w = Number(f.patient_weight), h = Number(f.patient_height);
  if (!(w >= 20 && w <= 250 && h >= 100 && h <= 220)) return "";
  const bmi = w / Math.pow(h / 100, 2), sc = bmi < 19 ? 0 : bmi < 21 ? 1 : bmi < 23 ? 2 : 3;
  return `BMI <b>${(Math.round(bmi * 10) / 10).toFixed(1)}</b> · ข้อ F1 = <b>${sc}</b> คะแนน`;
}
const field = (key, label, type = "text", extra = "") =>
  `<label class="field"><span>${label}</span><input type="${type}" data-k="${key}" value="${esc(f[key])}" ${extra}></label>`;

function stepHTML() {
  if (step === 0) {
    const age = ageFromBirth(f.birth_date);
    return `<div class="card"><h2><span class="ic">👤</span>ข้อมูลทั่วไป</h2>
      ${field("full_name", "ชื่อ-สกุล *", "text", 'autocomplete="name"')}
      <div class="field" style="margin-bottom:16px"><span class="field-label">เพศ *</span>
        ${choicesHTML("sex", [{ v: "F", t: "หญิง" }, { v: "M", t: "ชาย" }], f.sex).replace('class="choices"', 'class="choices choice-row"')}</div>
      <div class="field" style="margin-bottom:16px"><span class="field-label">วันเกิด * <span class="muted" style="font-weight:400">(ปี พ.ศ.)</span></span>
        <div class="bd-row">
          ${sel("d", "วัน", Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]))}
          ${sel("m", "เดือน", MONTHS.map((t, i) => [i + 1, t]))}
          ${sel("y", "ปี พ.ศ.", Array.from({ length: 91 }, (_, i) => NOW_BE - 20 - i).map((y) => [y, y]))}
        </div>
        <div class="age-chip" id="age" ${age !== null ? "" : "hidden"}>${age !== null ? `อายุ ${age} ปี` : ""}</div></div>
      <div class="row">${field("hn", "HN (ถ้าทราบ)")}${field("phone", "เบอร์โทร (ถ้ามี)", "tel", 'inputmode="tel"')}</div>
      <div class="row wh-row${f.wh_unknown ? " off" : ""}">${field("patient_weight", "น้ำหนัก (กก.) *", "number", 'inputmode="decimal" step="0.1" placeholder="เช่น 52"' + (f.wh_unknown ? " disabled" : ""))}
        ${field("patient_height", "ส่วนสูง (ซม.) *", "number", 'inputmode="decimal" step="0.1" placeholder="เช่น 155"' + (f.wh_unknown ? " disabled" : ""))}</div>
      <div class="bmi-chip" id="bmiChip" ${bmiInfo() ? "" : "hidden"}>${bmiInfo()}</div>
      <p class="muted" style="margin:-6px 0 8px">ระบบคำนวณดัชนีมวลกาย (BMI) ให้อัตโนมัติ ใส่ค่าประมาณได้</p>
      ${field("calf", "เส้นรอบวงน่อง CC (ซม.) (ถ้าวัดได้)", "number", 'inputmode="decimal" step="0.1" placeholder="เช่น 32"')}
      <p class="muted" style="margin:-6px 0 14px">วัดรอบน่องส่วนที่ใหญ่ที่สุด</p>
      <label class="choice${f.consent ? " on" : ""}" id="consentBox">
        <input type="checkbox" id="consent" ${f.consent ? "checked" : ""}>
        <span>ข้าพเจ้ายินยอมให้โรงพยาบาลเก็บและใช้ข้อมูลนี้เพื่อการประเมินและดูแลภาวะโภชนาการของข้าพเจ้า</span>
      </label></div>`;
  }
  if (step === 1) {
    return `<div class="card"><h2><span class="ic">💬</span>คำถามสุขภาพ</h2><p class="muted" style="margin-top:-6px">เลือกคำตอบที่ตรงกับท่านมากที่สุด</p>${QK.map((k, i) => `
      <div class="q"><div class="q-title"><b>${i + 1}</b>${esc(qLabel(k))}</div>
      ${choicesHTML(k, qOpts(k), f[k])}</div>`).join("")}</div>`;
  }
  if (step === 2) {
    return `<div class="card"><h2><span class="ic">🍽️</span>อาหารที่กินเมื่อวาน (24 ชม.)</h2>
      <p class="muted">ใส่จำนวนรวมทั้งวัน ถ้าไม่ได้กินให้เว้นไว้ (ใส่ครึ่งได้ เช่น 1.5)</p>
      ${PROTEIN_ITEMS.map((it) => `<div class="food${f.protein_items[it.key] ? " has" : ""}">
        <div class="emoji food-ic" aria-hidden="true">${(FOOD_ICONS[it.key] || "").replace("<svg ", '<svg width="40" height="40" ')}</div>
        <div><div style="font-weight:600;line-height:1.35">${esc(it.name)}</div><div class="muted">${esc(it.unit)}</div></div>
        <div class="stepper" data-item="${it.key}">
          <button type="button" data-d="-1" aria-label="ลด">−</button>
          <input type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${f.protein_items[it.key] || ""}">
          <button type="button" data-d="1" aria-label="เพิ่ม">+</button>
        </div></div>`).join("")}</div>`;
  }
  const ans = (k) => (qOpts(k).find((o) => o.v === f[k]) || {}).t || "-";
  const foods = PROTEIN_ITEMS.filter((it) => Number(f.protein_items[it.key]) > 0)
    .map((it) => `${it.name} ${f.protein_items[it.key]} ${it.unit}`).join(", ") || "-";
  return `<div class="card"><h2><span class="ic">✅</span>ตรวจทานก่อนส่ง</h2><p class="muted" style="margin-top:-6px">ถ้าต้องการแก้ไข กด "ย้อนกลับ"</p><dl class="kv">
    <dt>ชื่อ-สกุล</dt><dd>${esc(f.full_name)}</dd>
    <dt>เพศ / อายุ</dt><dd>${f.sex === "F" ? "หญิง" : "ชาย"} / ${ageFromBirth(f.birth_date)} ปี</dd>
    <dt>วันเกิด</dt><dd>${esc(thaiDate(f.birth_date))}</dd>
    <dt>HN / โทร</dt><dd>${esc(f.hn || "-")} / ${esc(f.phone || "-")}</dd>
    <dt>น้ำหนัก / ส่วนสูง</dt><dd>${f.wh_unknown ? "ไม่ทราบ (ให้เจ้าหน้าที่วัด)" : `${esc(f.patient_weight)} กก. / ${esc(f.patient_height)} ซม.<br><span class="muted">${bmiInfo()}</span>`}</dd>
    <dt>รอบน่อง</dt><dd>${f.calf ? `${esc(f.calf)} ซม.` : "-"}</dd>
    ${QK.map((k, i) => `<dt>ข้อ ${i + 1}</dt><dd>${esc(ans(k))}</dd>`).join("")}
    <dt>อาหารที่ใส่</dt><dd>${esc(foods)}</dd></dl></div>`;
}

function render(err = "") {
  app.innerHTML = `
    <div class="pull-up">
      <div class="steps">${STEPS.map((t, i) =>
        `<div class="s ${i < step ? "done" : i === step ? "now" : ""}"><div class="dot">${i < step ? "✓" : i + 1}</div><span>${t}</span></div>`).join("")}</div>
      ${stepHTML()}
      <div class="err" id="err" ${err ? "" : "hidden"}>${esc(err)}</div>
      <div class="actions sticky-actions">
        ${step > 0 ? `<button class="btn ghost block" id="back">← ย้อนกลับ</button>` : ""}
        ${step < 3 ? `<button class="btn block primary-lg" id="next">ถัดไป →</button>` : `<button class="btn block primary-lg" id="submit">ส่งแบบประเมิน</button>`}
      </div>
    </div>`;
  window.scrollTo(0, 0);
}

function showErr(msg) {
  const e = document.getElementById("err");
  e.textContent = msg; e.hidden = !msg;
  if (msg) e.scrollIntoView({ behavior: "smooth", block: "center" });
}

app.addEventListener("input", (e) => {
  const k = e.target.dataset.k;
  if (k) {
    f[k] = e.target.value;
    if (k === "patient_weight" || k === "patient_height") {
      const c = document.getElementById("bmiChip"), t = bmiInfo();
      if (c) { c.innerHTML = t; c.hidden = !t; }
      const er = document.getElementById("err"); if (er && t) er.hidden = true;
    }
  }
  const st = e.target.closest(".stepper");
  if (st && e.target.tagName === "INPUT") {
    f.protein_items[st.dataset.item] = Math.max(0, Math.min(50, Number(e.target.value) || 0));
  }
});

app.addEventListener("change", (e) => {
  const bd = e.target.dataset.bd;
  if (bd) {
    f["bd_" + bd] = e.target.value;
    f.birth_date = composeBirth();
    const a = f.birth_date && f.birth_date !== "invalid" ? ageFromBirth(f.birth_date) : null;
    const el = document.getElementById("age");
    el.hidden = !(a !== null || f.birth_date === "invalid");
    el.classList.toggle("bad", f.birth_date === "invalid");
    el.textContent = f.birth_date === "invalid" ? "วันที่นี้ไม่มีจริง กรุณาตรวจสอบ" : a !== null ? `อายุ ${a} ปี` : "";
    if (a !== null) { const er = document.getElementById("err"); if (er) er.hidden = true; }
  }
  if (e.target.id === "whUnknown") {
    f.wh_unknown = e.target.checked;
    if (f.wh_unknown) { f.patient_weight = ""; f.patient_height = ""; }
    render();
    return;
  }
  if (e.target.id === "consent") {
    f.consent = e.target.checked;
    document.getElementById("consentBox").classList.toggle("on", f.consent);
  }
});

bindChoices(app, (name, v) => { f[name] = v; const er = document.getElementById("err"); if (er) er.hidden = true; });

app.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.d) {
    const st = b.closest(".stepper"), inp = st.querySelector("input");
    const v = Math.max(0, Math.min(50, (Number(inp.value) || 0) + Number(b.dataset.d)));
    inp.value = v || ""; f.protein_items[st.dataset.item] = v;
    st.closest(".food").classList.toggle("has", v > 0);
    return;
  }
  if (b.id === "next") {
    const err = validate(step);
    if (err) return showErr(err);
    step++; render();
  }
  if (b.id === "back") { step--; render(); }
  if (b.id === "submit") {
    b.disabled = true; b.textContent = "กำลังส่ง...";
    const payload = { ...f, age: ageFromBirth(f.birth_date), source, protein_total: proteinTotal(f.protein_items) };
    if (f.wh_unknown) { payload.patient_weight = ""; payload.patient_height = ""; }
    delete payload.wh_unknown;
    const { data, error } = await sb.rpc("submit_assessment", { p: payload });
    if (error) {
      b.disabled = false; b.textContent = "ส่งแบบประเมิน";
      return showErr("ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือแจ้งเจ้าหน้าที่");
    }
    app.innerHTML = `<div class="pull-up">${resultHTML(data, payload)}</div>`;
    window.scrollTo(0, 0);
  }
});

function resultHTML(code, p) {
  const m = scoreMNA({ ...p, weight: p.patient_weight, height: p.patient_height });
  const pTotal = p.protein_total, need = proteinNeed(p.patient_weight);
  const pRes = suggestProteinResult(pTotal, need);
  const cat = m.category ? CATEGORY[m.category] : null;
  const fu = autoFollowups(m.category, pRes);
  const pct = m.total === null ? 0 : Math.round((m.total / 14) * 100);
  const head = `<div class="check">✓</div><h1 style="font-size:1.35rem;margin-bottom:4px">ส่งแบบประเมินเรียบร้อยแล้ว</h1>
    <p class="muted" style="margin:0">รหัสอ้างอิง</p><div class="code">${esc(code)}</div>`;
  if (!cat) {
    return `<div class="card success">${head}
      <p style="margin:0">ระบบคิดคะแนนส่วนที่ตอบได้แล้ว เหลือเพียง <b>น้ำหนัก/ส่วนสูง</b><br>กรุณาแจ้งรหัสนี้กับเจ้าหน้าที่เพื่อชั่งน้ำหนักและวัดส่วนสูง 🙏</p></div>`;
  }
  return `<div class="card success">${head}</div>
    <div class="card result ${cat.cls}">
      <h2><span class="ic">📋</span>ผลการประเมินเบื้องต้น</h2>
      <div class="res-top">
        <div class="gauge" style="--p:${pct}"><div><b>${m.total}</b><span>/14</span></div></div>
        <div><div class="badge ${cat.cls}" style="font-size:.95rem">${esc(cat.label)}</div>
          <p class="muted" style="margin:8px 0 0">BMI ${m.bmi} · คะแนน MNA®-SF ${m.total} จาก 14</p></div>
      </div>
      <div class="res-row"><span>🥚 โปรตีนที่ได้รับเมื่อวาน</span><b>${pTotal} กรัม</b></div>
      ${need ? `<div class="res-row"><span>🎯 ที่ควรได้ต่อวัน</span><b>${need.min}–${need.max} กรัม</b></div>
      <div class="res-row"><span>ผล</span><b class="${pRes === "adequate" ? "t-ok" : "t-warn"}">${esc(PROTEIN_RESULTS[pRes])}</b></div>` : ""}
      ${fu.length ? `<div class="note" style="margin-top:14px"><b>คำแนะนำ</b><ul style="margin:6px 0 0;padding-left:20px">${fu.map((k) => `<li>${esc(FU_PATIENT[k])}</li>`).join("")}</ul></div>`
        : `<div class="note" style="margin-top:14px">ภาวะโภชนาการดี ดูแลการกินแบบนี้ต่อไปนะคะ/ครับ 👍</div>`}
      <p class="muted" style="margin:12px 0 0;font-size:.82rem">ผลนี้เป็นการคัดกรองเบื้องต้นจากคำตอบของท่าน เจ้าหน้าที่จะเห็นผลนี้ทันทีและอาจติดต่อกลับ</p>
    </div>`;
}

render();
