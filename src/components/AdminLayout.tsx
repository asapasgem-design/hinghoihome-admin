import type { ReactNode } from 'react';
import Sidebar, { type NavKey } from './Sidebar';
import Topbar from './Topbar';
import { sx } from '@/lib/sx';

/** โครงหน้า Admin: Side bar ซ้าย + แถบบนขวา + เนื้อหา
 *  pad = padding ของคอลัมน์เนื้อหา [บน, ข้าง] ใช้ดึงแถบบนให้ชิดขอบ */
export default function AdminLayout({ active, pad = [28, 32], gap = 20, children }: { active: NavKey; pad?: [number, number]; gap?: number; children: ReactNode }) {
  const [v, h] = pad;
  return (
    <div className="r-shell" style={sx('min-height: 100vh; display: flex; flex-wrap: wrap; background: #F4F5F7')}>
      <div className="r-side no-print" style={sx('flex: 0 0 260px; max-width: 100%; background: var(--hhh-navy); display: flex')}>
        <Sidebar active={active} />
      </div>
      <div className="r-main" style={sx(`flex: 999 1 560px; min-width: 0; padding: ${v}px ${h}px 48px; box-sizing: border-box; display: flex; flex-direction: column; gap: ${gap}px`)}>
        <div className="r-topbar no-print" style={sx(`margin: -${v}px -${h}px 0; position: sticky; top: 0; z-index: 40`)}>
          <Topbar />
        </div>
        {children}
      </div>
    </div>
  );
}
