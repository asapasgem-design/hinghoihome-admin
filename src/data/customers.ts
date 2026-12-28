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

export interface PackageHistoryEntry {
  packageId: string;
  startedAt: string; // ISO yyyy-mm-dd
  /** ไม่มีค่า = ยังใช้แพ็กเกจนี้อยู่ปัจจุบัน */
  endedAt?: string;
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
  /** ประวัติการใช้แพ็กเกจ — ไม่มีค่า = ใช้แพ็กเกจปัจจุบันมาตั้งแต่ joinedAt (ยังไม่เคยเปลี่ยน) */
  packageHistory?: PackageHistoryEntry[];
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
  /** แพ็กเกจที่ชำระเงินก้อนนี้ — อาจเป็นแพ็กเกจเก่าที่ลูกค้าเคยใช้ ไม่ใช่แพ็กเกจปัจจุบันเสมอไป */
  packageId?: string;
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
    tagline: 'จัดการข้อมูลผู้เช่าและออกรายงานพื้นฐานได้ฟรี ไม่มีค่าใช้จ่าย',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords'],
    maxUsers: 3,
  },
  {
    id: 'pro',
    name: 'หิ่งห้อยโปร',
    yearlyPrice: 3600,
    tagline: 'ออกบิลค่าไฟอัตโนมัติ ดูการใช้ไฟฟ้าได้อย่างอิสระ พร้อม Analytics และบิลเมท',
    entitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'analytics', 'billmate', 'myPower', 'exportInvoice'],
    maxUsers: 5,
  },
  {
    id: 'premium',
    name: 'หิ่งห้อยพรีเมี่ยม',
    yearlyPrice: 4200,
    tagline: 'เหมือนโปรทุกอย่าง เพิ่มการเช็คสลิปโอนเงินอัตโนมัติ ลดงานตรวจสอบด้วยมือ',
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
  { id: 'H010585', orgName: 'หอทดสอบสร้างใหม่', ownerName: 'ปิยะดา เจริญสุข', email: 'sales-test@example.com', phone: '02-000-0001', packageId: 'pro', status: 'active', buildingCount: 1, userCount: 4, joinedAt: '2026-11-12', renewsAt: '2027-11-11', adminNote: 'ทดสอบจากฝ่ายขาย', customEntitlementKeys: ['home', 'reportExcel', 'roomSettings', 'tenantRecords', 'billmate', 'myPower', 'exportInvoice'] },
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
  { id: 'H010377', orgName: 'PAT Apartment', ownerName: 'พัชรา ทองดี', email: 'pat@example.com', phone: '081-234-0377', packageId: 'pro', status: 'active', buildingCount: 2, userCount: 3, joinedAt: '2025-11-13', renewsAt: '2027-11-12' },
  { id: 'H010489', orgName: 'หอพักพราวฟ้า', ownerName: 'พราว ฟ้าใส', email: 'prowfah@example.com', phone: '081-234-0489', packageId: 'pro', status: 'active', buildingCount: 1, userCount: 2, joinedAt: '2026-09-20', renewsAt: '2027-09-19' },
  { id: 'H010501', orgName: 'บางแสน เพลส', ownerName: 'บัญชา แสนสุข', email: 'bangsaen@example.com', phone: '081-234-0501', packageId: 'premium', status: 'active', buildingCount: 3, userCount: 4, joinedAt: '2026-02-15', renewsAt: '2027-02-14', packageHistory: [{ packageId: 'pro', startedAt: '2026-02-15', endedAt: '2026-11-10' }, { packageId: 'premium', startedAt: '2026-11-10' }] },
];

export const PAYMENTS: PaymentRecord[] = [
  { id: 'PAY-7', customerId: 'H010585', date: '2026-11-05', amount: 3600, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'TXN-8800', packageId: 'pro' },
  { id: 'PAY-8', customerId: 'H010585', date: '2025-07-16', amount: 3600, method: 'บัตรเครดิต', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'TXN-8813', packageId: 'pro' },
  { id: 'PAY-1', customerId: 'H010042', date: '2025-09-28', amount: 3600, method: 'บัตรเครดิต', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'TXN-8801', packageId: 'pro' },
  { id: 'PAY-2', customerId: 'H010042', date: '2026-09-28', amount: 3600, method: 'บัตรเครดิต', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'TXN-8842', packageId: 'pro' },
  { id: 'PAY-3', customerId: 'H010561', date: '2026-11-10', amount: 3600, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'failed', invoiceNo: 'TXN-8899', packageId: 'pro' },
  { id: 'PAY-4', customerId: 'H010455', date: '2026-07-01', amount: 0, method: 'โอนเงิน', description: 'ตามสัญญา (ออกใบแจ้งหนี้แยก)', status: 'paid', invoiceNo: 'TXN-8650', packageId: 'enterprise' },
  { id: 'PAY-9', customerId: 'H010377', date: '2026-11-12', amount: 3600, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'RC-2569-1112', packageId: 'pro' },
  { id: 'PAY-10', customerId: 'H010501', date: '2026-11-10', amount: 600, method: 'True Money Wallet', description: 'อัปเกรดจากโปร', status: 'paid', invoiceNo: 'RC-2569-1110', packageId: 'premium' },
  // ชำระรอบแรกตอนยังเป็นแพ็กเกจโปร ก่อนอัปเกรดเป็นพรีเมี่ยมที่ PAY-10 — ตัวอย่างฟีเจอร์ต่างจากแพ็กเกจปัจจุบัน
  { id: 'PAY-13', customerId: 'H010501', date: '2026-02-15', amount: 3600, method: 'QR PromptPay', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'RC-2569-0215', packageId: 'pro' },
  { id: 'PAY-11', customerId: 'H010118', date: '2026-11-03', amount: 4200, method: 'QR PromptPay', description: 'ต่ออายุ', status: 'paid', invoiceNo: 'RC-2569-1103', packageId: 'premium' },
  { id: 'PAY-12', customerId: 'H010489', date: '2026-09-20', amount: 3240, method: 'True Money Wallet', description: 'สมัคร/ชำระรอบแรก', status: 'paid', invoiceNo: 'RC-2569-0920', packageId: 'pro' },
];

// ลูกค้าตัวอย่างที่หน้ารายได้ลิงก์มา: [รหัส, ชื่อ Account, เจ้าของ, แพ็กเกจ, วันชำระปี 2026, ช่องทาง]
const METHODS = { q: 'QR PromptPay', t: 'True Money Wallet', b: 'บัตรเครดิต' };
const LINKED: [string, string, string, 'pro' | 'premium', string, keyof typeof METHODS][] = [
  ['H010701', 'หอพักสุขสันต์', 'สมชาย ศรีสุข', 'pro', '01-08', 'q'],
  ['H010702', 'ร่มเย็น อพาร์ตเมนต์', 'มาลี ร่มเย็น', 'premium', '01-21', 't'],
  ['H010703', 'กรีนวิว เรสซิเดนซ์', 'วิชัย เขียวขจี', 'pro', '02-04', 'q'],
  ['H010704', 'ศรีราชา ลอดจ์', 'อรุณี ทะเลงาม', 'pro', '02-19', 'b'],
  ['H010705', 'เดอะ การ์เด้น เพลส', 'ณัฐพล สวนดี', 'premium', '03-09', 'q'],
  ['H010706', 'บ้านชมดาว', 'ดารารัตน์ พราวแสง', 'pro', '03-24', 't'],
  ['H010707', 'รัชดา คอร์ท', 'ประเสริฐ มั่นคง', 'premium', '04-07', 'b'],
  ['H010708', 'ธนสิน แมนชั่น', 'ธนา สินทรัพย์', 'pro', '04-22', 'q'],
  ['H010709', 'ลาดกระบัง โฮม', 'สุนิสา ใจงาม', 'pro', '05-06', 'q'],
  ['H010710', 'อุดมสุข อินน์', 'อุดม สุขใจ', 'premium', '05-18', 't'],
  ['H010711', 'มณีรัตน์ หอพัก', 'มณีรัตน์ แก้วใส', 'pro', '06-05', 'q'],
  ['H010712', 'ศาลายา วิลล์', 'กิตติ ศาลางาม', 'premium', '06-23', 'b'],
  ['H010713', 'เชียงใหม่ สเตย์', 'แสงหล้า ดอยคำ', 'pro', '07-10', 't'],
  ['H010714', 'บ้านฟ้าใส', 'ฟ้าใส นภา', 'pro', '07-27', 'q'],
  ['H010715', 'ขอนแก่น พาร์ค', 'บุญเลิศ ทองมา', 'premium', '08-03', 'q'],
  ['H010716', 'สบายดี เรสซิเดนซ์', 'สายใจ ดีงาม', 'pro', '08-20', 'b'],
  ['H010717', 'วังหิน อพาร์ตเมนต์', 'ชัยวัฒน์ หินแก้ว', 'premium', '09-08', 't'],
  ['H010718', 'พฤกษา เพลส', 'พฤกษา ไม้งาม', 'pro', '09-15', 'q'],
  ['H010719', 'บางเขน ดอร์ม', 'รัตนา บางเขน', 'pro', '10-02', 'q'],
  ['H010720', 'ริเวอร์ไซด์ คอนโด', 'วารี ริมน้ำ', 'premium', '10-14', 'b'],
  ['H010721', 'นครปฐม แมนชั่น', 'สมบูรณ์ พูนผล', 'pro', '10-29', 't'],
  ['H010722', 'อ่อนนุช สวีท', 'อ่อนนุช ละมุน', 'premium', '11-01', 'q'],
  ['H010723', 'ภูเก็ต ซันไรส์', 'อาทิตย์ รุ่งเรือง', 'pro', '11-06', 't'],
  ['H010724', 'สยามสุข เรสซิเดนซ์', 'สยาม สุขสม', 'premium', '11-09', 'q'],
];

export const LINKED_PAYMENTS = LINKED.map(([customerId, , , packageId, day, m]) => ({
  id: `PAY-${customerId}`, customerId, packageId, date: `2026-${day}`, amount: packageId === 'pro' ? 3600 : 4200,
  method: METHODS[m], description: 'สมัคร/ชำระรอบแรก', status: 'paid' as const, invoiceNo: `RC-2569-${day.replace('-', '')}`,
}));

CUSTOMERS.push(...LINKED.map(([id, orgName, ownerName, packageId, day], i): Customer => ({
  id, orgName, ownerName, email: `${id.toLowerCase()}@example.com`, phone: `081-234-${id.slice(-4)}`,
  packageId, status: 'active', buildingCount: (i % 3) + 1, userCount: (i % 4) + 2, joinedAt: `2026-${day}`,
  renewsAt: new Date(Date.parse(`2027-${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10),
})));
PAYMENTS.push(...LINKED_PAYMENTS);

export const ENTERPRISE_LEADS: EnterpriseLead[] = [
  { id: 'LEAD-1', registeredAt: '2026-11-11 14:20', name: 'คุณสมชาย', phone: '081-234-5678', status: 'new' },
  { id: 'LEAD-2', registeredAt: '2026-11-10 09:05', name: 'คุณวรรณนา', phone: '089-765-4321', status: 'new' },
  { id: 'LEAD-3', registeredAt: '2026-11-02 18:40', name: 'คุณออย', phone: '086-xxx-5678', status: 'contacted', contactedBy: 'แอดมินต้น', contactedAt: '2026-11-03', note: 'ออยเรสซิเดนซ์ 5 อาคาร ทำแพ็กเกจเฉพาะ หิ่งห้อยออยพลัส' },
  { id: 'LEAD-4', registeredAt: '2026-10-28 11:12', name: 'คุณกิตติ', phone: '082-xxx-4410', status: 'contacted', contactedBy: 'แอดมินมิ้น', contactedAt: '2026-10-29', note: 'ยังไม่พร้อม ขอติดต่อกลับต้นปี 2570' },
];
