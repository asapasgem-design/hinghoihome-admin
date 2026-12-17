"use client";

import { useState } from "react";
import Image from "next/image";
import * as api from "@/lib/data/api";
import type { MonthlyRevenue, PackageDef, Payment } from "@/lib/data/types";
import { Button, Select } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import type { Period } from "./period";
import { PeriodPicker } from "./PeriodPicker";
import { REPORT_PARTS, reportSheets, type ReportPart } from "./report";
import { downloadXlsx } from "./xlsx";

/** ภาพประกอบ 3 มิติ (ไฟล์ 200px แสดงที่ 144px) */
function ReportArt() {
  return <Image src="/revenue/download-report.png" alt="" width={144} height={144} unoptimized />;
}

/** กล่องตั้งค่าการดาวน์โหลด · เปิดเมื่อ mount · ช่วงเวลาเริ่มจากที่เลือกบนหน้า แก้ได้ */
export function DownloadModal({
  initialPeriod,
  months,
  payments,
  pkgs,
  onClose,
}: {
  initialPeriod: Period;
  months: MonthlyRevenue[];
  payments: Payment[];
  pkgs: PackageDef[];
  onClose: () => void;
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [part, setPart] = useState<ReportPart>("all");

  const filename = `hhh-revenue-${part}-${period.key}.xlsx`;

  return (
    <Modal
      open
      onClose={onClose}
      icon={<ReportArt />}
      title="ตั้งค่าการดาวน์โหลด"
      description="ไฟล์ที่ดาวน์โหลดจะเป็น Excel (.xlsx)"
      footer={
        <>
          <Button className="flex-1" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            data-autofocus
            onClick={() => {
              downloadXlsx(filename, reportSheets(part, { period, months, payments, pkgs, accountName: api.accountName, today: api.now() }));
              onClose();
            }}
          >
            ดาวน์โหลด
          </Button>
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        ช่วงเวลา
        <PeriodPicker value={period} onChange={setPeriod} yms={months.map((m) => m.month)} fill />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        ข้อมูลที่ดาวน์โหลด
        <Select label="ข้อมูลที่ดาวน์โหลด" value={part} onChange={(e) => setPart(e.target.value as ReportPart)} className="min-w-0">
          {(Object.keys(REPORT_PARTS) as ReportPart[]).map((k) => (
            <option key={k} value={k}>
              {REPORT_PARTS[k]}
            </option>
          ))}
        </Select>
      </label>

    </Modal>
  );
}
