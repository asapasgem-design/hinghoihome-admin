import type {
  Account,
  AccountStatus,
  ActivityCategory,
  FeatureKey,
  Limits,
  Override,
  PackageDef,
  PackageColor,
  PackageKey,
} from "@/lib/data/types";
import * as F from "@/lib/data/fixtures";
import { formatBaht, formatThaiDate } from "@/lib/format";

/** ชุดสีประจำแพ็กเกจ — 4 ตัวแรกให้ผลเหมือนสีเดิม (HANDOFF §2) · แอดมินเลือกให้แพ็กเกจใหม่ได้ */
export const PACKAGE_COLORS: Record<
  PackageColor,
  { label: string; badge: string; card: string; dark: boolean; bar: string }
> = {
  gray: {
    label: "เทา",
    badge: "bg-line-soft text-navy-700",
    card: "border-[#D1D5DB] bg-[linear-gradient(165deg,#E5E7EB_0%,#F3F4F6_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "var(--neutral-400)",
  },
  yellow: {
    label: "เหลือง",
    badge: "bg-pro-soft text-amber-text",
    card: "border-[#F5C542] bg-[linear-gradient(165deg,#FDE68A_0%,#FFF8DC_40%,#FFFDF4_100%)] text-ink",
    dark: false,
    bar: "#FCD326",
  },
  navy: {
    label: "กรมท่า",
    badge: "bg-navy-900 text-brand-yellow",
    card: "border-brand-yellow bg-[linear-gradient(165deg,#4B5563_0%,#1F2A37_42%,#191E29_100%)] text-white",
    dark: true,
    bar: "var(--hhh-navy)",
  },
  sky: {
    label: "ฟ้า",
    badge: "bg-info-soft text-info",
    card: "border-[#A4CAFE] bg-[linear-gradient(165deg,#C3DDFD_0%,#EBF5FF_42%,#F5FAFF_100%)] text-ink",
    dark: false,
    bar: "#3F83F8",
  },
  green: {
    label: "เขียว",
    badge: "bg-success-soft text-success",
    card: "border-[#84E1BC] bg-[linear-gradient(165deg,#BCF0DA_0%,#F3FAF7_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "#0E9F6E",
  },
  purple: {
    label: "ม่วง",
    badge: "bg-[#EDEBFE] text-[#5521B5]",
    card: "border-[#CABFFD] bg-[linear-gradient(165deg,#DCD7FE_0%,#F6F5FF_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "#7E3AF2",
  },
  orange: {
    label: "ส้ม",
    badge: "bg-[#FEECDC] text-[#8A2C0D]",
    card: "border-[#FDBA8C] bg-[linear-gradient(165deg,#FCD9BD_0%,#FFF8F1_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "#FF5A1F",
  },
  pink: {
    label: "ชมพู",
    badge: "bg-[#FCE8F3] text-[#99154B]",
    card: "border-[#F8B4D9] bg-[linear-gradient(165deg,#FAD1E8_0%,#FDF2F8_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "#E74694",
  },
  red: {
    label: "แดง",
    badge: "bg-[#FBD5D5] text-[#771D1D]",
    card: "border-[#F05252] bg-[linear-gradient(165deg,#F89B9B_0%,#FBD5D5_42%,#FEF2F2_100%)] text-ink",
    dark: false,
    bar: "#E02424",
  },
  brown: {
    label: "น้ำตาล",
    badge: "bg-[#F1E4D8] text-[#6B3F1D]",
    card: "border-[#D6B89C] bg-[linear-gradient(165deg,#EBD9C8_0%,#F9F3EE_42%,#FFFFFF_100%)] text-ink",
    dark: false,
    bar: "#96633B",
  },
};

const UNKNOWN_BADGE = "bg-line-soft text-navy-700";

/** แพ็กเกจที่ยังใช้งาน เรียงตามลำดับอัปเกรด · Enterprise ท้ายสุดเสมอ */
export function activePackages(pkgs: PackageDef[]): PackageDef[] {
  const last = (p: PackageDef) => (p.key === "enterprise" ? 1 : 0);
  return pkgs.filter((p) => !p.deletedAt).sort((a, b) => last(a) - last(b) || a.order - b.order);
}

/**
 * รายการแพ็กเกจที่ใช้แสดงป้ายแบบ synchronous (PackageBadge ไม่มีรายการแพ็กเกจส่งเข้ามา)
 * ค่าเริ่มต้น = fixture · api.ts ชี้มาที่ข้อมูลจริงตอนโหลด ซึ่งรวมแพ็กเกจที่ลบแล้วเพื่อประวัติ
 */
let registry: PackageDef[] = F.PACKAGES;

export function setPackageRegistry(pkgs: PackageDef[]): void {
  registry = pkgs;
}

/** ป้ายแพ็กเกจ (ชื่อ + สี) — key ที่ไม่รู้จักแสดง key ดิบด้วยสีเทา ไม่ crash */
export function packageBadge(key: PackageKey): { label: string; className: string } {
  const p = registry.find((x) => x.key === key);
  if (!p) return { label: key, className: UNKNOWN_BADGE };
  return { label: p.name, className: PACKAGE_COLORS[p.color]?.badge ?? UNKNOWN_BADGE };
}

/** ป้ายสถานะ — ข้อความกำกับทุกครั้ง ไม่สื่อด้วยสีอย่างเดียว */
export const STATUS_BADGE: Record<AccountStatus, { label: string; className: string }> = {
  trial: { label: "ทดลองใช้", className: "bg-info-soft text-info" },
  active: { label: "ใช้งาน", className: "bg-success-soft text-success" },
  expiring_soon: { label: "ใกล้หมดอายุ", className: "bg-orange-100 text-orange-800" },
  grace: { label: "Grace Period", className: "bg-yellow-100 text-yellow-800" },
  expired: { label: "หมดอายุ", className: "bg-danger-soft text-danger-strong" },
  suspended: { label: "ระงับชั่วคราว", className: "bg-neutral-100 text-neutral-800" },
  deleted: { label: "ลบแล้ว", className: "bg-danger-soft text-danger-strong" },
};

const LIMIT_LABEL: Record<keyof Limits, string> = { users: "ผู้ใช้", customRoles: "ตำแหน่ง" };

export function isOverrideActive(o: Override, nowIso: string): boolean {
  return o.expiresAt === null || new Date(o.expiresAt) > new Date(nowIso);
}

/** Limit ของแพ็กเกจ (Enterprise ใช้ตามสัญญาของ Account ถ้ามี) */
export function packageLimits(account: Account, pkg: PackageDef): Limits {
  return account.package === "enterprise" && account.contractLimits ? account.contractLimits : pkg.limits;
}

/**
 * สิทธิ์ที่ใช้ได้จริง = ค่าตามแพ็กเกจ แล้วทับด้วย override ที่ยังไม่หมดอายุ (HANDOFF §5 ข้อ 2)
 * หมายเหตุ: UI ใช้เพื่อแสดงผลเท่านั้น backend ต้องตรวจสิทธิ์เอง (ข้อ 6)
 */
export function effectiveEntitlements(account: Account, pkg: PackageDef, nowIso: string) {
  const features: Record<string, boolean> = { ...pkg.features };
  const limits: Limits = { ...packageLimits(account, pkg) };
  for (const o of account.overrides) {
    if (!isOverrideActive(o, nowIso)) continue;
    if (o.target.kind === "feature") features[o.target.key] = o.target.value;
    else limits[o.target.key] = Math.max(1, limits[o.target.key] + o.target.delta);
  }
  return { features, limits };
}

/** ข้อความสั้นในคอลัมน์ "หมายเหตุ" เช่น "+1 ผู้ใช้ ถึง 31 ธ.ค. 2569" */
export function describeOverrides(
  account: Account,
  featureName: (key: FeatureKey) => string,
  nowIso: string,
): string | null {
  const parts = account.overrides
    .filter((o) => isOverrideActive(o, nowIso))
    .map((o) => {
      const until = o.expiresAt ? ` ถึง ${formatThaiDate(o.expiresAt)}` : " ไม่มีกำหนด";
      if (o.target.kind === "feature") {
        return `${o.target.value ? "เปิด" : "ปิด"} ${featureName(o.target.key)}${until}`;
      }
      const d = o.target.delta;
      return `${d > 0 ? "+" : ""}${d} ${LIMIT_LABEL[o.target.key]}${until}`;
    });
  if (account.scheduledPackage) {
    const s = account.scheduledPackage;
    parts.push(`เปลี่ยนเป็น${packageBadge(s.package).label.replace("หิ่งห้อย", "")} ${formatThaiDate(s.effectiveAt)}`);
  }
  if (account.note) parts.push(account.note);
  return parts.length ? parts.join(" · ") : null;
}

/** ชื่อสั้นของฟีเจอร์สำหรับหมายเหตุ */
export const FEATURE_SHORT: Record<string, string> = {
  tenant: "ข้อมูลผู้เช่า",
  meter: "มิเตอร์ออนไลน์",
  report: "รายงาน",
  analytics: "Analytics",
  billing: "Billmate",
  slip: "ตรวจสลิป",
  mypower: "My Power",
};

export function initials(name: string): string {
  return Array.from(name.trim())[0] ?? "?";
}

/** หมวดกิจกรรม — สีจุดในไทม์ไลน์ + ป้าย */
export const ACTIVITY_CATEGORY: Record<
  ActivityCategory,
  { label: string; dot: string; badge: string }
> = {
  package: { label: "แพ็กเกจ", dot: "bg-brand-yellow", badge: "bg-pro-soft text-amber-text" },
  team: { label: "ทีมงานและสิทธิ์", dot: "bg-info", badge: "bg-info-soft text-info" },
  money: { label: "รายการเงิน", dot: "bg-[#E3A008]", badge: "bg-warn-soft text-amber-text-strong" },
  admin: { label: "ปรับโดย Admin", dot: "bg-muted", badge: "bg-line-soft text-navy-700" },
};

/** ตำแหน่งสำเร็จรูป ไม่นับเป็น "ตำแหน่งที่สร้างเอง" */
export const BUILT_IN_ROLES = ["เจ้าของ", "เจ้าหน้าที่"];

/** แพ็กเกจต่ำสุดที่มีฟีเจอร์นี้ (ใช้บอกเหตุผลเมื่อไม่มีสิทธิ์) */
export function minPackageFor(featureKey: string, pkgs: PackageDef[]): PackageDef | undefined {
  return activePackages(pkgs).find((p) => p.features[featureKey]);
}

/** ความยาวรอบการชำระ (เดือน) · แพ็กเกจที่ไม่กำหนดใช้ 12 เดือน (รายปีแบบเดิม) */
export function periodMonths(pkg?: Pick<PackageDef, "durationMonths"> | null): number {
  return pkg?.durationMonths ?? 12;
}

/** หน่วยราคาต่อรอบ เช่น "/ ปี", "/ 6 เดือน", "/ 2 ปี" */
export function pricePeriodLabel(pkg: Pick<PackageDef, "durationMonths">): string {
  const m = periodMonths(pkg);
  return m === 12 ? "/ ปี" : m % 12 === 0 ? `/ ${m / 12} ปี` : `/ ${m} เดือน`;
}

/** ราคาแพ็กเกจแบบอ่านง่าย: "฿3,600 / ปี" · "ตามสัญญา" · "ฟรี" */
export function packagePriceText(pkg: Pick<PackageDef, "key" | "priceYearly" | "durationMonths">): string {
  if (pkg.priceYearly) return `${formatBaht(pkg.priceYearly)} ${pricePeriodLabel(pkg)}`;
  return pkg.key === "enterprise" ? "ตามสัญญา" : "ฟรี";
}

/** ราคาในตารางที่หัวคอลัมน์บอกหน่วยบาทแล้ว: "3,600 / ปี" · "ฟรี" */
export const priceCell = (pkg: Parameters<typeof packagePriceText>[0]) => packagePriceText(pkg).replace("฿", "");

/** วันหมดรอบ นับจาก from ตามระยะเวลาใช้งานของแพ็กเกจ · สิ้นวันก่อนวันครบรอบ (เริ่ม 28 ก.ย. → หมด 27 ก.ย.) */
export function addPeriod(fromIso: string, pkg: Pick<PackageDef, "durationMonths">): string {
  const d = new Date(fromIso);
  d.setMonth(d.getMonth() + periodMonths(pkg));
  d.setDate(d.getDate() - 1);
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
}

/**
 * ช่วงแพ็กเกจปัจจุบัน: ทดลองใช้ = วันเริ่มทดลอง · แพ็กเกจที่ชำระ = 1 รอบก่อนวันหมด
 * ส่ง pkg เพื่อใช้ระยะเวลาใช้งานของแพ็กเกจ · ไม่ส่ง = 12 เดือน (เข้ากันกับหน้าที่ยังไม่ได้ส่ง)
 */
export function currentPeriodStart(account: Account, pkg?: Pick<PackageDef, "durationMonths"> | null): string | null {
  if (!account.expiresAt) return null;
  if (account.status === "trial" && account.trialStartedAt) return account.trialStartedAt;
  const d = new Date(account.expiresAt);
  d.setMonth(d.getMonth() - periodMonths(pkg));
  return new Date(d.getTime() + 1000).toISOString(); // 27 ก.ย. 23:59:59 → 28 ก.ย.
}

/** ลำดับแพ็กเกจ ใช้ตัดสินว่าเป็นอัปเกรดหรือดาวน์เกรด · ไม่พบ (หรือถูกลบ) = -1 */
export function packageRank(key: PackageKey, pkgs: PackageDef[]): number {
  return activePackages(pkgs).findIndex((p) => p.key === key);
}

export interface WebWindow {
  showOnWeb: boolean;
  webFrom?: string;
  webUntil?: string;
}

/** สถานะบนเว็บลูกค้า ณ เวลา nowIso: ปิด / ยังไม่ถึงเวลา / แสดงอยู่ / หมดช่วง */
export function webState(p: WebWindow, nowIso: string): "off" | "scheduled" | "live" | "ended" {
  if (!p.showOnWeb) return "off";
  const t = Date.parse(nowIso);
  if (p.webUntil && Date.parse(p.webUntil) <= t) return "ended";
  return p.webFrom && Date.parse(p.webFrom) > t ? "scheduled" : "live";
}

/** สวิตช์ "แสดงบนเว็บ" ถือว่าเปิด: แสดงอยู่หรือตั้งเวลาไว้ · หมดช่วงแล้ว = ปิด */
export const isOnWeb = (p: WebWindow, nowIso: string) => ["live", "scheduled"].includes(webState(p, nowIso));

/** แสดงอยู่และไม่มีวันสิ้นสุด — ต้องมีอย่างน้อย 1 แพ็กเกจ หน้าเว็บจะได้ไม่ว่างเองเมื่อหมดช่วง */
export const isAlwaysOnWeb = (p: WebWindow, nowIso: string) => webState(p, nowIso) === "live" && !p.webUntil;
