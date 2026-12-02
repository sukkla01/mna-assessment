import { sb, esc, requireStaff, choicesHTML, bindChoices } from "./sb.js?v=9";
import {
  QUESTIONS, PROTEIN_ITEMS, PROTEIN_RESULTS, FOLLOWUPS, CATEGORY,
  scoreMNA, waistStatus, proteinTotal, proteinNeed, suggestProteinResult,
} from "./mna.js?v=9";

const app = document.getElementById("app");
const id = new URLSearchParams(location.search).get("id");
const n = (v) => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const $ = (x) => document.getElementById(x);

const session = await requireStaff("");
const { data: row, error } = await sb.from("assessments").select("*").eq("id", id).maybeSingle();
if (error || !row) {
  app.innerHTML = `<div class="err" style="margin-top:20px">ไม่พบรายการ</div><a href="dashboard.html">← กลับไปรายการ</a>`;
  throw new Error("not found");
}
let assessor = row.assessor_name;
if (!assessor) {
  const { data: s } = await sb.from("staff").select("display_name").eq("user_id", session.user.id).maybeSingle();
  assessor = s?.display_name || session.user.email || "";
}
const r = {
  ...row,
  weight: row.weight ?? row.patient_weight ?? "", height: row.height ?? row.patient_height ?? "",
  waist: row.waist ?? "", calf: row.calf ?? "",
  protein_items: row.protein_items || {}, protein_group: row.protein_group || "general",
  followups: row.followups || [], assessor_name: assessor, note: row.note || "",
};

const num = (k, label) => `<label class="field"><span>${label}</span><input type="number" step="0.1" data-k="${k}" value="${esc(r[k])}"></label>`;

app.innerHTML = `
  <div class="no-print" style="display:flex;gap:10px;align-items:center;margin:10px 0 16px">
    <a href="dashboard.html">← กลับไปรายการ</a><span style="flex:1"></span>
    <button class="btn ghost sm" id="print">พิมพ์ / บันทึก PDF</button>
  </div>
  <div class="print-only" style="text-align:center;margin-bottom:10px">
    <h2>แบบบันทึกการประเมินภาวะโภชนาการและการกินโปรตีนในผู้สูงอายุ</h2>
    <div>Mini Nutritional Assessment (MNA®-SF) และการประเมินการกินโปรตีน</div>
  </div>
  <div class="detail-grid" style="display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:16px">
    <div>
      <div class="card">
        <h2><span class="ic">👤</span>1. ข้อมูลทั่วไป <span class="muted" style="font-weight:400">รหัส ${esc(r.ref_code)}</span></h2>
        <dl class="kv">
          <dt>ชื่อ-สกุล</dt><dd>${esc(r.full_name)}</dd>
          <dt>เพศ / อายุ</dt><dd>${r.sex === "F" ? "หญิง" : r.sex === "M" ? "ชาย" : "-"} / ${esc(r.age ?? "-")} ปี</dd>
          <dt>วันเกิด</dt><dd>${r.birth_date ? esc((([y, m, d]) => `${+d}/${+m}/${+y + 543}`)(r.birth_date.split("-"))) : "-"}</dd>
          <dt>HN / โทร</dt><dd>${esc(r.hn || "-")} / ${esc(r.phone || "-")}</dd>
          <dt>วันที่ประเมิน</dt><dd>${esc(r.assessment_date)}</dd>
          ${r.patient_weight || r.patient_height ? `<dt>คนไข้แจ้งเอง</dt><dd>${esc(r.patient_weight || "-")} กก. / ${esc(r.patient_height || "-")} ซม.</dd>` : ""}
          ${r.source ? `<dt>จุดบริการ</dt><dd>${esc(r.source)}</dd>` : ""}
        </dl>
        <div class="row" style="margin-top:14px">${num("weight", "น้ำหนัก (กก.)")}${num("height", "ส่วนสูง (ซม.)")}${num("waist", "รอบเอว (ซม.)")}${num("calf", "รอบน่อง CC (ซม.)")}</div>
        <p id="bmiLine"></p>
      </div>
      <div class="card">
        <h2><span class="ic">📝</span>2. MNA®-SF</h2>
        ${["a", "b", "c", "d", "e"].map((k) => `<div class="q"><div class="q-title"><b>${k.toUpperCase()}</b>${esc(QUESTIONS[k].label)}
          ${r.assessor_name && r.assessor_name.startsWith("ประเมินอัตโนมัติ") || ["a", "b", "d"].includes(k) ? `<span class="muted"> (คนไข้ตอบ)</span>` : ""}</div>
          ${choicesHTML(k, QUESTIONS[k].options, r[k], true)}</div>`).join("")}
        <div id="fLine"></div>
      </div>
      <div class="card">
        <h2><span class="ic">🍽️</span>3. การกินโปรตีนใน 24 ชั่วโมง</h2>
        <div style="overflow-x:auto"><table class="list" style="margin-bottom:12px;border:1px solid var(--line);border-radius:12px"><thead><tr><th>รายการอาหาร</th><th>ปริมาณ</th><th>เกณฑ์</th><th>โปรตีน (ก.)</th></tr></thead><tbody>
          ${PROTEIN_ITEMS.map((it) => `<tr style="cursor:default"><td>${esc(it.name)}</td>
            <td style="white-space:nowrap"><input type="number" step="0.5" min="0" data-item="${it.key}" value="${esc(r.protein_items[it.key] || "")}" style="width:80px;padding:6px 8px"> ${esc(it.unit)}</td>
            <td class="muted">${esc(it.rule)}</td><td id="g_${it.key}"></td></tr>`).join("")}
        </tbody></table></div>
        <p><strong id="pTotal"></strong></p>
        <div class="q-title">ปริมาณโปรตีนที่แนะนำ</div>
        ${choicesHTML("protein_group", [
          { v: "general", t: "ผู้สูงอายุทั่วไป: น้ำหนักตัว × 0.8–1.0 กรัม/วัน" },
          { v: "sarcopenia", t: "ผู้สูงอายุที่มีความเสี่ยงภาวะมวลกล้ามเนื้อน้อย: น้ำหนักตัว × 1.0–1.5 กรัม/วัน" }], r.protein_group)}
        <p id="needLine"></p>
        <p class="note">หมายเหตุ: หากมีโรคไต อาจต้องจำกัดปริมาณโปรตีน และควรปรึกษาแพทย์หรือนักกำหนดอาหารร่วมด้วย</p>
        <div class="q-title">แปลผลการกินโปรตีน <span class="muted" id="pSuggest"></span></div>
        <div id="prBox"></div>
      </div>
    </div>
    <div>
      <div class="card" style="position:sticky;top:76px">
        <h2><span class="ic">📊</span>สรุปผล</h2>
        <div class="total-box none" id="totalBox"></div>
        <p class="muted" style="margin-top:8px">12–14 ปกติ · 8–11 เสี่ยง · 0–7 ขาดสารอาหาร</p>
        <p id="sumProtein"></p>
        <div class="q-title" style="margin-top:14px">การติดตาม</div>
        <div class="choices">${Object.entries(FOLLOWUPS).map(([k, t]) => `
          <label class="choice${r.followups.includes(k) ? " on" : ""}"><input type="checkbox" data-fu="${k}" ${r.followups.includes(k) ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
        <label class="field" style="margin-top:12px"><span>บันทึกเพิ่มเติม</span><textarea rows="3" data-k="note">${esc(r.note)}</textarea></label>
        <label class="field"><span>ผู้ประเมิน</span><input type="text" data-k="assessor_name" value="${esc(r.assessor_name)}"></label>
        <div class="err" id="err" hidden></div><div class="note" id="msg" hidden></div>
        <div class="no-print" style="display:grid;gap:8px">
          <button class="btn" id="saveDone">บันทึกและยืนยันผล</button>
          <button class="btn ghost" id="saveDraft">บันทึกร่าง</button>
        </div>
        <p class="muted" style="margin-top:10px" id="statusLine"></p>
      </div>
    </div>
  </div>
  <style>@media (max-width:900px){.detail-grid{grid-template-columns:1fr !important}}</style>`;

function calc() {
  const mna = scoreMNA(r);
  const pTotal = proteinTotal(r.protein_items);
  const need = proteinNeed(r.weight, r.protein_group);
  return { mna, pTotal, need, waist: waistStatus(r.waist, r.height), pSuggest: suggestProteinResult(pTotal, need) };
}

function refresh() {
  const c = calc(), m = c.mna, cat = m.category ? CATEGORY[m.category] : null;
  $("bmiLine").innerHTML = `BMI: <strong>${m.bmi ?? "-"}</strong> กก./ม²` + (c.waist
    ? ` · รอบเอว: <span class="badge ${c.waist === "ok" ? "ok" : "warn"}">${c.waist === "ok" ? "≤ ส่วนสูง/2 (เหมาะสม)" : "> ส่วนสูง/2 (ภาวะโภชนาการเกินและอ้วนลงพุง)"}</span>` : "");
  const fOpt = (on, t, v) => `<div class="f-opt${on ? " on" : ""}"><span class="f-box">${on ? "✓" : ""}</span><span>${t}</span><b>${v}</b></div>`;
  const f1 = m.fSource === "F1" ? m.f : null, f2 = m.fSource === "F2" ? m.f : null;
  $("fLine").innerHTML = `<div class="q"><div class="q-title"><b>F1</b>ดัชนีมวลกาย (BMI) = น้ำหนัก (กก.) / [ส่วนสูง (ม.)]²
      <span class="muted"> (คำนวณอัตโนมัติ${m.bmi ? ` · BMI ${m.bmi}` : ""})</span></div>
      <div class="f-grid">${fOpt(f1 === 0, "BMI น้อยกว่า 19", 0)}${fOpt(f1 === 1, "BMI 19 – น้อยกว่า 21", 1)}${fOpt(f1 === 2, "BMI 21 – น้อยกว่า 23", 2)}${fOpt(f1 === 3, "BMI 23 ขึ้นไป", 3)}</div></div>
    <div class="q"><div class="q-title"><b>F2</b>เส้นรอบวงน่อง (CC) <span class="muted"> (ใช้เมื่อหา BMI ไม่ได้${r.calf ? ` · ${esc(r.calf)} ซม.` : ""})</span></div>
      <div class="f-grid">${fOpt(f2 === 0, "CC น้อยกว่า 31 ซม.", 0)}${fOpt(f2 === 3, "CC 31 ซม. ขึ้นไป", 3)}</div></div>
    <p class="muted" style="margin:0">${m.fSource ? `ข้อ F = <b>${m.f}</b> คะแนน (จาก ${m.fSource})` : "ใส่น้ำหนัก+ส่วนสูง (F1) หรือรอบน่อง (F2) เพื่อคิดข้อ F"}</p>`;
  for (const it of PROTEIN_ITEMS) {
    const q = Number(r.protein_items[it.key]) || 0;
    $("g_" + it.key).textContent = q ? Math.round(q * it.grams * 10) / 10 : "-";
  }
  $("pTotal").textContent = `รวมโปรตีน ${c.pTotal} กรัม/วัน`;
  $("needLine").innerHTML = `ความต้องการโปรตีน: <strong>${c.need ? `${c.need.min} – ${c.need.max}` : "- (ใส่น้ำหนัก)"}</strong> กรัม/วัน`;
  $("pSuggest").textContent = c.pSuggest ? `(ระบบแนะนำ: ${PROTEIN_RESULTS[c.pSuggest]})` : "";
  $("prBox").innerHTML = choicesHTML("protein_result", Object.entries(PROTEIN_RESULTS).map(([v, t]) => ({ v, t })), r.protein_result || c.pSuggest);
  const tb = $("totalBox");
  tb.className = "total-box " + (cat ? cat.cls : "none");
  tb.innerHTML = `MNA®-SF: <strong>${m.total ?? "–"}</strong> / 14<div style="font-size:1rem">${cat ? cat.label : "ยังประเมินไม่ครบ (ขาด " + m.missing.join(", ") + ")"}</div>`;
  $("sumProtein").innerHTML = `โปรตีน: <strong>${c.pTotal}</strong> ก./วัน` + (c.need ? ` (ต้องการ ${c.need.min}–${c.need.max})` : "");
  $("statusLine").textContent = `สถานะ: ${r.status === "completed" ? "เสร็จแล้ว" : "รอประเมิน"}` +
    (r.updated_at ? ` · แก้ไขล่าสุด ${new Date(r.updated_at).toLocaleString("th-TH")}` : "");
}

app.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.k) { r[t.dataset.k] = t.value; refresh(); }
  if (t.dataset.item) { r.protein_items = { ...r.protein_items, [t.dataset.item]: Math.max(0, Number(t.value) || 0) }; refresh(); }
});
app.addEventListener("change", (e) => {
  const fu = e.target.dataset.fu;
  if (fu) {
    r.followups = e.target.checked ? [...new Set([...r.followups, fu])] : r.followups.filter((x) => x !== fu);
    e.target.closest(".choice").classList.toggle("on", e.target.checked);
  }
});
bindChoices(app, (name, v) => { r[name] = v; refresh(); });

function flash(kind, text) {
  $("err").hidden = kind !== "err"; $("msg").hidden = kind !== "msg";
  $(kind).textContent = text;
}

async function save(complete) {
  const c = calc();
  if (complete && c.mna.total === null) {
    return flash("err", "ยังขาดข้อ: " + c.mna.missing.map((m) => (m === "F" ? "F1/F2 (ใส่น้ำหนัก+ส่วนสูง หรือรอบน่อง)" : m)).join(", "));
  }
  const patch = {
    a: n(r.a), b: n(r.b), c: n(r.c), d: n(r.d), e: n(r.e),
    weight: n(r.weight), height: n(r.height), waist: n(r.waist), calf: n(r.calf),
    protein_items: r.protein_items, protein_group: r.protein_group,
    protein_result: r.protein_result || c.pSuggest || null,
    followups: r.followups, assessor_name: r.assessor_name || null, note: r.note || null,
    bmi: c.mna.bmi, mna_total: c.mna.total, mna_category: c.mna.category, protein_total: c.pTotal,
  };
  if (complete) { patch.status = "completed"; patch.completed_at = new Date().toISOString(); }
  $("saveDone").disabled = $("saveDraft").disabled = true;
  // บันทึกผ่าน POST (rpc) แทน PATCH เพราะ firewall บางแห่งบล็อก PATCH
  let res = await sb.rpc("save_assessment", { p_id: id, p: patch });
  if (res.error && /fetch|network/i.test(res.error.message || "")) {
    await new Promise((ok) => setTimeout(ok, 1200));
    res = await sb.rpc("save_assessment", { p_id: id, p: patch }); // ลองซ้ำอีกครั้ง
  }
  $("saveDone").disabled = $("saveDraft").disabled = false;
  if (res.error) {
    const m = res.error.message || "";
    return flash("err", /fetch|network/i.test(m)
      ? "บันทึกไม่สำเร็จ: เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"
      : /JWT|expired|not staff/i.test(m) ? "บันทึกไม่สำเร็จ: เซสชันหมดอายุ กรุณาออกจากระบบแล้วเข้าใหม่" : "บันทึกไม่สำเร็จ: " + m);
  }
  Object.assign(r, patch, { updated_at: res.data });
  flash("msg", complete ? "บันทึกและยืนยันผลแล้ว" : "บันทึกร่างแล้ว");
  refresh();
}

$("saveDone").onclick = () => save(true);
$("saveDraft").onclick = () => save(false);
$("print").onclick = () => window.print();
refresh();
