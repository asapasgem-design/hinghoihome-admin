'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sx } from '@/lib/sx';

type Menu = '' | 'lang' | 'bell' | 'user';

const NOTES = [
  { icon: '✉', tone: ['var(--yellow-100)', 'var(--yellow-800)'], title: 'คำขอติดต่อใหม่ 2 รายการ', time: '11 พ.ย. 2569 14:20', href: '/customers?tab=leads' },
  { icon: '!', tone: ['var(--red-100)', 'var(--red-700)'], title: 'แพ็กเกจใกล้หมดอายุภายใน 7 วัน 3 ราย', time: 'วันนี้ 08:00', href: '/' },
  { icon: '⏱', tone: ['var(--orange-100)', 'var(--orange-800)'], title: 'ลูกค้า 21 รายอยู่ในช่วง Grace รอต่ออายุ', time: 'วันนี้ 08:00', href: '/not-included/customers-grace' },
];

const btnBase = 'font: inherit; height: 40px; box-sizing: border-box; border-radius: var(--card-radius); border: 1px solid var(--neutral-200); background: #FFFFFF; color: var(--neutral-700); cursor: pointer; display: flex; align-items: center; justify-content: center;';
const dropPos = 'position: fixed; top: 62px; right: 24px; z-index: 60;';
const card = 'background: #FFFFFF; color: var(--neutral-800); border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--popover-shadow);';
const overlay = 'position: fixed; inset: 0; z-index: 100; background: rgb(17 25 40 / 0.5); display: flex; align-items: center; justify-content: center; padding: 16px; overflow-y: auto';
const dialogBox = 'width: 400px; max-width: 100%; box-sizing: border-box; background: #FFFFFF; color: var(--neutral-800); border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 24px; box-shadow: var(--modal-shadow); display: flex; flex-direction: column; gap: 16px; position: relative';
const ghostBtn = 'font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 1px solid var(--neutral-200); border-radius: var(--radius-button); background: #FFFFFF; color: var(--neutral-800); cursor: pointer';
const inputBase = 'font: inherit; font-weight: 400; height: 44px; box-sizing: border-box; padding: 0 12px; border-radius: var(--radius-button); background: #FFFFFF; border: 1px solid ';
const labelStyle = 'display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 500; color: var(--neutral-700)';

const Avatar = ({ size = 34 }: { size?: number }) => (
  <span style={sx(`width: ${size}px; height: ${size}px; flex: none; border-radius: 50%; background: var(--hhh-yellow); color: var(--hhh-navy); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px`)}>ม</span>
);

export default function Topbar() {
  const router = useRouter();
  const [open, setOpen] = useState<Menu>('');
  const [lang, setLang] = useState<'th' | 'en'>('th');
  const [read, setRead] = useState(false);
  const [confirm, setConfirm] = useState(false);
  // เปลี่ยนรหัสผ่าน
  const [pw, setPw] = useState(false);
  const [pwDone, setPwDone] = useState(false);
  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [cf, setCf] = useState('');
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(''); setConfirm(false); setPw(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const toggle = (k: Menu) => setOpen((o) => (o === k ? '' : k));
  const unread = read ? 0 : 3;

  const r1 = nw.length >= 8;
  const r2 = /[A-Za-z฀-๿]/.test(nw) && /\d/.test(nw);
  const r3 = !!nw && nw !== cur;
  const mismatch = !!cf && cf !== nw;
  const canSave = !!cur && r1 && r2 && r3 && cf === nw;
  const rules: [boolean, string][] = [[r1, 'อย่างน้อย 8 ตัวอักษร'], [r2, 'มีทั้งตัวอักษรและตัวเลข'], [r3, 'ไม่ซ้ำกับรหัสผ่านปัจจุบัน']];
  const openPw = () => { setOpen(''); setPw(true); setPwDone(false); setCur(''); setNw(''); setCf(''); setShow(false); };
  const closePw = () => { setPw(false); setPwDone(false); setCur(''); setNw(''); setCf(''); };
  const logout = () => {
    setConfirm(false);
    // ต่อ API จริง: เรียก endpoint ออกจากระบบ / ล้าง session ตรงนี้ก่อนเปลี่ยนหน้า
    router.push('/login?loggedOut=1');
  };

  return (
    <>
      <div className="tb-bar" style={sx('display: flex; align-items: center; justify-content: flex-end; gap: 10px; height: 64px; box-sizing: border-box; padding: 0 32px; background: #FFFFFF; border-bottom: 1px solid var(--neutral-200)')}>
        {/* ภาษา */}
        <div style={{ position: 'relative' }}>
          <button type="button" className="tb-btn" aria-haspopup="menu" aria-expanded={open === 'lang'} aria-label="เปลี่ยนภาษา" onClick={() => toggle('lang')} style={sx(btnBase + ' gap: 6px; padding: 0 12px; font-size: 13px; font-weight: 600;')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" /></svg>
            <span>{lang === 'th' ? 'TH' : 'EN'}</span>
          </button>
          {open === 'lang' && (
            <div role="menu" aria-label="ภาษา" style={sx(dropPos + ' width: 180px; padding: 6px; ' + card)}>
              {([['th', 'ไทย (TH)'], ['en', 'English (EN)']] as const).map(([k, label]) => (
                <button key={k} type="button" role="menuitemradio" aria-checked={lang === k} className="tb-item" onClick={() => { setLang(k); setOpen(''); }}>
                  <span style={{ flex: '1 1 auto' }}>{label}</span>
                  <span style={{ color: 'var(--green-700)', fontWeight: 700, visibility: lang === k ? 'visible' : 'hidden' }}>✓</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* การแจ้งเตือน */}
        <div style={{ position: 'relative' }}>
          <button type="button" className="tb-btn" aria-haspopup="menu" aria-expanded={open === 'bell'} aria-label={unread ? `การแจ้งเตือน ยังไม่ได้อ่าน ${unread} รายการ` : 'การแจ้งเตือน'} onClick={() => toggle('bell')} style={sx(btnBase + ' position: relative; width: 40px;')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
            {unread > 0 && <span aria-hidden="true" style={sx('position: absolute; top: 3px; right: 3px; min-width: 18px; height: 18px; box-sizing: border-box; padding: 0 5px; border-radius: 999px; background: var(--red-500); color: #FFFFFF; font-size: 11px; font-weight: 700; line-height: 18px; text-align: center; box-shadow: 0 0 0 2px #FFFFFF')}>{unread}</span>}
          </button>
          {open === 'bell' && (
            <div role="menu" aria-label="การแจ้งเตือน" style={sx(dropPos + ' width: 340px; max-width: calc(100vw - 24px); overflow: hidden; ' + card)}>
              <div style={sx('display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--neutral-100)')}>
                <b style={sx('font-size: 15px; font-weight: 600')}>การแจ้งเตือน</b>
                <button type="button" onClick={() => setRead(true)} style={sx('font: inherit; font-size: 13px; font-weight: 600; color: var(--blue-700); background: transparent; border: 0; padding: 6px 4px; cursor: pointer')}>อ่านทั้งหมดแล้ว</button>
              </div>
              <div style={sx('display: flex; flex-direction: column; padding: 6px')}>
                {NOTES.map((n) => (
                  <Link key={n.title} href={n.href} role="menuitem" className="tb-item" onClick={() => setOpen('')} style={sx('align-items: flex-start; gap: 12px; padding: 10px')}>
                    <span aria-hidden="true" style={sx(`width: 32px; height: 32px; flex: none; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; background: ${n.tone[0]}; color: ${n.tone[1]}`)}>{n.icon}</span>
                    <span style={sx('flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px')}>
                      <span style={{ fontSize: 14, lineHeight: 1.4, fontWeight: read ? 400 : 600 }}>{n.title}</span>
                      <span style={sx('font-size: 12px; color: var(--neutral-500)')}>{n.time}</span>
                    </span>
                    {!read && <span aria-label="ยังไม่ได้อ่าน" style={sx('width: 8px; height: 8px; flex: none; margin-top: 6px; border-radius: 50%; background: var(--red-500)')} />}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* บัญชีผู้ใช้ (อวตาร์อย่างเดียว) */}
        <div style={{ position: 'relative' }}>
          <button type="button" className="tb-btn" aria-haspopup="menu" aria-expanded={open === 'user'} aria-label="บัญชีผู้ใช้ แอดมินมิ้น" onClick={() => toggle('user')} style={sx('font: inherit; height: 44px; box-sizing: border-box; padding: 0 4px; border: 0; border-radius: 999px; background: transparent; cursor: pointer; display: flex; align-items: center')}>
            <Avatar />
          </button>
          {open === 'user' && (
            <div role="menu" aria-label="บัญชีผู้ใช้" style={sx(dropPos + ' width: 260px; padding: 6px; ' + card)}>
              <div style={sx('display: flex; align-items: center; gap: 12px; padding: 10px 10px 12px; border-bottom: 1px solid var(--neutral-100); margin-bottom: 6px')}>
                <Avatar size={40} />
                <span style={sx('min-width: 0; display: flex; flex-direction: column')}>
                  <b style={sx('font-size: 14px; font-weight: 600')}>แอดมินมิ้น</b>
                  <span style={sx('font-size: 12px; color: var(--neutral-500); overflow: hidden; text-overflow: ellipsis')}>mint@hinghoihome.com</span>
                  <span style={sx('align-self: flex-start; margin-top: 4px; font-size: 12px; font-weight: 500; color: var(--yellow-800); background: var(--yellow-100); border-radius: 6px; padding: 2px 10px')}>ผู้ดูแลสูงสุด</span>
                </span>
              </div>
              <button type="button" role="menuitem" className="tb-item" onClick={openPw}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-600)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                เปลี่ยนรหัสผ่าน
              </button>
              <div style={sx('height: 1px; background: var(--neutral-100); margin: 6px 0')} />
              <button type="button" role="menuitem" className="tb-item" onClick={() => { setOpen(''); setConfirm(true); }} style={{ color: 'var(--red-700)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                ออกจากระบบ
              </button>
            </div>
          )}
        </div>
      </div>

      {/* คลิกข้างนอกเพื่อปิดเมนู */}
      {open && <button type="button" aria-label="ปิดเมนู" tabIndex={-1} onClick={() => setOpen('')} style={sx('position: fixed; inset: 0; z-index: 50; border: 0; padding: 0; background: transparent; cursor: default')} />}

      {/* เปลี่ยนรหัสผ่าน */}
      {pw && (
        <div style={sx(overlay)}>
          <div role="dialog" aria-modal="true" aria-labelledby="pw-title" style={sx(dialogBox.replace('width: 400px', 'width: 440px').replace('gap: 16px', 'gap: 18px'))}>
            <button type="button" aria-label="ปิด" onClick={closePw} style={sx('position: absolute; top: 10px; right: 10px; width: 44px; height: 44px; border: 0; border-radius: var(--card-radius); background: transparent; color: var(--neutral-500); cursor: pointer; display: flex; align-items: center; justify-content: center')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
            {!pwDone ? (
              <>
                <span aria-hidden="true" style={sx('width: 48px; height: 48px; border-radius: 12px; background: var(--yellow-100); color: var(--yellow-700); display: flex; align-items: center; justify-content: center')}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                </span>
                <div>
                  <h2 id="pw-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>เปลี่ยนรหัสผ่าน</h2>
                  <p style={sx('margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: var(--neutral-600)')}>สำหรับบัญชี mint@hinghoihome.com</p>
                </div>
                <label style={sx(labelStyle)}>รหัสผ่านปัจจุบัน
                  <input type={show ? 'text' : 'password'} autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} style={sx(inputBase + 'var(--neutral-300)')} />
                </label>
                <label style={sx(labelStyle)}>รหัสผ่านใหม่
                  <input type={show ? 'text' : 'password'} autoComplete="new-password" value={nw} onChange={(e) => setNw(e.target.value)} style={sx(inputBase + 'var(--neutral-300)')} />
                </label>
                <ul style={sx('list-style: none; margin: -8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px')}>
                  {rules.map(([ok, label]) => (
                    <li key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, color: ok ? 'var(--green-700)' : 'var(--neutral-500)' }}>
                      <span aria-hidden="true" style={{ width: 16, textAlign: 'center', fontWeight: 700 }}>{ok ? '✓' : '•'}</span>{label}
                    </li>
                  ))}
                </ul>
                <label style={sx(labelStyle)}>ยืนยันรหัสผ่านใหม่
                  <input type={show ? 'text' : 'password'} autoComplete="new-password" value={cf} onChange={(e) => setCf(e.target.value)} style={sx(inputBase + (mismatch ? 'var(--red-500)' : 'var(--neutral-300)'))} />
                </label>
                {mismatch && <p role="alert" style={sx('margin: -10px 0 0; font-size: 13px; color: var(--red-700)')}>รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน</p>}
                <label style={sx('display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--neutral-700); cursor: pointer')}>
                  <input type="checkbox" checked={show} onChange={() => setShow((v) => !v)} style={sx('width: 18px; height: 18px; margin: 0; accent-color: var(--hhh-navy)')} />แสดงรหัสผ่าน
                </label>
                <p style={sx('margin: 0; font-size: 13px; line-height: 1.5; color: var(--neutral-600); background: var(--neutral-50); border-radius: var(--card-radius); padding: 12px 16px')}>เมื่อเปลี่ยนแล้ว อุปกรณ์อื่นที่เข้าระบบด้วยบัญชีนี้จะถูกออกจากระบบ</p>
                <div style={sx('display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap')}>
                  <button type="button" onClick={closePw} style={sx(ghostBtn)}>ยกเลิก</button>
                  <button type="button" disabled={!canSave} onClick={() => canSave && setPwDone(true)} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: var(--radius-button); ' + (canSave ? 'background: var(--hhh-yellow); color: var(--hhh-navy); cursor: pointer;' : 'background: var(--neutral-200); color: var(--neutral-500); cursor: not-allowed;'))}>บันทึกรหัสผ่านใหม่</button>
                </div>
              </>
            ) : (
              <div role="status" style={sx('display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; padding: 8px 0 0')}>
                <span aria-hidden="true" style={sx('width: 56px; height: 56px; border-radius: 50%; background: var(--green-100); color: var(--green-800); display: flex; align-items: center; justify-content: center')}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                </span>
                <h2 id="pw-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>เปลี่ยนรหัสผ่านแล้ว</h2>
                <p style={sx('margin: 0; font-size: 14px; line-height: 1.5; color: var(--neutral-600)')}>ครั้งหน้าให้เข้าสู่ระบบด้วยรหัสผ่านใหม่ อุปกรณ์อื่นถูกออกจากระบบแล้ว</p>
                <button type="button" onClick={closePw} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; width: 100%; margin-top: 4px; border: 0; border-radius: var(--radius-button); background: var(--hhh-navy); color: #FFFFFF; cursor: pointer')}>เสร็จสิ้น</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ยืนยันออกจากระบบ */}
      {confirm && (
        <div style={sx(overlay)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="lo-title" aria-describedby="lo-desc" style={sx(dialogBox)}>
            <span aria-hidden="true" style={sx('width: 48px; height: 48px; border-radius: 12px; background: var(--yellow-100); color: var(--yellow-700); display: flex; align-items: center; justify-content: center')}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            </span>
            <div>
              <h2 id="lo-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>ออกจากระบบ?</h2>
              <p id="lo-desc" style={sx('margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: var(--neutral-600)')}>คุณจะต้องเข้าสู่ระบบใหม่ด้วยอีเมลและรหัสผ่าน เมื่อต้องการใช้งานหลังบ้านอีกครั้ง</p>
            </div>
            <div style={sx('display: flex; justify-content: flex-end; gap: 8px')}>
              <button type="button" autoFocus onClick={() => setConfirm(false)} style={sx(ghostBtn)}>ยกเลิก</button>
              <button type="button" onClick={logout} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: var(--radius-button); background: var(--hhh-navy); color: #FFFFFF; cursor: pointer')}>ออกจากระบบ</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
