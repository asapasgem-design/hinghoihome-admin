'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import AdminLayout from '@/components/AdminLayout';
import type { NavKey } from '@/components/Sidebar';

/** โครงหน้าเดียวกับทั้งระบบ (Sidebar + Topbar หลัก) สำหรับหน้าใต้ /admin */
export default function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '';
  const active: NavKey = path.startsWith('/admin/revenue') ? 'revenue' : 'packages';
  return (
    <AdminLayout active={active} pad={[32, 36]} gap={20}>
      <main className="flex min-w-0 flex-col gap-5">{children}</main>
    </AdminLayout>
  );
}
