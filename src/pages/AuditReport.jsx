import { Link, useLocation } from 'react-router-dom';
import { sx } from '../lib/sx.js';
import { TM, key, rangeOf } from '../lib/thaiDate.js';
import { AUDIT_ROWS, TYPE_TEXT, splitRow } from '../data/audit.js';

// ตัวกรองเริ่มต้น (ใช้เมื่อเปิดหน้านี้ตรง ๆ โดยไม่ได้กดมาจากหน้าประวัติการแก้ไข)
const DEFAULTS = { start: [2026, 10, 1], end: [2026, 10, 12], type: 'all', actor: 'all', q: '' };

function nowThai() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return d.getDate() + ' ' + TM[d.getMonth()] + ' ' + (d.getFullYear() + 543) + ' ' + hh + ':' + mm + ' น.';
}

export default function AuditReport() {
  const { state } = useLocation();
  const f = { ...DEFAULTS, ...(state || {}) };
  const qq = (f.q || '').trim().toLowerCase();
  const rows = AUDIT_ROWS.filter((r) =>
    (f.type === 'all' || r.k === f.type) &&
    (f.actor === 'all' || r.by === f.actor) &&
    (!f.start || (key(r.d) >= key(f.start) && key(r.d) <= key(f.end || f.start))) &&
    (!qq || r.target.toLowerCase().includes(qq) || (r.acc || '').toLowerCase().includes(qq))
  ).map(splitRow);

  const chip = sx('background: #F9FAFB; border-radius: 8px; padding: 10px 12px');
  const chipLabel = sx('display: block; color: #6B7280');
  const chipValue = sx('font-size: 13px; font-weight: 600');
  const th = (w, extra = '') => sx('padding: 8px 10px; font-weight: 500; width: ' + w + ';' + extra);

  return (
    <div className="pv-wrap" style={sx('min-height: 100vh; background: #4B5060; display: flex; flex-direction: column')}>
      <div className="no-print" style={sx('position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 24px; height: 64px; background: #1E2235; color: #FFFFFF')}>
        <Link to="/audit" style={sx('display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 500')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          กลับไปประวัติการแก้ไข
        </Link>
        <b style={sx('font-size: 15px; font-weight: 600')}>ตัวอย่างก่อนพิมพ์ <span style={sx('font-weight: 400; color: #C7CCD8')}>· A4 แนวนอน · 1 หน้า</span></b>
        <span style={sx('display: flex; gap: 8px')}>
          <button type="button" className="pv-btn" onClick={() => window.print()} style={sx('font: inherit; font-size: 14px; font-weight: 500; height: 40px; padding: 0 14px; border: 1px solid #5A6178; border-radius: 8px; background: transparent; color: #FFFFFF; cursor: pointer')}>บันทึกเป็น PDF</button>
          <button type="button" className="pv-btn" onClick={() => window.print()} style={sx('font: inherit; font-size: 14px; font-weight: 600; height: 40px; padding: 0 16px; border: 0; border-radius: 8px; background: #F6C945; color: #1E2235; cursor: pointer; display: inline-flex; align-items: center; gap: 8px')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
            พิมพ์
          </button>
        </span>
      </div>

      <div className="pv-pad" style={sx('padding: 32px 24px 40px; display: flex; justify-content: center; overflow-x: auto')}>
        <div className="pv-page" style={sx('width: 1123px; min-height: 794px; flex: none; box-sizing: border-box; background: #FFFFFF; padding: 40px 48px 32px; display: flex; flex-direction: column; gap: 20px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35)')}>
          <header style={sx('display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 16px; border-bottom: 2px solid #1E2235')}>
            <div>
              <h1 style={sx('margin: 0; font-size: 20px; font-weight: 700')}>รายงานประวัติการแก้ไข</h1>
              <p style={sx('margin: 2px 0 0; font-size: 12px; color: #4B5563')}>ระบบหลังบ้าน Admin HHH · การแก้แพ็กเกจ และแพ็กเกจของลูกค้า</p>
            </div>
            <dl style={sx('margin: 0; display: grid; grid-template-columns: auto auto; column-gap: 12px; row-gap: 2px; font-size: 12px; text-align: right')}>
              <dt style={sx('color: #6B7280')}>พิมพ์เมื่อ</dt><dd style={sx('margin: 0; font-weight: 500')}>{nowThai()}</dd>
              <dt style={sx('color: #6B7280')}>ผู้พิมพ์</dt><dd style={sx('margin: 0; font-weight: 500')}>แอดมินมิ้น</dd>
            </dl>
          </header>

          <section aria-label="ตัวกรองของรายงาน" style={sx('display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; font-size: 12px')}>
            <div style={chip}><span style={chipLabel}>ช่วงวันที่</span><b style={chipValue}>{rangeOf(f.start, f.end)}</b></div>
            <div style={chip}><span style={chipLabel}>ประเภท</span><b style={chipValue}>{TYPE_TEXT[f.type]}</b></div>
            <div style={chip}><span style={chipLabel}>ผู้กระทำ</span><b style={chipValue}>{f.actor === 'all' ? 'ทั้งหมด' : f.actor}</b></div>
            <div style={chip}><span style={chipLabel}>จำนวนรายการ</span><b style={chipValue}>{rows.length} รายการ</b></div>
          </section>

          <table style={sx('width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 12px; line-height: 1.5')}>
            <thead>
              <tr style={sx('text-align: left; background: #1E2235; color: #FFFFFF')}>
                <th scope="col" style={th('8.6%', ' text-align: center')}>#</th>
                <th scope="col" style={th('11.1%')}>วันที่ / เวลา</th>
                <th scope="col" style={th('10%')}>ผู้กระทำ</th>
                <th scope="col" style={th('11.1%')}>การกระทำ</th>
                <th scope="col" style={th('9.4%')}>รหัสลูกค้า</th>
                <th scope="col" style={th('8.3%')}>ลูกค้า</th>
                <th scope="col" style={th('22.5%')}>ก่อน → หลัง</th>
                <th scope="col" style={th('18.9%')}>เหตุผล</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.t + r.act} style={sx('vertical-align: top; border-bottom: 1px solid #E5E7EB;' + (i % 2 ? ' background: #F9FAFB;' : ''))}>
                  <td style={sx('padding: 10px; text-align: center; color: #6B7280')}>{i + 1}</td>
                  <td style={sx('padding: 10px; white-space: nowrap')}>{r.date}<br /><span style={sx('color: #6B7280')}>{r.time} น.</span></td>
                  <td style={sx('padding: 10px')}>{r.by}</td>
                  <td style={sx('padding: 10px; font-weight: 600')}>{r.act}</td>
                  <td style={sx('padding: 10px; font-variant-numeric: tabular-nums')}>{r.accText}</td>
                  <td style={sx('padding: 10px')}>{r.target}</td>
                  <td style={sx('padding: 10px; overflow-wrap: anywhere')}><span style={sx('color: #6B7280')}>ก่อน: {r.before}</span><br /><span style={sx('font-weight: 500')}>หลัง: {r.after}</span></td>
                  <td style={sx('padding: 10px; color: #374151; overflow-wrap: anywhere')}>{r.why}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} style={sx('padding: 20px; text-align: center; color: #6B7280')}>ไม่มีรายการตามตัวกรองที่เลือก</td></tr>
              )}
            </tbody>
          </table>

          <div style={{ flex: '1 1 auto' }} />

          <footer style={sx('display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding-top: 12px; border-top: 1px solid #E5E7EB; font-size: 11px; color: #6B7280')}>
            <span>รายงานนี้สร้างจากระบบอัตโนมัติ · บันทึกประวัติแก้ไขหรือลบไม่ได้</span>
            <span>หน้า 1 / 1</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
