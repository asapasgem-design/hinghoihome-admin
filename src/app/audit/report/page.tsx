'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { sx } from '@/lib/sx';
import { TM, rangeOf, fromParam, type YMD } from '@/lib/thaiDate';
import { AUDIT_ROWS, TYPE_TEXT, filterRows, splitRow, type AuditType } from '@/data/audit';

// ตัวกรองเริ่มต้น (ใช้เมื่อเปิดหน้านี้ตรง ๆ โดยไม่ได้กดมาจากหน้าประวัติการแก้ไข)
const DEF_START: YMD = [2026, 10, 1];
const DEF_END: YMD = [2026, 10, 12];
const TYPES: AuditType[] = ['all', 'create', 'update', 'delete'];

function nowThai() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return d.getDate() + ' ' + TM[d.getMonth()] + ' ' + (d.getFullYear() + 543) + ' ' + hh + ':' + mm + ' น.';
}

function Report() {
  const sp = useSearchParams();
  const has = sp.has('start');
  const start = has ? fromParam(sp.get('start')) : DEF_START;
  const end = has ? fromParam(sp.get('end')) : DEF_END;
  const t = sp.get('type') as AuditType | null;
  const type: AuditType = t && TYPES.includes(t) ? t : 'all';
  const actor = sp.get('actor') || 'all';
  const q = sp.get('q') || '';
  const rows = filterRows(AUDIT_ROWS, { type, actor, q, start, end }).map(splitRow);

  // เวลาที่พิมพ์ คำนวณบนเบราว์เซอร์ (กัน hydration mismatch)
  const [printedAt, setPrintedAt] = useState('');
  useEffect(() => { setPrintedAt(nowThai()); }, []);

  const chip = sx('background: var(--neutral-50); border-radius: var(--radius-control); padding: 10px 12px');
  const chipLabel = sx('display: block; color: var(--neutral-500)');
  const chipValue = sx('font-size: 13px; font-weight: 600');
  const th = (w: string, extra = '') => sx('padding: 8px 10px; font-weight: 500; width: ' + w + ';' + extra);

  return (
    <div className="pv-wrap" style={sx('min-height: 100vh; background: var(--neutral-600); display: flex; flex-direction: column')}>
      <div className="no-print" style={sx('position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 24px; height: 64px; background: var(--hhh-navy); color: #FFFFFF')}>
        <Link href="/audit" style={sx('display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 500')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          กลับไปประวัติการแก้ไข
        </Link>
        <b style={sx('font-size: 15px; font-weight: 600')}>ตัวอย่างก่อนพิมพ์ <span style={sx('font-weight: 400; color: var(--neutral-300)')}>· A4 แนวนอน · 1 หน้า</span></b>
        <span style={sx('display: flex; gap: 8px')}>
          <button type="button" className="pv-btn" onClick={() => window.print()} style={sx('font: inherit; font-size: 14px; font-weight: 500; height: 40px; padding: 0 14px; border: 1px solid #5A6178; border-radius: var(--radius-button); background: transparent; color: #FFFFFF; cursor: pointer')}>บันทึกเป็น PDF</button>
          <button type="button" className="pv-btn" onClick={() => window.print()} style={sx('font: inherit; font-size: 14px; font-weight: 600; height: 40px; padding: 0 16px; border: 0; border-radius: var(--radius-button); background: var(--hhh-yellow); color: var(--hhh-navy); cursor: pointer; display: inline-flex; align-items: center; gap: 8px')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
            พิมพ์
          </button>
        </span>
      </div>

      <div className="pv-pad" style={sx('padding: 32px 24px 40px; display: flex; justify-content: center; overflow-x: auto')}>
        <div className="pv-page" style={sx('width: 1123px; min-height: 794px; flex: none; box-sizing: border-box; background: #FFFFFF; padding: 40px 48px 32px; display: flex; flex-direction: column; gap: 20px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35)')}>
          <header style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 16px; border-bottom: 2px solid var(--hhh-navy)')}>
            <div>
              <h1 style={sx('margin: 0; font-size: 20px; font-weight: 700')}>รายงานประวัติการแก้ไข</h1>
              <p style={sx('margin: 2px 0 0; font-size: 12px; color: var(--neutral-600)')}>ระบบหลังบ้าน Admin HHH · การแก้แพ็กเกจ และแพ็กเกจของลูกค้า</p>
            </div>
            <dl style={sx('margin: 0; display: grid; grid-template-columns: auto auto; column-gap: 12px; row-gap: 2px; font-size: 12px; text-align: right')}>
              <dt style={sx('color: var(--neutral-500)')}>พิมพ์เมื่อ</dt><dd style={sx('margin: 0; font-weight: 500')}>{printedAt}</dd>
              <dt style={sx('color: var(--neutral-500)')}>ผู้พิมพ์</dt><dd style={sx('margin: 0; font-weight: 500')}>ตรี</dd>
            </dl>
          </header>

          <section aria-label="ตัวกรองของรายงาน" style={sx('display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; font-size: 12px')}>
            <div style={chip}><span style={chipLabel}>ช่วงวันที่</span><b style={chipValue}>{rangeOf(start, end)}</b></div>
            <div style={chip}><span style={chipLabel}>การกระทำ</span><b style={chipValue}>{TYPE_TEXT[type]}</b></div>
            <div style={chip}><span style={chipLabel}>ผู้กระทำ</span><b style={chipValue}>{actor === 'all' ? 'ทั้งหมด' : actor}</b></div>
            <div style={chip}><span style={chipLabel}>จำนวนรายการ</span><b style={chipValue}>{rows.length} รายการ</b></div>
          </section>

          <table style={sx('width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 12px; line-height: 1.5')}>
            <thead>
              <tr style={sx('text-align: left; background: var(--hhh-navy); color: #FFFFFF')}>
                <th scope="col" style={th('4%', ' text-align: center')}>#</th>
                <th scope="col" style={th('12%')}>วันที่ / เวลา</th>
                <th scope="col" style={th('9%')}>ผู้กระทำ</th>
                <th scope="col" style={th('13%')}>การกระทำ</th>
                <th scope="col" style={th('10%')}>Account ID</th>
                <th scope="col" style={th('9%')}>Account</th>
                <th scope="col" style={th('24%')}>ก่อน → หลัง</th>
                <th scope="col" style={th('19%')}>เหตุผล</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.t + r.act} style={sx('vertical-align: top; border-bottom: 1px solid var(--neutral-200);' + (i % 2 ? ' background: var(--neutral-50);' : ''))}>
                  <td style={sx('padding: 10px; text-align: center; color: var(--neutral-500)')}>{i + 1}</td>
                  <td style={sx('padding: 10px; white-space: nowrap')}>{r.date}<br /><span style={sx('color: var(--neutral-500)')}>{r.time} น.</span></td>
                  <td style={sx('padding: 10px')}>{r.by}</td>
                  <td style={sx('padding: 10px; font-weight: 600')}>{r.act}</td>
                  <td style={sx('padding: 10px; font-variant-numeric: tabular-nums')}>{r.accText}</td>
                  <td style={sx('padding: 10px')}>{r.target}</td>
                  <td style={sx('padding: 10px; overflow-wrap: anywhere')}><span style={sx('color: var(--neutral-500)')}>ก่อน: {r.before}</span><br /><span style={sx('font-weight: 500')}>หลัง: {r.after}</span></td>
                  <td style={sx('padding: 10px; color: var(--neutral-700); overflow-wrap: anywhere')}>{r.why}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} style={sx('padding: 20px; text-align: center; color: var(--neutral-500)')}>ไม่มีรายการตามตัวกรองที่เลือก</td></tr>
              )}
            </tbody>
          </table>

          <div style={{ flex: '1 1 auto' }} />

          <footer style={sx('display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding-top: 12px; border-top: 1px solid var(--neutral-200); font-size: 11px; color: var(--neutral-500)')}>
            <span>รายงานนี้สร้างจากระบบอัตโนมัติ · บันทึกประวัติแก้ไขหรือลบไม่ได้</span>
            <span>หน้า 1 / 1</span>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default function AuditReportPage() {
  return (
    <Suspense fallback={null}>
      <Report />
    </Suspense>
  );
}
