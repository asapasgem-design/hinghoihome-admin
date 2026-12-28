"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import { formatThaiDate, formatThaiDateTime } from "@/lib/format";
import { ErrorState, LoadingState } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { loadRevenue, type RevenueData } from "@/app/admin/revenue/load";
import { parsePeriod, periodDates, periodLabel, type Period } from "@/app/admin/revenue/period";
import { HEAD_ROWS, REPORT_PARTS, reportSheets, type ReportPart } from "@/app/admin/revenue/report";
import type { Sheet } from "@/app/admin/revenue/xlsx";

/** ตัวอย่างก่อนพิมพ์ของรายงานรายได้ · หน้าตาเดียวกับ /audit/report · ข้อมูลชุดเดียวกับไฟล์ Excel */
export function ReportView() {
  const params = useSearchParams();
  const period = parsePeriod(params.get("period"), api.now());
  const p = params.get("part");
  const part: ReportPart = p === "summary" || p === "payments" ? p : "all";
  const query = useQuery(loadRevenue);

  return (
    <div className="pv-wrap flex min-h-screen flex-col bg-neutral-600">
      <div className="no-print sticky top-0 z-10 flex min-h-16 flex-wrap items-center justify-between gap-x-4 bg-navy-900 px-6 py-2 text-white">
        <Link href="/admin/revenue" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white!">
          <Icon name="chevronRight" size={18} className="rotate-180" />
          กลับไปรายได้
        </Link>
        <b className="text-[15px] font-semibold max-md:hidden">
          ตัวอย่างก่อนพิมพ์ <span className="font-normal text-neutral-300">· A4 แนวนอน</span>
        </b>
        {/* สองปุ่มเปิดหน้าต่างพิมพ์เดียวกัน (เลือก "บันทึกเป็น PDF" ได้ในนั้น) เหมือนหน้าประวัติการแก้ไข */}
        <span className="flex gap-2">
          <button type="button" disabled={query.status !== "success"} onClick={() => window.print()} className="pv-btn h-10 rounded-xl border border-[#5A6178] px-3.5 text-sm font-medium text-white disabled:opacity-50">
            บันทึกเป็น PDF
          </button>
          <button type="button" disabled={query.status !== "success"} onClick={() => window.print()} className="pv-btn inline-flex h-10 items-center gap-2 rounded-xl bg-brand-yellow px-4 text-sm font-semibold text-navy-900 disabled:opacity-50">
            <Icon name="print" size={16} strokeWidth={2} />
            พิมพ์
          </button>
        </span>
      </div>
      <div className="pv-pad flex overflow-x-auto print:overflow-visible px-6 pt-8 pb-10">
        <div className="pv-page m-auto flex print:m-0 print:min-h-0 print:w-full print:shrink print:p-0 min-h-[794px] w-[1123px] shrink-0 flex-col gap-5 bg-white px-12 pt-10 pb-8 text-ink shadow-xl">
          {query.status === "loading" && <LoadingState label="กำลังเตรียมรายงาน…" rows={7} />}
          {query.status === "error" && <ErrorState error={query.error} onRetry={query.reload} />}
          {query.status === "success" && <Report data={query.data} period={period} part={part} />}
        </div>
      </div>
    </div>
  );
}

function Report({ data, period, part }: { data: RevenueData; period: Period; part: ReportPart }) {
  const sheets = reportSheets(part, { period, ...data, accountName: api.accountName, today: api.now() });
  return (
    <>
      <header className="flex items-start justify-between gap-6 border-b-2 border-navy-900 pb-4">
        <div>
          <h1 className="text-xl font-bold">รายงานรายได้</h1>
          <p className="mt-0.5 text-xs text-muted-strong">ระบบหลังบ้าน Admin HHH · ยอดเป็นราคาที่ลูกค้าชำระจริงหลังหักส่วนลด · ข้อมูลตัวอย่าง</p>
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-right text-xs">
          <dt className="text-muted">พิมพ์เมื่อ</dt>
          <dd className="font-medium">{formatThaiDateTime(new Date().toISOString())} น.</dd>
          <dt className="text-muted">ผู้พิมพ์</dt>
          <dd className="font-medium">ตรี</dd>
        </dl>
      </header>
      <section aria-label="ตัวกรองของรายงาน" className="grid grid-cols-3 gap-3 text-xs">
        {[
          ["ข้อมูลในรายงาน", REPORT_PARTS[part]],
          ["ช่วงเวลา", periodLabel(period)],
          ["ช่วงวันที่", periodDates(period, api.now()).map(formatThaiDate).join(" – ")],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-page px-3 py-2.5">
            <span className="block text-muted">{label}</span>
            <b className="text-[13px] font-semibold">{value}</b>
          </div>
        ))}
      </section>
      {sheets.map((s) => <SheetTable key={s.name} sheet={s} />)}
      <footer className="mt-auto border-t border-line pt-3 text-[11px] text-muted">รายงานนี้สร้างจากระบบอัตโนมัติ</footer>
    </>
  );
}

function SheetTable({ sheet }: { sheet: Sheet }) {
  const [head, ...rest] = sheet.rows.slice(HEAD_ROWS);
  const body = rest.filter((r) => r.length > 1);
  const notes = rest.filter((r) => r.length === 1);
  // คอลัมน์ตัวเลขชิดขวาทั้งหัวและข้อมูล
  const numeric = head.map((_, c) => typeof body[0]?.[c] === "number");
  return (
    <section className="flex flex-col gap-2">
      <h2 className="break-after-avoid text-sm font-semibold">{sheet.name}</h2>
      <table className="w-full border-collapse text-xs leading-normal">
        <thead>
          <tr className="bg-navy-900 text-left text-white">
            <th scope="col" className="w-10 px-2.5 py-2 text-center font-medium">#</th>
            {head.map((h, c) => <th key={c} scope="col" className={`px-2.5 py-2 font-medium ${numeric[c] ? "text-right" : ""}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i} className={`break-inside-avoid border-b border-line ${r[0] === "รวม" ? "font-bold" : i % 2 ? "bg-page" : ""}`}>
              <td className="p-2.5 text-center text-muted">{r[0] === "รวม" ? "" : i + 1}</td>
              {r.map((v, c) => (
                <td key={c} className={`p-2.5 ${numeric[c] ? "text-right tabular-nums" : ""}`}>{typeof v === "number" ? v.toLocaleString("en-US") : v}</td>
              ))}
            </tr>
          ))}
          {body.length === 0 && <tr><td colSpan={head.length + 1} className="p-5 text-center text-muted">ไม่มีรายการในช่วงเวลานี้</td></tr>}
        </tbody>
      </table>
      {notes.map((n, i) => <p key={i} className="text-[11px] text-muted">{n[0]}</p>)}
    </section>
  );
}
