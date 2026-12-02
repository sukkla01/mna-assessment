// ตรรกะคิดคะแนน MNA®-SF และโปรตีน (ใช้ทั้งฝั่งคนไข้และเจ้าหน้าที่)

export const QUESTIONS = {
  a: {
    label: "ในช่วง 3 เดือนที่ผ่านมา รับประทานอาหารได้น้อยลง เนื่องจากความอยากอาหารลดลง มีปัญหาการย่อย การเคี้ยว หรือการกลืนหรือไม่",
    options: [
      { v: 0, t: "รับประทานอาหารน้อยลงอย่างมาก" },
      { v: 1, t: "รับประทานอาหารน้อยลงปานกลาง" },
      { v: 2, t: "การรับประทานอาหารไม่เปลี่ยนแปลง" },
    ],
  },
  b: {
    label: "ในช่วง 3 เดือนที่ผ่านมา น้ำหนักลดลงหรือไม่",
    options: [
      { v: 0, t: "น้ำหนักลดมากกว่า 3 กก." },
      { v: 1, t: "ไม่ทราบ" },
      { v: 2, t: "น้ำหนักลดระหว่าง 1-3 กก." },
      { v: 3, t: "น้ำหนักไม่ลดลง" },
    ],
  },
  c: {
    label: "สามารถเคลื่อนไหวได้เองหรือไม่",
    plain: "ท่านเดินหรือเคลื่อนไหวได้เองแค่ไหน",
    options: [
      { v: 0, t: "นอนบนเตียงหรือต้องอาศัยรถเข็นตลอดเวลา" },
      { v: 1, t: "ลุกจากเตียงหรือรถเข็นได้บ้าง แต่ไม่สามารถออกไปข้างนอกได้เอง" },
      { v: 2, t: "เดินและเคลื่อนไหวได้ตามปกติ" },
    ],
  },
  d: {
    label: "ใน 3 เดือนที่ผ่านมา มีความเครียดรุนแรงหรือป่วยเฉียบพลันหรือไม่",
    options: [
      { v: 0, t: "มี" },
      { v: 2, t: "ไม่มี" },
    ],
  },
  e: {
    label: "มีปัญหาทางจิตประสาท (Neuropsychological problems) หรือไม่",
    plain: "ท่านมีปัญหาเรื่องความจำ หรือรู้สึกซึมเศร้าหรือไม่",
    options: [
      { v: 0, t: "ความจำเสื่อมหรือซึมเศร้าอย่างรุนแรง", p: "ความจำแย่มาก หรือซึมเศร้ารุนแรง" },
      { v: 1, t: "ความจำเสื่อมเล็กน้อย", p: "หลงลืมบ้างเล็กน้อย" },
      { v: 2, t: "ไม่มีปัญหาทางจิตประสาท", p: "ไม่มีปัญหา" },
    ],
  },
};

// รายการอาหารโปรตีน: grams = โปรตีนต่อ 1 หน่วย
export const PROTEIN_ITEMS = [
  { key: "meat", name: "เนื้อสัตว์ (สุก)", unit: "ช้อนกินข้าว", grams: 3.5, rule: "1 ช้อนกินข้าว = 3.5 กรัม" },
  { key: "tofu", name: "เต้าหู้", unit: "ช้อนกินข้าว", grams: 3.5, rule: "1 ช้อนกินข้าว = 3.5 กรัม" },
  { key: "egg", name: "ไข่ (ทั้งฟอง)", unit: "ฟอง", grams: 7, rule: "1 ฟอง = 7 กรัม" },
  { key: "eggwhite", name: "ไข่ขาว", unit: "ฟอง", grams: 3.5, rule: "1 ฟอง = 3.5 กรัม" },
  { key: "beans", name: "ถั่วเมล็ดแห้ง (สุก) เช่น ถั่วแดง ถั่วเขียว ถั่วดำ", unit: "ช้อนกินข้าว", grams: 7 / 3, rule: "3 ช้อนกินข้าว = 7 กรัม" },
  { key: "rice", name: "ข้าว-แป้ง", unit: "ทัพพี", grams: 2, rule: "1 ทัพพี = 2 กรัม" },
  { key: "vegCooked", name: "ผักสุก", unit: "ทัพพี", grams: 2, rule: "1 ทัพพี = 2 กรัม" },
  { key: "vegRaw", name: "ผักดิบ", unit: "ทัพพี", grams: 1, rule: "2 ทัพพี = 2 กรัม" },
  { key: "milk", name: "นมสด", unit: "แก้ว (240 มล.)", grams: 8, rule: "1 แก้ว = 8 กรัม" },
  { key: "soymilk", name: "นมถั่วเหลือง / น้ำเต้าหู้", unit: "แก้ว (240 มล.)", grams: 7, rule: "1 แก้ว = 7 กรัม" },
];

export const PROTEIN_RESULTS = {
  adequate: "ปริมาณโปรตีนเหมาะสม",
  low: "กินโปรตีนน้อย ควรเพิ่มปริมาณโปรตีน",
  refer: "ควรประเมินเพิ่มเติม/ปรึกษานักกำหนดอาหาร",
};

export const FOLLOWUPS = {
  advice: "ให้คำแนะนำด้านโภชนาการ",
  followup1m: "นัดติดตามการปรับการกิน 1 เดือน",
  refer: "ส่งต่อแพทย์/นักกำหนดอาหาร",
};

export const CATEGORY = {
  normal: { label: "ภาวะโภชนาการปกติ", short: "ปกติ", cls: "ok" },
  risk: { label: "มีความเสี่ยงต่อภาวะขาดสารอาหาร", short: "เสี่ยง", cls: "warn" },
  malnourished: { label: "ขาดสารอาหาร", short: "ขาดสารอาหาร", cls: "bad" },
};

const num = (x) => (x === null || x === undefined || x === "" || isNaN(Number(x)) ? null : Number(x));
const round1 = (x) => Math.round(x * 10) / 10;

export function ageFromBirth(birthDate, onDate = new Date()) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (isNaN(b)) return null;
  const d = new Date(onDate);
  let age = d.getFullYear() - b.getFullYear();
  const m = d.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && d.getDate() < b.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

export function calcBMI(weightKg, heightCm) {
  const w = num(weightKg), h = num(heightCm);
  if (!w || !h) return null;
  return round1(w / Math.pow(h / 100, 2));
}

export function f1Score(bmi) {
  if (bmi === null) return null;
  if (bmi < 19) return 0;
  if (bmi < 21) return 1;
  if (bmi < 23) return 2;
  return 3;
}

export function f2Score(calf) {
  const c = num(calf);
  if (c === null) return null;
  return c < 31 ? 0 : 3;
}

// คืนค่า { bmi, f, fSource, total, category, missing[] }
export function scoreMNA(r) {
  const bmi = calcBMI(r.weight, r.height);
  const w = num(r.weight), h = num(r.height);
  const rawBmi = w && h ? w / Math.pow(h / 100, 2) : null; // ใช้ค่าไม่ปัดในการให้คะแนน
  let f = f1Score(rawBmi), fSource = "F1";
  if (f === null) { f = f2Score(r.calf); fSource = f === null ? null : "F2"; }
  const parts = { A: num(r.a), B: num(r.b), C: num(r.c), D: num(r.d), E: num(r.e), F: f };
  const missing = Object.entries(parts).filter(([, v]) => v === null).map(([k]) => k);
  const total = missing.length ? null : Object.values(parts).reduce((s, v) => s + v, 0);
  return { bmi, f, fSource, total, category: categoryOf(total), missing };
}

export function categoryOf(total) {
  if (total === null || total === undefined) return null;
  if (total >= 12) return "normal";
  if (total >= 8) return "risk";
  return "malnourished";
}

export function waistStatus(waist, height) {
  const w = num(waist), h = num(height);
  if (!w || !h) return null;
  return w <= h / 2 ? "ok" : "over";
}

export function proteinTotal(items = {}) {
  let sum = 0;
  for (const it of PROTEIN_ITEMS) {
    const q = num(items[it.key]);
    if (q) sum += q * it.grams;
  }
  return round1(sum);
}

export function proteinNeed(weight, group = "general") {
  const w = num(weight);
  if (!w) return null;
  const [lo, hi] = group === "sarcopenia" ? [1.0, 1.5] : [0.8, 1.0];
  return { min: round1(w * lo), max: round1(w * hi) };
}

export function suggestProteinResult(total, need) {
  if (!need || total === null) return null;
  return total >= need.min ? "adequate" : "low";
}

// คำแนะนำติดตามอัตโนมัติ (ตรงกับฟังก์ชัน submit_assessment ในฐานข้อมูล)
export function autoFollowups(category, proteinResult) {
  const out = [];
  if (category === "malnourished") out.push("refer");
  if (category === "risk") out.push("followup1m");
  if (category === "risk" || category === "malnourished" || proteinResult === "low") out.unshift("advice");
  return out;
}
