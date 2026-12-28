"use client";

import { useState } from "react";
import * as api from "@/lib/data/api";
import type { MonthlyRevenue, PackageDef, Payment } from "@/lib/data/types";
import { Button, ButtonLink, Select } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import type { Period } from "./period";
import { PeriodPicker } from "./PeriodPicker";
import { HEAD_ROWS, REPORT_PARTS, reportSheets, type ReportPart } from "./report";
import { downloadXlsx, type Sheet } from "./xlsx";

const PREVIEW_ROWS = 12;

/** ตัวอย่างข้อมูลในรายงาน — แท็บละตาราง แสดงแถวแรก ๆ */
function ReportPreview({ sheets }: { sheets: Sheet[] }) {
  const [active, setActive] = useState(0);
  const sheet = sheets[Math.min(active, sheets.length - 1)];
  const HEAD_AT = HEAD_ROWS;
  const shown = sheet.rows.slice(0, HEAD_AT + 1 + PREVIEW_ROWS);
  const hidden = sheet.rows.length - shown.length;
  const cols = Math.max(...sheet.rows.map((r) => r.length));
  return (
    <section aria-label="ตัวอย่างรายงาน" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">ตัวอย่างรายงาน</h3>
      <div className="overflow-hidden rounded-lg border border-neutral-300">
        <div role="tablist" aria-label="ตารางในรายงาน" className="flex gap-1 overflow-x-auto border-b border-neutral-300 bg-page px-2 pt-2">
          {sheets.map((sh, i) => (
            <button
              key={sh.name}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`h-9 shrink-0 rounded-t-lg border border-b-0 px-3 text-[13px] whitespace-nowrap ${i === active ? "border-neutral-300 bg-white font-semibold text-navy-900" : "border-transparent text-muted-strong hover:bg-white/60"}`}
            >
              {sh.name}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto bg-white">
          <table className="w-full border-collapse text-[13px]">
            <tbody>
              {shown.map((r, ri) => {
                const isHead = ri === HEAD_AT;
                const isMeta = ri < HEAD_AT;
                const isTotal = r[0] === "รวม";
                if (r.length === 1)
                  return (
                    <tr key={ri}>
                      <td colSpan={cols} className="px-2.5 py-1.5 text-muted-strong">{r[0]}</td>
                    </tr>
                  );
                return (
                  <tr key={ri} className={isHead ? "bg-neutral-100" : isTotal ? "bg-[#FFFBEB]" : ""}>
                    {Array.from({ length: isMeta ? 2 : cols }, (_, ci) => {
                      const v = r[ci];
                      return (
                        <td
                          key={ci}
                          colSpan={isMeta && ci === 1 ? cols - 1 : 1}
                          className={`border border-neutral-200 px-2.5 py-1.5 whitespace-nowrap ${isHead || isTotal ? "font-semibold" : ""} ${isMeta ? "border-0 text-muted-strong" : ""} ${typeof v === "number" ? "text-right tabular-nums" : ""}`}
                        >
                          {typeof v === "number" ? v.toLocaleString("th-TH") : v}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {hidden > 0 && <p className="border-t border-neutral-200 bg-page px-3 py-2 text-xs text-muted-strong">และอีก {hidden} แถวในรายงานจริง</p>}
      </div>
    </section>
  );
}

export type ExportFormat = "excel" | "pdf";

/** กล่องเลือกข้อมูลก่อน Export (Excel หรือ PDF) · เปิดเมื่อ mount · ช่วงเวลาเริ่มจากที่เลือกบนหน้า แก้ได้ */
export function DownloadModal({
  format,
  initialPeriod,
  months,
  payments,
  pkgs,
  onClose,
}: {
  format: ExportFormat;
  initialPeriod: Period;
  months: MonthlyRevenue[];
  payments: Payment[];
  pkgs: PackageDef[];
  onClose: () => void;
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [part, setPart] = useState<ReportPart>("all");

  const pdf = format === "pdf";
  const filename = `hhh-revenue-${part}-${period.key}.xlsx`;
  const sheets = reportSheets(part, { period, months, payments, pkgs, accountName: api.accountName, today: api.now() });

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={pdf ? "พิมพ์ / บันทึกเป็น PDF" : "ดาวน์โหลด Excel"}
      description={pdf ? "เลือกช่วงเวลาและข้อมูล แล้วดูตัวอย่างหน้ากระดาษก่อนพิมพ์ · A4 แนวนอน" : "เลือกช่วงเวลาและข้อมูล ดูตัวอย่างไฟล์ก่อนดาวน์โหลด · ไฟล์เป็น Excel (.xlsx)"}
      footer={
        <>
          <Button className="ml-auto" onClick={onClose}>
            ยกเลิก
          </Button>
          {pdf ? (
            <ButtonLink variant="primary" data-autofocus href={`/revenue/report?period=${period.key}&part=${part}`}>
              ดูตัวอย่างก่อนพิมพ์
            </ButtonLink>
          ) : (
            <Button
              variant="primary"
              data-autofocus
              onClick={() => {
                downloadXlsx(filename, sheets);
                onClose();
              }}
            >
              ดาวน์โหลด Excel
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        ช่วงเวลา
        <PeriodPicker value={period} onChange={setPeriod} yms={months.map((m) => m.month)} fill />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        ข้อมูลในรายงาน
        <Select label="ข้อมูลในรายงาน" value={part} onChange={(e) => setPart(e.target.value as ReportPart)} className="min-w-0">
          {(Object.keys(REPORT_PARTS) as ReportPart[]).map((k) => (
            <option key={k} value={k}>
              {k === "all" && !pdf ? "ทั้งหมด (แยก sheet)" : REPORT_PARTS[k]}
            </option>
          ))}
        </Select>
      </label>
      </div>

      <ReportPreview key={part} sheets={sheets} />
    </Modal>
  );
}
