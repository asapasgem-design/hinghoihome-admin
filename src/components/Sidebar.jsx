import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sx } from '../lib/sx.js';

const ICONS = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  customers: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  packages: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  revenue: 'M3 3v18h18M7 15l4-4 3 3 6-6M15 8h5v5',
  audit: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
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
];

function NavGroups({ active, onPick }) {
  return (
    <>
      {GROUPS.map((g) => (
        <nav key={g.aria} aria-label={g.aria} style={sx('display: flex; flex-direction: column; gap: 4px')}>
          {g.label && <p style={sx('margin: 0 0 6px 12px; font-size: 12px; font-weight: 500; letter-spacing: 0.08em; color: #8B93A7')}>{g.label}</p>}
          {g.items.map((i) => {
            const on = i.key === active;
            return (
              <Link key={i.key} to={i.to} onClick={onPick} aria-current={on ? 'page' : undefined} className={on ? 'sb-item is-active' : 'sb-item'}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d={ICONS[i.key]} /></svg>
                <span style={{ flex: '1 1 auto' }}>{i.label}</span>
                {i.badge && <span title={i.badgeTitle} style={sx('min-width: 22px; height: 22px; box-sizing: border-box; padding: 0 7px; border-radius: 999px; background: #F59E0B; color: #1E2235; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center')}>{i.badge}</span>}
              </Link>
            );
          })}
        </nav>
      ))}
    </>
  );
}

function UserCard({ onLogout }) {
  return (
    <div style={sx('margin-top: auto; display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 10px; background: #262B40')}>
        <span style={sx('width: 36px; height: 36px; flex: none; border-radius: 50%; background: #F6C945; color: #1E2235; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px')}>ม</span>
        <span style={sx('flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column')}><b style={sx('font-size: 14px; font-weight: 600')}>แอดมินมิ้น</b><span style={sx('font-size: 12px; color: #A6ADBE')}>ผู้ดูแลสูงสุด</span></span>
        <button type="button" aria-label="ออกจากระบบ" aria-haspopup="dialog" onClick={onLogout} className="sb-logout" style={sx('width: 40px; height: 40px; flex: none; border: 0; border-radius: 8px; background: transparent; color: #C7CCD8; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
        </button>
    </div>
  );
}

export default function Sidebar({ active = 'overview' }) {
  const [confirm, setConfirm] = useState(false);
  const [menu, setMenu] = useState(false); // เมนูมือถือ (☰)
  const navigate = useNavigate();
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!confirm) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setConfirm(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirm]);
  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu]);
  const logout = () => {
    setConfirm(false);
    // ต่อ API จริง: เรียก endpoint ออกจากระบบ / ล้าง token ตรงนี้ก่อนเปลี่ยนหน้า
    navigate('/login', { state: { loggedOut: true } });
  };

  return (
    <>
    <aside className="sb-desktop" style={sx("width: 100%; min-height: 100vh; height: 100%; box-sizing: border-box; background: #1E2235; color: #FFFFFF; font-family: 'Anuphan', system-ui, sans-serif; padding: 24px 16px 20px; display: flex; flex-direction: column; gap: 28px")}>
      <Link to="/" style={sx('display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 0 8px; text-decoration: none')}>
        <img src="./hinghoihome-logo.svg" width="147" height="36" alt="Hinghoihome" style={sx('display: block; width: 147px; height: 36px')} />
        <span style={sx('font-size: 11px; font-weight: 600; letter-spacing: 0.12em; color: #F6C945; border: 1px solid rgba(246, 201, 69, 0.5); border-radius: 999px; padding: 1px 10px')}>ADMIN</span>
      </Link>

      <NavGroups active={active} />

      <UserCard onLogout={() => setConfirm(true)} />

    </aside>

    {/* มือถือ / แท็บเล็ต (≤ 960px): แถบบน + ปุ่ม ☰ */}
    <div className="sb-mobile" style={sx("width: 100%; height: 60px; box-sizing: border-box; padding: 0 8px 0 4px; background: #1E2235; color: #FFFFFF; align-items: center; gap: 4px; position: sticky; top: 0; z-index: 50")}>
      <button type="button" aria-label="เปิดเมนู" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)} className="sb-icon-btn" style={sx('position: relative; width: 48px; height: 48px; flex: none; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        <span aria-hidden="true" style={sx('position: absolute; top: 9px; right: 9px; width: 9px; height: 9px; border-radius: 50%; background: #F59E0B; box-shadow: 0 0 0 2px #1E2235')} />
      </button>
      <Link to="/" style={sx('display: flex; align-items: center; gap: 8px; text-decoration: none; min-width: 0')}>
        <img src="./hinghoihome-logo.svg" width="122" height="30" alt="Hinghoihome" style={sx('display: block; width: 122px; height: 30px')} />
        <span style={sx('font-size: 10px; font-weight: 600; letter-spacing: 0.12em; color: #F6C945; border: 1px solid rgba(246, 201, 69, 0.5); border-radius: 999px; padding: 0 8px')}>ADMIN</span>
      </Link>
    </div>

    {menu && (
      <div style={sx('position: fixed; inset: 0; z-index: 90')}>
        <button type="button" aria-label="ปิดเมนู" onClick={() => setMenu(false)} style={sx('position: absolute; inset: 0; border: 0; padding: 0; background: rgba(17, 24, 39, 0.55); cursor: pointer')} />
        <div role="dialog" aria-modal="true" aria-label="เมนูหลัก" style={sx('position: relative; width: 300px; max-width: 86vw; height: 100%; box-sizing: border-box; background: #1E2235; color: #FFFFFF; padding: 12px 16px 20px; display: flex; flex-direction: column; gap: 20px; overflow-y: auto; box-shadow: 8px 0 32px rgba(0, 0, 0, 0.35)')}>
          <div style={sx('display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-left: 8px')}>
            <span style={sx('display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding-top: 8px')}>
              <img src="./hinghoihome-logo.svg" width="147" height="36" alt="Hinghoihome" style={sx('display: block; width: 147px; height: 36px')} />
              <span style={sx('font-size: 11px; font-weight: 600; letter-spacing: 0.12em; color: #F6C945; border: 1px solid rgba(246, 201, 69, 0.5); border-radius: 999px; padding: 1px 10px')}>ADMIN</span>
            </span>
            <button type="button" aria-label="ปิดเมนู" onClick={() => setMenu(false)} className="sb-icon-btn" style={sx('width: 44px; height: 44px; flex: none; align-self: flex-start; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <NavGroups active={active} onPick={() => setMenu(false)} />
          <UserCard onLogout={() => { setMenu(false); setConfirm(true); }} />
        </div>
      </div>
    )}

      {confirm && (
        <div onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirm(false); }} style={sx('position: fixed; inset: 0; z-index: 100; background: rgba(17, 24, 39, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px')}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="lo-title" aria-describedby="lo-desc" style={sx('width: 400px; max-width: 100%; box-sizing: border-box; background: #FFFFFF; color: #1F2937; border-radius: 16px; padding: 24px; box-shadow: 0 20px 48px rgba(0, 0, 0, 0.3); display: flex; flex-direction: column; gap: 16px')}>
            <span aria-hidden="true" style={sx('width: 48px; height: 48px; border-radius: 12px; background: #FEF3C7; color: #B45309; display: flex; align-items: center; justify-content: center')}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            </span>
            <div>
              <h2 id="lo-title" style={sx('margin: 0; font-size: 20px; font-weight: 600')}>ออกจากระบบ?</h2>
              <p id="lo-desc" style={sx('margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: #4B5563')}>คุณจะต้องเข้าสู่ระบบใหม่ด้วยอีเมลและรหัสผ่าน เมื่อต้องการใช้งานหลังบ้านอีกครั้ง</p>
            </div>
            <div style={sx('display: flex; justify-content: flex-end; gap: 8px')}>
              <button ref={cancelRef} type="button" onClick={() => setConfirm(false)} style={sx('font: inherit; font-size: 14px; font-weight: 500; min-height: 44px; padding: 0 18px; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; color: #1F2937; cursor: pointer')}>ยกเลิก</button>
              <button type="button" onClick={logout} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: #1E2235; color: #FFFFFF; cursor: pointer')}>ออกจากระบบ</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
