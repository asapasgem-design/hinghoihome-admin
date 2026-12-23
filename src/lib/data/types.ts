// Data model — HANDOFF.md §6 (เสนอ — ปรับตาม backend จริง)

/** key ของแพ็กเกจ · 4 ตัวเดิม: "basic" | "pro" | "premium" | "enterprise" · แพ็กเกจที่แอดมินสร้าง: "pkg_<id>" */
export type PackageKey = string;
/** ชุดสีประจำแพ็กเกจ (ดู PACKAGE_COLORS ใน domain.ts) */
export type PackageColor = "gray" | "yellow" | "navy" | "sky" | "green" | "purple" | "orange" | "pink" | "red" | "brown";
export type AccountStatus =
  | "trial"
  | "active"
  | "expiring_soon"
  | "grace"
  | "expired"
  | "suspended"
  | "deleted";
export type FeatureKey =
  | "tenant"
  | "meter"
  | "report"
  | "analytics"
  | "billing"
  | "slip"
  | "mypower"
  | (string & {});
export type LimitKey = "users" | "customRoles";

export interface Limits {
  users: number;
  customRoles: number;
}

export interface PackageDef {
  key: PackageKey;
  name: string;
  priceYearly: number | null; // null = ฟรี (basic) หรือ ตามสัญญา (enterprise)
  /** ระยะทดลองใช้ฟรี (เดือน) — ยืนยันกับผู้ใช้แล้ว: หิ่งห้อยโปร 3 เดือน */
  trialMonths?: number;
  /** ระยะเวลาใช้งานต่อรอบ (เดือน) · null = ไม่มีกำหนด (ฟรี) หรือ ตามสัญญา (Enterprise) */
  durationMonths: number | null;
  /** จำนวนสถานที่ (อาคาร) ที่เพิ่มได้ · null = ไม่จำกัด */
  placeLimit: number | null;
  /** ลำดับอัปเกรด (น้อย = ต่ำ) · Enterprise อยู่ท้ายสุดเสมอ */
  order: number;
  color: PackageColor;
  /** คำอธิบายแพ็กเกจ แสดงใต้ราคาบนการ์ดฝั่งลูกค้า */
  description?: string;
  /** หมายเหตุภายในของแอดมิน ไม่แสดงให้ลูกค้า */
  note?: string;
  /** ลิงก์ชำระเงินของแพ็กเกจ (http/https) */
  paymentUrl?: string;
  /** วันที่จัดทำ (เผยแพร่ครั้งแรก) */
  createdAt: string;
  /** ผู้จัดทำ */
  createdBy: string;
  /** ลบแล้ว (ซ่อน) — เก็บไว้เพื่อให้ประวัติยังแสดงชื่อ/สีได้ */
  deletedAt?: string;
  /** เปิดขาย: แอดมินเลือกแพ็กเกจนี้ให้ลูกค้าได้ */
  onSale: boolean;
  /** แสดงในหน้าเลือกแพ็กเกจของลูกค้า (แพ็กเกจหลัก 1–3) · Enterprise = แสดงแถบติดต่อฝ่ายขาย */
  showOnWeb: boolean;
  /** ช่วงเวลาแสดงบนเว็บ (ISO) · ไม่มี = เริ่มทันที / ไม่มีวันสิ้นสุด */
  webFrom?: string;
  webUntil?: string;
  features: Record<string, boolean>; // key = FeatureKey
  limits: Limits;
}

export interface FeatureDef {
  key: FeatureKey;
  name: string;
  permissionKeys: string[];
}

export type OverrideTarget =
  | { kind: "feature"; key: FeatureKey; value: boolean }
  | { kind: "limit"; key: LimitKey; delta: number };

export interface Override {
  target: OverrideTarget;
  expiresAt: string | null; // null = ไม่มีกำหนด
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface Account {
  id: string; // เช่น H010042
  name: string;
  ownerName: string;
  phoneMasked: string;
  email?: string;
  buildings: string[];
  package: PackageKey;
  status: AccountStatus;
  startedAt: string;
  expiresAt: string | null; // null = ไม่มีวันหมดอายุ (เบสิค)
  /** วันสิ้นสุด Grace Period (มีเฉพาะสถานะ grace) */
  graceEndsAt?: string;
  /** วันเริ่มทดลองใช้ (ถ้าเคยทดลอง) */
  trialStartedAt?: string;
  usage: { users: number; customRoles: number; pendingInvites?: number };
  overrides: Override[];
  /** Enterprise เท่านั้น: Limit ตามสัญญา (ส่วนเพิ่มจาก data model ใน HANDOFF) */
  contractLimits?: Limits;
  /** ดาวน์เกรดที่รอมีผลเมื่อครบรอบ (HANDOFF A1.2) */
  scheduledPackage?: { package: PackageKey; effectiveAt: string };
  /** ระงับ/ลบโดยแอดมิน (HANDOFF A1.3) */
  closure?: AccountClosure;
  note?: string;
}

export type ClosureAction = "suspend" | "delete";

export interface AccountClosure {
  action: ClosureAction;
  at: string;
  reason: string;
  detail?: string;
  by: string;
  notifiedOwner: boolean;
  /** สถานะก่อนระงับ/ลบ ใช้ตอนกู้คืน */
  previousStatus: AccountStatus;
  /** ลบเท่านั้น: วันที่จะลบถาวร (30 วัน) */
  purgeAt?: string;
}

export type TeamMemberStatus = "active" | "pending" | "expired";

export interface TeamMember {
  userId: string;
  name: string;
  role: string;
  buildings: string; // "ทุกอาคาร" หรือรายชื่ออาคาร
  status: TeamMemberStatus;
  lastActive: string | null;
}

export type PaymentType = "new" | "renew" | "upgrade";

export interface Payment {
  id: string;
  accountId: string;
  package: PackageKey;
  type: PaymentType;
  /** คำอธิบายรายการ เช่น "ซื้อหลังทดลองใช้", "อัปเกรดจากโปร" */
  label: string;
  /** ส่วนลด (บาท) · ไม่มีส่วนลด = ไม่ใส่ หรือ 0 */
  discount?: number;
  amount: number;
  paidAt: string;
  method?: string; // เช่น "QR PromptPay", "โอนเงิน"
  receiptNo?: string;
  by: "customer" | (string & {}); // ชื่อแอดมิน
}

export type ActivityCategory = "package" | "team" | "money" | "admin";

export interface ActivityLog {
  id: string;
  at: string;
  /** null = การเปลี่ยนแปลงระดับระบบ เช่น แก้นิยามแพ็กเกจ (มีผลหลาย Account) */
  accountId: string | null;
  actor: { name: string; role: string };
  category: ActivityCategory;
  action: string;
  touchesMoney: boolean;
  /** ถูกบล็อกเพราะไม่มีสิทธิ์ */
  blocked?: boolean;
  before?: string;
  after?: string;
  channel: string;
}

/** รายได้รายเดือน (ข้อมูลสรุป ใช้กับกราฟและตารางหน้า A4) · key ของทุก Record = PackageKey */
export interface MonthlyRevenue {
  month: string; // YYYY-MM
  /** ยอดรับจริงต่อแพ็กเกจ (บาท) — ล็อกตามราคา ณ วันที่ชำระ แก้ราคาแพ็กเกจภายหลังยอดนี้ไม่เปลี่ยน */
  amount: Record<PackageKey, number>;
  /** จำนวนรายการชำระต่อแพ็กเกจ */
  count: Record<PackageKey, number>;
  /** จำนวนลูกค้า (Account) ที่จ่ายเงินในเดือนนี้ ต่อแพ็กเกจ — นับไม่ซ้ำภายในเดือน (1 ราย อาจมีหลายรายการชำระ เช่น ต่ออายุแล้วอัปเกรด) */
  payers: Record<PackageKey, number>;
  /** จำนวน Account (ID) ทั้งหมด ณ สิ้นเดือน (เดือนปัจจุบัน = ณ วันนี้) — ใช้การ์ดจำนวนลูกค้าให้เปลี่ยนตามช่วงที่เลือก */
  accounts: number;
  /** จำนวน Account ที่อยู่ในช่วงทดลองใช้ ณ สิ้นเดือน (เดือนปัจจุบัน = ณ วันนี้) ต่อแพ็กเกจ */
  trials: Record<PackageKey, number>;
  /** ลูกค้าที่ครบรอบในเดือนนี้แต่ไม่ต่ออายุ ต่อแพ็กเกจ */
  lapsed: Record<PackageKey, number>;
}

/** รายได้รายวัน (กราฟหน้า A4 เมื่อเลือกรายเดือน) · ผลรวมทั้งเดือนเท่ากับ MonthlyRevenue ของเดือนนั้น */
export interface DailyRevenue {
  date: string; // YYYY-MM-DD
  amount: Record<PackageKey, number>;
  count: Record<PackageKey, number>;
}

/** สถิติรวมต่อแพ็กเกจ (ข้อมูลสรุปทั้งระบบ ไม่ได้นับจาก fixture รายชื่อลูกค้า) */
export interface PackageStats {
  key: PackageKey;
  accounts: number;
  trialAccounts?: number;
}
