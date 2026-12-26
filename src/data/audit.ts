import type { YMD } from '@/lib/thaiDate';

// ข้อมูลตัวอย่างของหน้าประวัติการแก้ไข (แทนที่ด้วยข้อมูลจาก API จริงได้)
export type AuditOp = 'create' | 'update' | 'delete';
export type AuditType = 'all' | AuditOp;

export interface AuditRow {
  op?: AuditOp;          // ไม่ระบุ = update
  t: string;             // "12 พ.ย. 2569 09:41"
  d: YMD;
  by: string;            // ผู้กระทำ
  act: string;           // การกระทำ
  detail: string;        // รายละเอียดการกระทำ เช่น "ขยายวันทดลองเป็น 12 ธ.ค. 2569"
  target: string;        // ชื่อ Account
  acc?: string;          // Account ID
  diff: string;          // "ก่อน → หลัง"
  why: string;           // เหตุผล
}

export const AUDIT_TODAY: YMD = [2026, 10, 12]; // 12 พ.ย. 2569

export const AUDIT_ROWS: AuditRow[] = [
  { t: '12 พ.ย. 2569 09:41', d: [2026, 10, 12], by: 'ตรี', act: 'ขยายวันทดลอง', detail: 'ขยายวันทดลองเป็น 12 ธ.ค. 2569', target: 'จอย สุขสมบูรณ์', acc: 'H010203', diff: 'หมดทดลอง 12 พ.ย. → 12 ธ.ค. 2569', why: 'ลูกค้าแจ้งปัญหามิเตอร์ ขอชดเชยวันใช้งาน' },
  { t: '10 พ.ย. 2569 11:20', d: [2026, 10, 10], by: 'ตรี', act: 'แก้ไขแพ็กเกจ หิ่งห้อยพรีเมี่ยม', detail: 'แก้ไขแพ็กเกจหิ่งห้อยพรีเมี่ยม: คำโปรยเป็น “ตรวจสอบสลิปโอนเงินได้ทันที”', target: '-', diff: 'คำโปรย: “ตรวจสลิปอัตโนมัติ” → “ตรวจสอบสลิปโอนเงินได้ทันที”', why: 'ปรับคำให้ตรงกับหน้าเว็บ' },
  { t: '9 พ.ย. 2569 14:12', d: [2026, 10, 9], by: 'น้ำขิง', act: 'เปลี่ยนแพ็กเกจ', detail: 'เปลี่ยนแพ็กเกจเป็นหิ่งห้อยพรีเมี่ยม', target: 'ธีรเดช วงศ์สุวรรณ', acc: 'H010118', diff: 'หิ่งห้อยโปร → หิ่งห้อยพรีเมี่ยม', why: 'ลูกค้าโอนเงินผ่านฝ่ายขาย' },
  { t: '1 พ.ย. 2569 00:00', d: [2026, 10, 1], by: 'ระบบ', act: 'ดาวน์เกรดอัตโนมัติ', detail: 'ดาวน์เกรดเป็นหิ่งห้อยเบสิคอัตโนมัติ', target: 'นิรมล มานะ', acc: 'H010561', diff: 'Grace → หิ่งห้อยเบสิค', why: 'ครบ Grace 7 วัน ไม่มีการชำระ' },
];

export const ACTORS = ['ตรี', 'น้ำขิง', 'บิ๊ง', 'ออย', 'ระบบ'];

export const TYPE_TEXT: Record<AuditType, string> = {
  all: 'ทั้งหมด',
  create: 'Create package',
  update: 'Update package',
  delete: 'Delete package',
};

export interface AuditFilter {
  type: AuditType;
  actor: string; // 'all' หรือชื่อผู้กระทำ
  q: string;
  start: YMD | null;
  end: YMD | null;
}

const k = (a: YMD) => a[0] * 10000 + a[1] * 100 + a[2];

export function filterRows(rows: AuditRow[], f: AuditFilter): AuditRow[] {
  const qq = f.q.trim().toLowerCase();
  return rows.filter((r) =>
    (f.type === 'all' || (r.op ?? 'update') === f.type) &&
    (f.actor === 'all' || r.by === f.actor) &&
    (!f.start || (k(r.d) >= k(f.start) && k(r.d) <= k(f.end ?? f.start))) &&
    (!qq || r.target.toLowerCase().includes(qq) || (r.acc ?? '').toLowerCase().includes(qq)),
  );
}

export function splitRow(r: AuditRow) {
  const i = r.t.lastIndexOf(' ');
  const p = r.diff.split(' → ');
  return {
    ...r,
    date: r.t.slice(0, i),
    time: r.t.slice(i + 1),
    before: p[0],
    after: p.slice(1).join(' → ') || '-',
    accText: r.acc || '-',
  };
}
