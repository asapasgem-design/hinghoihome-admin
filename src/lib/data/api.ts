// Mock data layer — ทำงานในหน่วยความจำฝั่ง browser
// สลับเป็น API จริงได้โดยแก้เฉพาะไฟล์นี้ (signature ของฟังก์ชันคงเดิม)
//
// ทดสอบ error state: เติม `?mock=error` ท้าย URL · ทดสอบ loading นานๆ: `?mock=slow`

import { CUSTOMERS } from "@/data/customers";
import * as F from "./fixtures";
import { activePackages, addPeriod, isAlwaysOnWeb, packageRank, setPackageRegistry } from "@/lib/domain";
import type {
  Account,
  AccountStatus,
  ActivityLog,
  ClosureAction,
  FeatureDef,
  Limits,
  DailyRevenue,
  MonthlyRevenue,
  Override,
  PackageDef,
  PackageColor,
  PackageKey,
  PackageStats,
  Payment,
  TeamMember,
} from "./types";

const db = {
  accounts: structuredClone(F.ACCOUNTS),
  packages: structuredClone(F.PACKAGES),
  features: structuredClone(F.FEATURES),
  activity: structuredClone(F.ACTIVITY),
  payments: structuredClone(F.PAYMENTS),
  /** สถิติรวมต่อแพ็กเกจ (ตัวอย่าง) · ปรับตามการย้ายลูกค้าและแพ็กเกจที่สร้าง/ลบ */
  stats: structuredClone(F.PACKAGE_STATS),
};
// ป้ายแพ็กเกจอ่านจากข้อมูลจริง (รวมแพ็กเกจที่ลบแล้ว เพื่อประวัติ)
setPackageRegistry(db.packages);

/** ย้ายตัวเลขสถิติ 1 Account จากแพ็กเกจหนึ่งไปอีกแพ็กเกจ */
function moveStat(from: PackageKey, to: PackageKey, n = 1) {
  const src = db.stats.find((x) => x.key === from);
  if (src) src.accounts = Math.max(0, src.accounts - n);
  const dst = db.stats.find((x) => x.key === to);
  if (dst) dst.accounts += n;
  else db.stats.push({ key: to, accounts: n });
}

export class ApiError extends Error {}

function mockMode(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("mock");
}

async function respond<T>(value: T): Promise<T> {
  const mode = mockMode();
  await new Promise((r) => setTimeout(r, mode === "slow" ? 2500 : 250));
  if (mode === "error") throw new ApiError("โหลดข้อมูลไม่สำเร็จ (จำลอง)");
  return structuredClone(value);
}

export function now(): string {
  return F.MOCK_TODAY;
}

// ---------- Queries ----------

/** Account ที่ลบแล้วจะไม่ถูกส่งมา เว้นแต่ขอ `includeDeleted` (ยังอยู่ในช่วงกู้คืน 30 วัน) */
export function listAccounts(opts?: { includeDeleted?: boolean }): Promise<Account[]> {
  return respond(db.accounts.filter((a) => opts?.includeDeleted || a.status !== "deleted"));
}

export async function getAccount(id: string): Promise<Account> {
  const acc = db.accounts.find((a) => a.id === id);
  const result = await respond(acc ?? null);
  if (!result) throw new ApiError(`ไม่พบ Account ${id}`);
  return result;
}

export function listPackages(): Promise<PackageDef[]> {
  return respond(db.packages);
}

export function listFeatures(): Promise<FeatureDef[]> {
  return respond(db.features);
}

export function getPackageStats(): Promise<PackageStats[]> {
  const live = new Set(activePackages(db.packages).map((p) => p.key));
  return respond(db.stats.filter((x) => live.has(x.key)));
}

export function listTeam(accountId: string): Promise<TeamMember[]> {
  return respond(F.TEAM_MEMBERS[accountId] ?? []);
}

export function listPayments(filter?: { accountId?: string }): Promise<Payment[]> {
  return respond(db.payments.filter((p) => !filter?.accountId || p.accountId === filter.accountId));
}

export function listActivity(filter?: { accountId?: string }): Promise<ActivityLog[]> {
  const rows = db.activity
    .filter((a) => !filter?.accountId || a.accountId === filter.accountId)
    .sort((a, b) => b.at.localeCompare(a.at));
  return respond(rows);
}

export function getMonthlyRevenue(): Promise<MonthlyRevenue[]> {
  return respond(F.MONTHLY_REVENUE);
}

export function getDailyRevenue(): Promise<DailyRevenue[]> {
  return respond(F.DAILY_REVENUE);
}

/** ชื่อ Account จาก ID (รวม Account ที่อยู่นอกรายชื่อตัวอย่าง) */
export function accountName(id: string): string {
  // ใช้ชื่อเจ้าของจากหน้าบัญชีลูกค้าก่อน จะได้ตรงกับหน้าที่ลิงก์ไป
  return CUSTOMERS.find((c) => c.id === id)?.ownerName ?? db.accounts.find((a) => a.id === id)?.ownerName ?? F.EXTRA_ACCOUNT_NAMES[id] ?? id;
}

// ---------- Mutations (เพิ่มตามหน้าที่ต้องใช้: A1.2, A1.3, A3) ----------

export async function appendActivity(entry: Omit<ActivityLog, "id">): Promise<ActivityLog> {
  const log: ActivityLog = { ...entry, id: `L-${Date.now()}` };
  db.activity.unshift(log);
  return respond(log);
}

export type FeatureMode = "pkg" | "on" | "off";

export interface EntitlementUpdate {
  package: PackageKey;
  /** Enterprise: Limit ตามสัญญาที่แอดมินกรอก */
  contractLimits?: Limits;
  features: Record<string, FeatureMode>;
  /** ส่วนต่างจาก Limit ของแพ็กเกจ (ไม่ใช้กับ Enterprise) */
  limitDeltas: Limits;
  /** key ที่แอดมินแก้ในรอบนี้ (feature key หรือ "users" / "customRoles") */
  changedKeys: string[];
  /** วันสิ้นสุดของสิทธิ์พิเศษ (ISO) ที่แอดมินเลือก · null = ไม่มีกำหนด */
  overrideUntil: string | null;
  reason: string;
  /** ข้อความสรุปสำหรับ audit log */
  summary: string[];
  before: string;
  after: string;
}

export const CURRENT_ADMIN = { name: "Admin A", role: "ทีม Sales & Support" };

/**
 * บันทึกการเปลี่ยนแพ็กเกจ + override รายลูกค้า แล้วเขียน audit log (HANDOFF §5 ข้อ 4)
 * mock นี้จำลองสิ่งที่ backend ควรทำ — backend จริงต้องตรวจสิทธิ์แอดมินและ validate เอง
 */
export async function updateEntitlements(accountId: string, u: EntitlementUpdate): Promise<Account> {
  const acc = db.accounts.find((a) => a.id === accountId);
  if (!acc) throw new ApiError(`ไม่พบ Account ${accountId}`);
  if (!u.reason.trim()) throw new ApiError("ต้องระบุเหตุผล");
  const at = now();

  const expiresAt = u.overrideUntil;
  if (expiresAt && expiresAt <= at) throw new ApiError("วันสิ้นสุดของสิทธิ์พิเศษต้องอยู่หลังวันนี้");
  const mk = (target: Override["target"]): Override => ({
    target,
    expiresAt,
    reason: u.reason.trim(),
    createdBy: CURRENT_ADMIN.name,
    createdAt: at,
  });

  // override ของ key ที่ไม่ได้แก้ → คงไว้ตามเดิม · key ที่แก้ → แทนที่ด้วยค่าใหม่
  const keyOf = (o: Override) => o.target.key;
  const kept = acc.overrides.filter((o) => !u.changedKeys.includes(keyOf(o)));
  const fresh: Override[] = [];
  for (const key of u.changedKeys) {
    const mode = u.features[key];
    if (mode === "on" || mode === "off") fresh.push(mk({ kind: "feature", key, value: mode === "on" }));
    if ((key === "users" || key === "customRoles") && u.package !== "enterprise" && u.limitDeltas[key] !== 0)
      fresh.push(mk({ kind: "limit", key, delta: u.limitDeltas[key] }));
  }
  let overrides = [...kept, ...fresh];
  if (u.package === "enterprise") overrides = overrides.filter((o) => o.target.kind !== "limit");

  // อัปเกรด/Enterprise มีผลทันที · ดาวน์เกรดมีผลเมื่อครบรอบ
  if (u.package !== acc.package) {
    const down = packageRank(u.package, db.packages) < packageRank(acc.package, db.packages);
    if (down && acc.expiresAt) {
      acc.scheduledPackage = { package: u.package, effectiveAt: acc.expiresAt };
    } else {
      moveStat(acc.package, u.package);
      acc.package = u.package;
      delete acc.scheduledPackage;
      // จากแพ็กเกจที่ไม่มีวันหมด (ฟรี) → แพ็กเกจที่มีรอบการชำระ: เริ่มรอบแรกวันนี้ ตามระยะเวลาใช้งานของแพ็กเกจ
      const next = db.packages.find((p) => p.key === u.package);
      if (!acc.expiresAt && next?.priceYearly && next.durationMonths) acc.expiresAt = addPeriod(at, next);
    }
  } else {
    delete acc.scheduledPackage;
  }
  if (u.package === "enterprise" && u.contractLimits) acc.contractLimits = { ...u.contractLimits };
  acc.overrides = overrides;

  db.activity.unshift({
    id: `L-${Date.now()}`,
    at: new Date().toISOString(),
    accountId,
    actor: CURRENT_ADMIN,
    category: "admin",
    action: `ปรับสิทธิ์: ${u.summary.join(" · ")} · “${u.reason.trim()}”`,
    touchesMoney: false,
    before: u.before,
    after: u.after,
    channel: "Admin Portal",
  });
  return respond(acc);
}

export interface NewAccountInput {
  name: string;
  ownerName: string;
  /** ตัวเลขล้วน 9–10 หลัก ขึ้นต้นด้วย 0 */
  phone: string;
  email?: string;
  building: string;
  /** "trial" = ทดลองใช้แพ็กเกจโปร ตามจำนวนเดือนทดลองของแพ็กเกจ */
  start: "trial" | PackageKey;
  note?: string;
}

/** "0812344421" → "08x-xxx-4421" (แบบเดียวกับข้อมูลเดิม) */
function maskPhone(digits: string): string {
  return `${digits.slice(0, 2)}x-xxx-${digits.slice(-4)}`;
}

/** สร้าง Account ใหม่โดยแอดมิน + เขียน audit log · ยังไม่สร้างรายการชำระเงิน */
export async function createAccount(input: NewAccountInput): Promise<Account> {
  const name = input.name.trim();
  const ownerName = input.ownerName.trim();
  const phone = input.phone.replace(/\D/g, "");
  if (!name) throw new ApiError("ต้องระบุชื่อลูกค้า");
  if (!ownerName) throw new ApiError("ต้องระบุชื่อเจ้าของ");
  if (!/^0\d{8,9}$/.test(phone)) throw new ApiError("เบอร์โทรไม่ถูกต้อง");

  const trial = input.start === "trial";
  const pkgKey = trial ? "pro" : input.start;
  const pkg = activePackages(db.packages).find((p) => p.key === pkgKey);
  if (!pkg) throw new ApiError("ไม่พบแพ็กเกจที่เลือก");
  if (trial && !pkg.trialMonths) throw new ApiError("แพ็กเกจนี้ไม่มีช่วงทดลองใช้");

  const at = now();
  // ID ถัดไปต่อจากเลขสูงสุดที่มี (H0xxxxx)
  // รวม ID ที่อยู่นอกรายชื่อตัวอย่างด้วย (อ้างถึงในกิจกรรม/การชำระเงิน) เพื่อไม่ให้ชนกัน
  const knownIds = [...db.accounts.map((a) => a.id), ...Object.keys(F.EXTRA_ACCOUNT_NAMES)];
  const maxNo = Math.max(0, ...knownIds.map((x) => Number(x.replace(/\D/g, "")) || 0));
  const id = `H${String(maxNo + 1).padStart(6, "0")}`;

  let expiresAt: string | null = null;
  if (trial) {
    const end = new Date(at);
    end.setMonth(end.getMonth() + pkg.trialMonths!);
    expiresAt = end.toISOString();
  } else if (pkg.priceYearly && pkg.durationMonths) {
    expiresAt = addPeriod(at, pkg);
  }

  const acc: Account = {
    id,
    name,
    ownerName,
    phoneMasked: maskPhone(phone),
    email: input.email?.trim() || undefined,
    buildings: [input.building.trim() || "อาคาร 1"],
    package: pkg.key,
    status: trial ? "trial" : "active",
    startedAt: at,
    expiresAt,
    trialStartedAt: trial ? at : undefined,
    usage: { users: 1, customRoles: 0 },
    overrides: [],
    note: input.note?.trim() || undefined,
  };
  db.accounts.unshift(acc);
  const stat = db.stats.find((x) => x.key === pkg.key);
  if (stat) stat.accounts += 1;
  else db.stats.push({ key: pkg.key, accounts: 1 });

  db.activity.unshift({
    id: `L-${Date.now()}`,
    at: new Date().toISOString(),
    accountId: id,
    actor: CURRENT_ADMIN,
    category: "admin",
    action: `สร้าง Account ใหม่ · ${trial ? `ทดลองใช้${pkg.name} ${pkg.trialMonths} เดือน` : pkg.name}${acc.note ? ` · “${acc.note}”` : ""}`,
    touchesMoney: false,
    before: "—",
    after: trial ? "ทดลองใช้" : "ใช้งาน",
    channel: "Admin Portal",
  });
  return respond(acc);
}

export const CLOSURE_REASONS: { key: string; label: string }[] = [
  { key: "cancel", label: "ลูกค้าขอยกเลิกบริการ" },
  { key: "close", label: "ลูกค้าปิดกิจการ" },
  { key: "dup", label: "บัญชีซ้ำ" },
  { key: "tos", label: "ละเมิดเงื่อนไขการใช้งาน" },
  { key: "other", label: "อื่นๆ" },
];

/** ระงับชั่วคราว หรือ ลบ Account (กู้คืนได้ 30 วัน) + เขียน audit log */
export async function closeAccount(
  accountId: string,
  input: { action: ClosureAction; reason: string; detail?: string; notify: boolean; confirmId: string },
): Promise<Account> {
  const acc = db.accounts.find((a) => a.id === accountId);
  if (!acc) throw new ApiError(`ไม่พบ Account ${accountId}`);
  if (input.confirmId.trim().toUpperCase() !== acc.id) throw new ApiError("Account ID ที่ยืนยันไม่ตรงกัน");
  if (!input.reason) throw new ApiError("ต้องเลือกเหตุผล");
  if (acc.closure) throw new ApiError("Account นี้ถูกระงับหรือลบอยู่แล้ว");
  const at = now();
  const del = input.action === "delete";
  const reasonLabel = CLOSURE_REASONS.find((r) => r.key === input.reason)?.label ?? input.reason;

  acc.closure = {
    action: input.action,
    at,
    reason: reasonLabel,
    detail: input.detail?.trim() || undefined,
    by: CURRENT_ADMIN.name,
    notifiedOwner: input.notify,
    previousStatus: acc.status,
    purgeAt: del ? new Date(new Date(at).getTime() + 30 * 864e5).toISOString() : undefined,
  };
  const before = STATUS_TEXT[acc.status];
  acc.status = del ? "deleted" : "suspended";

  db.activity.unshift({
    id: `L-${Date.now()}`,
    at: new Date().toISOString(),
    accountId,
    actor: CURRENT_ADMIN,
    category: "admin",
    action: `${del ? "ลบ Account (กู้คืนได้ 30 วัน)" : "ระงับ Account ชั่วคราว"} · “${reasonLabel}${acc.closure.detail ? ` — ${acc.closure.detail}` : ""}”${input.notify ? " · แจ้งเจ้าของแล้ว" : ""}`,
    touchesMoney: false,
    before,
    after: del ? "ลบแล้ว" : "ระงับชั่วคราว",
    channel: "Admin Portal",
  });
  return respond(acc);
}

/** กู้คืน Account ที่ลบ (ภายใน 30 วัน) หรือเปิดใช้งาน Account ที่ระงับ */
export async function restoreAccount(accountId: string): Promise<Account> {
  const acc = db.accounts.find((a) => a.id === accountId);
  if (!acc?.closure) throw new ApiError("Account นี้ไม่ได้ถูกระงับหรือลบ");
  const c = acc.closure;
  if (c.purgeAt && new Date(c.purgeAt) <= new Date(now())) throw new ApiError("เลยกำหนดกู้คืนแล้ว");
  const before = STATUS_TEXT[acc.status];
  acc.status = c.previousStatus;
  delete acc.closure;
  db.activity.unshift({
    id: `L-${Date.now()}`,
    at: new Date().toISOString(),
    accountId,
    actor: CURRENT_ADMIN,
    category: "admin",
    action: c.action === "delete" ? "กู้คืน Account" : "เปิดใช้งาน Account คืน",
    touchesMoney: false,
    before,
    after: STATUS_TEXT[acc.status],
    channel: "Admin Portal",
  });
  return respond(acc);
}

const STATUS_TEXT: Record<AccountStatus, string> = {
  trial: "ทดลองใช้",
  active: "ใช้งาน",
  expiring_soon: "ใกล้หมดอายุ",
  grace: "Grace Period",
  expired: "หมดอายุ",
  suspended: "ระงับชั่วคราว",
  deleted: "ลบแล้ว",
};

export interface PackageDraft {
  key: PackageKey;
  name: string;
  color: PackageColor;
  /** คำอธิบายแพ็กเกจ ว่าง = ไม่แสดง */
  description: string;
  note: string;
  paymentUrl: string;
  onSale: boolean;
  /** แสดงในหน้าเลือกแพ็กเกจของลูกค้า */
  showOnWeb: boolean;
  webFrom?: string;
  webUntil?: string;
  priceYearly: number | null;
  durationMonths: number | null;
  placeLimit: number | null;
  features: Record<string, boolean>;
  limits: Limits;
  /** ตำแหน่งในร่าง (0..n-1) · Enterprise ท้ายสุดเสมอ */
  order: number;
  /** แพ็กเกจที่สร้างในร่างนี้ (key ชั่วคราว จะได้ key จริงตอนเผยแพร่) */
  isNew?: boolean;
  /** ทำเครื่องหมายลบในร่างนี้ */
  deleted?: boolean;
  /** ปลายทางย้ายลูกค้า — ต้องมีเมื่อลบแพ็กเกจที่ยังมีลูกค้า */
}

/** จำนวน Account ในแพ็กเกจ (ตามสถิติ) */
export function packageAccountCount(key: PackageKey): number {
  return db.stats.find((x) => x.key === key)?.accounts ?? 0;
}

/**
 * เผยแพร่นิยามแพ็กเกจ: เพิ่ม/แก้/ลบ/เรียงแพ็กเกจ, อัตรา/ระยะเวลา/สถานที่, ฟีเจอร์ × แพ็กเกจ, Limit,
 * เปิด/ปิดการขาย, เพิ่ม/เปลี่ยนชื่อ/ลบฟีเจอร์ + audit log
 * มีผลทันที · ฟีเจอร์ที่ปิดหรือลบล็อก permission แต่ไม่ลบข้อมูลของลูกค้า ·
 * ลบแพ็กเกจ = ซ่อน (deletedAt) · ต้องไม่มีลูกค้าใช้อยู่ (ย้ายออกในการเผยแพร่เดียวกันได้ด้วย move)
 */
export async function publishPackages(input: {
  /** ย้ายลูกค้าทั้งหมดของแพ็กเกจ from ไป to */
  move?: { from: PackageKey; to: PackageKey };
  packages: PackageDraft[];
  newFeatures: FeatureDef[];
  renamedFeatures?: { key: string; name: string }[];
  deletedFeatures?: string[];
  /** ลำดับแสดงฟีเจอร์ทั้งหมด (key ที่ไม่อยู่ในรายการจะไปท้าย) */
  featureOrder?: string[];
  reason: string;
  summary: string[];
  /** ค่าก่อน/หลังของรายการที่แก้ สำหรับ audit log */
  before: string;
  after: string;
  impactAccounts: number;
}): Promise<PackageDef[]> {
  if (!input.reason.trim()) throw new ApiError("ต้องระบุเหตุผล");
  const at = now();

  // ---------- ตรวจก่อนแก้ข้อมูล ----------
  const kept = input.packages.filter((d) => !d.deleted);
  if (kept.length === 0) throw new ApiError("ต้องเหลือแพ็กเกจอย่างน้อย 1 แพ็กเกจ");
  const onWeb = kept.filter((d) => d.key !== "enterprise" && d.onSale && isAlwaysOnWeb(d, at)).length;
  if (onWeb === 0) throw new ApiError("ต้องมีอย่างน้อย 1 แพ็กเกจที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด");
  const names = new Set<string>();
  for (const d of kept) {
    const name = d.name.trim();
    if (!name) throw new ApiError("ชื่อแพ็กเกจต้องไม่ว่าง");
    if (names.has(name)) throw new ApiError(`มีแพ็กเกจชื่อ "${name}" อยู่แล้ว`);
    names.add(name);
    if (d.showOnWeb && d.webFrom && d.webUntil && Date.parse(d.webUntil) <= Date.parse(d.webFrom)) throw new ApiError(`"${name}": วันสิ้นสุดต้องอยู่หลังวันเริ่มแสดง`);
    const url = d.paymentUrl.trim();
    if (url && !/^https?:\/\/\S+$/i.test(url)) throw new ApiError(`ลิงก์การชำระเงินของ "${name}" ต้องขึ้นต้นด้วย http:// หรือ https://`);
  }
  const keptKeys = new Set(kept.map((d) => d.key));
  const move = input.move;
  if (move && (move.from === move.to || move.to === "enterprise" || !keptKeys.has(move.to))) throw new ApiError("เลือกแพ็กเกจปลายทางไม่ถูกต้อง");
  for (const d of input.packages.filter((x) => x.deleted && !x.isNew)) {
    if (d.key === "enterprise") throw new ApiError("ลบ Enterprise ไม่ได้");
    if (move?.from !== d.key && (db.accounts.some((a) => a.package === d.key) || packageAccountCount(d.key) > 0))
      throw new ApiError(`ลบ "${d.name}" ไม่ได้ เพราะยังมีลูกค้าใช้อยู่`);
  }

  // ---------- ฟีเจอร์ ----------
  const deletedFeatures = new Set(input.deletedFeatures ?? []);
  for (const r of input.renamedFeatures ?? []) {
    const name = r.name.trim();
    if (!name) throw new ApiError("ชื่อฟีเจอร์ต้องไม่ว่าง");
    if (db.features.some((x) => x.key !== r.key && x.name === name)) throw new ApiError(`มีฟีเจอร์ชื่อ "${name}" อยู่แล้ว`);
    const f = db.features.find((x) => x.key === r.key);
    if (f) f.name = name;
  }
  for (const f of input.newFeatures) {
    if (db.features.some((x) => x.key === f.key)) throw new ApiError(`มีฟีเจอร์ key "${f.key}" อยู่แล้ว`);
    db.features.push(f);
  }
  db.features = db.features.filter((f) => !deletedFeatures.has(f.key));
  if (input.featureOrder) {
    const rank = (k: string) => {
      const i = input.featureOrder!.indexOf(k);
      return i === -1 ? Infinity : i;
    };
    db.features.sort((a, b) => rank(a.key) - rank(b.key));
  }

  // ---------- แพ็กเกจ: สร้าง / แก้ ----------
  const positive = (n: number | null) => (n === null ? null : Math.max(1, Math.round(n)));
  const keyMap = new Map<PackageKey, PackageKey>(); // key ในร่าง → key จริง
  let seq = 0;
  for (const d of input.packages) {
    if (d.isNew && d.deleted) continue;
    const key = d.isNew ? `pkg_${(Date.now() + seq++).toString(36)}` : d.key;
    keyMap.set(d.key, key);
    let p = db.packages.find((x) => x.key === key);
    if (!p) {
      p = { key, name: "", createdAt: at, createdBy: CURRENT_ADMIN.name, color: d.color, order: 0, priceYearly: null, durationMonths: null, placeLimit: null, onSale: false, showOnWeb: false, features: {}, limits: { users: 1, customRoles: 1 } };
      db.packages.push(p);
      db.stats.push({ key, accounts: 0 });
    }
    p.name = d.name.trim();
    p.color = d.color;
    p.description = d.description.trim() || undefined;
    p.note = d.note.trim() || undefined;
    p.paymentUrl = d.paymentUrl.trim() || undefined;
    p.order = d.key === "enterprise" ? Number.MAX_SAFE_INTEGER : d.order;
    p.onSale = d.onSale;
    p.showOnWeb = d.showOnWeb && d.onSale;
    p.webFrom = p.showOnWeb ? d.webFrom : undefined;
    p.webUntil = p.showOnWeb ? d.webUntil : undefined;
    p.priceYearly = d.priceYearly && d.priceYearly > 0 ? Math.round(d.priceYearly) : null;
    p.durationMonths = positive(d.durationMonths);
    p.placeLimit = positive(d.placeLimit);
    p.features = Object.fromEntries(Object.entries(d.features).filter(([k]) => !deletedFeatures.has(k)));
    p.limits = { users: Math.max(1, d.limits.users), customRoles: Math.max(1, d.limits.customRoles) };
  }

  // ---------- ย้ายลูกค้า (ก่อนลบ) ----------
  if (move) {
    const prev = db.packages.find((p) => p.key === move.from)!;
    const next = db.packages.find((p) => p.key === move.to)!;
    moveStat(move.from, move.to, packageAccountCount(move.from));
    for (const acc of db.accounts.filter((a) => a.package === move.from)) {
      acc.package = move.to;
      // จากแพ็กเกจที่ไม่มีวันหมด → แพ็กเกจที่มีรอบ: เริ่มรอบแรกวันที่เผยแพร่ (กฎเดียวกับหน้าแก้สิทธิ์)
      if (!acc.expiresAt && next.priceYearly && next.durationMonths) acc.expiresAt = addPeriod(at, next);
      db.activity.unshift({
        id: `L-${Date.now()}-${acc.id}`,
        at: new Date().toISOString(),
        accountId: acc.id,
        actor: CURRENT_ADMIN,
        category: "package",
        action: `ย้ายแพ็กเกจ: ${prev.name} → ${next.name}`,
        touchesMoney: (prev.priceYearly ?? 0) !== (next.priceYearly ?? 0),
        before: prev.name,
        after: next.name,
        channel: "Admin Portal",
      });
    }
  }

  // ---------- แพ็กเกจ: ลบ (ลบได้เฉพาะแพ็กเกจที่ไม่มีลูกค้า) ----------
  const removed = input.packages.filter((d) => d.deleted && !d.isNew);
  const removedKeys = new Set(removed.map((d) => d.key));
  for (const d of removed) {
    const p = db.packages.find((x) => x.key === d.key);
    if (!p) continue;
    p.deletedAt = at;
    p.onSale = false;
    p.showOnWeb = false;
  }
  // ดาวน์เกรดที่ตั้งไว้ไปแพ็กเกจที่ถูกลบ → ยกเลิก (กันการเปลี่ยนไปแพ็กเกจที่ไม่มีอยู่)
  for (const acc of db.accounts) {
    if (acc.scheduledPackage && removedKeys.has(acc.scheduledPackage.package)) delete acc.scheduledPackage;
  }
  // จัด order ใหม่ให้ต่อเนื่อง · Enterprise ท้ายสุด
  activePackages(db.packages).forEach((p, i) => (p.order = i));
  // หลังย้าย/เรียงใหม่: ดาวน์เกรดที่ตั้งไว้ต้องยังเป็นดาวน์เกรดจริง
  // (ปลายทางเดียวกับแพ็กเกจปัจจุบัน หรืออยู่สูงกว่า → ยกเลิก ไม่ให้กลายเป็นอัปเกรดตอนครบรอบ)
  for (const acc of db.accounts) {
    const s = acc.scheduledPackage;
    if (s && (s.package === acc.package || packageRank(s.package, db.packages) >= packageRank(acc.package, db.packages)))
      delete acc.scheduledPackage;
  }

  db.activity.unshift({
    id: `L-${Date.now()}`,
    at: new Date().toISOString(),
    accountId: null,
    actor: CURRENT_ADMIN,
    category: "admin",
    action: `แก้นิยามแพ็กเกจ (กระทบลูกค้าประมาณ ${input.impactAccounts} ราย): ${input.summary.join(" · ")} · “${input.reason.trim()}”`,
    touchesMoney: false,
    before: input.before,
    after: input.after,
    channel: "Admin Portal",
  });
  return respond(db.packages);
}

export function accountExists(id: string): boolean {
  return db.accounts.some((a) => a.id === id);
}
