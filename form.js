import { sb, esc, choicesHTML, bindChoices } from "./sb.js";
import { QUESTIONS, PROTEIN_ITEMS, ageFromBirth, proteinTotal } from "./mna.js";

const STEPS = ["ข้อมูลทั่วไป", "คำถามสุขภาพ", "อาหารเมื่อวาน", "ตรวจทาน"];
const app = document.getElementById("app");
const source = (new URLSearchParams(location.search).get("site") || "").slice(0, 40);

const f = {
  consent: false, full_name: "", hn: "", phone: "", sex: null, birth_date: "",
  patient_weight: "", patient_height: "", a: null, b: null, d: null, protein_items: {},
};
let step = 0;

function validate(s) {
  if (s === 0) {
    if (!f.consent) return "กรุณาติ๊กยินยอมให้เก็บข้อมูลก่อน";
    if (f.full_name.trim().length < 2) return "กรุณากรอกชื่อ-สกุล";
    if (!f.sex) return "กรุณาเลือกเพศ";
    if (!f.birth_date || ageFromBirth(f.birth_date) === null) return "กรุณากรอกวันเกิดให้ถูกต้อง";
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
    return `<div class="card"><h2>ข้อมูลทั่วไป</h2>
      ${field("full_name", "ชื่อ-สกุล *", "text", 'autocomplete="name"')}
      <div class="field"><span style="font-weight:600;display:block;margin-bottom:6px">เพศ *</span>
        ${choicesHTML("sex", [{ v: "F", t: "หญิง" }, { v: "M", t: "ชาย" }], f.sex)}</div>
      <label class="field"><span>วัน/เดือน/ปีเกิด (ค.ศ.) *</span>
        <input type="date" data-k="birth_date" value="${esc(f.birth_date)}">
        <span class="muted" id="age">${age !== null ? `อายุ ${age} ปี` : ""}</span></label>
      <div class="row">${field("hn", "HN (ถ้าทราบ)")}${field("phone", "เบอร์โทร", "tel", 'inputmode="tel"')}</div>
      <div class="row">${field("patient_weight", "น้ำหนัก กก. (ถ้าทราบ)", "number", 'inputmode="decimal" step="0.1"')}
        ${field("patient_height", "ส่วนสูง ซม. (ถ้าทราบ)", "number", 'inputmode="decimal" step="0.1"')}</div>
      <label class="choice${f.consent ? " on" : ""}" id="consentBox">
        <input type="checkbox" id="consent" ${f.consent ? "checked" : ""}>
        <span>ข้าพเจ้ายินยอมให้โรงพยาบาลเก็บและใช้ข้อมูลนี้เพื่อการประเมินและดูแลภาวะโภชนาการของข้าพเจ้า</span>
      </label></div>`;
  }
  if (step === 1) {
    return `<div class="card"><h2>คำถามสุขภาพ</h2>${["a", "b", "d"].map((k) => `
      <div class="q"><div class="q-title"><b>${k.toUpperCase()}</b>${esc(QUESTIONS[k].label)}</div>
      ${choicesHTML(k, QUESTIONS[k].options, f[k])}</div>`).join("")}</div>`;
  }
  if (step === 2) {
    return `<div class="card"><h2>อาหารที่กินใน 24 ชั่วโมงที่ผ่านมา</h2>
      <p class="muted">ใส่จำนวนรวมทั้งวัน ถ้าไม่ได้กินให้เว้นไว้ (ใส่ครึ่งได้ เช่น 1.5)</p>
      ${PROTEIN_ITEMS.map((it) => `<div class="food">
        <div><div style="font-weight:600">${esc(it.name)}</div><div class="muted">หน่วย: ${esc(it.unit)}</div></div>
        <div class="stepper" data-item="${it.key}">
          <button type="button" data-d="-1" aria-label="ลด">−</button>
          <input type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${f.protein_items[it.key] || ""}">
          <button type="button" data-d="1" aria-label="เพิ่ม">+</button>
        </div></div>`).join("")}</div>`;
  }
  const ans = (k) => (QUESTIONS[k].options.find((o) => o.v === f[k]) || {}).t || "-";
  const foods = PROTEIN_ITEMS.filter((it) => Number(f.protein_items[it.key]) > 0)
    .map((it) => `${it.name} ${f.protein_items[it.key]} ${it.unit}`).join(", ") || "-";
  return `<div class="card"><h2>ตรวจทานก่อนส่ง</h2><dl class="kv">
    <dt>ชื่อ-สกุล</dt><dd>${esc(f.full_name)}</dd>
    <dt>เพศ / อายุ</dt><dd>${f.sex === "F" ? "หญิง" : "ชาย"} / ${ageFromBirth(f.birth_date)} ปี</dd>
    <dt>HN / โทร</dt><dd>${esc(f.hn || "-")} / ${esc(f.phone || "-")}</dd>
    ${["a", "b", "d"].map((k) => `<dt>ข้อ ${k.toUpperCase()}</dt><dd>${esc(ans(k))}</dd>`).join("")}
    <dt>อาหารที่ใส่</dt><dd>${esc(foods)}</dd></dl></div>`;
}

function render(err = "") {
  app.innerHTML = `
    <h1 style="font-size:1.35rem">แบบประเมินภาวะโภชนาการและการกินโปรตีนในผู้สูงอายุ</h1>
    <p class="muted">ขั้นที่ ${step + 1} จาก ${STEPS.length}: ${STEPS[step]}</p>
    <div style="display:flex;gap:6px;margin-bottom:16px">${STEPS.map((_, i) =>
      `<div style="flex:1;height:6px;border-radius:3px;background:${i <= step ? "var(--brand)" : "var(--line)"}"></div>`).join("")}</div>
    ${stepHTML()}
    <div class="err" id="err" ${err ? "" : "hidden"}>${esc(err)}</div>
    <div class="row" style="margin-top:8px">
      ${step > 0 ? `<button class="btn ghost block" id="back">ย้อนกลับ</button>` : ""}
      ${step < 3 ? `<button class="btn block" id="next">ถัดไป</button>` : `<button class="btn block" id="submit">ส่งแบบประเมิน</button>`}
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
    if (k === "birth_date") {
      const a = ageFromBirth(f.birth_date);
      document.getElementById("age").textContent = a !== null ? `อายุ ${a} ปี` : "";
    }
  }
  const st = e.target.closest(".stepper");
  if (st && e.target.tagName === "INPUT") {
    f.protein_items[st.dataset.item] = Math.max(0, Math.min(50, Number(e.target.value) || 0));
  }
});

app.addEventListener("change", (e) => {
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
    app.innerHTML = `<div class="card" style="text-align:center;padding:40px 20px">
      <div style="font-size:56px">✅</div><h1>ส่งแบบประเมินเรียบร้อยแล้ว</h1>
      <p>กรุณาแจ้งรหัสนี้กับเจ้าหน้าที่</p>
      <div style="font-size:2.6rem;font-weight:700;letter-spacing:6px;color:var(--brand)">${esc(data)}</div>
      <p class="muted">เจ้าหน้าที่จะชั่งน้ำหนัก วัดส่วนสูง และประเมินส่วนที่เหลือให้</p></div>`;
    window.scrollTo(0, 0);
  }
});

render();
