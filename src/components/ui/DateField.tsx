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
const navCls = "flex size-11 items-center justify-center rounded-control text-muted-strong hover:bg-page disabled:text-line-input disabled:hover:bg-transparent md:size-9";
const pickCls = (on: boolean) =>
  `h-11 rounded-control text-[13px] md:h-9 ${on ? "bg-brand-yellow font-semibold text-on-yellow" : "text-ink hover:bg-page disabled:text-line-input disabled:hover:bg-transparent"}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
const addDaysTo = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * เลือกวันสิ้นสุด: ช่องวันที่ + ปฏิทินที่กางลงมาใต้ช่อง + ตัวเลือกด่วน
 * หัวปฏิทินแบบเดียวกับหน้าประวัติการแก้ไขของทีม: กดชื่อเดือนเพื่อเลือกเดือน แล้วกดปีเพื่อเลือกปี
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
  floating = false,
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
  /** ลอยทับเนื้อหาด้านล่างแทนการดันเลย์เอาต์ — ใช้เมื่อช่องอยู่ใน grid หลายคอลัมน์ที่ไม่อยากให้แถวสูงขึ้นตอนกางปฏิทิน */
  floating?: boolean;
}) {
  const id = useId();
  const minDay = startOfDay(new Date(min));
  const selected = value ? new Date(value) : null;

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"day" | "month" | "year">("day");
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLButtonElement>(null);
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

  // แถบบันทึกลอยอยู่ล่างจอ: เลื่อนให้เห็นปฏิทินครบ
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  const openCalendar = () => {
    setMode("day");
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

  const firstYear = minDay.getFullYear();
  // หน้าละ 12 ปี นับจากปีแรกที่เลือกได้
  const pageStart = firstYear + Math.floor((view.getFullYear() - firstYear) / 12) * 12;
  const years = Array.from({ length: 12 }, (_, i) => pageStart + i);
  const canGoPrev =
    mode === "day" ? new Date(view.getFullYear(), view.getMonth(), 0) >= minDay : mode === "month" ? view.getFullYear() > firstYear : pageStart > firstYear;
  // เลือกเดือน/ปีที่อยู่ก่อนวันแรกที่เลือกได้ = ไปเดือนแรกที่เลือกได้
  const showMonth = (year: number, month: number) => {
    const next = new Date(year, month, 1);
    const day = next < minDay ? minDay : next;
    setView(new Date(day.getFullYear(), day.getMonth(), 1));
    setFocusDay(day);
  };
  const step = (n: number) =>
    mode === "day" ? showMonth(view.getFullYear(), view.getMonth() + n) : showMonth(view.getFullYear() + n * (mode === "year" ? 12 : 1), view.getMonth());
  // เลือกเดือน/ปีแล้วปุ่มนั้นหายไป จึงย้ายโฟกัสไปที่หัวปฏิทิน (Esc ยังปิดได้)
  const choose = (year: number, month: number, next: "day" | "month") => {
    showMonth(year, month);
    setMode(next);
    titleRef.current?.focus();
  };
  const unit = mode === "day" ? "เดือน" : mode === "month" ? "ปี" : "12 ปี";
  const title =
    mode === "day" ? `${MONTHS[view.getMonth()]} ${view.getFullYear() + 543}` : mode === "month" ? `${view.getFullYear() + 543}` : `${pageStart + 543} – ${pageStart + 554}`;

  const presetOn = (p: string | null) => (p === null ? value === null : !!selected && sameDay(new Date(p), selected));

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="relative flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-semibold">
        {label}
      </span>

      <button
        id={`${id}-field`}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-cal`}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={`flex h-11 w-full items-center gap-2.5 rounded-xl border bg-surface px-4 text-left text-sm ${
          open ? "border-brand-focus" : "border-line-input"
        }`}
      >
        <Icon name="calendar" size={18} className="shrink-0 text-muted-strong" />
        <span className="flex-1">{selected ? `${prefix}${formatThaiDate(selected.toISOString())}` : emptyText}</span>
        <Icon name="chevronDown" size={18} strokeWidth={2} className={`text-muted-strong transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={`${id}-cal`}
          onKeyDown={onPanelKey}
          className={`w-full max-w-80 scroll-mb-40 rounded-card border border-line bg-surface p-3 shadow-[var(--popover-shadow)] ${floating ? "absolute top-full left-0 z-20 mt-2" : ""}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => step(-1)} disabled={!canGoPrev} aria-label={`${unit}ก่อนหน้า`} className={navCls}>
              <Icon name="chevronRight" size={18} strokeWidth={2} className="rotate-180" />
            </button>
            <button
              ref={titleRef}
              type="button"
              aria-label={`${title} · ${mode === "day" ? "เลือกเดือน" : mode === "month" ? "เลือกปี" : "กลับไปเลือกเดือน"}`}
              onClick={() => setMode(mode === "month" ? "year" : "month")}
              className="inline-flex h-11 items-center gap-1 rounded-control px-2.5 text-base font-semibold hover:bg-page md:h-9"
            >
              {title}
              <Icon name="chevronDown" size={16} strokeWidth={2} />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={`${unit}ถัดไป`} className={navCls}>
              <Icon name="chevronRight" size={18} strokeWidth={2} />
            </button>
          </div>

          {mode === "month" && (
            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  disabled={new Date(view.getFullYear(), i + 1, 0) < minDay}
                  aria-pressed={i === view.getMonth()}
                  onClick={() => choose(view.getFullYear(), i, "day")}
                  className={pickCls(i === view.getMonth())}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
          {mode === "year" && (
            <div className="grid grid-cols-3 gap-1.5">
              {years.map((y) => (
                <button key={y} type="button" aria-pressed={y === view.getFullYear()} onClick={() => choose(y, view.getMonth(), "month")} className={pickCls(y === view.getFullYear())}>
                  {y + 543}
                </button>
              ))}
            </div>
          )}

          {mode === "day" && (
          <table ref={gridRef} onKeyDown={onGridKey} className="w-full table-fixed border-separate border-spacing-y-0.5 text-center">
            <thead>
              <tr>
                {WEEKDAYS.map((w) => (
                  <th key={w.short} scope="col" abbr={w.long} className="pb-1 text-xs font-normal text-muted">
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
                          className={`flex h-11 w-full items-center justify-center rounded-control text-[13px] tabular-nums md:h-9 ${
                            isSel
                              ? "bg-brand-yellow font-semibold text-on-yellow"
                              : disabled
                                ? "text-line-input"
                                : "text-ink hover:bg-page"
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
          )}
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
              className={`h-11 rounded-lg px-3.5 text-sm whitespace-nowrap md:h-9 ${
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
