'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import { sx } from '@/lib/sx';
import {
  TRIAL, BASIC, GRACE, PACKAGES, PRICE_PRO, PRICE_PREM, MONTH_COUNTS, LEADS, EXPIRING,
} from '@/data/dashboard';

const TMF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน'];
const TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.'];

const n = (v: number) => v.toLocaleString('en-US');
const dot = (c: string) => 'width: 10px; height: 10px; border-radius: 3px; flex: none; margin-top: 4px; background: ' + c + ';';
const dotFlat = (c: string) => dot(c).replace('margin-top: 4px; ', '');
const seg = (on: boolean) => 'font: inherit; font-size: 13px; min-height: 36px; padding: 0 14px; border-radius: 10px; border: 0; cursor: pointer; ' + (on ? 'background: #FFFFFF; color: var(--neutral-800); font-weight: 600; box-shadow: var(--shadow-sm);' : 'background: transparent; color: var(--neutral-600);');
const pct = (v: number, t: number) => { const p = v / t * 100; return (p > 0 && p < 1 ? '<1' : Math.round(p)) + '%'; };

const PhoneIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-500)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>
);

export default function DashboardPage() {
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [last, setLast] = useState<number | null>(null);
  const [sel, setSel] = useState(10);
  const [mode, setMode] = useState<'total' | 'split'>('total');
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  // ---------- 1. ลูกค้า ----------
  const paid = PACKAGES.reduce((a, k) => a + k.count, 0);
  const total = TRIAL + paid + BASIC;
  const split = ([
    ['ทดลองใช้', TRIAL, 'var(--blue-500)', 'หิ่งห้อยโปร ฟรี 3 เดือน'],
    ['จ่ายเงินแล้ว', paid, 'var(--green-500)', ''],
    ['เบสิค (ฟรี)', BASIC, 'var(--neutral-400)', ''],
  ] as const).map(([label, v, c, sub]) => ({
    label, sub, count: n(v) + ' บัญชี', pct: pct(v, total), dot: dot(c),
    bar: 'display: block; height: 100%; border-radius: 999px; background: ' + c + '; width: ' + Math.max(1.5, v / total * 100).toFixed(1) + '%;',
  }));
  const pkgs = PACKAGES.map((k) => ({
    name: k.name, count: n(k.count) + ' บัญชี', pct: pct(k.count, paid), dot: dotFlat(k.c),
    bar: 'display: block; height: 100%; border-radius: 999px; background: ' + k.c + '; width: ' + Math.max(1.5, k.count / paid * 100).toFixed(1) + '%;',
  }));

  // ---------- 2. รายได้ ----------
  const months = MONTH_COUNTS.map(([pro, prem], i) => ({ i, pro, prem, rPro: pro * PRICE_PRO, rPrem: prem * PRICE_PREM, total: pro * PRICE_PRO + prem * PRICE_PREM }));
  const MAX = 200000, H = 210;
  const isSplit = mode === 'split';
  const ticks = [0, 50000, 100000, 150000, 200000].map((v) => ({
    label: v ? v / 1000 + 'k' : '0',
    line: 'position: absolute; left: 40px; right: 0; bottom: ' + Math.round(v / MAX * H) + 'px; border-top: 1px dashed var(--neutral-200);',
  }));
  const bars = months.map((m) => {
    const on = m.i === sel;
    const hT = Math.round(m.total / MAX * H), hPro = Math.round(m.rPro / MAX * H), hPrem = hT - hPro;
    const base = 'display: block; width: 72%; max-width: 44px;';
    return {
      i: m.i, m: TM[m.i], month: TMF[m.i] + ' 2569', short: (m.total / 1000).toFixed(1) + 'k', full: n(m.total), on,
      top: isSplit ? base + ' height: ' + hPrem + 'px; background: var(--hhh-navy); border-radius: 6px 6px 0 0; opacity: ' + (on ? '1' : '0.75') + ';' : 'display: none;',
      bottom: isSplit
        ? base + ' height: ' + hPro + 'px; background: ' + (on ? '#D9A92B' : '#F2CF4E') + ';'
        : base + ' height: ' + hT + 'px; border-radius: 6px 6px 0 0; background: ' + (on ? '#A88330' : '#F2CF4E') + ';',
      lab: 'flex: 1 1 0; min-width: 0; text-align: center; font-size: 12px; padding: 4px 0; border-radius: 6px; cursor: pointer; ' + (on ? 'background: var(--yellow-100); font-weight: 600; color: var(--neutral-800);' : 'color: var(--neutral-600);'),
    };
  });
  const cur = months[sel], prev = months[sel - 1];
  const ch = prev ? (cur.total - prev.total) / prev.total * 100 : null;
  const chgText = ch === null || !prev ? 'เดือนแรกของปี' : (ch >= 0 ? '+' : '') + ch.toFixed(1) + '% จาก' + TMF[prev.i];
  const chgStyle = 'font-size: 13px; font-weight: 600; color: ' + (ch === null ? 'var(--neutral-600)' : ch >= 0 ? 'var(--green-700)' : 'var(--red-700)') + ';';
  const revRows = [
    { name: 'หิ่งห้อยโปร', sub: cur.pro + ' รายการ', amount: '฿' + n(cur.rPro), dot: dot('#F2CF4E') },
    { name: 'หิ่งห้อยพรีเมี่ยม', sub: cur.prem + ' รายการ', amount: '฿' + n(cur.rPrem), dot: dot('var(--hhh-navy)') },
    { name: 'แพ็กเกจเฉพาะลูกค้า', sub: 'ตามสัญญา ไม่รวมในกราฟ', amount: '-', dot: dot('var(--indigo-500)') },
  ];
  const chartHint = isSplit
    ? 'แท่งแยกสีตามแพ็กเกจ · กดแท่งหรือชื่อเดือนเพื่อดูรายละเอียด'
    : 'แท่งสีเหลืองคือรายได้รวมทุกแพ็กเกจ แท่งสีเข้มคือเดือนที่เลือก · กดแท่งหรือชื่อเดือน';

  // ---------- 3. คำขอติดต่อ ----------
  const leadsAll = LEADS.map((l) => (done[l.id] ? { ...l, st: 'done' as const } : l));
  const newLeads = leadsAll.filter((l) => l.st === 'new');
  const markDone = (id: number) => {
    clearTimeout(undoTimer.current);
    setDone((d) => ({ ...d, [id]: true }));
    setLast(id);
    undoTimer.current = setTimeout(() => setLast(null), 8000);
  };
  const undo = () => {
    clearTimeout(undoTimer.current);
    setDone((d) => { const c = { ...d }; if (last !== null) delete c[last]; return c; });
    setLast(null);
  };
  const undoName = last !== null ? leadsAll.find((l) => l.id === last)?.name ?? '' : '';

  // ---------- 4. ใกล้หมดอายุภายใน 7 วัน ----------
  // เรียง: วันที่เหลือน้อยก่อน → ถ้าเท่ากัน ลูกค้าที่จ่ายเงินแล้วก่อนทดลองใช้ → ชื่อ ก–ฮ
  const follow = EXPIRING.filter((f) => f.d <= 7)
    .sort((x, y) => x.d - y.d || (x.t === 'paid' ? 0 : 1) - (y.t === 'paid' ? 0 : 1) || x.name.localeCompare(y.name, 'th'))
    .slice(0, 5);

  return (
    <AdminLayout active="overview" pad={[32, 36]} gap={24}>
      <div style={sx('display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap')}>
        <div>
          <h1 style={sx('margin: 0; font-size: 24px; font-weight: 600; line-height: 1.25; color: var(--neutral-900)')}>ภาพรวม</h1>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-600)')}>ดูสถานะลูกค้า รายได้ และงานที่ต้องตามต่อ ได้ในหน้าเดียว</p>
        </div>
        <span style={sx('font-size: 13px; color: var(--neutral-600); background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: 999px; padding: 6px 14px')}>อัปเดตล่าสุด 12 พ.ย. 2569 10:00</span>
      </div>

      {/* ต้องติดตาม */}
      <section aria-labelledby="todo" className="r-todo" style={sx('display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; background: var(--hhh-yellow-50); border: 1px solid var(--yellow-200); border-radius: var(--card-radius); padding: 20px; box-sizing: border-box')}>
        <div style={sx('display: flex; align-items: center; gap: 10px')}>
          <span aria-hidden="true" style={sx('width: 32px; height: 32px; flex: none; border-radius: 8px; background: var(--hhh-yellow); color: var(--hhh-navy); display: flex; align-items: center; justify-content: center')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          </span>
          <div>
            <h2 id="todo" style={sx('margin: 0; font-size: 20px; font-weight: 600')}>ต้องติดตาม</h2>
            <p style={sx('margin: 0; font-size: 13px; color: var(--neutral-600)')}>ลูกค้าที่ต้องติดต่อก่อน</p>
          </div>
        </div>

        <section aria-labelledby="fol" style={sx('height: 100%; box-sizing: border-box; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 20px; display: flex; flex-direction: column; gap: 10px')}>
          <div style={sx('display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap')}>
            <h3 id="fol" style={sx('margin: 0; font-size: 16px; font-weight: 600')}>แพ็กเกจใกล้หมดอายุ</h3>
            <Link href="/customers?status=expiring7" style={sx('font-size: 13px; font-weight: 600')}>ดูทั้งหมด →</Link>
          </div>
          <p style={sx('margin: 0; font-size: 12px; color: var(--neutral-600)')}>ใกล้หมดอายุภายใน 7 วัน</p>
          <ul style={sx('list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column')}>
            {follow.map((f) => (
              <li key={f.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                <Link href={`/customers/${f.id}`} style={sx('display: flex; align-items: center; gap: 12px; padding: 10px 0; text-decoration: none; color: var(--neutral-800)')}>
                  <span style={sx('flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px')}>
                    <b style={sx('font-size: 14px; font-weight: 600')}>{f.name}</b>
                    <span style={sx('display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; font-size: 12px; color: var(--neutral-600)')}>
                      <span>{f.pkg}</span>
                      {f.t === 'trial' && <span style={sx('font-size: 12px; font-weight: 500; padding: 2px 10px; border-radius: 6px; background: var(--blue-100); color: var(--blue-800)')}>ทดลองใช้</span>}
                    </span>
                    <span style={sx('display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--neutral-700); margin-top: 2px')}>
                      <span style={sx('display: inline-flex; align-items: center; gap: 4px; white-space: nowrap')}><PhoneIcon />{f.phone}</span>
                    </span>
                  </span>
                  <span style={sx('flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px')}>
                    <span style={sx('font-size: 12px; font-weight: 500; padding: 2px 10px; border-radius: 6px; ' + (f.d <= 7 ? 'background: var(--red-100); color: var(--red-800);' : 'background: var(--yellow-100); color: var(--yellow-800);'))}>{f.d} วัน</span>
                    <span style={sx('font-size: 11px; color: var(--neutral-500); white-space: nowrap')}>{f.exp}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="lead" style={sx('height: 100%; box-sizing: border-box; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 20px; display: flex; flex-direction: column; gap: 10px')}>
          <div style={sx('display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap')}>
            <h3 id="lead" style={sx('margin: 0; font-size: 16px; font-weight: 600')}>
              ลงทะเบียนติดต่อมา{' '}
              {newLeads.length > 0 && <span style={sx('font-size: 12px; background: var(--yellow-100); color: var(--yellow-800); padding: 2px 10px; border-radius: 6px; vertical-align: middle')}>ใหม่ {newLeads.length}</span>}
            </h3>
            <Link href="/customers?tab=leads" style={sx('font-size: 13px; font-weight: 600')}>ดูทั้งหมด →</Link>
          </div>
          <p style={sx('margin: 0; font-size: 12px; color: var(--neutral-600)')}>จากฟอร์ม “ติดต่อฝ่ายขาย”</p>
          {newLeads.length === 0 && (
            <div role="status" style={sx('flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 8px; padding: 28px 16px; border: 1px dashed var(--neutral-300); border-radius: var(--card-radius); background: var(--neutral-50)')}>
              <span aria-hidden="true" style={sx('width: 44px; height: 44px; border-radius: 50%; background: var(--green-100); color: var(--green-800); display: flex; align-items: center; justify-content: center')}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
              </span>
              <b style={sx('font-size: 15px; font-weight: 600; color: var(--neutral-800)')}>ติดต่อครบทุกคำขอแล้ว</b>
              <span style={sx('font-size: 13px; color: var(--neutral-600); max-width: 300px')}>รายการที่ติดต่อไปแล้ว ดูได้จากเมนู “บัญชีลูกค้า”</span>
            </div>
          )}
          <ul style={sx('list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column')}>
            {newLeads.slice(0, 3).map((l) => (
              <li key={l.id} style={sx('border-top: 1px solid var(--neutral-100); display: flex; align-items: center; gap: 12px; padding: 10px 0')}>
                <span style={sx('flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px')}>
                  <b style={sx('font-size: 14px; font-weight: 600')}>{l.name}</b>
                  <span style={sx('font-size: 12px; color: var(--neutral-600)')}>{l.phone} · {l.date}</span>
                </span>
                <span style={{ flex: 'none' }}>
                  <button type="button" onClick={() => markDone(l.id)} style={sx('font: inherit; font-size: 12px; font-weight: 600; line-height: 1.5; min-height: 36px; padding: 0 12px; border-radius: var(--radius-button); border: 0; background: var(--hhh-yellow); color: var(--neutral-800); cursor: pointer; white-space: nowrap')}>ติดต่อแล้ว ✓</button>
                </span>
              </li>
            ))}
          </ul>
          {last !== null && (
            <div role="status" style={sx('display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--hhh-navy); color: #FFFFFF; border-radius: var(--card-radius); padding: 8px 8px 8px 14px; font-size: 14px')}>
              <span style={{ minWidth: 0 }}>บันทึก “{undoName}” ว่าติดต่อแล้ว</span>
              <button type="button" onClick={undo} style={sx('font: inherit; font-size: 12px; font-weight: 600; min-height: 36px; padding: 0 12px; border-radius: var(--radius-button); border: 1px solid var(--hhh-yellow); background: transparent; color: var(--hhh-yellow); cursor: pointer; white-space: nowrap')}>เลิกทำ</button>
            </div>
          )}
        </section>
      </section>

      {/* ภาพรวมลูกค้า */}
      <section aria-labelledby="cus" style={sx('display: flex; flex-direction: column; gap: 12px')}>
        <div style={sx('display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap')}>
          <h2 id="cus" style={sx('margin: 0; font-size: 18px; font-weight: 600')}>ภาพรวมลูกค้า</h2>
          <Link href="/customers" style={sx('font-size: 14px; font-weight: 600')}>ดูบัญชีลูกค้าทั้งหมด →</Link>
        </div>
        <div className="r-cus" style={sx('display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: stretch')}>
          <Link href="/not-included/customers" className="r-paid" style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 24px; text-decoration: none; color: var(--neutral-800); display: grid; grid-template-columns: minmax(0, 240px) minmax(0, 1fr); column-gap: 28px; row-gap: 16px; align-items: start')}>
            <span style={sx('display: flex; flex-direction: column; gap: 10px')}>
              <span style={sx('font-size: 14px; font-weight: 500; color: var(--neutral-700)')}>ลูกค้าทั้งหมด</span>
              <span style={sx('font-size: 36px; font-weight: 700; line-height: 1.1')}>{n(total)} <span style={sx('font-size: 14px; font-weight: 400; color: var(--neutral-600)')}>บัญชี</span></span>
              <span style={sx('font-size: 13px; color: var(--neutral-700)')}>บัญชีเจ้าของหอ ทุกกลุ่มรวมกัน</span>
            </span>
            <span style={sx('display: flex; flex-direction: column; min-width: 0')}>
              {split.map((x) => (
                <span key={x.label} className="r-pkgrow" style={sx('display: grid; grid-template-columns: minmax(0, 200px) minmax(0, 1fr) 90px 40px; align-items: center; column-gap: 12px; padding: 10px 0; border-top: 1px solid var(--neutral-100); font-size: 14px; line-height: 1.4')}>
                  <span style={sx('display: flex; align-items: flex-start; gap: 8px; min-width: 0')}>
                    <span style={sx(x.dot)} />
                    <span style={sx('display: flex; flex-direction: column; gap: 2px; min-width: 0')}>
                      <span style={{ color: 'var(--neutral-700)' }}>{x.label}</span>
                      {x.sub && <span style={sx('font-size: 12px; line-height: 1.4; color: var(--neutral-500)')}>{x.sub}</span>}
                    </span>
                  </span>
                  <span className="r-pkgbar" style={sx('height: 8px; border-radius: 999px; background: var(--neutral-100); overflow: hidden')}><span style={sx(x.bar)} /></span>
                  <b style={sx('font-weight: 600; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums')}>{x.count}</b>
                  <span style={sx('text-align: right; font-size: 13px; color: var(--neutral-500); font-variant-numeric: tabular-nums')}>{x.pct}</span>
                </span>
              ))}
            </span>
          </Link>

          <div className="r-paid" style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 24px; color: var(--neutral-800); display: grid; grid-template-columns: minmax(0, 240px) minmax(0, 1fr); column-gap: 28px; align-items: start')}>
            <span style={sx('display: flex; flex-direction: column; gap: 10px; align-self: start')}>
              <Link href="/not-included/customers-active" style={sx('display: flex; flex-direction: column; gap: 10px; text-decoration: none; color: inherit')}>
                <span style={sx('font-size: 14px; font-weight: 500; color: var(--neutral-700)')}>ลูกค้าที่จ่ายเงินจริง</span>
                <span style={sx('font-size: 36px; font-weight: 700; line-height: 1.1; color: var(--green-700)')}>{n(paid)} <span style={sx('font-size: 14px; font-weight: 400; color: var(--neutral-600)')}>บัญชี</span></span>
              </Link>
              <Link href="/not-included/customers-grace" aria-label={`ดูลูกค้าที่อยู่ในช่วง Grace ${GRACE} ราย`} style={sx('display: flex; align-items: center; justify-content: space-between; gap: 8px; border: 1px solid var(--orange-200); background: var(--orange-50); border-radius: var(--card-radius); padding: 10px 14px; text-decoration: none')}>
                <span style={sx('display: flex; flex-direction: column; gap: 4px')}>
                  <span style={sx('font-size: 13px; color: var(--orange-800)')}>อยู่ในช่วง Grace</span>
                  <b style={sx('font-size: 22px; font-weight: 700; line-height: 1.2; color: var(--orange-700)')}>{GRACE} <span style={sx('font-size: 13px; font-weight: 400; color: var(--orange-800)')}>ราย</span></b>
                </span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--orange-700)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
              </Link>
            </span>
            <Link href="/not-included/customers-active" style={sx('display: flex; flex-direction: column; text-decoration: none; color: inherit')}>
              <span style={sx('font-size: 13px; font-weight: 500; color: var(--neutral-700); padding-bottom: 8px')}>แบ่งตามแพ็กเกจ</span>
              {pkgs.map((k) => (
                <span key={k.name} className="r-pkgrow" style={sx('display: grid; grid-template-columns: minmax(0, 150px) minmax(0, 1fr) 80px 40px; align-items: center; column-gap: 12px; padding: 10px 0; border-top: 1px solid var(--neutral-100); font-size: 14px; line-height: 1.4')}>
                  <span style={sx('display: flex; align-items: center; gap: 8px; min-width: 0')}><span style={sx(k.dot)} /><span style={sx('white-space: nowrap; overflow: hidden; text-overflow: ellipsis')}>{k.name}</span></span>
                  <span className="r-pkgbar" style={sx('height: 8px; border-radius: 999px; background: var(--neutral-100); overflow: hidden')}><span style={sx(k.bar)} /></span>
                  <b style={sx('font-weight: 600; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums')}>{k.count}</b>
                  <span style={sx('text-align: right; font-size: 13px; color: var(--neutral-500); font-variant-numeric: tabular-nums')}>{k.pct}</span>
                </span>
              ))}
            </Link>
          </div>
        </div>
      </section>

      {/* กราฟรายได้ */}
      <section aria-labelledby="rev" className="r-rev" style={sx('display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 24px')}>
        <div style={sx('min-width: 0; display: flex; flex-direction: column; gap: 14px')}>
          <div style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap')}>
            <div>
              <h2 id="rev" style={sx('margin: 0; font-size: 18px; font-weight: 600')}>รายได้รายเดือน ปี 2569</h2>
              <p style={sx('margin: 2px 0 0; font-size: 13px; color: var(--neutral-600)')}>{chartHint}</p>
            </div>
            <div role="group" aria-label="มุมมองกราฟ" style={sx('display: flex; background: var(--neutral-100); border-radius: var(--radius-button); padding: 3px')}>
              <button type="button" aria-pressed={!isSplit} onClick={() => setMode('total')} style={sx(seg(!isSplit))}>รายได้รวม</button>
              <button type="button" aria-pressed={isSplit} onClick={() => setMode('split')} style={sx(seg(isSplit))}>เทียบแพ็กเกจ</button>
            </div>
          </div>
          <div style={sx('position: relative; height: 240px; display: flex; gap: 8px; align-items: flex-end; padding-left: 40px; border-bottom: 1px solid var(--neutral-200)')}>
            {ticks.map((t) => (
              <span key={t.label} aria-hidden="true" style={sx(t.line)}>
                <span style={sx('position: absolute; left: -40px; top: -8px; width: 34px; text-align: right; font-size: 11px; color: var(--neutral-500)')}>{t.label}</span>
              </span>
            ))}
            {bars.map((b) => (
              <button key={b.i} type="button" aria-pressed={b.on} aria-label={`${b.month} ${b.full} บาท`} onClick={() => setSel(b.i)} style={sx('position: relative; z-index: 1; flex: 1 1 0; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; border: 0; background: transparent; padding: 0; cursor: pointer; font: inherit')}>
                <span style={sx('font-size: 11px; font-weight: 600; color: var(--neutral-800); margin-bottom: 4px')}>{b.short}</span>
                <span style={sx(b.top)} />
                <span style={sx(b.bottom)} />
              </button>
            ))}
          </div>
          <div style={sx('display: flex; gap: 8px; padding-left: 40px')}>
            {bars.map((b) => (
              <span key={b.i} role="button" tabIndex={0} onClick={() => setSel(b.i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSel(b.i); }} style={sx(b.lab)}>{b.m}</span>
            ))}
          </div>
          {isSplit && (
            <span style={sx('display: flex; gap: 16px; font-size: 12px; color: var(--neutral-700)')}>
              <span style={sx('display: flex; align-items: center; gap: 6px')}><span style={sx('width: 12px; height: 12px; border-radius: 3px; background: #F2CF4E')} />หิ่งห้อยโปร</span>
              <span style={sx('display: flex; align-items: center; gap: 6px')}><span style={sx('width: 12px; height: 12px; border-radius: 3px; background: var(--hhh-navy)')} />หิ่งห้อยพรีเมี่ยม</span>
            </span>
          )}
        </div>
        <aside aria-label="รายละเอียดเดือนที่เลือก" style={sx('background: var(--neutral-50); border-radius: var(--card-radius); padding: 18px; display: flex; flex-direction: column; gap: 6px')}>
          <span style={sx('font-size: 13px; color: var(--neutral-600)')}>{TMF[cur.i]} 2569</span>
          <span style={sx('font-size: 30px; font-weight: 700')}>฿{n(cur.total)}</span>
          <span style={sx(chgStyle)}>{chgText}</span>
          <span style={sx('height: 1px; background: var(--neutral-200); margin: 10px 0 6px')} />
          {revRows.map((r) => (
            <span key={r.name} style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding: 6px 0')}>
              <span style={sx('display: flex; gap: 8px')}>
                <span style={sx(r.dot)} />
                <span style={sx('display: flex; flex-direction: column')}><span style={sx('font-size: 14px')}>{r.name}</span><span style={sx('font-size: 12px; color: var(--neutral-500)')}>{r.sub}</span></span>
              </span>
              <b style={sx('font-size: 14px; font-weight: 600; white-space: nowrap')}>{r.amount}</b>
            </span>
          ))}
          <Link href="/not-included/revenue" style={sx('margin-top: auto; padding-top: 10px; font-size: 14px; font-weight: 600')}>ดูหน้ารายได้ →</Link>
        </aside>
      </section>
    </AdminLayout>
  );
}
