// ข้อมูลสมมติ ย้ายมาจากบล็อก `class Component` ใน hhh-admin-handoff/reference/*.dc.html
// ตัวเลขเหล่านี้ไม่ใช่ข้อมูลจริงของธุรกิจ

import { LINKED_PAYMENTS } from "@/data/customers";
import type {
  Account,
  ActivityLog,
  FeatureDef,
  DailyRevenue,
  MonthlyRevenue,
  PackageDef,
  PackageStats,
  Payment,
  TeamMember,
} from "./types";

/** "วันนี้" ของข้อมูลจำลอง ให้ตัวเลข "อีก N วัน" ตรงกับ reference */
export const MOCK_TODAY = "2026-11-12T10:00:00+07:00";

export const FEATURES: FeatureDef[] = [
  { key: "tenant", name: "เก็บข้อมูลผู้เช่า", permissionKeys: ["tenant.manage", "room.view"] },
  { key: "meter", name: "ดูเลขอ่านมิเตอร์ออนไลน์", permissionKeys: ["meter.view", "meter.record"] },
  { key: "report", name: "รายงานการใช้ไฟฟ้า (Excel, CSV)", permissionKeys: ["utility.view"] },
  { key: "analytics", name: "ข้อมูลการใช้ไฟภาพรวมอาคารและรายห้อง", permissionKeys: ["analytics.view", "analytics.edit_cost"] },
  { key: "billing", name: "ออกบิลอัตโนมัติ (Billmate)", permissionKeys: ["invoice.*", "payment.*", "receipt.*"] },
  { key: "slip", name: "ตรวจสอบสลิปอัตโนมัติ", permissionKeys: [] }, // ระดับระบบ ไม่มีสิทธิ์รายคน
  { key: "mypower", name: "My Power สำหรับผู้เช่า", permissionKeys: ["line_token.edit", "notify_channel.edit"] },
];

const all = (on: string[]) =>
  Object.fromEntries(FEATURES.map((f) => [f.key, on.includes(f.key)]));

export const PACKAGES: PackageDef[] = [
  {
    key: "basic",
    createdAt: "2025-06-02T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "หิ่งห้อยเบสิค",
    order: 0,
    color: "gray",
    description: "ดูเลขอ่านมิเตอร์ออนไลน์ในระบบ ไม่ต้องเสียเวลาเดินจด",
    priceYearly: null,
    durationMonths: null,
    placeLimit: null, // ยังไม่มีตัวเลขจากทีม — แอดมินกำหนดในหน้าแพ็กเกจ
    onSale: true,
    showOnWeb: true,
    features: all(["tenant", "meter", "report"]),
    limits: { users: 3, customRoles: 2 },
  },
  {
    key: "pro",
    createdAt: "2025-06-02T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "หิ่งห้อยโปร",
    paymentUrl: "https://example.com/pay/pro", // ลิงก์ตัวอย่าง
    order: 1,
    color: "yellow",
    description: "ออกบิลอัตโนมัติ และดูการใช้ไฟฟ้าอย่างอิสระ",
    priceYearly: 3600,
    trialMonths: 3,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: true,
    features: all(["tenant", "meter", "report", "analytics", "billing", "mypower"]),
    limits: { users: 5, customRoles: 4 },
  },
  {
    key: "premium",
    createdAt: "2025-06-02T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "หิ่งห้อยพรีเมี่ยม",
    paymentUrl: "https://example.com/pay/premium", // ลิงก์ตัวอย่าง
    order: 2,
    color: "navy",
    description: "ตรวจสอบสลิปโอนเงินได้ทันที",
    priceYearly: 4200,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: true,
    features: all(["tenant", "meter", "report", "analytics", "billing", "slip", "mypower"]),
    // HANDOFF §5: การ์ดเขียน 3 แต่ตารางเขียน 5 — ใช้ 5 จนกว่าทีมจะยืนยัน
    limits: { users: 5, customRoles: 4 },
  },
  // ตัวอย่างสำหรับลองดูการเลื่อนในหน้าเว็บ (ชื่อ/ราคาสมมติ) — ลบได้เมื่อมีข้อมูลจริง
  {
    key: "plus",
    createdAt: "2026-02-16T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin B",
    name: "หิ่งห้อยพลัส",
    order: 3,
    color: "green",
    description: "จัดการบิลและผู้เช่าครบในที่เดียว",
    priceYearly: 4800,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: true,
    webUntil: "2026-12-31T23:59:00+07:00",
    features: all(["tenant", "meter", "report", "analytics", "billing", "mypower"]),
    limits: { users: 8, customRoles: 4 },
  },
  {
    key: "max",
    createdAt: "2026-10-20T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "หิ่งห้อยแม็กซ์",
    order: 4,
    color: "purple",
    description: "ครบทุกฟีเจอร์ สำหรับหอพักหลายอาคาร",
    priceYearly: 6000,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: true,
    webFrom: "2027-01-01T00:00:00+07:00",
    webUntil: "2027-03-31T23:59:00+07:00",
    features: all(["tenant", "meter", "report", "analytics", "billing", "slip", "mypower"]),
    limits: { users: 10, customRoles: 4 },
  },
  {
    key: "promo",
    createdAt: "2026-08-17T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin B",
    name: "หิ่งห้อยโปรปลายฝน",
    order: 5,
    color: "orange",
    description: "โปรโมชันช่วงหน้าฝน",
    priceYearly: 2400,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: true,
    webFrom: "2026-09-01T00:00:00+07:00",
    webUntil: "2026-10-31T23:59:00+07:00",
    features: all(["tenant", "meter", "report"]),
    limits: { users: 3, customRoles: 2 },
  },
  {
    key: "lite",
    createdAt: "2026-05-11T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "หิ่งห้อยไลต์",
    order: 6,
    color: "sky",
    description: "สำหรับหอพักขนาดเล็ก",
    priceYearly: 1800,
    durationMonths: 12,
    placeLimit: null,
    onSale: true,
    showOnWeb: false,
    features: all(["tenant", "meter", "report"]),
    limits: { users: 3, customRoles: 2 },
  },
  {
    key: "enterprise",
    createdAt: "2025-06-02T10:00:00+07:00", // วันที่และผู้จัดทำเป็นตัวอย่าง
    createdBy: "Admin A",
    name: "แพ็กเกจเฉพาะลูกค้า",
    order: 7,
    color: "sky",
    description: "สำหรับเครือข่ายหลายอาคาร · เชื่อมต่อระบบผ่าน API · กำหนดสิทธิ์ผู้ใช้ตามสัญญา",
    priceYearly: null, // ตามสัญญา
    durationMonths: null, // ตามสัญญา
    placeLimit: null,
    onSale: false,
    showOnWeb: false,
    features: all(["tenant", "meter", "report", "analytics", "billing", "slip", "mypower"]),
    // ค่าตั้งต้นจาก reference A1.2 · Account จริงใช้ contractLimits
    limits: { users: 12, customRoles: 10 },
  },
];

export const PACKAGE_STATS: PackageStats[] = [
  { key: "basic", accounts: 240 },
  { key: "pro", accounts: 139, trialAccounts: 21 },
  { key: "premium", accounts: 64 },
  { key: "enterprise", accounts: 6 },
];

const SYS = "Admin A";

export const ACCOUNTS: Account[] = [
  {
    id: "H010042",
    name: "บ้านสุขใจ",
    ownerName: "สมหญิง ใจดี",
    phoneMasked: "08x-xxx-4421",
    email: "owner@baansukjai.example",
    buildings: ["ตึก A", "ตึก B"],
    package: "pro",
    status: "active",
    startedAt: "2026-08-29T18:30:00+07:00",
    trialStartedAt: "2026-08-29T18:30:00+07:00",
    expiresAt: "2027-09-27T23:59:59+07:00",
    usage: { users: 4, customRoles: 3, pendingInvites: 1 },
    overrides: [],
  },
  {
    id: "H010118",
    name: "ทาโกะ เรสซิเดนท์",
    ownerName: "ธีรเดช วงศ์สุวรรณ",
    phoneMasked: "09x-xxx-1180",
    buildings: ["อาคาร 1", "อาคาร 2", "อาคาร 3"],
    package: "premium",
    status: "active",
    startedAt: "2025-03-03T09:00:00+07:00",
    expiresAt: "2027-03-03T23:59:59+07:00",
    usage: { users: 6, customRoles: 3 },
    overrides: [
      {
        target: { kind: "limit", key: "users", delta: 1 },
        expiresAt: "2026-12-31T23:59:59+07:00",
        reason: "เปิดตึกใหม่ ขอเพิ่มชั่วคราว",
        createdBy: "Admin B",
        createdAt: "2026-11-11T16:45:00+07:00",
      },
    ],
  },
  {
    id: "H010203",
    name: "คณจอย หาดใหญ่",
    ownerName: "จอย สุขสมบูรณ์",
    phoneMasked: "08x-xxx-2031",
    buildings: ["หาดใหญ่"],
    package: "pro",
    status: "trial",
    startedAt: "2026-09-12T08:00:00+07:00", // ทดลองใช้ 3 เดือน → หมด 12 ธ.ค. 2569
    trialStartedAt: "2026-09-12T08:00:00+07:00",
    expiresAt: "2026-12-12T23:59:59+07:00",
    usage: { users: 3, customRoles: 1 },
    overrides: [],
  },
  {
    id: "H010256",
    name: "Meesook",
    ownerName: "มีสุข ยินดี",
    phoneMasked: "06x-xxx-2560",
    buildings: ["Meesook"],
    package: "basic",
    status: "active",
    startedAt: "2026-02-14T10:00:00+07:00",
    expiresAt: null,
    usage: { users: 2, customRoles: 1 },
    overrides: [
      {
        target: { kind: "feature", key: "analytics", value: true },
        expiresAt: "2026-12-31T23:59:59+07:00",
        reason: "ทดลองก่อนอัปเกรด",
        createdBy: SYS,
        createdAt: "2026-11-01T10:30:00+07:00",
      },
    ],
  },
  {
    id: "H010311",
    name: "The Proud residence",
    ownerName: "ปรียา ภูมิใจ",
    phoneMasked: "08x-xxx-3110",
    buildings: ["Proud 1", "Proud 2"],
    package: "premium",
    status: "grace",
    startedAt: "2025-11-08T09:00:00+07:00",
    expiresAt: "2026-11-08T00:00:00+07:00",
    graceEndsAt: "2026-11-15T00:00:00+07:00",
    usage: { users: 5, customRoles: 2 },
    overrides: [],
  },
  {
    id: "H010377",
    name: "PAT Apartment",
    ownerName: "พัชรี อุดมสุข",
    phoneMasked: "09x-xxx-3771",
    buildings: ["PAT"],
    package: "pro",
    status: "expiring_soon",
    startedAt: "2025-11-30T09:00:00+07:00",
    expiresAt: "2026-11-30T23:59:59+07:00",
    usage: { users: 4, customRoles: 2 },
    overrides: [],
  },
  {
    id: "H010402",
    name: "AMARIN",
    ownerName: "อมรินทร์ แสงทอง",
    phoneMasked: "08x-xxx-4020",
    buildings: ["AMARIN"],
    package: "basic",
    status: "active",
    startedAt: "2026-06-01T09:00:00+07:00",
    expiresAt: null,
    usage: { users: 1, customRoles: 0 },
    overrides: [],
  },
  {
    id: "H010455",
    name: "บ้านสวนเรสซิเดนซ์",
    ownerName: "ธนกร สวนทอง",
    phoneMasked: "02x-xxx-4550",
    buildings: ["สวน 1", "สวน 2", "สวน 3", "สวน 4", "สวน 5", "สวน 6"],
    package: "enterprise",
    status: "active",
    startedAt: "2026-11-08T09:00:00+07:00",
    expiresAt: "2027-06-30T23:59:59+07:00",
    usage: { users: 9, customRoles: 5 },
    overrides: [],
    contractLimits: { users: 12, customRoles: 10 },
    note: "Limit ตามสัญญา",
  },
  // ---- ข้อมูลตัวอย่างเพิ่ม (ให้ตารางลูกค้ามีมากกว่า 1 หน้า) ----
  {
    id: "H010489",
    name: "หอพักพราวฟ้า",
    ownerName: "พราวพิมพ์ ฟ้าใส",
    phoneMasked: "08x-xxx-4890",
    buildings: ["พราวฟ้า"],
    package: "pro",
    status: "active",
    startedAt: "2026-09-20T13:00:00+07:00",
    expiresAt: "2027-09-20T23:59:59+07:00",
    usage: { users: 3, customRoles: 1 },
    overrides: [],
  },
  {
    id: "H010501",
    name: "บางแสน เพลส",
    ownerName: "แสนดี มีทรัพย์",
    phoneMasked: "09x-xxx-5010",
    buildings: ["บางแสน 1", "บางแสน 2"],
    package: "premium",
    status: "active",
    startedAt: "2026-05-10T09:00:00+07:00",
    expiresAt: "2027-05-10T23:59:59+07:00",
    usage: { users: 5, customRoles: 2 },
    overrides: [],
  },
  {
    id: "H010512",
    name: "ศรีนครินทร์ แมนชั่น",
    ownerName: "ศรีสุดา นครชัย",
    phoneMasked: "08x-xxx-5120",
    buildings: ["ศรีนครินทร์"],
    package: "basic",
    status: "active",
    startedAt: "2026-07-03T09:00:00+07:00",
    expiresAt: null,
    usage: { users: 2, customRoles: 0 },
    overrides: [],
  },
  {
    id: "H010527",
    name: "เดอะ ริเวอร์ไซด์",
    ownerName: "วริศรา สายธาร",
    phoneMasked: "06x-xxx-5270",
    buildings: ["Riverside"],
    package: "pro",
    status: "trial",
    startedAt: "2026-10-20T10:00:00+07:00", // ทดลองใช้ 3 เดือน → หมด 20 ม.ค. 2570
    trialStartedAt: "2026-10-20T10:00:00+07:00",
    expiresAt: "2027-01-20T23:59:59+07:00",
    usage: { users: 2, customRoles: 0 },
    overrides: [],
  },
  {
    id: "H010533",
    name: "ลุมพินี ดอร์ม",
    ownerName: "ลัดดา พินิจนัย",
    phoneMasked: "08x-xxx-5330",
    buildings: ["ลุมพินี"],
    package: "pro",
    status: "expired",
    startedAt: "2025-10-15T09:00:00+07:00",
    expiresAt: "2026-10-15T23:59:59+07:00",
    usage: { users: 3, customRoles: 1 },
    overrides: [],
  },
  {
    id: "H010540",
    name: "ภูเก็ต ซีวิว",
    ownerName: "ภูมิพัฒน์ ทะเลงาม",
    phoneMasked: "09x-xxx-5400",
    buildings: ["Seaview A", "Seaview B"],
    package: "premium",
    status: "expiring_soon",
    startedAt: "2025-12-05T09:00:00+07:00",
    expiresAt: "2026-12-05T23:59:59+07:00",
    usage: { users: 4, customRoles: 2 },
    overrides: [],
  },
  {
    id: "H010556",
    name: "บ้านเพื่อนนักศึกษา",
    ownerName: "เพียงใจ รักเรียน",
    phoneMasked: "08x-xxx-5560",
    buildings: ["บ้านเพื่อน"],
    package: "basic",
    status: "active",
    startedAt: "2026-03-21T09:00:00+07:00",
    expiresAt: null,
    usage: { users: 3, customRoles: 0 },
    overrides: [],
  },
  {
    id: "H010561",
    name: "นิมมาน เฮาส์",
    ownerName: "นิรมล มานะ",
    phoneMasked: "09x-xxx-5610",
    buildings: ["นิมมาน"],
    package: "pro",
    status: "grace",
    startedAt: "2025-11-10T09:00:00+07:00",
    expiresAt: "2026-11-10T00:00:00+07:00",
    graceEndsAt: "2026-11-17T00:00:00+07:00",
    usage: { users: 4, customRoles: 1 },
    overrides: [],
  },
  {
    id: "H010578",
    name: "สุขุมวิท 101 เรสซิเดนซ์",
    ownerName: "สุขสันต์ วงศ์ไพศาล",
    phoneMasked: "02x-xxx-5780",
    buildings: ["อาคาร A", "อาคาร B", "อาคาร C"],
    package: "premium",
    status: "active",
    startedAt: "2026-01-15T09:00:00+07:00",
    expiresAt: "2027-01-15T23:59:59+07:00",
    usage: { users: 5, customRoles: 3 },
    overrides: [],
  },
  {
    id: "H010584",
    name: "ขอนแก่น ลิฟวิ่ง",
    ownerName: "แก่นนคร ขอนทอง",
    phoneMasked: "08x-xxx-5840",
    buildings: ["ขอนแก่น"],
    package: "pro",
    status: "expired",
    startedAt: "2025-09-01T09:00:00+07:00",
    expiresAt: "2026-09-01T23:59:59+07:00",
    usage: { users: 2, customRoles: 1 },
    overrides: [],
  },
];

export const TEAM_MEMBERS: Record<string, TeamMember[]> = {
  H010042: [
    { userId: "H010042", name: "ตรีตรีตรี", role: "เจ้าของ", buildings: "ทุกอาคาร", status: "active", lastActive: "2026-11-12T09:00:00+07:00" },
    { userId: "H010017", name: "พี่ซี", role: "ผู้จัดการ", buildings: "ทุกอาคาร", status: "active", lastActive: "2026-11-11T17:00:00+07:00" },
    { userId: "H010023", name: "คุณดี", role: "บัญชี", buildings: "ทุกอาคาร", status: "expired", lastActive: null },
    { userId: "H010031", name: "น้องบี", role: "เจ้าหน้าที่", buildings: "ตึก A, ตึก B", status: "active", lastActive: "2026-11-12T08:15:00+07:00" },
    { userId: "H010058", name: "ป้าศรี", role: "แม่บ้าน", buildings: "ตึก A", status: "pending", lastActive: null },
  ],
};

export const PAYMENTS: Payment[] = [
  { id: "P-2611-012", accountId: "H010377", package: "pro", type: "renew", label: "ต่ออายุ", amount: 3600, paidAt: "2026-11-12T11:02:00+07:00", by: "customer", method: "QR PromptPay", receiptNo: "RC-2569-1112" },
  { id: "P-2611-010", accountId: "H010501", package: "premium", type: "upgrade", label: "อัปเกรดจากโปร", amount: 600, paidAt: "2026-11-10T10:00:00+07:00", by: "Admin A", method: "True Money Wallet", receiptNo: "RC-2569-1110" },
  { id: "P-2611-008", accountId: "H010455", package: "enterprise", type: "new", label: "สัญญาใหม่", discount: 3750, amount: 71250, paidAt: "2026-11-08T09:00:00+07:00", by: "Admin B", method: "บัตรเครดิต", receiptNo: "RC-2569-1108" },
  { id: "P-2611-005", accountId: "H010585", package: "pro", type: "renew", label: "ต่ออายุ", amount: 3600, paidAt: "2026-11-05T09:00:00+07:00", by: "customer", method: "QR PromptPay", receiptNo: "TXN-8800" },
  { id: "P-2611-003", accountId: "H010118", package: "premium", type: "renew", label: "ต่ออายุ", amount: 4200, paidAt: "2026-11-03T09:00:00+07:00", by: "customer", method: "QR PromptPay", receiptNo: "RC-2569-1103" },
  { id: "P-2609-028", accountId: "H010042", package: "pro", type: "renew", label: "ต่ออายุ", amount: 3600, paidAt: "2026-09-28T10:12:00+07:00", by: "customer", method: "บัตรเครดิต", receiptNo: "TXN-8842" },
  { id: "P-2609-020", accountId: "H010489", package: "pro", type: "new", label: "ซื้อใหม่", discount: 360, amount: 3240, paidAt: "2026-09-20T13:00:00+07:00", by: "Admin A", method: "True Money Wallet", receiptNo: "RC-2569-0920" },
  ...LINKED_PAYMENTS.map((p): Payment => ({
    id: p.id, accountId: p.customerId, package: p.packageId, type: "new", label: "ซื้อใหม่", amount: p.amount,
    paidAt: `${p.date}T10:00:00+07:00`, by: "customer", method: p.method, receiptNo: p.invoiceNo,
  })),
];

/** ชื่อ Account ที่อยู่ในรายการชำระแต่ไม่อยู่ในรายชื่อลูกค้าตัวอย่าง */
export const EXTRA_ACCOUNT_NAMES: Record<string, string> = {
  H010501: "แสนดี มีทรัพย์",
  H010489: "พราวพิมพ์ ฟ้าใส",
};

/** ราคาที่ลูกค้าจ่ายจริงในแต่ละช่วง (ใช้สร้างข้อมูลตัวอย่างเท่านั้น — หน้าจอไม่ได้คูณราคาปัจจุบัน) */
const PAID_PRICE = { pro: 3600, premium: 4200 };

// [โปร, พรีเมี่ยม, Enterprise จำนวน, Enterprise ยอดตามสัญญา, ไม่ต่ออายุ โปร, ไม่ต่ออายุ พรีเมี่ยม, ไม่ต่ออายุ Enterprise]
export const MONTHLY_REVENUE: MonthlyRevenue[] = [
  [6, 3, 0, 0, 1, 0, 0], [8, 4, 0, 0, 0, 1, 0], [7, 5, 2, 60000, 2, 0, 0], [9, 5, 0, 0, 1, 0, 0],
  [10, 6, 0, 0, 1, 1, 0], [12, 6, 0, 0, 2, 0, 0], [9, 7, 1, 45000, 0, 1, 1], [11, 6, 0, 0, 1, 0, 0],
  [14, 7, 0, 0, 2, 0, 0], [13, 8, 3, 75000, 1, 1, 0], [13, 7, 0, 0, 1, 0, 0],
].map(([pro, premium, ent, entAmount, lapPro, lapPremium, lapEnt], i) => ({
  month: `2026-${String(i + 1).padStart(2, "0")}`,
  amount: { pro: pro * PAID_PRICE.pro, premium: premium * PAID_PRICE.premium, enterprise: entAmount },
  count: { pro, premium, enterprise: ent },
  // Account ทั้งหมด ณ สิ้นเดือน (ข้อมูลตัวอย่าง · เดือนล่าสุด = ผลรวม PACKAGE_STATS)
  accounts: [352, 361, 372, 380, 391, 402, 410, 421, 431, 440, 449][i],
  // ผู้ทดลองใช้ ณ สิ้นเดือน (ข้อมูลตัวอย่าง · เดือนล่าสุด = trialAccounts ใน PACKAGE_STATS)
  trials: { pro: [12, 14, 15, 17, 16, 18, 19, 20, 22, 20, 21][i] },
  // ลูกค้าที่จ่ายจริง (นับไม่ซ้ำ) — บางรายมีหลายรายการชำระในเดือนเดียว จึงน้อยกว่าหรือเท่ากับจำนวนรายการ
  payers: { pro: pro - (i % 4 === 3 ? 1 : 0), premium: premium - (i % 5 === 4 ? 1 : 0), enterprise: ent },
  lapsed: { pro: lapPro, premium: lapPremium, enterprise: lapEnt },
}));

/**
 * รายได้รายวัน (ข้อมูลตัวอย่าง): กระจายรายการชำระของแต่ละเดือนลงวันแบบสุ่มคงที่ (seed)
 * แต่ละรายการมียอดเท่ากัน (ยอดเดือน ÷ จำนวนรายการ) → ผลรวมรายวันเท่ากับยอดเดือนพอดี
 * เดือนปัจจุบันกระจายถึงวันนี้เท่านั้น
 */
export const DAILY_REVENUE: DailyRevenue[] = (() => {
  let seed = 7;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const today = MOCK_TODAY.slice(0, 10);
  return MONTHLY_REVENUE.flatMap((m) => {
    const [y, mo] = m.month.split("-").map(Number);
    const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const days = m.month === today.slice(0, 7) ? Number(today.slice(8, 10)) : last;
    const rows: DailyRevenue[] = Array.from({ length: days }, (_, d) => ({
      date: `${m.month}-${String(d + 1).padStart(2, "0")}`,
      amount: {},
      count: {},
    }));
    for (const k of Object.keys(m.count)) {
      const n = m.count[k];
      for (let j = 0; j < n; j++) {
        const r = rows[Math.floor(rand() * days)];
        r.count[k] = (r.count[k] ?? 0) + 1;
        r.amount[k] = (r.amount[k] ?? 0) + m.amount[k] / n;
      }
    }
    return rows;
  });
})();

const act = (
  id: string,
  at: string,
  accountId: string,
  actor: [string, string],
  action: string,
  category: ActivityLog["category"],
  touchesMoney: boolean,
  before: string | undefined,
  after: string | undefined,
  channel: string,
  blocked = false,
): ActivityLog => ({
  id,
  at,
  accountId,
  actor: { name: actor[0], role: actor[1] },
  action,
  category,
  touchesMoney,
  before,
  after,
  channel,
  ...(blocked ? { blocked } : {}),
});

export const ACTIVITY: ActivityLog[] = [
  act("L-0012", "2026-11-12T14:20:00+07:00", "H010042", ["ตรีตรีตรี", "เจ้าของ"], "ส่งคำเชิญ ป้าศรี (H010058) · แม่บ้าน · ตึก A", "team", false, "ผู้ใช้งาน 4/5", "ผู้ใช้งาน 5/5 (รอยืนยัน)", "เว็บหลังบ้าน"),
  act("L-0011", "2026-11-12T11:02:00+07:00", "H010377", ["ระบบ", "ชำระผ่าน QR"], "ต่ออายุหิ่งห้อยโปร ฿3,600", "package", true, "หมด 30 พ.ย. 2569", "หมด 30 พ.ย. 2570", "Payment gateway"),
  act("L-0010", "2026-11-11T16:45:00+07:00", "H010118", ["Admin B", "ทีม Support"], "ผู้ใช้งาน +1 ถึง 31 ธ.ค. 2569 · “เปิดตึกใหม่ ขอเพิ่มชั่วคราว”", "admin", false, "ผู้ใช้งาน 5", "ผู้ใช้งาน 6", "Admin Portal"),
  act("L-0009", "2026-11-10T09:05:00+07:00", "H010042", ["ตรีตรีตรี", "เจ้าของ"], "สร้างตำแหน่ง “แม่บ้าน” (7/24 สิทธิ์)", "team", false, "ตำแหน่งที่สร้างเอง 2/4", "3/4", "เว็บหลังบ้าน"),
  act("L-0008", "2026-11-09T15:12:00+07:00", "H010118", ["พี่ซี", "ผู้จัดการ"], "แก้ตำแหน่ง “บัญชี”: เปิดยกเลิกการชำระ (ได้รับคำเตือนชุดเสี่ยง)", "team", true, "payment.cancel ปิด", "payment.cancel เปิด", "เว็บหลังบ้าน"),
  act("L-0007", "2026-11-08T00:00:00+07:00", "H010311", ["ระบบ", "อัตโนมัติ"], "หิ่งห้อยพรีเมี่ยมหมดอายุ → เข้า Grace Period 7 วัน", "package", false, "ใช้งาน", "Grace Period", "ระบบ"),
  act("L-0006", "2026-11-03T15:40:00+07:00", "H010042", ["คุณดี", "บัญชี"], "ยกเลิกการชำระ ห้อง 201", "money", true, "ชำระแล้ว", "ค้างชำระ", "เว็บหลังบ้าน"),
  act("L-0005", "2026-11-01T10:30:00+07:00", "H010256", ["Admin A", "ทีม Sales"], "เปิด Analytics พิเศษถึง 31 ธ.ค. 2569 · “ทดลองก่อนอัปเกรด”", "admin", false, "Analytics ปิด (เบสิค)", "Analytics เปิด · พิเศษ", "Admin Portal"),
  act("L-0004", "2026-10-30T13:18:00+07:00", "H010118", ["น้องบี", "เจ้าหน้าที่"], "ยกเลิกใบแจ้งหนี้ INV-E ห้อง 305 → ถูกบล็อก ไม่มีสิทธิ์", "money", true, "—", "ไม่ได้ทำรายการ (ด่านตำแหน่ง)", "เว็บหลังบ้าน", true),
  act("L-0003", "2026-09-28T10:12:00+07:00", "H010042", ["ตรีตรีตรี", "เจ้าของ"], "ซื้อหิ่งห้อยโปร รายปี", "package", true, "ทดลองใช้", "หิ่งห้อยโปร · หมด 27 ก.ย. 2570", "เว็บหลังบ้าน"),
  act("L-0002", "2026-08-29T18:30:00+07:00", "H010042", ["ระบบ", "อัตโนมัติ"], "เริ่มทดลองใช้หิ่งห้อยโปร 3 เดือน", "package", false, "หิ่งห้อยเบสิค", "หิ่งห้อยโปร (ทดลองใช้)", "ระบบ"),
];
