export const TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const TMF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

// วันที่เก็บเป็น [ปี ค.ศ., เดือน (0–11), วัน]
export const key = (a) => (a ? a[0] * 10000 + a[1] * 100 + a[2] : 0);
export const fmt = (a) => a[2] + ' ' + TM[a[1]] + ' ' + (a[0] + 543);
export const rangeOf = (a, b) =>
  !a ? 'ทุกวัน'
    : !b || key(a) === key(b) ? fmt(a)
    : a[0] === b[0] && a[1] === b[1] ? a[2] + ' – ' + fmt(b)
    : fmt(a) + ' – ' + fmt(b);
export const shift = (a, n) => {
  const d = new Date(a[0], a[1], a[2] + n);
  return [d.getFullYear(), d.getMonth(), d.getDate()];
};
