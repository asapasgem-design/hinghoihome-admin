// การคำนวณข้อมูลหน้ารายได้ — ใช้ร่วมกันระหว่างตารางบนหน้าและไฟล์ Excel ให้ตัวเลขตรงกันเสมอ
import type { MonthlyRevenue, PackageDef, PackageKey, Payment, PaymentType } from "@/lib/data/types";
import { activePackages, packagePriceText } from "@/lib/domain";
import { formatThaiDate } from "@/lib/format";
import { inPeriod, periodDates, periodLabel, type Period } from "./period";
import type { Cell, Sheet } from "./xlsx";

export const TYPE_LABEL: Record<PaymentType, string> = {
  new: "ลูกค้าใหม่",
  renew: "ต่ออายุ",
  upgrade: "อัปเกรด",
};

export const sumRecord = (r: Record<PackageKey, number>) => Object.values(r).reduce((t, v) => t + v, 0);

export interface SummaryRow {
  pkg: PackageDef;
  payers: number;
  trials: number;
  lapsed: number;
  revenue: number;
  pct: number;
}

/** สรุปตามแพ็กเกจของเดือนในช่วง · แพ็กเกจที่ลบแล้วแสดงเฉพาะเมื่อมีรายได้ในช่วง (ให้สัดส่วนรวม 100%) */
export function summarize(range: MonthlyRevenue[], pkgs: PackageDef[]) {
  const sum = (k: PackageKey, f: (m: MonthlyRevenue) => Record<PackageKey, number>) => range.reduce((t, m) => t + (f(m)[k] ?? 0), 0);
  const total = range.reduce((t, m) => t + sumRecord(m.amount), 0);
  const list = [...activePackages(pkgs), ...pkgs.filter((p) => p.deletedAt && sum(p.key, (m) => m.amount) > 0)];
  const rows: SummaryRow[] = list.map((p) => {
    const revenue = sum(p.key, (m) => m.amount);
    return {
      pkg: p,
      // shortcut: ลูกค้าที่จ่ายเงินหลายเดือนบวกจากยอดรายเดือน อาจนับซ้ำ — ระบบจริงควรนับไม่ซ้ำจากรายการชำระ
      payers: sum(p.key, (m) => m.payers),
      // ผู้ทดลองใช้เป็นยอด ณ สิ้นช่วง (ไม่ใช่ผลบวกรายเดือน — คนเดิมถูกนับซ้ำ)
      trials: range[range.length - 1]?.trials[p.key] ?? 0,
      lapsed: sum(p.key, (m) => m.lapsed),
      revenue,
      pct: total ? Math.round((revenue / total) * 100) : 0,
    };
  });
  const col = (f: (r: SummaryRow) => number) => rows.reduce((t, r) => t + f(r), 0);
  return { rows, total, payers: col((r) => r.payers), trials: col((r) => r.trials), lapsed: col((r) => r.lapsed) };
}

/** รายการชำระในช่วง เรียงใหม่ → เก่า */
export function filterPayments(payments: Payment[], period: Period) {
  return payments.filter((p) => inPeriod(period, p.paidAt.slice(0, 7))).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
}

interface ReportInput {
  period: Period;
  months: MonthlyRevenue[];
  payments: Payment[];
  pkgs: PackageDef[];
  accountName: (id: string) => string;
  today: string;
}

export type ReportPart = "all" | "summary" | "payments";

export const REPORT_PARTS: Record<ReportPart, string> = {
  all: "ทั้งหมด (แยก sheet)",
  summary: "สรุปรายได้ตามแพ็กเกจ",
  payments: "รายการชำระเงิน",
};

/**
 * sheet ของรายงาน · แต่ละ sheet มีหัวรายงาน (ช่วงเวลา วันที่ หมายเหตุ) แล้วตามด้วยตาราง
 * ตัวเลขเป็นค่าดิบ ไม่ใส่ ฿ หรือ , เพื่อคำนวณต่อใน Excel ได้
 */
export function reportSheets(part: ReportPart, i: ReportInput): Sheet[] {
  const range = i.months.filter((m) => inPeriod(i.period, m.month));
  const nameOf = (k: PackageKey) => i.pkgs.find((p) => p.key === k)?.name ?? k;
  const head = (title: string): Cell[][] => [
    [title, periodLabel(i.period)],
    ["ช่วงวันที่", periodDates(i.period, i.today).map(formatThaiDate).join(" – ")],
    ["หมายเหตุ", "ยอดเป็นราคาที่ลูกค้าชำระจริงหลังหักส่วนลด · ข้อมูลตัวอย่าง"],
    [],
  ];

  const s = summarize(range, i.pkgs);
  const summary: Sheet = {
    name: REPORT_PARTS.summary,
    rows: [
      ...head(REPORT_PARTS.summary),
      ["แพ็กเกจ", "ราคาแพ็กเกจ", "ลูกค้าที่จ่ายเงิน (ราย)", "ทดลองใช้งาน ณ วันสุดท้ายของช่วง (ราย)", "ไม่ต่ออายุ (ราย)", "รายได้ (บาท)", "สัดส่วน (%)"],
      ...s.rows.map((r) => [r.pkg.name + (r.pkg.deletedAt ? " (ลบแล้ว)" : ""), packagePriceText(r.pkg), r.payers, r.trials, r.lapsed, r.revenue, r.pct]),
      ["รวม", "", s.payers, s.trials, s.lapsed, s.total, s.total ? 100 : 0],
    ],
  };

  const payments: Sheet = {
    name: REPORT_PARTS.payments,
    rows: [
      ...head(REPORT_PARTS.payments),
      ["วันที่ชำระ", "Account ID", "ชื่อ Account", "ประเภท", "แพ็กเกจ", "ราคาแพ็กเกจ", "ส่วนลด (บาท)", "ชำระจริง (บาท)", "ช่องทาง", "สถานะ", "เลขที่ใบเสร็จ"],
      ...filterPayments(i.payments, i.period).map((p) => {
        const def = i.pkgs.find((x) => x.key === p.package);
        return [
          p.paidAt.slice(0, 10),
          p.accountId,
          i.accountName(p.accountId),
          TYPE_LABEL[p.type],
          nameOf(p.package),
          def ? packagePriceText(def) : "",
          p.discount ?? 0,
          p.amount,
          p.method ?? "",
          "สำเร็จ", // ดูหมายเหตุ Payment.status ใน RevenueView
          p.receiptNo ?? "",
        ];
      }),
    ],
  };

  return part === "all" ? [summary, payments] : part === "summary" ? [summary] : [payments];
}
