"use client";

import { Select } from "@/components/ui";
import { KIND_LABEL, inPeriod, periodKeyOf, periodLabel, periodOptions, type Period, type PeriodKind } from "./period";

/** เลือกช่วงเวลา: ประเภท (เดือน/ไตรมาส/ปี) + ช่วง · ขนาดคงที่ ไม่เลื่อนไปมาเมื่อสลับ */
/** fill: ยืดเต็มความกว้าง (ใช้ในกล่องดาวน์โหลด) */
export function PeriodPicker({ value, onChange, yms, fill }: { value: Period; onChange: (p: Period) => void; yms: string[]; fill?: boolean }) {
  return (
    <span className={fill ? "grid gap-2" : "flex flex-wrap items-center gap-2"}>
      <Select
        label="ประเภทช่วงเวลา"
        value={value.kind}
        onChange={(e) => {
          const kind = e.target.value as PeriodKind;
          // สลับประเภทแล้วยังอยู่ช่วงเดิม: ใช้เดือนล่าสุดที่มีข้อมูลในช่วงที่เลือกอยู่
          const latest = yms.filter((ym) => inPeriod(value, ym)).pop() ?? yms[yms.length - 1];
          onChange({ kind, key: periodKeyOf(kind, latest) });
        }}
        className={fill ? "min-w-0" : "w-45"}
      >
        {(Object.keys(KIND_LABEL) as PeriodKind[]).map((k) => (
          <option key={k} value={k}>
            {KIND_LABEL[k]}
          </option>
        ))}
      </Select>
      <Select label="ช่วงเวลา" value={value.key} onChange={(e) => onChange({ kind: value.kind, key: e.target.value })} className={fill ? "min-w-0" : "w-45"}>
        {periodOptions(value.kind, yms).map((p) => (
          <option key={p.key} value={p.key}>
            {periodLabel(p)}
          </option>
        ))}
      </Select>
    </span>
  );
}
