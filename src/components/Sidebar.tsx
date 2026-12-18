'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { sx } from '@/lib/sx';

export type NavKey = 'overview' | 'customers' | 'packages' | 'revenue' | 'audit';

const ICONS: Record<NavKey, string> = {
  overview: 'M4.5 3h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 3 10.5v-6A1.5 1.5 0 0 1 4.5 3zM15.5 3h4A1.5 1.5 0 0 1 21 4.5v2A1.5 1.5 0 0 1 19.5 8h-4A1.5 1.5 0 0 1 14 6.5v-2A1.5 1.5 0 0 1 15.5 3zM15.5 12h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-6a1.5 1.5 0 0 1 1.5-1.5zM4.5 16h4a1.5 1.5 0 0 1 1.5 1.5v2A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-2A1.5 1.5 0 0 1 4.5 16z',
  customers: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  packages: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  revenue: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
  audit: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
};

// href: หน้าที่ไม่ได้รวมในโปรเจกต์นี้จะไปที่ /not-included/...
const ITEMS: { key: NavKey; label: string; href: string; badge?: string; badgeTitle?: string }[] = [
  { key: 'overview', label: 'ภาพรวม', href: '/' },
  { key: 'customers', label: 'บัญชีลูกค้า', href: '/customers' },
  { key: 'packages', label: 'จัดการแพ็กเกจ', href: '/not-included/packages' },
  { key: 'revenue', label: 'รายได้', href: '/not-included/revenue' },
  { key: 'audit', label: 'ประวัติการแก้ไข', href: '/audit' },
];

function Logo({ small = false }: { small?: boolean }) {
  return (
    <>
      <img src="/hinghoihome-logo.svg" width={small ? 122 : 147} height={small ? 30 : 36} alt="Hinghoihome" style={{ display: 'block', width: small ? 122 : 147, height: small ? 30 : 36 }} />
      <span style={sx(`font-size: ${small ? 10 : 11}px; font-weight: 600; letter-spacing: 0.12em; color: var(--hhh-yellow); border: 1px solid color-mix(in srgb, var(--hhh-yellow) 50%, transparent); border-radius: 999px; padding: ${small ? '0 8px' : '1px 10px'}`)}>ADMIN</span>
    </>
  );
}

function Nav({ active, onPick }: { active: NavKey; onPick?: () => void }) {
  return (
    <nav aria-label="เมนูหลัก" style={sx('display: flex; flex-direction: column; gap: 4px')}>
      {ITEMS.map((i) => {
        const on = i.key === active;
        return (
          <Link key={i.key} href={i.href} onClick={onPick} aria-current={on ? 'page' : undefined} className={on ? 'sb-item is-active' : 'sb-item'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d={ICONS[i.key]} /></svg>
            <span style={{ flex: '1 1 auto' }}>{i.label}</span>
            {i.badge && <span title={i.badgeTitle} style={sx('min-width: 22px; height: 22px; box-sizing: border-box; padding: 0 7px; border-radius: 999px; background: #F59E0B; color: var(--hhh-navy); font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center')}>{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Sidebar({ active = 'overview' }: { active?: NavKey }) {
  const [menu, setMenu] = useState(false); // เมนูมือถือ (☰)

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu]);

  return (
    <>
      <aside className="sb-desktop" style={sx('width: 100%; min-height: 100vh; height: 100%; box-sizing: border-box; background: var(--hhh-navy); color: #FFFFFF; padding: 24px 16px 20px; display: flex; flex-direction: column; gap: 28px')}>
        <Link href="/" style={sx('display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 0 8px; text-decoration: none')}><Logo /></Link>
        <Nav active={active} />
      </aside>

      {/* มือถือ / แท็บเล็ต (≤ 960px): แถบบน + ปุ่ม ☰ — ปุ่มภาษา/แจ้งเตือน/บัญชีจะมาวางทับฝั่งขวาของแถบนี้ */}
      <div className="sb-mobile" style={sx('width: 100%; height: 60px; box-sizing: border-box; padding: 0 8px 0 4px; background: var(--hhh-navy); color: #FFFFFF; align-items: center; gap: 4px')}>
        <button type="button" aria-label="เปิดเมนู" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)} className="sb-icon-btn" style={sx('position: relative; width: 48px; height: 48px; flex: none; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          <span aria-hidden="true" style={sx('position: absolute; top: 9px; right: 9px; width: 9px; height: 9px; border-radius: 50%; background: #F59E0B; box-shadow: 0 0 0 2px var(--hhh-navy)')} />
        </button>
        <Link href="/" style={sx('display: flex; align-items: center; gap: 8px; text-decoration: none; min-width: 0')}><Logo small /></Link>
      </div>

      {menu && (
        <div style={sx('position: fixed; inset: 0; z-index: 90')}>
          <button type="button" aria-label="ปิดเมนู" onClick={() => setMenu(false)} style={sx('position: absolute; inset: 0; border: 0; padding: 0; background: rgba(17, 24, 39, 0.55); cursor: pointer')} />
          <div role="dialog" aria-modal="true" aria-label="เมนูหลัก" style={sx('position: relative; width: 300px; max-width: 86vw; height: 100%; box-sizing: border-box; background: var(--hhh-navy); color: #FFFFFF; padding: 12px 16px 20px; display: flex; flex-direction: column; gap: 20px; overflow-y: auto; box-shadow: 8px 0 32px rgba(0, 0, 0, 0.35)')}>
            <div style={sx('display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-left: 8px')}>
              <span style={sx('display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding-top: 8px')}><Logo /></span>
              <button type="button" aria-label="ปิดเมนู" onClick={() => setMenu(false)} className="sb-icon-btn" style={sx('width: 44px; height: 44px; flex: none; align-self: flex-start; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer; display: flex; align-items: center; justify-content: center')}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <Nav active={active} onPick={() => setMenu(false)} />
          </div>
        </div>
      )}
    </>
  );
}
