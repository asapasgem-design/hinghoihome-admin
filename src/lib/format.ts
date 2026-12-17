const TZ = "Asia/Bangkok";

const dateFmt = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
});
const dateTimeFmt = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TZ,
});

/** "27 ก.ย. 2570" */
export function formatThaiDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

/** "12 พ.ย. 2569 14:20" */
export function formatThaiDateTime(iso: string): string {
  return dateTimeFmt.format(new Date(iso)).replace(" เวลา", "");
}

/** "฿3,600" */
export function formatBaht(amount: number): string {
  return "฿" + amount.toLocaleString("en-US");
}

const DAY = 24 * 60 * 60 * 1000;

function dayStart(iso: string): number {
  // นับเป็นวันตามเวลาไทย
  const d = new Date(new Date(iso).toLocaleString("en-US", { timeZone: TZ }));
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** จำนวนวันจาก from ถึง to (ตามปฏิทิน) */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((dayStart(toIso) - dayStart(fromIso)) / DAY);
}

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * DAY).toISOString();
}
