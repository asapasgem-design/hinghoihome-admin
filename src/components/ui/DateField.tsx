"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatThaiDate } from "@/lib/format";
import { Icon } from "./Icon";

const WEEKDAYS = [
  { short: "อา", long: "อาทิตย์" },
  { short: "จ", long: "จันทร์" },
  { short: "อ", long: "อังคาร" },
  { short: "พ", long: "พุธ" },
  { short: "พฤ", long: "พฤหัสบดี" },
  { short: "ศ", long: "ศุกร์" },
  { short: "ส", long: "เสาร์" },
];

const MONTHS = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("th-TH", { month: "long" }).format(new Date(2000, i, 1)));
const selectCls = "h-9 rounded-[10px] border border-line-input bg-surface px-2 text-[15px] font-semibold focus:border-navy-900";

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
const addDaysTo = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * เลือกวันสิ้นสุด: ช่องวันที่ + ปฏิทินที่กางลงมาใต้ช่อง + ตัวเลือกด่วน
 * value = ISO (สิ้นวันตามเวลาเครื่อง) หรือ null = ไม่มีกำหนด
 * ปฏิทินกางในหน้าแทนการลอย จึงไม่ถูกตัดขอบเมื่ออยู่ใน modal ที่เลื่อนได้
 */
export function DateField({
  label,
  value,
  onChange,
  min,
  presets = [],
  prefix = "ถึง ",
  emptyText = "ไม่มีกำหนด",
}: {
  label: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  /** วันแรกที่เลือกได้ (ISO) */
  min: string;
  presets?: { label: string; value: string | null }[];
  /** คำนำหน้าวันที่ในช่อง */
  prefix?: string;
  /** ข้อความเมื่อยังไม่เลือกวัน */
  emptyText?: string;
}) {
  const id = useId();
  const minDay = startOfDay(new Date(min));
  const selected = value ? new Date(value) : null;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const base = selected ?? minDay;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  // วันที่ถือโฟกัสในตาราง (roving tabindex)
  const [focusDay, setFocusDay] = useState<Date>(() => (selected && selected >= minDay ? selected : minDay));
  const gridRef = useRef<HTMLTableElement>(null);
  const wantFocus = useRef(false);

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${keyOf(focusDay)}"]`)?.focus();
  }, [focusDay, view]);

  const openCalendar = () => {
    const start = selected && selected >= minDay ? selected : minDay;
    setFocusDay(start);
    setView(new Date(start.getFullYear(), start.getMonth(), 1));
    setOpen(true);
  };

  const pick = (d: Date) => {
    onChange(endOfDay(d).toISOString());
    setOpen(false);
  };

  const moveFocus = (d: Date) => {
    const next = d < minDay ? minDay : d;
    wantFocus.current = true;
    setFocusDay(next);
    if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) {
      setView(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const onGridKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      moveFocus(addDaysTo(focusDay, step));
    }
  };

  const onPanelKey = (e: KeyboardEvent) => {
    // Esc ปิดแค่ปฏิทิน ไม่ปิด modal ที่ครอบอยู่
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      document.getElementById(`${id}-field`)?.focus();
    }
  };

  // ช่องว่างก่อนวันที่ 1 + วันในเดือน แบ่งเป็นแถวละ 7
  const lead = view.getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const canGoPrev = new Date(view.getFullYear(), view.getMonth(), 0) >= minDay;
  const shiftMonth = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));

  const firstYear = minDay.getFullYear();
  const lastYear = Math.max(firstYear + 10, view.getFullYear());
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
  // เลือกเดือน/ปีที่อยู่ก่อนวันแรกที่เลือกได้ = ไปเดือนแรกที่เลือกได้
  const showMonth = (year: number, month: number) => {
    const next = new Date(year, month, 1);
    const day = next < minDay ? minDay : next;
    setView(new Date(day.getFullYear(), day.getMonth(), 1));
    setFocusDay(day);
  };

  const presetOn = (p: string | null) => (p === null ? value === null : !!selected && sameDay(new Date(p), selected));

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-semibold">
        {label}
      </span>

      <button
        id={`${id}-field`}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-cal`}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={`flex h-11 w-full items-center gap-2.5 rounded-control border bg-surface px-3.5 text-left text-[15px] ${
          open ? "border-navy-900" : "border-line-input"
        }`}
      >
        <Icon name="calendar" size={18} className="shrink-0 text-muted-strong" />
        <span className="flex-1">{selected ? `${prefix}${formatThaiDate(selected.toISOString())}` : emptyText}</span>
        <Icon name="chevronDown" size={18} strokeWidth={2} className={`text-muted-strong transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={`${id}-cal`}
          onKeyDown={onPanelKey}
          className="rounded-card border border-line bg-surface px-3 pt-3 pb-2 shadow-[0_6px_20px_rgb(31_42_55/0.08)]"
        >
          <div className="mb-1 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={!canGoPrev}
              aria-label="เดือนก่อนหน้า"
              className="flex size-11 items-center justify-center rounded-[10px] text-navy-900 hover:bg-page disabled:text-line-input disabled:hover:bg-transparent"
            >
              <Icon name="arrowLeft" size={22} strokeWidth={2.2} />
            </button>
            <span className="flex gap-1.5">
              <select aria-label="เดือน" value={view.getMonth()} onChange={(e) => showMonth(view.getFullYear(), Number(e.target.value))} className={selectCls}>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i} disabled={new Date(view.getFullYear(), i + 1, 0) < minDay}>{m}</option>
                ))}
              </select>
              <select aria-label="ปี (พ.ศ.)" value={view.getFullYear()} onChange={(e) => showMonth(Number(e.target.value), view.getMonth())} className={selectCls}>
                {years.map((y) => (
                  <option key={y} value={y}>{y + 543}</option>
                ))}
              </select>
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="เดือนถัดไป"
              className="flex size-11 items-center justify-center rounded-[10px] text-navy-900 hover:bg-page"
            >
              <Icon name="arrowRight" size={22} strokeWidth={2.2} />
            </button>
          </div>

          <table ref={gridRef} onKeyDown={onGridKey} className="w-full table-fixed border-separate border-spacing-y-1 text-center">
            <thead>
              <tr>
                {WEEKDAYS.map((w) => (
                  <th key={w.short} scope="col" abbr={w.long} className="pb-1 text-[13px] font-semibold text-muted">
                    {w.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week, wi) => (
                <tr key={wi}>
                  {week.map((d, di) => {
                    if (!d) return <td key={di} />;
                    const disabled = d < minDay;
                    const isSel = !!selected && sameDay(d, selected);
                    const focusable = sameDay(d, focusDay);
                    return (
                      <td key={di}>
                        <button
                          type="button"
                          data-day={keyOf(d)}
                          disabled={disabled}
                          tabIndex={focusable ? 0 : -1}
                          aria-pressed={isSel}
                          aria-label={formatThaiDate(d.toISOString())}
                          onClick={() => pick(d)}
                          onFocus={() => !sameDay(d, focusDay) && setFocusDay(d)}
                          className={`mx-auto flex size-11 items-center justify-center rounded-[10px] text-[15px] tabular-nums ${
                            isSel
                              ? "bg-brand-yellow font-bold text-on-yellow"
                              : disabled
                                ? "font-medium text-line-input"
                                : "font-semibold text-ink hover:bg-page"
                          }`}
                        >
                          {d.getDate()}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap gap-2 empty:hidden">
        {presets.map((p) => {
          const on = presetOn(p.value);
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={on}
              onClick={() => {
                onChange(p.value);
                setOpen(false);
              }}
              className={`h-11 rounded-[10px] px-3.5 text-sm whitespace-nowrap md:h-9 ${
                on ? "bg-brand-yellow font-semibold text-on-yellow" : "bg-line-soft font-medium text-ink hover:bg-line"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
