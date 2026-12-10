import { Link } from 'react-router-dom';
import { sx } from '../lib/sx.js';

const ICONS = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  customers: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  packages: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  revenue: 'M3 3v18h18M7 15l4-4 3 3 6-6M15 8h5v5',
  audit: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  accounts: 'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5zM12 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7.5 16.5c.9-1.8 2.5-2.8 4.5-2.8s3.6 1 4.5 2.8',
};

// to: เส้นทางในโปรเจกต์นี้ — หน้าที่ไม่ได้รวมไว้จะไปที่ /not-included/...
const GROUPS = [
  { label: '', aria: 'เมนูหลัก', items: [
    { key: 'overview', label: 'ภาพรวม', to: '/' },
    { key: 'customers', label: 'บัญชีลูกค้า', to: '/not-included/customers', badge: '2', badgeTitle: 'คำขอติดต่อ Enterprise ใหม่ 2 รายการ' },
    { key: 'packages', label: 'จัดการแพ็คเกจ', to: '/not-included/packages' },
    { key: 'revenue', label: 'รายได้', to: '/not-included/revenue' },
    { key: 'audit', label: 'ประวัติการแก้ไข', to: '/audit' },
  ] },
  { label: 'ระบบ', aria: 'ระบบ', items: [
    { key: 'accounts', label: 'จัดการบัญชี Admin', to: '/not-included/accounts' },
  ] },
];

export default function Sidebar({ active = 'overview' }) {
  return (
    <aside style={sx("width: 100%; min-height: 100vh; height: 100%; box-sizing: border-box; background: #1E2235; color: #FFFFFF; font-family: 'Anuphan', system-ui, sans-serif; padding: 24px 16px 20px; display: flex; flex-direction: column; gap: 28px")}>
      <Link to="/" style={sx('display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 0 8px; text-decoration: none')}>
        <img src="./hinghoihome-logo.svg" width="147" height="36" alt="Hinghoihome" style={sx('display: block; width: 147px; height: 36px')} />
        <span style={sx('font-size: 11px; font-weight: 600; letter-spacing: 0.12em; color: #F6C945; border: 1px solid rgba(246, 201, 69, 0.5); border-radius: 999px; padding: 1px 10px')}>ADMIN</span>
      </Link>

      {GROUPS.map((g) => (
        <nav key={g.aria} aria-label={g.aria} style={sx('display: flex; flex-direction: column; gap: 4px')}>
          {g.label && <p style={sx('margin: 0 0 6px 12px; font-size: 12px; font-weight: 500; letter-spacing: 0.08em; color: #8B93A7')}>{g.label}</p>}
          {g.items.map((i) => {
            const on = i.key === active;
            return (
              <Link key={i.key} to={i.to} aria-current={on ? 'page' : undefined} className={on ? 'sb-item is-active' : 'sb-item'}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d={ICONS[i.key]} /></svg>
                <span style={{ flex: '1 1 auto' }}>{i.label}</span>
                {i.badge && <span title={i.badgeTitle} style={sx('min-width: 22px; height: 22px; box-sizing: border-box; padding: 0 7px; border-radius: 999px; background: #F59E0B; color: #1E2235; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center')}>{i.badge}</span>}
              </Link>
            );
          })}
        </nav>
      ))}

      <div style={sx('margin-top: auto; display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 10px; background: #262B40')}>
        <span style={sx('width: 36px; height: 36px; flex: none; border-radius: 50%; background: #F6C945; color: #1E2235; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px')}>ม</span>
        <span style={sx('flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column')}><b style={sx('font-size: 14px; font-weight: 600')}>แอดมินมิ้น</b><span style={sx('font-size: 12px; color: #A6ADBE')}>ผู้ดูแลสูงสุด</span></span>
        <button type="button" aria-label="ออกจากระบบ" className="sb-logout" style={sx('width: 40px; height: 40px; flex: none; border: 0; border-radius: 8px; background: transparent; color: #C7CCD8; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
        </button>
      </div>
    </aside>
  );
}
