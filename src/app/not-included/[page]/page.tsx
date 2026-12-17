import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import type { NavKey } from '@/components/Sidebar';
import { sx } from '@/lib/sx';
import '@/app/admin/admin.css';
import { PackagesView } from '@/app/admin/packages/PackagesView';
import { RevenueView } from '@/app/admin/revenue/RevenueView';

const NAMES: Record<string, [string, NavKey]> = {
  customers: ['บัญชีลูกค้า', 'customers'],
  'customers-active': ['บัญชีลูกค้า: กรอง Active', 'customers'],
  'customers-grace': ['บัญชีลูกค้า: กรอง Grace', 'customers'],
  customer: ['รายละเอียดลูกค้า', 'customers'],
  leads: ['คำขอติดต่อ Enterprise', 'customers'],
  packages: ['จัดการแพ็กเกจ', 'packages'],
  revenue: ['รายได้', 'revenue'],
};

export function generateStaticParams() {
  return Object.keys(NAMES).map((page) => ({ page }));
}

export default async function NotIncludedPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const [title, active] = NAMES[page] ?? ['หน้านี้', 'overview'];
  // หน้าแพ็กเกจและสิทธิ์: แสดงในโครงหน้า (Sidebar + Topbar) เดียวกับทั้งระบบ
  if (page === 'packages') {
    return (
      <AdminLayout active="packages" pad={[32, 36]} gap={16}>
        <PackagesView />
      </AdminLayout>
    );
  }
  // หน้ารายได้: แสดงในโครงหน้าเดียวกับทั้งระบบ
  if (page === 'revenue') {
    return (
      <AdminLayout active="revenue" pad={[32, 36]} gap={16}>
        <RevenueView />
      </AdminLayout>
    );
  }
  return (
    <AdminLayout active={active} pad={[32, 36]} gap={16}>
      <h1 style={sx('margin: 0; font-size: 28px; font-weight: 600')}>{title}</h1>
      <div role="status" style={sx('background: #FFFFFF; border: 1px dashed #D1D5DB; border-radius: 12px; padding: 24px; font-size: 15px; color: #374151; max-width: 640px')}>
        หน้านี้ไม่ได้รวมอยู่ในโปรเจกต์นี้ โปรเจกต์นี้มีเฉพาะหน้า <b>ภาพรวม</b> และ <b>ประวัติการแก้ไข</b>
        <div style={sx('display: flex; gap: 16px; margin-top: 16px; font-weight: 600')}>
          <Link href="/">← ภาพรวม</Link>
          <Link href="/audit">ประวัติการแก้ไข →</Link>
        </div>
      </div>
    </AdminLayout>
  );
}
