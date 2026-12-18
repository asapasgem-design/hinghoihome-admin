'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import { sx } from '@/lib/sx';
import { TM, TMF, key, fmt, rangeOf, shift, lastDay, toParam, type YMD } from '@/lib/thaiDate';
import { AUDIT_ROWS, AUDIT_TODAY, ACTORS, TYPE_TEXT, filterRows, splitRow, type AuditRow, type AuditType } from '@/data/audit';

const CHEVRON = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234B5563' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")";
const CALENDAR = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234B5563' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='4' width='18' height='18' rx='2'/%3E%3Cpath d='M16 2v4M8 2v4M3 10h18'/%3E%3C/svg%3E\")";

const labelStyle = sx('display: flex; flex-direction: column; gap: 8px; min-width: 0; font-size: 14px; font-weight: 500; line-height: 1.5; color: var(--neutral-900)');
const fieldBase = 'font: inherit; font-size: 14px; font-weight: 400; color: var(--neutral-800); height: 44px; box-sizing: border-box; width: 100%; border-radius: var(--radius-button); ';
const selectStyle: CSSProperties = {
  ...sx(fieldBase + 'padding: 0 40px 0 16px; border: 1px solid var(--neutral-300); background-color: #FFFFFF; background-repeat: no-repeat; background-position: right 12px center; -webkit-appearance: none; appearance: none; cursor: pointer'),
  backgroundImage: CHEVRON,
};
const navBtn = sx('width: 36px; height: 36px; border: 0; border-radius: var(--radius-control); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--neutral-700)');
const WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const today = AUDIT_TODAY;
type Mode = 'day' | 'month' | 'year';

const gridStyle = (edge: boolean, mid: boolean, now: boolean, h = 44) =>
  sx(`font: inherit; font-size: 13px; height: ${h}px; border: 0; border-radius: ${mid && !edge ? '0' : 'var(--radius-control)'}; cursor: pointer; ` +
    (edge ? 'background: var(--hhh-navy); color: #FFFFFF; font-weight: 600;' : mid ? 'background: var(--yellow-100); color: var(--neutral-800);' : 'background: transparent; color: var(--neutral-800);') +
    (now && !edge ? ' box-shadow: inset 0 0 0 1px var(--hhh-yellow); font-weight: 600;' : ''));

function downloadCsv(rows: AuditRow[]) {
  const cell = (v: unknown) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['วันที่ / เวลา', 'ผู้กระทำ', 'การกระทำ', 'Account ID', 'Account', 'ก่อน → หลัง', 'เหตุผล'];
  const lines = [head]
    .concat(rows.map((r) => [r.t + ' น.', r.by, r.act, r.acc || '-', r.target, r.diff, r.why]))
    .map((a) => a.map(cell).join(','));
  // ﻿ (BOM) ทำให้ Excel อ่านภาษาไทยถูกต้อง
  const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const el = document.createElement('a');
  el.href = url;
  el.download = 'audit-log-hinghoihome.csv';
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AuditPage() {
  const [type, setType] = useState<AuditType>('all');
  const [actor, setActor] = useState('all');
  const [q, setQ] = useState('');
  const [start, setStart] = useState<YMD | null>([2026, 10, 1]);
  const [end, setEnd] = useState<YMD | null>([2026, 10, 12]);
  const [open, setOpen] = useState(false); // ปฏิทิน
  const [ds, setDs] = useState<YMD | null>(null);
  const [de, setDe] = useState<YMD | null>(null);
  const [view, setView] = useState<[number, number]>([2026, 10]);
  const [mode, setMode] = useState<Mode>('day');
  const [mAnchor, setMAnchor] = useState<[YMD, YMD] | null>(null);
  const [exp, setExp] = useState(false); // เมนู Export

  // ปิดเมนู/ปฏิทินเมื่อคลิกข้างนอก หรือกด Esc
  const expRef = useRef<HTMLDivElement>(null);
  const dpRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (exp && expRef.current && !expRef.current.contains(t)) setExp(false);
      if (open && dpRef.current && !dpRef.current.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setExp(false); setOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [exp, open]);

  const rowsF = filterRows(AUDIT_ROWS, { type, actor, q, start, end });
  const rows = rowsF.map(splitRow);

  // ---------- ปฏิทิน ----------
  const [vy, vm] = view;
  const first = new Date(vy, vm, 1).getDay();
  const days = lastDay(vy, vm);
  const blanks = Array.from({ length: first }, (_, i) => i);
  const cells = Array.from({ length: days }, (_, i) => {
    const dd = i + 1;
    const a: YMD = [vy, vm, dd];
    const kk = key(a);
    const edge = (!!ds && kk === key(ds)) || (!!de && kk === key(de));
    const mid = !!ds && !!de && kk > key(ds) && kk < key(de);
    return { dd, a, kk, edge, style: gridStyle(edge, mid, kk === key(today), 36), aria: dd + ' ' + TMF[vm] + ' ' + (vy + 543) };
  });
  const pickDay = (a: YMD, kk: number) => {
    if (!ds || de) { setDs(a); setDe(null); }
    else if (kk < key(ds)) setDs(a);
    else setDe(a);
  };
  const monthCells = TM.map((label, m) => {
    const a: YMD = [vy, m, 1];
    const b: YMD = [vy, m, lastDay(vy, m)];
    const inR = !!(ds && de && key(ds) <= key(a) && key(de) >= key(b));
    const edge = inR && !!ds && !!de && ((ds[0] === vy && ds[1] === m) || (de[0] === vy && de[1] === m));
    return {
      label, m, on: inR, aria: 'เดือน ' + TMF[m] + ' ' + (vy + 543),
      style: gridStyle(edge, inR && !edge, vy === today[0] && m === today[1]),
      pick: () => {
        if (mAnchor) {
          setDs(key(mAnchor[0]) <= key(a) ? mAnchor[0] : a);
          setDe(key(mAnchor[1]) >= key(b) ? mAnchor[1] : b);
          setMAnchor(null);
        } else { setDs(a); setDe(b); setMAnchor([a, b]); }
        setView([vy, m]);
      },
    };
  });
  const yearCells = Array.from({ length: 12 }, (_, i) => {
    const y = vy - 7 + i;
    const a: YMD = [y, 0, 1];
    const b: YMD = [y, 11, 31];
    const on = !!(ds && de && key(ds) === key(a) && key(de) === key(b));
    return { y, on, style: gridStyle(on, false, y === today[0]), pick: () => { setDs(a); setDe(b); setView([y, vm]); setMode('month'); } };
  });
  const presets: [string, YMD, YMD][] = [
    ['วันนี้', today, today],
    ['7 วันล่าสุด', shift(today, -6), today],
    ['30 วันล่าสุด', shift(today, -29), today],
    ['เดือนนี้', [today[0], today[1], 1], today],
  ];
  const presetStyle = (a: YMD, b: YMD) => sx('font: inherit; font-size: 14px; text-align: left; min-height: 36px; padding: 0 10px; border: 0; border-radius: var(--radius-control); cursor: pointer; ' +
    (ds && key(ds) === key(a) && de && key(de) === key(b) ? 'background: var(--yellow-100); color: var(--neutral-800); font-weight: 600;' : 'background: transparent; color: var(--neutral-700);'));
  const can = !!ds;
  const hintText = mode === 'month'
    ? (mAnchor ? 'เลือก ' + rangeOf(ds, de) + ' · กดเดือนสุดท้ายเพื่อเลือกเป็นช่วง หรือกด “ตกลง”'
      : ds && de ? 'เลือกแล้ว: ' + rangeOf(ds, de) + ' · กดเดือนใหม่เพื่อเริ่มเลือกใหม่'
      : 'กดเดือนแรก แล้วกดเดือนสุดท้าย เพื่อเลือกเป็นช่วง')
    : !ds ? (mode === 'year' ? 'กดปีเพื่อเลือกทั้งปี' : 'กดเลือกวันเริ่มต้น')
    : !de ? 'เริ่ม ' + fmt(ds) + ' · กดเลือกวันสิ้นสุด'
    : 'เลือกแล้ว: ' + rangeOf(ds, de);
  const viewTitle = mode === 'year' ? (vy - 7 + 543) + ' – ' + (vy + 4 + 543) : mode === 'month' ? String(vy + 543) : TMF[vm] + ' ' + (vy + 543);
  const prev = () => setView(mode === 'year' ? [vy - 12, vm] : mode === 'month' ? [vy - 1, vm] : vm === 0 ? [vy - 1, 11] : [vy, vm - 1]);
  const next = () => setView(mode === 'year' ? [vy + 12, vm] : mode === 'month' ? [vy + 1, vm] : vm === 11 ? [vy + 1, 0] : [vy, vm + 1]);
  const toggleDp = () => {
    setExp(false);
    setMode('day'); setMAnchor(null);
    setOpen((o) => !o);
    setDs(start); setDe(end);
    setView(start ? [start[0], start[1]] : [today[0], today[1]]);
  };
  const clearAll = () => { setType('all'); setActor('all'); setQ(''); setStart(null); setEnd(null); setDs(null); setDe(null); setOpen(false); };

  const rangeText = rangeOf(start, end);
  const reportQuery = new URLSearchParams({ start: toParam(start), end: toParam(end), type, actor, q }).toString();

  return (
    <AdminLayout active="audit">
      <div style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap')}>
        <div>
          <h1 style={sx('margin: 0; font-size: 24px; font-weight: 600; line-height: 1.25; color: var(--neutral-900)')}>ประวัติการแก้ไข</h1>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-600)')}>ดูว่าใครแก้แพ็กเกจอะไร เมื่อไหร่ · ประวัตินี้แก้หรือลบไม่ได้</p>
          <p className="print-only" style={sx('margin: 6px 0 0; font-size: 13px; color: var(--neutral-800)')}>รายงานช่วงวันที่: {rangeText} · การกระทำ: {TYPE_TEXT[type]} · {rows.length} รายการ</p>
        </div>
        <div ref={expRef} className="no-print" style={{ position: 'relative' }}>
          <button type="button" aria-haspopup="menu" aria-expanded={exp} onClick={() => { setExp((v) => !v); setOpen(false); }} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 20px; border: 1px solid var(--neutral-200); border-radius: var(--radius-button); background: #FFFFFF; color: var(--neutral-800); cursor: pointer; display: inline-flex; align-items: center; gap: 8px')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></svg>
            Export รายงาน
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {exp && (
            <div role="menu" style={sx('position: absolute; top: calc(100% + 6px); right: 0; z-index: 40; width: 260px; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--popover-shadow); padding: 6px; display: flex; flex-direction: column')}>
              <Link href={`/audit/report?${reportQuery}`} role="menuitem" className="exp-item" style={sx('font: inherit; text-align: left; text-decoration: none; border-radius: var(--radius-control); padding: 10px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 2px')}>
                <b style={sx('font-size: 14px; font-weight: 600; color: var(--neutral-800)')}>พิมพ์ / บันทึกเป็น PDF</b>
                <span style={sx('font-size: 12px; color: var(--neutral-500)')}>ดูตัวอย่างรายงานก่อนพิมพ์</span>
              </Link>
              <button type="button" role="menuitem" className="exp-item" onClick={() => { setExp(false); downloadCsv(rowsF); }} style={sx('font: inherit; text-align: left; border: 0; background: transparent; border-radius: var(--radius-control); padding: 10px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 2px')}>
                <b style={sx('font-size: 14px; font-weight: 600; color: var(--neutral-800)')}>ดาวน์โหลด Excel (.xlsx)</b>
                <span style={sx('font-size: 12px; color: var(--neutral-500)')}>จัดหัวตารางและความกว้างคอลัมน์ให้แล้ว</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ตัวกรอง */}
      <div className="no-print r-filter" style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 16px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; align-items: end')}>
        <label style={labelStyle}>ค้นหา
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ชื่อ Account หรือ Account ID (H…)" style={sx(fieldBase + 'padding: 0 16px; border: 1px solid var(--neutral-300); background: #FFFFFF')} />
        </label>
        <label style={labelStyle}>การกระทำ
          <select value={type} onChange={(e) => setType(e.target.value as AuditType)} style={selectStyle}>
            <option value="all">ทั้งหมด</option>
            <option value="create">Create package</option>
            <option value="update">Update package</option>
            <option value="delete">Delete package</option>
          </select>
        </label>
        <label style={labelStyle}>ผู้กระทำ
          <select value={actor} onChange={(e) => setActor(e.target.value)} style={selectStyle}>
            <option value="all">ทั้งหมด</option>
            {ACTORS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <div ref={dpRef} style={{ ...labelStyle, position: 'relative' }}>
          <span id="dr-label">ช่วงวันที่</span>
          <button type="button" aria-labelledby="dr-label" aria-haspopup="dialog" aria-expanded={open} onClick={toggleDp}
            style={{ ...sx(fieldBase + 'padding: 0 40px 0 16px; background-color: #FFFFFF; background-repeat: no-repeat; background-position: right 12px center; text-align: left; color: var(--neutral-800); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis'), border: '1px solid ' + (open ? 'var(--hhh-yellow-focus)' : 'var(--neutral-300)'), backgroundImage: CALENDAR }}>
            {rangeText}
          </button>
          {open && (
            <div role="dialog" aria-label="เลือกช่วงวันที่" style={sx('position: absolute; top: calc(100% + 6px); right: 0; z-index: 30; width: 480px; max-width: calc(100vw - 32px); background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--popover-shadow); display: grid; grid-template-columns: 140px minmax(0, 1fr); font-weight: 400')}>
              <div style={sx('border-right: 1px solid var(--neutral-100); padding: 12px; display: flex; flex-direction: column; gap: 4px')}>
                {presets.map(([label, a, b]) => (
                  <button key={label} type="button" onClick={() => { setDs(a); setDe(b); setMode('day'); setMAnchor(null); setView([b[0], b[1]]); }} style={presetStyle(a, b)}>{label}</button>
                ))}
              </div>
              <div style={sx('padding: 14px 16px; display: flex; flex-direction: column; gap: 10px')}>
                <div style={sx('display: flex; align-items: center; justify-content: space-between')}>
                  <button type="button" aria-label={mode === 'day' ? 'เดือนก่อน' : mode === 'month' ? 'ปีก่อน' : '12 ปีก่อนหน้า'} onClick={prev} style={navBtn}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                  </button>
                  <button type="button" aria-label={mode === 'day' ? 'เลือกเดือน' : mode === 'month' ? 'เลือกปี' : 'กลับไปเลือกเดือน'} onClick={() => { setMAnchor(null); setMode(mode === 'day' ? 'month' : mode === 'month' ? 'year' : 'month'); }} style={sx('font: inherit; font-size: 16px; font-weight: 600; color: var(--neutral-900); height: 36px; padding: 0 10px; border: 0; border-radius: var(--radius-control); background: transparent; cursor: pointer; display: inline-flex; align-items: center; gap: 4px')}>
                    {viewTitle}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  <button type="button" aria-label={mode === 'day' ? 'เดือนถัดไป' : mode === 'month' ? 'ปีถัดไป' : '12 ปีถัดไป'} onClick={next} style={navBtn}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                  </button>
                </div>
                {mode === 'day' && (
                  <div style={sx('display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; text-align: center')}>
                    {WD.map((w) => <span key={w} style={sx('font-size: 12px; color: var(--neutral-500); padding: 4px 0')}>{w}</span>)}
                    {blanks.map((b) => <span key={'b' + b} style={{ height: 36 }} />)}
                    {cells.map((c) => (
                      <button key={c.dd} type="button" aria-label={c.aria} aria-pressed={c.edge} onClick={() => pickDay(c.a, c.kk)} style={c.style}>{c.dd}</button>
                    ))}
                  </div>
                )}
                {mode === 'month' && (
                  <div style={sx('display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px')}>
                    {monthCells.map((m) => <button key={m.m} type="button" aria-label={m.aria} aria-pressed={m.on} onClick={m.pick} style={m.style}>{m.label}</button>)}
                  </div>
                )}
                {mode === 'year' && (
                  <div style={sx('display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px')}>
                    {yearCells.map((y) => <button key={y.y} type="button" aria-label={'ทั้งปี ' + (y.y + 543)} aria-pressed={y.on} onClick={y.pick} style={y.style}>{y.y + 543}</button>)}
                  </div>
                )}
                <p style={sx('margin: 0; font-size: 12px; color: var(--neutral-600)')}>{hintText}</p>
                <div style={sx('display: flex; justify-content: flex-end; gap: 8px')}>
                  <button type="button" onClick={() => { setStart(null); setEnd(null); setDs(null); setDe(null); setOpen(false); }} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 37px; padding: 0 12px; border: 1px solid var(--neutral-200); border-radius: var(--radius-button); background: #FFFFFF; color: var(--neutral-800); cursor: pointer')}>ล้าง</button>
                  <button type="button" disabled={!can} onClick={() => { if (ds) { setStart(ds); setEnd(de ?? ds); setOpen(false); } }}
                    style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 37px; padding: 0 16px; border: 0; border-radius: var(--radius-button); ' + (can ? 'background: var(--hhh-yellow); color: var(--neutral-800); cursor: pointer;' : 'background: var(--neutral-200); color: var(--neutral-500); cursor: not-allowed;'))}>ตกลง</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ตาราง */}
      {rows.length > 0 && (
        <div style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); overflow-x: auto')}>
          <table className="ds-table" style={sx('width: 100%; min-width: 1060px; table-layout: fixed; border-collapse: collapse; font-size: 14px; line-height: 1.5')}>
            <thead>
              <tr style={sx('text-align: left; color: var(--neutral-600); background: var(--neutral-50); font-size: 13px')}>
                <th scope="col" style={sx('padding: 12px 12px 12px 16px; font-weight: 500; width: 13.3%')}>วันที่ / เวลา</th>
                <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 11.2%')}>ผู้กระทำ</th>
                <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 12%')}>การกระทำ</th>
                <th scope="col" style={sx('padding: 12px; font-weight: 500; white-space: nowrap; width: 10.6%')}>Account ID</th>
                <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 9.2%')}>Account</th>
                <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 23.7%')}>ก่อน → หลัง</th>
                <th scope="col" style={sx('padding: 12px 16px 12px 12px; font-weight: 500; width: 19.9%')}>เหตุผล</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.t + r.act} style={sx('border-top: 1px solid var(--neutral-100); vertical-align: top')}>
                  <td style={sx('padding: 14px 12px 14px 16px; white-space: nowrap')}>{r.date}<br /><span style={sx('font-size: 12px; color: var(--neutral-600)')}>{r.time} น.</span></td>
                  <td style={sx('padding: 14px 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis')}>{r.by}</td>
                  <td style={sx('padding: 14px 12px; font-weight: 500')}>{r.act}</td>
                  <td style={sx('padding: 14px 12px; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--neutral-700)')}>{r.accText}</td>
                  <td style={sx('padding: 14px 12px')}>{r.target}</td>
                  <td style={sx('padding: 14px 12px; overflow-wrap: anywhere')}>
                    <span style={sx('display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 8px; row-gap: 4px; align-items: baseline')}>
                      <span style={sx('font-size: 12px; font-weight: 500; color: var(--neutral-800); background: var(--neutral-100); border-radius: 4px; padding: 1px 0; text-align: center')}>ก่อน</span>
                      <span style={sx('color: var(--neutral-500)')}>{r.before}</span>
                      <span style={sx('font-size: 12px; font-weight: 500; color: var(--green-800); background: var(--green-100); border-radius: 4px; padding: 1px 0; text-align: center')}>หลัง</span>
                      <span style={sx('color: var(--neutral-800); font-weight: 500')}>{r.after}</span>
                    </span>
                  </td>
                  <td style={sx('padding: 14px 16px 14px 12px; color: var(--neutral-700); overflow-wrap: anywhere')}>{r.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && (
        <div role="status" style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 40px 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/empty-state.png" width={120} height={120} alt="" style={sx('display: block; width: 120px; height: 120px')} />
          <h2 style={sx('margin: 0; font-size: 18px; font-weight: 600; color: var(--neutral-900)')}>ไม่มีรายการตามตัวกรองที่เลือก</h2>
          <p style={sx('margin: 0; font-size: 14px; color: var(--neutral-600); max-width: 420px')}>ล้างตัวกรองแล้วลองอีกครั้ง</p>
          <button type="button" onClick={clearAll} style={sx('font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 20px; margin-top: 4px; border: 1px solid var(--neutral-200); border-radius: var(--radius-button); background: #FFFFFF; color: var(--neutral-800); cursor: pointer')}>ล้างตัวกรองทั้งหมด</button>
        </div>
      )}
    </AdminLayout>
  );
}
