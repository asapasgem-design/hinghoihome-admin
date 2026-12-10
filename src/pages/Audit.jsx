import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { sx } from '../lib/sx.js';
import { TMF, key, fmt, rangeOf, shift } from '../lib/thaiDate.js';
import { AUDIT_ROWS, AUDIT_TODAY, ACTORS, TYPE_TEXT, splitRow } from '../data/audit.js';

const CHEVRON = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234B5563' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")";
const CALENDAR = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234B5563' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='4' width='18' height='18' rx='2'/%3E%3Cpath d='M16 2v4M8 2v4M3 10h18'/%3E%3C/svg%3E\")";

const labelStyle = sx('display: flex; flex-direction: column; gap: 6px; min-width: 0; font-size: 13px; font-weight: 500; color: #374151');
const fieldBase = 'font: inherit; font-weight: 400; height: 44px; box-sizing: border-box; width: 100%; border-radius: 8px; ';
const selectStyle = {
  ...sx(fieldBase + 'padding: 0 40px 0 12px; border: 1px solid #D1D5DB; background-color: #FFFFFF; background-repeat: no-repeat; background-position: right 12px center; -webkit-appearance: none; appearance: none; cursor: pointer'),
  backgroundImage: CHEVRON,
};
const WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const today = AUDIT_TODAY;

function downloadCsv(rows) {
  const cell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const head = ['วันที่ / เวลา', 'ผู้กระทำ', 'การกระทำ', 'รหัสลูกค้า', 'ลูกค้า', 'ก่อน → หลัง', 'เหตุผล'];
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

export default function Audit() {
  const [type, setType] = useState('all');
  const [actor, setActor] = useState('all');
  const [q, setQ] = useState('');
  const [start, setStart] = useState([2026, 10, 1]);
  const [end, setEnd] = useState([2026, 10, 12]);
  const [open, setOpen] = useState(false); // date picker
  const [ds, setDs] = useState(null);
  const [de, setDe] = useState(null);
  const [view, setView] = useState([2026, 10]);
  const [exp, setExp] = useState(false); // export menu

  // ปิดเมนู/ปฏิทินเมื่อคลิกข้างนอก หรือกด Esc
  const expRef = useRef(null);
  const dpRef = useRef(null);
  useEffect(() => {
    const onDown = (e) => {
      if (exp && expRef.current && !expRef.current.contains(e.target)) setExp(false);
      if (open && dpRef.current && !dpRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setExp(false); setOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [exp, open]);

  const inRange = (r) => !start || (key(r.d) >= key(start) && key(r.d) <= key(end || start));
  const qq = q.trim().toLowerCase();
  const rowsF = AUDIT_ROWS.filter((r) =>
    (type === 'all' || r.k === type) &&
    (actor === 'all' || r.by === actor) &&
    inRange(r) &&
    (!qq || r.target.toLowerCase().includes(qq) || (r.acc || '').toLowerCase().includes(qq))
  );
  const rows = rowsF.map(splitRow);

  // ---------- ปฏิทิน ----------
  const [vy, vm] = view;
  const first = new Date(vy, vm, 1).getDay();
  const days = new Date(vy, vm + 1, 0).getDate();
  const cells = [];
  for (let k = 0; k < first; k++) cells.push({ id: 'b' + k, blank: true });
  for (let dd = 1; dd <= days; dd++) {
    const a = [vy, vm, dd], kk = key(a);
    const isS = ds && kk === key(ds), isE = de && kk === key(de);
    const mid = ds && de && kk > key(ds) && kk < key(de);
    const isT = kk === key(today);
    const edge = isS || isE;
    cells.push({
      id: dd, a, kk, edge, label: String(dd), aria: dd + ' ' + TMF[vm] + ' ' + (vy + 543),
      style: 'font: inherit; font-size: 13px; height: 36px; border: 0; cursor: pointer; border-radius: ' + (mid && !edge ? '0' : '8px') + '; ' +
        (edge ? 'background: #1E2235; color: #FFFFFF; font-weight: 600;' : mid ? 'background: #FEF3C7; color: #1F2937;' : 'background: transparent; color: #1F2937;') +
        (isT && !edge ? ' box-shadow: inset 0 0 0 1px #F6C945; font-weight: 600;' : ''),
    });
  }
  const pickDay = (c) => {
    if (!ds || de) { setDs(c.a); setDe(null); }
    else if (c.kk < key(ds)) setDs(c.a);
    else setDe(c.a);
  };
  const presets = [
    ['วันนี้', today, today],
    ['7 วันล่าสุด', shift(today, -6), today],
    ['30 วันล่าสุด', shift(today, -29), today],
    ['เดือนนี้', [2026, 10, 1], today],
    ['เดือนที่แล้ว', [2026, 9, 1], [2026, 9, 31]],
  ].map(([label, a, b]) => ({
    label, a, b,
    style: 'font: inherit; font-size: 13px; text-align: left; min-height: 36px; padding: 0 10px; border: 0; border-radius: 8px; cursor: pointer; ' +
      (ds && key(ds) === key(a) && de && key(de) === key(b) ? 'background: #FEF3C7; color: #1F2937; font-weight: 600;' : 'background: transparent; color: #374151;'),
  }));
  const can = !!ds;
  const hintText = !ds ? 'กดเลือกวันเริ่มต้น' : !de ? 'เริ่ม ' + fmt(ds) + ' · กดเลือกวันสิ้นสุด' : 'เลือกแล้ว: ' + rangeOf(ds, de);
  const toggleDp = () => {
    setExp(false);
    setOpen((o) => !o);
    setDs(start); setDe(end);
    setView(start ? [start[0], start[1]] : [today[0], today[1]]);
  };

  const rangeText = rangeOf(start, end);
  const reportState = { start, end, type, actor, q };

  return (
    <AdminLayout active="audit" mainStyle="flex: 999 1 560px; min-width: 0; padding: 28px 32px 48px; box-sizing: border-box; display: flex; flex-direction: column; gap: 20px">
      <div style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap')}>
        <div>
          <h1 style={sx('margin: 0; font-size: 24px; font-weight: 600')}>ประวัติการแก้ไข</h1>
          <p style={sx('margin: 4px 0 0; font-size: 13px; color: #4B5563')}>ทุกการแก้แพ็กเกจ และแพ็กเกจของลูกค้า · แก้ หรือลบ log ไม่ได้ · ข้อมูลตัวอย่าง</p>
          <p className="print-only" style={sx('margin: 6px 0 0; font-size: 13px; color: #1F2937')}>รายงานช่วงวันที่: {rangeText} · ประเภท: {TYPE_TEXT[type]} · {rows.length} รายการ</p>
        </div>
        <div ref={expRef} className="no-print" style={{ position: 'relative' }}>
          <button type="button" aria-haspopup="menu" aria-expanded={exp} onClick={() => { setExp((v) => !v); setOpen(false); }} style={sx('font: inherit; font-size: 14px; font-weight: 600; height: 44px; padding: 0 16px; border: 0; border-radius: 8px; background: #F6C945; color: #1E2235; cursor: pointer; display: inline-flex; align-items: center; gap: 8px')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></svg>
            Export
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {exp && (
            <div role="menu" style={sx('position: absolute; top: calc(100% + 6px); right: 0; z-index: 40; width: 260px; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; box-shadow: 0 12px 32px rgba(17, 24, 39, 0.16); padding: 6px; display: flex; flex-direction: column')}>
              <Link to="/audit/report" state={reportState} role="menuitem" className="exp-item" style={sx('font: inherit; text-align: left; text-decoration: none; border-radius: 8px; padding: 10px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 2px')}>
                <b style={sx('font-size: 14px; font-weight: 600; color: #1F2937')}>พิมพ์ / บันทึกเป็น PDF</b>
                <span style={sx('font-size: 12px; color: #6B7280')}>ดูตัวอย่างรายงานก่อนพิมพ์</span>
              </Link>
              <button type="button" role="menuitem" className="exp-item" onClick={() => { setExp(false); downloadCsv(rowsF); }} style={sx('font: inherit; text-align: left; border: 0; background: transparent; border-radius: 8px; padding: 10px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 2px')}>
                <b style={sx('font-size: 14px; font-weight: 600; color: #1F2937')}>ดาวน์โหลด Excel (.xlsx)</b>
                <span style={sx('font-size: 12px; color: #6B7280')}>จัดหัวตารางและความกว้างคอลัมน์ให้แล้ว</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ตัวกรอง */}
      <div className="no-print" style={sx('background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; align-items: end')}>
        <label style={labelStyle}>ค้นหา
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ชื่อลูกค้า หรือรหัสลูกค้า (H…)" style={sx(fieldBase + 'padding: 0 12px; border: 1px solid #D1D5DB; background: #FFFFFF')} />
        </label>
        <label style={labelStyle}>ประเภท
          <select value={type} onChange={(e) => setType(e.target.value)} style={selectStyle}>
            <option value="all">ทั้งหมด</option>
            <option value="pkg">แพ็กเกจ</option>
            <option value="cust">แพ็กเกจของลูกค้า</option>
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
            style={{ ...sx(fieldBase + 'padding: 0 40px 0 12px; background-color: #FFFFFF; background-repeat: no-repeat; background-position: right 12px center; text-align: left; color: #1F2937; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis'), border: '1px solid ' + (open ? '#F6C945' : '#D1D5DB'), backgroundImage: CALENDAR }}>
            {rangeText}
          </button>
          {open && (
            <div role="dialog" aria-label="เลือกช่วงวันที่" style={sx('position: absolute; top: calc(100% + 6px); right: 0; z-index: 30; width: 480px; max-width: calc(100vw - 32px); background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; box-shadow: 0 12px 32px rgba(17, 24, 39, 0.16); display: grid; grid-template-columns: 140px minmax(0, 1fr); font-weight: 400')}>
              <div style={sx('border-right: 1px solid #F3F4F6; padding: 12px; display: flex; flex-direction: column; gap: 4px')}>
                {presets.map((p) => (
                  <button key={p.label} type="button" onClick={() => { setDs(p.a); setDe(p.b); setView([(p.b || p.a)[0], (p.b || p.a)[1]]); }} style={sx(p.style)}>{p.label}</button>
                ))}
              </div>
              <div style={sx('padding: 14px 16px; display: flex; flex-direction: column; gap: 10px')}>
                <div style={sx('display: flex; align-items: center; justify-content: space-between')}>
                  <button type="button" aria-label="เดือนก่อน" onClick={() => setView(vm === 0 ? [vy - 1, 11] : [vy, vm - 1])} style={sx('width: 36px; height: 36px; border: 0; border-radius: 8px; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #374151')}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                  </button>
                  <b style={sx('font-size: 15px; font-weight: 600; color: #1F2937')}>{TMF[vm]} {vy + 543}</b>
                  <button type="button" aria-label="เดือนถัดไป" onClick={() => setView(vm === 11 ? [vy + 1, 0] : [vy, vm + 1])} style={sx('width: 36px; height: 36px; border: 0; border-radius: 8px; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #374151')}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                  </button>
                </div>
                <div style={sx('display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; text-align: center')}>
                  {WD.map((w) => <span key={w} style={sx('font-size: 12px; color: #6B7280; padding: 4px 0')}>{w}</span>)}
                  {cells.map((c) => c.blank
                    ? <span key={c.id} style={{ height: 36 }} />
                    : <button key={c.id} type="button" aria-label={c.aria} aria-pressed={c.edge} onClick={() => pickDay(c)} style={sx(c.style)}>{c.label}</button>)}
                </div>
                <p style={sx('margin: 0; font-size: 12px; color: #4B5563')}>{hintText}</p>
                <div style={sx('display: flex; justify-content: flex-end; gap: 8px')}>
                  <button type="button" onClick={() => { setStart(null); setEnd(null); setDs(null); setDe(null); setOpen(false); }} style={sx('font: inherit; font-size: 13px; min-height: 36px; padding: 0 14px; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; cursor: pointer')}>ล้าง</button>
                  <button type="button" disabled={!can} onClick={() => { if (can) { setStart(ds); setEnd(de || ds); setOpen(false); } }}
                    style={sx('font: inherit; font-size: 13px; font-weight: 600; min-height: 36px; padding: 0 18px; border: 0; border-radius: 8px; ' + (can ? 'background: #F6C945; color: #1E2235; cursor: pointer;' : 'background: #E5E7EB; color: #6B7280; cursor: not-allowed;'))}>ตกลง</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ตาราง */}
      <div style={sx('background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow-x: auto')}>
        <table style={sx('width: 100%; min-width: 1060px; table-layout: fixed; border-collapse: collapse; font-size: 14px; line-height: 1.5')}>
          <thead>
            <tr style={sx('text-align: left; color: #4B5563; background: #F9FAFB; font-size: 13px')}>
              <th scope="col" style={sx('padding: 12px 12px 12px 16px; font-weight: 500; width: 13.3%')}>วันที่ / เวลา</th>
              <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 11.2%')}>ผู้กระทำ</th>
              <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 12%')}>การกระทำ</th>
              <th scope="col" style={sx('padding: 12px; font-weight: 500; white-space: nowrap; width: 10.6%')}>รหัสลูกค้า</th>
              <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 9.2%')}>ลูกค้า</th>
              <th scope="col" style={sx('padding: 12px; font-weight: 500; width: 23.7%')}>ก่อน → หลัง</th>
              <th scope="col" style={sx('padding: 12px 16px 12px 12px; font-weight: 500; width: 19.9%')}>เหตุผล</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.t + r.act} style={sx('border-top: 1px solid #F3F4F6; vertical-align: top')}>
                <td style={sx('padding: 14px 12px 14px 16px; white-space: nowrap')}>{r.date}<br /><span style={sx('font-size: 12px; color: #4B5563')}>{r.time} น.</span></td>
                <td style={sx('padding: 14px 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis')}>{r.by}</td>
                <td style={sx('padding: 14px 12px; font-weight: 500')}>{r.act}</td>
                <td style={sx('padding: 14px 12px; white-space: nowrap; font-variant-numeric: tabular-nums; color: #374151')}>{r.accText}</td>
                <td style={sx('padding: 14px 12px')}>{r.target}</td>
                <td style={sx('padding: 14px 12px; overflow-wrap: anywhere')}>
                  <span style={sx('display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 8px; row-gap: 4px; align-items: baseline')}>
                    <span style={sx('font-size: 11px; font-weight: 600; color: #6B7280; background: #F3F4F6; border-radius: 4px; padding: 1px 0; text-align: center')}>ก่อน</span>
                    <span style={sx('color: #6B7280')}>{r.before}</span>
                    <span style={sx('font-size: 11px; font-weight: 600; color: #166534; background: #DCFCE7; border-radius: 4px; padding: 1px 0; text-align: center')}>หลัง</span>
                    <span style={sx('color: #1F2937; font-weight: 500')}>{r.after}</span>
                  </span>
                </td>
                <td style={sx('padding: 14px 16px 14px 12px; color: #374151; overflow-wrap: anywhere')}>{r.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <p role="status" style={sx('margin: 0; background: #FFFFFF; border: 1px dashed #D1D5DB; border-radius: 12px; padding: 20px; text-align: center; font-size: 14px; color: #4B5563')}>ไม่มีรายการในช่วงวันที่ที่เลือก</p>
      )}
    </AdminLayout>
  );
}
