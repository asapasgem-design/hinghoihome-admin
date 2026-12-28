import * as api from "@/lib/data/api";
import type { DailyRevenue, FeatureDef, MonthlyRevenue, PackageDef, PackageKey, Payment } from "@/lib/data/types";

export interface RevenueData {
  months: MonthlyRevenue[];
  days: DailyRevenue[];
  payments: Payment[];
  pkgs: PackageDef[];
  features: FeatureDef[];
}

/** ข้อมูลของหน้ารายได้ · ใช้ร่วมกับหน้าตัวอย่างก่อนพิมพ์ */
export async function loadRevenue(): Promise<RevenueData> {
  const [months, days, payments, pkgs, features] = await Promise.all([
    api.getMonthlyRevenue(),
    api.getDailyRevenue(),
    api.listPayments(),
    api.listPackages(),
    api.listFeatures(),
  ]);
  // ไม่มีแพ็กเกจ Enterprise แล้ว → ตัดที่จุดโหลดจุดเดียว ให้ KPI กราฟ ตาราง และไฟล์ดาวน์โหลดตรงกัน
  const drop = (r: Record<PackageKey, number>) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "enterprise"));
  return {
    months: months.map((m) => ({ ...m, amount: drop(m.amount), count: drop(m.count), payers: drop(m.payers), trials: drop(m.trials), lapsed: drop(m.lapsed) })),
    days: days.map((d) => ({ ...d, amount: drop(d.amount), count: drop(d.count) })),
    payments: payments.filter((p) => p.package !== "enterprise"),
    pkgs: pkgs.filter((p) => p.key !== "enterprise"),
    features,
  };
}
