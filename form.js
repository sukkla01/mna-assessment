import { sb, esc, choicesHTML, bindChoices } from "./sb.js?v=9";
import { QUESTIONS, PROTEIN_ITEMS, ageFromBirth, proteinTotal } from "./mna.js?v=9";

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
  patient_weight: "", patient_height: "", a: null, b: null, d: null, protein_items: {},
};
let step = 0;

function validate(s) {
  if (s === 0) {
    if (!f.consent) return "กรุณาติ๊กยินยอมให้เก็บข้อมูลก่อน";
    if (f.full_name.trim().length < 2) return "กรุณากรอกชื่อ-สกุล";
    if (!f.sex) return "กรุณาเลือกเพศ";
    if (!f.bd_d || !f.bd_m || !f.bd_y) return "กรุณาเลือกวันเกิดให้ครบ (วัน เดือน ปี)";
    if (f.birth_date === "invalid" || ageFromBirth(f.birth_date) === null) return "วันเกิดไม่ถูกต้อง เช่น เดือนนี้ไม่มีวันที่ 31";
    if (!f.hn.trim() && !f.phone.trim()) return "กรุณากรอก HN หรือเบอร์โทรอย่างน้อย 1 อย่าง";
  }
  if (s === 1 && (f.a === null || f.b === null || f.d === null)) return "กรุณาตอบให้ครบทุกข้อ";
  return "";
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
      <div class="row">${field("hn", "HN (ถ้าทราบ)")}${field("phone", "เบอร์โทร", "tel", 'inputmode="tel"')}</div>
      <div class="row">${field("patient_weight", "น้ำหนัก กก. (ถ้าทราบ)", "number", 'inputmode="decimal" step="0.1"')}
        ${field("patient_height", "ส่วนสูง ซม. (ถ้าทราบ)", "number", 'inputmode="decimal" step="0.1"')}</div>
      <label class="choice${f.consent ? " on" : ""}" id="consentBox">
        <input type="checkbox" id="consent" ${f.consent ? "checked" : ""}>
        <span>ข้าพเจ้ายินยอมให้โรงพยาบาลเก็บและใช้ข้อมูลนี้เพื่อการประเมินและดูแลภาวะโภชนาการของข้าพเจ้า</span>
      </label></div>`;
  }
  if (step === 1) {
    return `<div class="card"><h2><span class="ic">💬</span>คำถามสุขภาพ</h2><p class="muted" style="margin-top:-6px">เลือกคำตอบที่ตรงกับท่านมากที่สุด</p>${["a", "b", "d"].map((k) => `
      <div class="q"><div class="q-title"><b>${k.toUpperCase()}</b>${esc(QUESTIONS[k].label)}</div>
      ${choicesHTML(k, QUESTIONS[k].options, f[k])}</div>`).join("")}</div>`;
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
  const ans = (k) => (QUESTIONS[k].options.find((o) => o.v === f[k]) || {}).t || "-";
  const foods = PROTEIN_ITEMS.filter((it) => Number(f.protein_items[it.key]) > 0)
    .map((it) => `${it.name} ${f.protein_items[it.key]} ${it.unit}`).join(", ") || "-";
  return `<div class="card"><h2><span class="ic">✅</span>ตรวจทานก่อนส่ง</h2><p class="muted" style="margin-top:-6px">ถ้าต้องการแก้ไข กด "ย้อนกลับ"</p><dl class="kv">
    <dt>ชื่อ-สกุล</dt><dd>${esc(f.full_name)}</dd>
    <dt>เพศ / อายุ</dt><dd>${f.sex === "F" ? "หญิง" : "ชาย"} / ${ageFromBirth(f.birth_date)} ปี</dd>
    <dt>วันเกิด</dt><dd>${esc(thaiDate(f.birth_date))}</dd>
    <dt>HN / โทร</dt><dd>${esc(f.hn || "-")} / ${esc(f.phone || "-")}</dd>
    ${["a", "b", "d"].map((k) => `<dt>ข้อ ${k.toUpperCase()}</dt><dd>${esc(ans(k))}</dd>`).join("")}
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
  if (e.target.id === "consent") {
    f.consent = e.target.checked;
    document.getElementById("consentBox").classList.toggle("on", f.consent);
  }
});

bindChoices(app, (name, v) => { f[name] = v; });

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
    const { data, error } = await sb.rpc("submit_assessment", { p: payload });
    if (error) {
      b.disabled = false; b.textContent = "ส่งแบบประเมิน";
      return showErr("ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือแจ้งเจ้าหน้าที่");
    }
    app.innerHTML = `<div class="pull-up"><div class="card success">
      <div class="check">✓</div><h1 style="font-size:1.4rem">ส่งแบบประเมินเรียบร้อยแล้ว</h1>
      <p style="margin:0">กรุณาแจ้งรหัสนี้กับเจ้าหน้าที่</p>
      <div class="code">${esc(data)}</div>
      <p class="muted" style="margin:0">เจ้าหน้าที่จะชั่งน้ำหนัก วัดส่วนสูง<br>และประเมินส่วนที่เหลือให้ ขอบคุณค่ะ/ครับ 🙏</p></div></div>`;
    window.scrollTo(0, 0);
  }
});

render();
