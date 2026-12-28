// ช่วงเวลาของหน้ารายได้ (ใช้ร่วมกันทั้งหน้าและ modal ส่งออก CSV)

export type PeriodKind = "month" | "quarter" | "year";

/** key: "2026-11" (เดือน) · "2026-Q4" (ไตรมาส) · "2026" (ปี) — ปี ค.ศ. ตามข้อมูล */
export interface Period {
  kind: PeriodKind;
  key: string;
}

export const KIND_LABEL: Record<PeriodKind, string> = { month: "รายเดือน", quarter: "รายไตรมาส", year: "รายปี" };

const TH_MONTH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const be = (y: string | number) => Number(y) + 543;

/** key ของช่วงที่เดือน ym (YYYY-MM) อยู่ */
export function periodKeyOf(kind: PeriodKind, ym: string): string {
  if (kind === "month") return ym.slice(0, 7);
  if (kind === "quarter") return `${ym.slice(0, 4)}-Q${Math.ceil(Number(ym.slice(5, 7)) / 3)}`;
  return ym.slice(0, 4);
}

export const inPeriod = (p: Period, ym: string) => periodKeyOf(p.kind, ym) === p.key;

/** "พ.ย. 2569" · "ไตรมาส 4/2569" · "ปี 2569" */
export function periodLabel(p: Period): string {
  const y = be(p.key.slice(0, 4));
  if (p.kind === "month") return `${TH_MONTH[Number(p.key.slice(5, 7)) - 1]} ${y}`;
  if (p.kind === "quarter") return `ไตรมาส ${p.key.slice(6)}/${y}`;
  return `ปี ${y}`;
}

/** ตัวเลือกของช่วงตามเดือนที่มีข้อมูล เรียงใหม่ → เก่า */
export function periodOptions(kind: PeriodKind, yms: string[]): Period[] {
  const keys = [...new Set(yms.map((ym) => periodKeyOf(kind, ym)))].sort().reverse();
  return keys.map((key) => ({ kind, key }));
}

/** อ่านช่วงจาก URL · ค่าผิดหรือไม่มี = ปีปัจจุบัน */
export function parsePeriod(key: string | null, todayIso: string): Period {
  if (key && /^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return { kind: "month", key };
  if (key && /^\d{4}-Q[1-4]$/.test(key)) return { kind: "quarter", key };
  return { kind: "year", key: key && /^\d{4}$/.test(key) ? key : todayIso.slice(0, 4) };
}

/** วันแรก–วันสุดท้ายของช่วง (ตัดที่วันนี้ถ้าช่วงยังไม่จบ) เป็น ISO เวลาไทย */
export function periodDates(p: Period, todayIso: string): [string, string] {
  const y = Number(p.key.slice(0, 4));
  const [m1, m2] =
    p.kind === "month" ? [Number(p.key.slice(5, 7)), Number(p.key.slice(5, 7))] : p.kind === "quarter" ? [Number(p.key.slice(6)) * 3 - 2, Number(p.key.slice(6)) * 3] : [1, 12];
  const pad = (n: number) => String(n).padStart(2, "0");
  const lastDay = new Date(Date.UTC(y, m2, 0)).getUTCDate();
  const start = `${y}-${pad(m1)}-01T00:00:00+07:00`;
  const end = `${y}-${pad(m2)}-${pad(lastDay)}T23:59:59+07:00`;
  return [start, end < todayIso ? end : todayIso];
}

const VS_LABEL: Record<PeriodKind, string> = { month: "เดือนก่อน", quarter: "ไตรมาสก่อน", year: "ปีก่อน" };

/** ช่วงก่อนหน้าประเภทเดียวกัน + คำเรียก ("ไตรมาสก่อน") สำหรับเทียบ % */
export function prevPeriod(p: Period): { period: Period; vs: string } {
  const y = Number(p.key.slice(0, 4));
  let key: string;
  if (p.kind === "month") {
    const d = new Date(Date.UTC(y, Number(p.key.slice(5, 7)) - 2, 1));
    key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  } else if (p.kind === "quarter") {
    const q = Number(p.key.slice(6));
    key = q === 1 ? `${y - 1}-Q4` : `${y}-Q${q - 1}`;
  } else key = String(y - 1);
  return { period: { kind: p.kind, key }, vs: VS_LABEL[p.kind] };
}
