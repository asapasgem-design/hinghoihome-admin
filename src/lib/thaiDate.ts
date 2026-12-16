export type YMD = [number, number, number]; // [ปี ค.ศ., เดือน 0–11, วัน]

export const TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const TMF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

export const key = (a: YMD | null | undefined): number => (a ? a[0] * 10000 + a[1] * 100 + a[2] : 0);
export const fmt = (a: YMD): string => a[2] + ' ' + TM[a[1]] + ' ' + (a[0] + 543);
export const rangeOf = (a: YMD | null, b: YMD | null): string =>
  !a ? 'ทุกวัน'
    : !b || key(a) === key(b) ? fmt(a)
    : a[0] === b[0] && a[1] === b[1] ? a[2] + ' – ' + fmt(b)
    : fmt(a) + ' – ' + fmt(b);
export const shift = (a: YMD, n: number): YMD => {
  const d = new Date(a[0], a[1], a[2] + n);
  return [d.getFullYear(), d.getMonth(), d.getDate()];
};
export const lastDay = (y: number, m: number): number => new Date(y, m + 1, 0).getDate();

/** "2026-10-01" ↔ [2026, 10, 1] (เดือนนับจาก 0 ภายในโค้ด แต่ใน URL เป็นเดือนจริง 1–12) */
export const toParam = (a: YMD | null): string => (a ? `${a[0]}-${a[1] + 1}-${a[2]}` : '');
export const fromParam = (s: string | null | undefined): YMD | null => {
  if (!s) return null;
  const p = s.split('-').map(Number);
  return p.length === 3 && p.every((n) => Number.isFinite(n)) ? [p[0], p[1] - 1, p[2]] : null;
};
