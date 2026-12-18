'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { sx } from '@/lib/sx';

const inputStyle = sx('font: inherit; font-size: 14px; font-weight: 400; color: var(--neutral-800); height: 44px; box-sizing: border-box; padding: 0 16px; border: 1px solid var(--neutral-300); border-radius: var(--radius-button); background: #FFFFFF');
const labelStyle = sx('display: flex; flex-direction: column; gap: 8px; font-size: 14px; font-weight: 500; line-height: 1.5; color: var(--neutral-900)');

// B0 เข้าสู่ระบบ — หน้าที่มาถึงหลังกด "ออกจากระบบ"
// ต้นแบบ: กด "เข้าสู่ระบบ" แล้วไปหน้าภาพรวมทันที ยังไม่ได้ตรวจรหัสผ่านจริง
function Login() {
  const router = useRouter();
  const sp = useSearchParams();
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (sp.get('loggedOut') !== '1') return undefined;
    setToast(true);
    const t = setTimeout(() => setToast(false), 6000);
    return () => clearTimeout(t);
  }, [sp]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // ต่อ API จริง: ตรวจอีเมล/รหัสผ่าน แล้วตั้ง session ตรงนี้
    router.push('/');
  };

  return (
    <div style={sx('min-height: 100vh; box-sizing: border-box; background: var(--hhh-navy); display: flex; align-items: center; justify-content: center; padding: 32px 16px')}>
      <div style={sx('width: 420px; max-width: 100%; display: flex; flex-direction: column; align-items: center; gap: 24px')}>
        <div style={sx('display: flex; flex-direction: column; align-items: center; gap: 8px')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hinghoihome-logo.svg" width={147} height={36} alt="Hinghoihome" style={sx('display: block; width: 147px; height: 36px')} />
          <span style={sx('font-size: 11px; font-weight: 600; letter-spacing: 0.12em; color: var(--hhh-yellow); border: 1px solid color-mix(in srgb, var(--hhh-yellow) 50%, transparent); border-radius: 999px; padding: 1px 10px')}>ADMIN</span>
        </div>

        {toast && (
          <div role="status" style={sx('width: 100%; box-sizing: border-box; display: flex; align-items: center; gap: 10px; background: var(--green-50); color: var(--green-800); border: 1px solid var(--green-200); border-radius: var(--card-radius); padding: 16px; font-size: 14px')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M20 6L9 17l-5-5" /></svg>
            <span>ออกจากระบบเรียบร้อยแล้ว</span>
          </div>
        )}

        <form onSubmit={submit} style={sx('width: 100%; box-sizing: border-box; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 32px; display: flex; flex-direction: column; gap: 16px; box-shadow: var(--modal-shadow)')}>
          <div>
            <h1 style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>เข้าสู่ระบบจัดการ</h1>
            <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-600)')}>สำหรับผู้ดูแลระบบ Hinghoihome</p>
          </div>
          <label style={labelStyle}>อีเมล
            <input type="email" autoComplete="username" defaultValue="mint@hinghoihome.com" style={inputStyle} />
          </label>
          <label style={labelStyle}>รหัสผ่าน
            <input type="password" autoComplete="current-password" placeholder="กรอกรหัสผ่าน" style={inputStyle} />
          </label>
          <div style={sx('display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 14px')}>
            <label style={sx('display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--neutral-900); cursor: pointer')}>
              <input type="checkbox" style={sx('width: 16px; height: 16px; margin: 0; accent-color: var(--hhh-navy)')} />จดจำการเข้าสู่ระบบ
            </label>
            <a href="#" onClick={(e) => e.preventDefault()} style={sx('font-weight: 600')}>ลืมรหัสผ่าน?</a>
          </div>
          <button type="submit" className="lg-btn" style={sx('font: inherit; font-size: 14px; font-weight: 600; line-height: 1.5; height: 44px; border: 0; border-radius: var(--radius-button); background: var(--hhh-yellow); color: var(--neutral-800); cursor: pointer')}>เข้าสู่ระบบ</button>
        </form>
        <p style={sx('margin: 0; font-size: 12px; color: var(--neutral-400); text-align: center')}>ติดปัญหาการเข้าสู่ระบบ ติดต่อผู้ดูแลสูงสุดของทีม</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}
