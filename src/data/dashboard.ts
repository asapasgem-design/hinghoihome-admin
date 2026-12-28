// ข้อมูลตัวอย่างของหน้าภาพรวม (แทนที่ด้วยข้อมูลจาก API จริงได้)
import { CUSTOMERS } from './customers';

// 1. ลูกค้า
export const TRIAL = 312;
export const BASIC = 311;
// นับจากรายชื่อลูกค้าจริงในหน้าบัญชีลูกค้า ตัวเลขจึงตรงกับตอนกดการ์ดแล้วกรอง Grace
export const GRACE = CUSTOMERS.filter((c) => c.status === 'grace').length;
export const LOCATIONS = 1532; // จำนวนสถานที่ (หอพัก/อาคาร) ของลูกค้าทั้งหมดรวมกัน
export const PACKAGES = [
  { name: 'หิ่งห้อยโปร', count: 604, c: '#F2CF4E' },
  { name: 'หิ่งห้อยพรีเมี่ยม', count: 20, c: 'var(--hhh-navy)' },
  { name: 'แพ็กเกจเฉพาะลูกค้า', count: 1, c: '#B45309' },
];

// 2. รายได้รายเดือน ปี 2569 — จำนวนรายการ [โปร, พรีเมี่ยม] ต่อเดือน
export const PRICE_PRO = 3600;
export const PRICE_PREM = 4200;
export const MONTH_COUNTS: [number, number][] = [[8, 2], [10, 2], [12, 3], [14, 3], [16, 4], [18, 4], [22, 6], [25, 7], [30, 9], [34, 11], [38, 14]];

// 3. คำขอติดต่อ (ฟอร์ม “ติดต่อฝ่ายขาย”)
export interface Lead { id: number; name: string; phone: string; date: string; st: 'new' | 'done' }
export const LEADS: Lead[] = [
  { id: 1, name: 'คุณสมชาย · เครือข่ายหอพัก 6 อาคาร', phone: '081-234-5678', date: '11 พ.ย. 2569 14:20', st: 'new' },
  { id: 2, name: 'คุณวรรณา · คอนโดเชียงใหม่', phone: '089-765-4321', date: '10 พ.ย. 2569 09:05', st: 'new' },
  { id: 3, name: 'คุณออย · ออยเรสซิเดนซ์', phone: '086-xxx-5678', date: '2 พ.ย. 2569 18:40', st: 'done' },
  { id: 4, name: 'คุณกิตติ', phone: '082-xxx-4410', date: '28 ต.ค. 2569 11:12', st: 'done' },
];

// 4. แพ็กเกจใกล้หมดอายุ (วันนี้ 12 พ.ย. 2569) — t: 'trial' | 'paid', d: วันที่เหลือ
export interface Expiring { id: string; name: string; phone: string; pkg: string; t: 'trial' | 'paid'; exp: string; d: number }
export const EXPIRING: Expiring[] = [
  { id: 'H010624', name: 'เอกชัย อารีย์', phone: '081-234-1102', pkg: 'หิ่งห้อยโปร', t: 'trial', exp: '17 พ.ย. 2569', d: 5 },
  { id: 'H010631', name: 'บุษบา บุญมี', phone: '089-555-2210', pkg: 'หิ่งห้อยโปร', t: 'trial', exp: '18 พ.ย. 2569', d: 6 },
  { id: 'H010647', name: 'จิราพร จิตรา', phone: '086-771-3304', pkg: 'หิ่งห้อยพรีเมี่ยม', t: 'paid', exp: '19 พ.ย. 2569', d: 7 },
  { id: 'H010612', name: 'ไอลดา รุ่งเรือง', phone: '092-418-6650', pkg: 'หิ่งห้อยโปร', t: 'trial', exp: '15 พ.ย. 2569', d: 3 },
  { id: 'H010618', name: 'เฮม คำแก้ว', phone: '083-902-1178', pkg: 'หิ่งห้อยโปร', t: 'paid', exp: '16 พ.ย. 2569', d: 4 },
];
