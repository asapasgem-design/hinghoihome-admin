// ข้อมูลตัวอย่างของหน้าบัญชีลูกค้า (แทนที่ด้วยข้อมูลจาก API จริงได้)

export type CustomerStatus = 'trial' | 'active' | 'grace' | 'expired' | 'pastDue' | 'suspended';

export type ChangePackageActionType = 'upgrade' | 'downgrade';
export type AdminAction = ChangePackageActionType | 'suspendAccount' | 'reactivateAccount' | 'editEntitlements' | 'renew';

export interface PackageEntitlement {
  key: string;
  label: string;
}

export interface PackageTier {
  id: string;
  name: string;
  /** 0 = ฟรี, null = ตามสัญญา (เช่น Enterprise) */
  yearlyPrice: number | null;
  tagline: string;
  entitlementKeys: string[];
  maxUsers: number;
}

export interface Customer {
  id: string;
  orgName: string;
  ownerName: string;
  email: string;
  phone: string;
  packageId: string;
  status: CustomerStatus;
  buildingCount: number;
  userCount: number;
  joinedAt: string; // ISO yyyy-mm-dd
  trialEndsAt?: string;
  renewsAt?: string;
  graceDaysLeft?: number;
  effectiveMaxUsers?: number;
  adminNote?: string;
  statusBeforeSuspension?: CustomerStatus;
  /** การแก้ไขฟีเจอร์เฉพาะบัญชีนี้ — มีค่า = แทนที่ entitlementKeys ของแพ็กเกจทั้งชุด */
  customEntitlementKeys?: string[];
}

export interface PaymentRecord {
  id: string;
  customerId: string;
  date: string; // ISO yyyy-mm-dd
  amount: number;
  method: string;
  description: string;
  status: 'paid' | 'failed';
  invoiceNo: string;
}

export type EnterpriseLeadStatus = 'new' | 'contacted';

export interface EnterpriseLead {
  id: string;
  registeredAt: string; // "2026-11-11 14:20"
  name: string;
  phone: string;
  status: EnterpriseLeadStatus;
  contactedBy?: string;
  contactedAt?: string;
  note?: string;
}

export const TODAY_ISO = '2026-11-12';

export const ENTITLEMENTS: PackageEntitlement[] = [
  { key: 'home', label: 'Home' },
  { key: 'reportExcel', label: 'Export รายงาน Excel' },
  { key: 'roomSettings', label: 'ดูมิเตอร์รายห้อง / ตั้งค่าห้อง-ตึก-ชั้น' },
  { key: 'tenantRecords', label: 'เก็บข้อมูลผู้เช่า' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'billmate', label: 'บิลเมท' },
  { key: 'myPower', label: 'My Power (ใบแจ้งหนี้ / ดูการใช้ไฟ / เชื่อม LINE)' },
  { key: 'exportInvoice', label: 'Export บิล/ใบเสร็จ' },
  { key: 'autoSlipCheck', label: 'เช็คสลิปอัตโนมัติ' },
];

export const PACKAGES: PackageTier[] = [
  {
    id: 'basic',
    name: 'หิ่งห้อยเบสิค',
    yearlyPrice: 0,
    tagline: 'สำหรับเจ้าของหอพักที่เพิ่งเริ่มต้น',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords'],
    maxUsers: 3,
  },
  {
    id: 'pro',
    name: 'หิ่งห้อยโปร',
    yearlyPrice: 3600,
    tagline: 'ปลดล็อก Billmate, My Power และ Analytics',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'analytics', 'billmate', 'myPower', 'exportInvoice'],
    maxUsers: 5,
  },
  {
    id: 'premium',
    name: 'หิ่งห้อยพรีเมี่ยม',
    yearlyPrice: 4200,
    tagline: 'เพิ่มการเช็คสลิปอัตโนมัติ',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'analytics', 'billmate', 'myPower', 'exportInvoice', 'autoSlipCheck'],
    maxUsers: 5,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    yearlyPrice: null,
    tagline: 'สำหรับกลุ่มธุรกิจขนาดใหญ่ — ราคาและโควตาตามสัญญา',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'analytics', 'billmate', 'myPower', 'exportInvoice', 'autoSlipCheck'],
    maxUsers: 12,
  },
];

export const CUSTOMERS: Customer[] = [
  { id: 'H010585', orgName: 'หอทดสอบสร้างใหม่', ownerName: 'ภาณุวัฒน์ ศรีสวัสดิ์', email: 'panuwat.s@example.com', phone: '02-000-0001', packageId: 'pro', status: 'active', buildingCount: 1, userCount: 1, joinedAt: '2026-11-12', renewsAt: '2027-11-11', adminNote: 'ทดสอบจากฝ่ายขาย', customEntitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'billmate', 'myPower', 'exportInvoice'] },
  { id: 'H010042', orgName: 'บ้านสุขใจ', ownerName: 'สมหญิง ใจดี', email: 'somying@example.com', phone: '081-234-0042', packageId: 'pro', status: 'active', buildingCount: 3, userCount: 4, joinedAt: '2026-09-28', renewsAt: '2027-09-27' },
  { id: 'H010118', orgName: 'ทาโกะ เรสซิเดนท์', ownerName: 'ธีรเดช วงศ์สุวรรณ', email: 'tako@example.com', phone: '081-234-0118', packageId: 'premium', status: 'active', buildingCount: 4, userCount: 6, joinedAt: '2026-03-04', renewsAt: '2027-03-03', effectiveMaxUsers: 6, adminNote: '+1 ผู้ใช้ ถึง 31 ธ.ค. 2569' },
  { id: 'H010203', orgName: 'คณจอย หาดใหญ่', ownerName: 'จอย สุขสมบูรณ์', email: 'joy.hy@example.com', phone: '081-234-0203', packageId: 'pro', status: 'trial', buildingCount: 2, userCount: 3, joinedAt: '2026-09-12', trialEndsAt: '2026-12-12' },
  { id: 'H010256', orgName: 'Meesook', ownerName: 'มีสุข ยินดี', email: 'meesook@example.com', phone: '081-234-0256', packageId: 'basic', status: 'active', buildingCount: 1, userCount: 2, joinedAt: '2025-08-01', adminNote: 'เปิด Analytics ถึง 31 ธ.ค. 2569' },
  { id: 'H010311', orgName: 'The Proud residence', ownerName: 'ปรียา ภูมิใจ', email: 'proud@example.com', phone: '081-234-0311', packageId: 'premium', status: 'grace', buildingCount: 3, userCount: 5, joinedAt: '2025-11-08', renewsAt: '2026-11-08', graceDaysLeft: 3 },
  { id: 'H010402', orgName: 'AMARIN', ownerName: 'อมรินทร์ แสงทอง', email: 'amarin@example.com', phone: '081-234-0402', packageId: 'basic', status: 'active', buildingCount: 1, userCount: 1, joinedAt: '2025-09-10' },
  { id: 'H010455', orgName: 'บ้านสวนเรสซิเดนซ์', ownerName: 'ธนกร สวนทอง', email: 'baansuan@example.com', phone: '081-234-0455', packageId: 'enterprise', status: 'active', buildingCount: 8, userCount: 9, joinedAt: '2026-07-01', renewsAt: '2027-06-30', adminNote: 'Limit ตามสัญญา' },
  { id: 'H010533', orgName: 'ลุมพินี ดอร์ม', ownerName: 'ลัดดา พินิจนัย', email: 'lumpini@example.com', phone: '081-234-0533', packageId: 'pro', status: 'expired', buildingCount: 2, userCount: 3, joinedAt: '2025-10-16', renewsAt: '2026-10-15' },
  { id: 'H010561', orgName: 'นิมมาน เฮาส์', ownerName: 'นิรมล มานะ', email: 'nimman@example.com', phone: '081-234-0561', packageId: 'pro', status: 'grace', buildingCount: 2, userCount: 4, joinedAt: '2025-11-10', renewsAt: '2026-11-10', graceDaysLeft: 5 },
  { id: 'H010577', orgName: 'เพชรเกษม เพลส', ownerName: 'เพชร เกษมสุข', email: 'petchkasem@example.com', phone: '081-234-0577', packageId: 'pro', status: 'suspended', buildingCount: 2, userCount: 3, joinedAt: '2025-12-20', renewsAt: '2026-12-19', statusBeforeSuspension: 'active', adminNote: 'ระงับ: ตรวจพบการใช้งานผิดเงื่อนไข' },
  // ลูกค้าตัวอย่างที่ใกล้หมดอายุภายใน 7 วัน (วันนี้ 12 พ.ย. 2569) — ตรงกับการ์ด "แพ็กเกจใกล้หมดอายุ" หน้าภาพรวม
  { id: 'H010612', orgName: 'ไอยรา แมนชั่น', ownerName: 'ไอลดา รุ่งเรือง', email: 'ailada@example.com', phone: '092-418-6650', packageId: 'pro', status: 'trial', buildingCount: 1, userCount: 2, joinedAt: '2026-08-15', trialEndsAt: '2026-11-15' },
  { id: 'H010618', orgName: 'เฮือนคำ อพาร์ทเมนต์', ownerName: 'เฮม คำแก้ว', email: 'heuankham@example.com', phone: '083-902-1178', packageId: 'pro', status: 'active', buildingCount: 2, userCount: 3, joinedAt: '2025-11-17', renewsAt: '2026-11-16' },
  { id: 'H010624', orgName: 'เอื้ออารี เพลส', ownerName: 'เอกชัย อารีย์', email: 'uaree@example.com', phone: '081-234-1102', packageId: 'pro', status: 'trial', buildingCount: 1, userCount: 1, joinedAt: '2026-08-17', trialEndsAt: '2026-11-17' },
  { id: 'H010631', orgName: 'บุญมี ดอร์ม', ownerName: 'บุษบา บุญมี', email: 'boonmee@example.com', phone: '089-555-2210', packageId: 'pro', status: 'trial', buildingCount: 1, userCount: 2, joinedAt: '2026-08-18', trialEndsAt: '2026-11-18' },
  { id: 'H010647', orgName: 'จิตรา เรสซิเดนซ์', ownerName: 'จิราพร จิตรา', email: 'jittra@example.com', phone: '086-771-3304', packageId: 'premium', status: 'active', buildingCount: 3, userCount: 5, joinedAt: '2025-11-20', renewsAt: '2026-11-19' },
  { id: 'H010599', orgName: 'รามอินทรา คอนโด', ownerName: 'รามิล อินทรเดช', email: 'ramindra@example.com', phone: '081-234-0599', packageId: 'premium', status: 'pastDue', buildingCount: 3, userCount: 4, joinedAt: '2025-11-02', renewsAt: '2026-11-01' },
];

export const PAYMENTS: PaymentRecord[] = [
  { id: 'PAY-7', customerId: 'H010585', date: '2026-11-05', amount: 3600, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'TXN-8800' },
  { id: 'PAY-8', customerId: 'H010585', date: '2025-07-16', amount: 3600, method: 'บัตรเครดิต', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'TXN-8813' },
  { id: 'PAY-1', customerId: 'H010042', date: '2025-09-28', amount: 3600, method: 'บัตรเครดิต', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'TXN-8801' },
  { id: 'PAY-2', customerId: 'H010042', date: '2026-09-28', amount: 3600, method: 'บัตรเครดิต', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'TXN-8842' },
  { id: 'PAY-3', customerId: 'H010561', date: '2026-11-10', amount: 3600, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'failed', invoiceNo: 'TXN-8899' },
  { id: 'PAY-4', customerId: 'H010455', date: '2026-07-01', amount: 0, method: 'โอนเงิน', description: 'ตามสัญญา (ออกใบแจ้งหนี้แยก)', status: 'paid', invoiceNo: 'TXN-8650' },
];

export const ENTERPRISE_LEADS: EnterpriseLead[] = [
  { id: 'LEAD-1', registeredAt: '2026-11-11 14:20', name: 'คุณสมชาย', phone: '081-234-5678', status: 'new' },
  { id: 'LEAD-2', registeredAt: '2026-11-10 09:05', name: 'คุณวรรณนา', phone: '089-765-4321', status: 'new' },
  { id: 'LEAD-3', registeredAt: '2026-11-02 18:40', name: 'คุณออย', phone: '086-xxx-5678', status: 'contacted', contactedBy: 'แอดมินต้น', contactedAt: '2026-11-03', note: 'ออยเรสซิเดนซ์ 5 อาคาร ทำแพ็กเกจเฉพาะ หิ่งห้อยออยพลัส' },
  { id: 'LEAD-4', registeredAt: '2026-10-28 11:12', name: 'คุณกิตติ', phone: '082-xxx-4410', status: 'contacted', contactedBy: 'แอดมินมิ้น', contactedAt: '2026-10-29', note: 'ยังไม่พร้อม ขอติดต่อกลับต้นปี 2570' },
];
