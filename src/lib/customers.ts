import type { AdminAction, ChangePackageActionType, Customer, CustomerStatus, EnterpriseLead, EnterpriseLeadStatus, PackageHistoryEntry, PackageTier } from '@/data/customers';

const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/** "2026-11-16" -> "16 พ.ย. 2569" */
export function fmtDate(iso: string): string {
  const day = Number(iso.slice(8, 10));
  const month = Number(iso.slice(5, 7)) - 1;
  const year = Number(iso.slice(0, 4));
  return `${day} ${TH_MONTHS_SHORT[month]} ${year + 543}`;
}

/** "2026-11-11 14:20" -> "11 พ.ย. 2569 14:20" */
export function fmtDateTime(isoDateTime: string): string {
  const [datePart, timePart] = isoDateTime.split(' ');
  return `${fmtDate(datePart)} ${timePart}`;
}

export function formatMoney(amount: number): string {
  return amount.toLocaleString('en-US');
}

/** null -> "ตามสัญญา", 0 -> "ฟรี", else "3,600 บาท/ปี" */
export function formatYearlyPrice(yearlyPrice: number | null): string {
  if (yearlyPrice === null) return 'ตามสัญญา';
  if (yearlyPrice === 0) return 'ฟรี';
  return `${formatMoney(yearlyPrice)} บาท/ปี`;
}

/** จัดลำดับแพ็กเกจเพื่อเทียบ upgrade/downgrade — ตามสัญญา (null) ถือเป็นลำดับสูงสุดเสมอ */
export function tierRank(yearlyPrice: number | null): number {
  return yearlyPrice === null ? Infinity : yearlyPrice;
}

export interface PackageHistoryRow extends PackageHistoryEntry {
  packageName: string;
}

/** ประวัติแพ็กเกจของลูกค้า เรียงล่าสุดก่อน — ถ้าไม่เคยบันทึกไว้ ใช้แพ็กเกจปัจจุบันตั้งแต่ joinedAt เป็นค่าเริ่มต้น */
export function packageHistoryFor(customer: Customer, packages: PackageTier[]): PackageHistoryRow[] {
  const entries = customer.packageHistory ?? [{ packageId: customer.packageId, startedAt: customer.joinedAt }];
  return [...entries]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((entry) => ({ ...entry, packageName: packages.find((p) => p.id === entry.packageId)?.name ?? entry.packageId }));
}

export const CUSTOMER_STATUS_LABELS: Record<CustomerStatus, string> = {
  trial: 'ทดลองใช้',
  active: 'ใช้งาน',
  grace: 'Grace Period',
  expired: 'หมดอายุ',
  pastDue: 'ชำระไม่สำเร็จ',
  suspended: 'ระงับบัญชี',
};

export const ACTION_LABELS: Record<AdminAction, string> = {
  upgrade: 'อัปเกรดแพ็กเกจ',
  downgrade: 'ดาวน์เกรดแพ็กเกจ',
  suspendAccount: 'ระงับบัญชี',
  reactivateAccount: 'เปิดใช้งานบัญชี',
  editEntitlements: 'แก้ไขฟีเจอร์เฉพาะลูกค้า',
  renew: 'ต่ออายุ',
};

/** จำนวนวันที่เหลือจนถึง renewsAt/trialEndsAt — null สำหรับลูกค้าที่ไม่มีทั้งสอง (เช่น เบสิค) */
export function daysLeft(customer: Customer, todayIso: string): number | null {
  const target = customer.renewsAt ?? customer.trialEndsAt;
  if (!target) return null;
  return Math.round((Date.parse(target) - Date.parse(todayIso)) / 86_400_000);
}

export type CustomerStatusFilter = 'all' | CustomerStatus | 'renewingSoon' | 'expiringIn7';

export interface CustomerFilters {
  query: string;
  status: CustomerStatusFilter;
  packageId: string | 'all';
}

export function filterCustomers(customers: Customer[], packages: PackageTier[], todayIso: string, { query, status, packageId }: CustomerFilters): Customer[] {
  const needle = query.trim().toLowerCase();
  return customers.filter((c) => {
    if (packageId !== 'all' && c.packageId !== packageId) return false;
    if (status === 'renewingSoon') {
      const left = daysLeft(c, todayIso);
      if (left === null || left < 0 || left > 30) return false;
    } else if (status === 'expiringIn7') {
      // ตรงกับการ์ด "แพ็กเกจใกล้หมดอายุ" ในหน้าภาพรวม (ภายใน 7 วัน)
      const left = daysLeft(c, todayIso);
      if (left === null || left < 0 || left > 7) return false;
    } else if (status !== 'all' && c.status !== status) {
      return false;
    }
    if (!needle) return true;
    const pkg = packages.find((p) => p.id === c.packageId);
    return (
      c.orgName.toLowerCase().includes(needle) ||
      c.ownerName.toLowerCase().includes(needle) ||
      c.email.toLowerCase().includes(needle) ||
      c.id.toLowerCase().includes(needle) ||
      (pkg?.name.toLowerCase().includes(needle) ?? false)
    );
  });
}

export interface CustomerCounts {
  all: number;
  trial: number;
  active: number;
  renewingSoon: number;
  grace: number;
  expired: number;
  pastDue: number;
  suspended: number;
}

export function countCustomers(customers: Customer[], todayIso: string): CustomerCounts {
  return {
    all: customers.length,
    trial: customers.filter((c) => c.status === 'trial').length,
    active: customers.filter((c) => c.status === 'active').length,
    renewingSoon: customers.filter((c) => {
      const left = daysLeft(c, todayIso);
      return left !== null && left >= 0 && left <= 30;
    }).length,
    grace: customers.filter((c) => c.status === 'grace').length,
    expired: customers.filter((c) => c.status === 'expired').length,
    pastDue: customers.filter((c) => c.status === 'pastDue').length,
    suspended: customers.filter((c) => c.status === 'suspended').length,
  };
}

export type EnterpriseLeadFilter = 'all' | EnterpriseLeadStatus;

export function countLeads(leads: EnterpriseLead[]): Record<EnterpriseLeadFilter, number> {
  return {
    all: leads.length,
    new: leads.filter((l) => l.status === 'new').length,
    contacted: leads.filter((l) => l.status === 'contacted').length,
  };
}

export function filterLeads(leads: EnterpriseLead[], status: EnterpriseLeadFilter, query: string): EnterpriseLead[] {
  const needle = query.trim().toLowerCase();
  return leads.filter((lead) => {
    if (status !== 'all' && lead.status !== status) return false;
    if (!needle) return true;
    return lead.name.toLowerCase().includes(needle) || lead.phone.toLowerCase().includes(needle);
  });
}

/** "เหตุผล" — จำเป็นต้องกรอก และยาวพอจะมีประโยชน์ใน Audit log */
export function validateReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (!trimmed) return 'กรุณาระบุเหตุผล';
  if (trimmed.length < 10) return 'กรุณาระบุเหตุผลอย่างน้อย 10 ตัวอักษร';
  return null;
}

export interface ChangePackageImpact {
  fromPackage: PackageTier;
  toPackage: PackageTier;
  priceDelta: number | null;
  gainedLabels: string[];
  lostLabels: string[];
  effectiveDateLabel: string;
}

/** สรุปผลกระทบของการเปลี่ยนแพ็กเกจ — คำนวณใหม่ทุกครั้งที่เลือกแพ็กเกจปลายทาง */
export function computeChangePackageImpact(
  actionType: ChangePackageActionType,
  fromPackage: PackageTier,
  toPackage: PackageTier,
  entitlementLabels: Map<string, string>,
): ChangePackageImpact {
  const fromKeys = new Set(fromPackage.entitlementKeys);
  const toKeys = new Set(toPackage.entitlementKeys);
  const gainedLabels = [...toKeys].filter((key) => !fromKeys.has(key)).map((key) => entitlementLabels.get(key) ?? key);
  const lostLabels = [...fromKeys].filter((key) => !toKeys.has(key)).map((key) => entitlementLabels.get(key) ?? key);
  const priceDelta = fromPackage.yearlyPrice === null || toPackage.yearlyPrice === null ? null : toPackage.yearlyPrice - fromPackage.yearlyPrice;

  return {
    fromPackage,
    toPackage,
    priceDelta,
    gainedLabels,
    lostLabels,
    effectiveDateLabel: actionType === 'downgrade' ? 'เมื่อสิ้นสุดรอบปัจจุบัน' : 'ทันทีหลังยืนยัน',
  };
}

/** เพิ่มจำนวนวัน/เดือน/ปี ให้ renewsAt เดิม (หรือวันนี้ถ้าไม่มี) */
export function addCalendarDuration(baseIso: string, value: number, unit: 'day' | 'month' | 'year'): string {
  const result = new Date(`${baseIso}T00:00:00Z`);
  if (unit === 'day') {
    result.setUTCDate(result.getUTCDate() + value);
    return result.toISOString().slice(0, 10);
  }
  const originalDay = result.getUTCDate();
  result.setUTCDate(1);
  if (unit === 'month') result.setUTCMonth(result.getUTCMonth() + value);
  else result.setUTCFullYear(result.getUTCFullYear() + value);
  const lastDayOfTargetMonth = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(originalDay, lastDayOfTargetMonth));
  return result.toISOString().slice(0, 10);
}

// ---------- ทีมงานของลูกค้า (สังเคราะห์จาก userCount — ยังไม่มีข้อมูลรายที่นั่งจริง) ----------
export type TeamMemberRole = 'เจ้าของ' | 'ผู้จัดการ' | 'บัญชี' | 'เจ้าหน้าที่' | 'แม่บ้าน';
export type TeamMemberStatus = 'active' | 'suspended';

export interface TeamMember {
  id: string;
  name: string;
  role: TeamMemberRole;
  buildingScope: string;
  status: TeamMemberStatus;
  lastActiveLabel: string;
}

export const TEAM_STATUS_LABELS: Record<TeamMemberStatus, string> = {
  active: 'ใช้งาน',
  suspended: 'ปิดใช้งาน',
};

const STAFF_NICKNAMES = ['พี่หนึ่ง', 'น้องสอง', 'คุณสาม', 'พี่สี่', 'น้องห้า', 'ป้าหก', 'ลุงเจ็ด', 'น้าแปด'];
const STAFF_ROLE_CYCLE: TeamMemberRole[] = ['บัญชี', 'เจ้าหน้าที่', 'แม่บ้าน'];
const LAST_ACTIVE_OFFSETS: { daysAgo: number; time: string }[] = [
  { daysAgo: 0, time: '14:32' },
  { daysAgo: 1, time: '09:05' },
  { daysAgo: 2, time: '18:47' },
];

function buildingScope(index: number, role: TeamMemberRole, buildingCount: number): string {
  if (role === 'เจ้าของ' || role === 'ผู้จัดการ') return 'ทุกอาคาร';
  const count = Math.min(buildingCount, (index % buildingCount) + 1);
  return Array.from({ length: count }, (_, i) => `ตึก ${String.fromCharCode(65 + i)}`).join(', ');
}

/** "2026-11-12" ย้อนไป 2 วัน -> "2026-11-10" */
function isoMinusDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function buildTeamMembers(customer: Customer, todayIso: string): TeamMember[] {
  const buildingCount = Math.max(customer.buildingCount, 1);
  return Array.from({ length: Math.max(customer.userCount, 1) }, (_, index) => {
    const role: TeamMemberRole = index === 0 ? 'เจ้าของ' : index === 1 ? 'ผู้จัดการ' : STAFF_ROLE_CYCLE[(index - 2) % STAFF_ROLE_CYCLE.length];
    const offset = LAST_ACTIVE_OFFSETS[index % LAST_ACTIVE_OFFSETS.length];
    return {
      id: `${customer.id}-${index + 1}`,
      name: index === 0 ? customer.ownerName : STAFF_NICKNAMES[(index - 1) % STAFF_NICKNAMES.length],
      role,
      buildingScope: buildingScope(index, role, buildingCount),
      status: 'active',
      lastActiveLabel: fmtDateTime(`${isoMinusDays(todayIso, offset.daysAgo)} ${offset.time}`),
    };
  });
}

// ---------- หอพักของลูกค้า (สังเคราะห์จาก buildingCount — ยังไม่มีข้อมูลรายหอพักจริง) ----------
export interface PropertyInfo {
  name: string;
  address: string;
  buildingCount: number;
  managerName: string;
}

const PROPERTY_DISTRICTS = ['เขตบางนา, กรุงเทพฯ', 'เขตลาดพร้าว, กรุงเทพฯ', 'เขตห้วยขวาง, กรุงเทพฯ', 'เขตจตุจักร, กรุงเทพฯ', 'เขตบางกะปิ, กรุงเทพฯ', 'เขตวัฒนา, กรุงเทพฯ', 'เขตคลองเตย, กรุงเทพฯ', 'เขตดินแดง, กรุงเทพฯ'];
const PROPERTY_BUILDING_COUNTS = [1, 1, 2, 1, 3, 2, 1, 2];

export function buildProperties(customer: Customer, teamMembers: TeamMember[]): PropertyInfo[] {
  const count = Math.max(customer.buildingCount, 1);
  const managers = teamMembers.filter((m) => m.role !== 'เจ้าของ');
  return Array.from({ length: count }, (_, i) => ({
    name: count === 1 ? customer.orgName : `${customer.orgName} สาขา ${i + 1}`,
    address: PROPERTY_DISTRICTS[i % PROPERTY_DISTRICTS.length],
    buildingCount: PROPERTY_BUILDING_COUNTS[i % PROPERTY_BUILDING_COUNTS.length],
    managerName: managers.length > 0 ? managers[i % managers.length].name : customer.ownerName,
  }));
}

export interface CycleProgress {
  pct: number;
  overdue: boolean;
  overdueDays: number;
  startIso: string;
  endIso: string;
}

/** null สำหรับลูกค้าแพ็กเกจฟรี — ไม่มีรอบบิลให้แสดง progress bar */
export function cycleProgress(customer: Customer, todayIso: string): CycleProgress | null {
  const endIso = customer.renewsAt ?? customer.trialEndsAt;
  if (!endIso) return null;
  const start = Date.parse(customer.joinedAt);
  const end = Date.parse(endIso);
  const today = Date.parse(todayIso);
  const totalDays = Math.max(1, Math.round((end - start) / 86_400_000));
  const elapsedDays = Math.round((today - start) / 86_400_000);
  return {
    pct: Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100))),
    overdue: elapsedDays > totalDays,
    overdueDays: Math.max(0, elapsedDays - totalDays),
    startIso: customer.joinedAt,
    endIso,
  };
}

/** จำนวนวันที่เหลือ -> "X เดือน Y วัน" (ปัดเป็นเดือนละ 30 วัน, น้อยกว่า 1 เดือนโชว์แค่วัน) */
export function remainingDaysLabel(days: number): string {
  if (days <= 0) return '0 วัน';
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  if (months === 0) return `${remDays} วัน`;
  if (remDays === 0) return `${months} เดือน`;
  return `${months} เดือน ${remDays} วัน`;
}

/** กล่อง "แพ็กเกจปัจจุบัน / หมดอายุปัจจุบัน" ที่ใช้ซ้ำในหลาย modal */
export function currentExpirySummary(customer: Customer, todayIso: string): string | undefined {
  const left = daysLeft(customer, todayIso);
  if (customer.status === 'grace') return `Grace เหลือ ${customer.graceDaysLeft ?? 0} วัน`;
  if (left !== null && left < 0) return `เลยมาแล้ว ${Math.abs(left)} วัน`;
  if (left !== null) return `อีก ${left} วัน`;
  return undefined;
}
