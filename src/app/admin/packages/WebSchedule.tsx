"use client";

import { useState } from "react";
import { now } from "@/lib/data/api";
import { webState, type WebWindow } from "@/lib/domain";
import { formatThaiDateTime } from "@/lib/format";
import { Switch } from "@/components/ui/Choice";
import { DateField } from "@/components/ui/DateField";

type Mode = "always" | "range";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// ช่องกรอกใช้เวลาไทยเสมอ ไม่ขึ้นกับเขตเวลาของเครื่อง
const toInput = (iso?: string) => (iso ? new Date(Date.parse(iso) + 7 * HOUR).toISOString().slice(0, 16) : "");
const toIso = (local: string) => (local ? `${local}:00+07:00` : undefined);
/** สิ้นวันที่ n นับวันเริ่มเป็นวันที่ 1 */
const endAfter = (from: string | undefined, days: number) => toIso(`${toInput(new Date(Date.parse(from ?? now()) + (days - 1) * DAY).toISOString()).slice(0, 10)}T23:59`);

/** ครบ 1 ปี = วันก่อนวันครบรอบ */
const endAfterYear = (from: string | undefined) => {
  const [y, m, d] = toInput(from ?? now()).slice(0, 10).split("-").map(Number);
  return toIso(`${new Date(Date.UTC(y + 1, m - 1, d - 1)).toISOString().slice(0, 10)}T23:59`);
};

/** แก้ช่วงให้สิ้นสุดอยู่หลังวันเริ่มเสมอ: เลื่อนวันเริ่ม = เลื่อนวันสิ้นสุดตาม · เลือกวันสิ้นสุดเร็วไป = สิ้นวันแรกที่เป็นไปได้ */
function fixRange(prev: WebWindow, next: WebWindow): WebWindow {
  const { webFrom, webUntil } = next;
  const floor = webFrom && Date.parse(webFrom) > Date.parse(now()) ? webFrom : now();
  if (!webUntil || Date.parse(webUntil) > Date.parse(floor)) return next;
  const length = prev.webFrom && prev.webUntil ? Date.parse(prev.webUntil) - Date.parse(prev.webFrom) : 0;
  const moved = webFrom && webFrom !== prev.webFrom && length > 0;
  return { ...next, webUntil: moved ? new Date(Date.parse(webFrom) + length).toISOString() : toIso(`${toInput(floor).slice(0, 10)}T23:59`) };
}

// DateField ทำงานตามวันของเครื่อง จึงแปลงเป็นเที่ยงของวันเดียวกับวันตามเวลาไทย
const toPicker = (iso?: string) => (iso ? new Date(`${toInput(iso).slice(0, 10)}T12:00`).toISOString() : null);
const fromPicker = (picked: string | null, time: string) => {
  if (!picked) return undefined;
  const d = new Date(picked);
  const two = (n: number) => String(n).padStart(2, "0");
  return toIso(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${time}`);
};

/** ข้อผิดพลาดของช่วงเวลา · null = ใช้ได้ */
export function scheduleError(w: WebWindow): string | null {
  if (!w.showOnWeb || !w.webUntil) return null;
  if (w.webFrom && Date.parse(w.webUntil) <= Date.parse(w.webFrom)) return "วันสิ้นสุดต้องอยู่หลังวันเริ่มแสดง";
  if (webState(w, now()) === "ended") return "วันสิ้นสุดผ่านไปแล้ว";
  return null;
}

const MODES: { key: Mode; label: string }[] = [
  { key: "always", label: "ไม่มีวันสิ้นสุด" },
  { key: "range", label: "ตั้งช่วงเวลา" },
];

/** การแสดงบนเว็บ: สวิตช์เปิด/ปิด (ถ้าอนุญาต) + ไม่มีวันสิ้นสุด / ตั้งช่วงเวลา */
export function WebSchedule({ value, onChange, allowOff = false }: { value: WebWindow; onChange: (w: WebWindow) => void; allowOff?: boolean }) {
  const [range, setRange] = useState(!!(value.webFrom || value.webUntil));
  // หมดช่วงแล้วแสดงเป็นปิด จนกว่าจะเปิดใหม่
  const [lapsed, setLapsed] = useState(() => allowOff && webState(value, now()) === "ended");
  const on = !lapsed && value.showOnWeb;
  const mode: Mode = range ? "range" : "always";
  const { webFrom, webUntil } = value;
  const change = (patch: Partial<WebWindow>) => onChange(fixRange(value, { ...value, ...patch }));

  const toggle = (show: boolean) => {
    setRange(false);
    setLapsed(false);
    onChange({ showOnWeb: show, webFrom: undefined, webUntil: undefined });
  };

  const pick = (m: Mode) => {
    if (m === mode) return;
    setRange(m === "range");
    if (m === "always") return onChange({ showOnWeb: true, webFrom: undefined, webUntil: undefined });
    const from = toIso(`${toInput(now()).slice(0, 10)}T00:00`);
    onChange({ showOnWeb: true, webFrom: from, webUntil: endAfter(from, 30) });
  };

  const input = "h-11 w-full rounded-control border border-line-input bg-surface px-3 text-[15px] focus:border-navy-900";
  return (
    <div className="flex flex-col gap-3">
      {allowOff && (
        <div className="flex items-center gap-3">
          <span className="flex flex-1 flex-col">
            <span className="text-sm font-semibold">แสดงบนหน้าเว็บ</span>
            <span className="text-[13px] text-muted-strong">{!on ? "ลูกค้าไม่เห็นแพ็กเกจนี้" : range ? "ลูกค้าเห็นตามช่วงเวลาที่ตั้ง" : "ลูกค้าเห็นแพ็กเกจนี้"}</span>
          </span>
          <Switch label="แสดงบนหน้าเว็บ" tone="yellow" checked={on} onChange={toggle} />
        </div>
      )}
      {/* ปุ่มเลือกแบบเดียวกับหน้าลูกค้าของทีม: ที่เลือกเป็นพื้นเหลือง */}
      {on && (
        <div role="group" aria-label="ระยะเวลาแสดงบนเว็บ" className="flex gap-1 rounded-control border border-line bg-page p-1">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={mode === m.key}
              onClick={() => pick(m.key)}
              className={`h-10 flex-1 rounded-control text-sm font-semibold transition ${mode === m.key ? "bg-brand-yellow text-on-yellow" : "text-muted-strong hover:bg-surface"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      {lapsed && webUntil && <p className="text-[13px] text-muted-strong">หมดช่วงแสดงเมื่อ {formatThaiDateTime(webUntil)} น.</p>}
      {on && range && (
        <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-page p-4">
          <DateTime
            label="เริ่มแสดง"
            prefix="เริ่ม "
            emptyText="เริ่มทันที"
            value={webFrom}
            fallbackTime="00:00"
            min={webFrom && Date.parse(webFrom) < Date.parse(now()) ? webFrom : now()}
            onChange={(v) => change({ webFrom: v })}
          />
          <DateTime
            label="สิ้นสุด"
            emptyText="ไม่มีวันสิ้นสุด"
            value={webUntil}
            fallbackTime="23:59"
            min={webFrom ?? now()}
            presets={[
              { label: "7 วัน", value: toPicker(endAfter(webFrom, 7)) },
              { label: "30 วัน", value: toPicker(endAfter(webFrom, 30)) },
              { label: "1 ปี", value: toPicker(endAfterYear(webFrom)) },
              { label: "ไม่มีวันสิ้นสุด", value: null },
            ]}
            onChange={(v) => change({ webUntil: v })}
          />
          <p aria-live="polite" className="text-sm">
            แสดง{webFrom ? `ตั้งแต่ ${formatThaiDateTime(webFrom)} น.` : "ทันที"} {webUntil ? `ถึง ${formatThaiDateTime(webUntil)} น.` : "ไม่มีวันสิ้นสุด"}
          </p>
        </div>
      )}
    </div>
  );
}

/** วันที่ (ปฏิทินของระบบ) + เวลาแบบพิมพ์ตัวเลข */
function DateTime({ label, value, fallbackTime, min, onChange, ...date }: { label: string; value?: string; fallbackTime: string; min: string; onChange: (iso?: string) => void } & Pick<React.ComponentProps<typeof DateField>, "presets" | "prefix" | "emptyText">) {
  const time = value ? toInput(value).slice(11) : fallbackTime;
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <DateField {...date} label={label} value={toPicker(value)} min={min} onChange={(picked) => onChange(fromPicker(picked, time))} />
      </div>
      <label className="flex w-24 shrink-0 flex-col gap-2">
        <span className="text-sm font-semibold">เวลา</span>
        <input
          type="time"
          aria-label={`เวลา${label}`}
          value={value ? time : ""}
          disabled={!value}
          onChange={(e) => e.target.value && onChange(fromPicker(toPicker(value), e.target.value))}
          className="h-11 w-full rounded-control border border-line-input bg-surface px-3 text-center text-[15px] tabular-nums focus:border-navy-900 disabled:bg-line-soft disabled:text-muted [&::-webkit-calendar-picker-indicator]:hidden"
        />
      </label>
    </div>
  );
}
