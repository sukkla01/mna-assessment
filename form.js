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
const EMOJI = { meat: "🍗", tofu: "🧈", egg: "🥚", eggwhite: "🍳", beans: "🫘", rice: "🍚", vegCooked: "🥦", vegRaw: "🥗", milk: "🥛", soymilk: "🧃" };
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
        <div class="emoji" aria-hidden="true">${EMOJI[it.key] || "🍴"}</div>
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
