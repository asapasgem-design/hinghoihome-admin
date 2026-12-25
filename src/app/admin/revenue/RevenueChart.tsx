"use client";

import { useEffect, useRef, useState } from "react";
import { formatBaht } from "@/lib/format";
import { Segmented } from "@/components/ui/Choice";

export interface MonthPoint {
  label: string; // "ม.ค."
  full: string; // "มกราคม 2569"
  /** ยอดรายได้ต่อแพ็กเกจ (key = PackageKey) */
  values: Record<string, number>;
  total: number;
}

/** 1 เส้น = 1 แพ็กเกจที่มีรายได้ (สร้างจากรายการแพ็กเกจ รองรับแพ็กเกจที่แอดมินสร้างเพิ่ม) */
export interface Series {
  key: string;
  name: string;
  color: string;
  dash?: string;
  /** คำอธิบายต่อท้ายใน legend */
  note?: string;
}

/** สีเส้นที่กำหนดใน HANDOFF A4 — โปรใช้ #E9B500 ให้เห็นบนพื้นขาว · Enterprise เส้นประ */
export const FIXED_SERIES: Record<string, Omit<Series, "key" | "name">> = {
  pro: { color: "#E9B500" },
  premium: { color: "var(--hhh-navy)" },
  enterprise: { color: "#3F83F8", dash: "6 5", note: "รายได้ตามสัญญา มาเป็นก้อน" },
};

const val = (p: MonthPoint, k: string) => p.values[k] ?? 0;

type Mode = "bar" | "line";

function niceStep(max: number) {
  const raw = Math.max(max, 1) / 3;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  return Math.ceil(raw / p) * p;
}

const short = (n: number) => (n >= 1000 ? `${(Math.round(n / 100) / 10).toLocaleString("en-US")}k` : String(n));

export function RevenueChart({
  points,
  series,
  selected,
  onSelect,
  onBack,
  title,
  dates,
  unit,
}: {
  points: MonthPoint[];
  series: Series[];
  selected: number;
  onSelect: (i: number) => void;
  /** มีค่าเมื่อกำลังดูรายวันของสัปดาห์ → ปุ่มกลับไปรายสัปดาห์ */
  onBack?: () => void;
  title: string;
  /** "1 พ.ย. 2569 – 12 พ.ย. 2569" */
  dates: string;
  /** หน่วยของแต่ละแท่ง ใช้ในคำอธิบาย */
  unit: "เดือน" | "สัปดาห์" | "วัน";
}) {
  const [mode, setMode] = useState<Mode>("bar");
  const [hover, setHover] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // จอแคบ: กราฟเลื่อนแนวนอนได้ → เริ่มที่ฝั่งเดือนล่าสุด
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);
  const isLine = mode === "line";
  // ความสูงพื้นที่กราฟ (px) · โหมดเส้นเตี้ยกว่าเพราะมีคำอธิบายสีด้านล่าง → กรอบสูงใกล้กันทั้งสองโหมด
  const H = isLine ? 275 : 325;
  // แพ็กเกจที่เป็น 0 ตลอดช่วงไม่ต้องวาด (เส้นทับกันที่ 0 จนแยกไม่ออก)
  const shown = series.filter((s) => points.some((p) => val(p, s.key) > 0));
  const zero = series.length - shown.length;

  const max = isLine
    ? Math.max(0, ...points.flatMap((p) => shown.map((s) => val(p, s.key))))
    : Math.max(...points.map((p) => p.total));
  const step = niceStep(max);
  const top = step * 3;
  const y = (v: number) => H - (v / top) * H;
  const n = points.length;
  const xPct = (i: number) => ((i + 0.5) / n) * 100;

  const tip = hover !== null && hover < n ? hover : null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-55 flex-1 flex-col gap-0.5">
          <h2 className="text-lg font-semibold">{title}</h2>
          <span className="text-sm font-medium text-muted-strong">ตั้งแต่ {dates.replace(" – ", " ถึง ")}</span>
          {isLine && <span className="text-sm text-muted">กราฟเส้นแสดงรายได้ของแต่ละแพ็กเกจ</span>}
          {unit === "สัปดาห์" && <span className="text-sm text-muted">กดสัปดาห์เพื่อดูรายวัน</span>}
          {onBack && (
            <button type="button" onClick={onBack} className="h-11 self-start text-[13px] font-semibold text-link hover:text-link-hover md:h-7">
              ← กลับไปรายสัปดาห์
            </button>
          )}
        </div>
        <Segmented
          label="รูปแบบกราฟ"
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { key: "bar", label: "รายได้รวม" },
            { key: "line", label: "เทียบแพ็กเกจ" },
          ]}
        />
      </div>

      <div ref={scroller} className="overflow-x-auto">
        <div className="flex min-w-150 gap-2.5">
          {/* แกน y */}
          <div aria-hidden="true" className="relative mt-5.5 w-10 shrink-0 text-right text-xs text-muted" style={{ height: H }}>
            {[top, step * 2, step, 0].map((v) => (
              <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: y(v) }}>
                {short(v)}
              </span>
            ))}
          </div>

          <div className="relative flex-1">
            {/* เส้นกริด */}
            <div aria-hidden="true" className="absolute inset-x-0 top-5.5 flex flex-col justify-between" style={{ height: H }}>
              <span className="border-t border-dashed border-line" />
              <span className="border-t border-dashed border-line" />
              <span className="border-t border-dashed border-line" />
              <span className="border-t border-line-input" />
            </div>

            {/* เส้น (โหมดเทียบแพ็กเกจ) */}
            {isLine && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute z-1 inset-x-0 top-5.5 w-full overflow-visible"
                style={{ height: H }}
                viewBox={`0 0 ${n * 100} ${H}`}
                preserveAspectRatio="none"
              >
                <line x1={(selected + 0.5) * 100} x2={(selected + 0.5) * 100} y1={0} y2={H} stroke="var(--neutral-400)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
                {shown.map((s) => (
                  <path
                    key={s.key}
                    d={points.map((p, i) => `${i ? "L" : "M"}${(i + 0.5) * 100} ${y(val(p, s.key))}`).join(" ")}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2}
                    strokeDasharray={s.dash}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
            )}
            {isLine && (
              <div aria-hidden="true" className="pointer-events-none absolute z-1 inset-x-0 top-5.5" style={{ height: H }}>
                {points.map((p, i) =>
                  shown.map((s) => (
                    <span
                      key={`${i}-${s.key}`}
                      className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-white"
                      style={{ left: `${xPct(i)}%`, bottom: `${(val(p, s.key) / top) * 100}%`, background: s.color }}
                    />
                  )),
                )}
              </div>
            )}

            {/* คอลัมน์ต่อเดือน: แท่ง + พื้นที่กด/โฮเวอร์ */}
            {/* แถวสูงคงที่ + ห้ามหด: แท่งที่สูงเกือบเต็มไม่ดันทั้งแถวเลยเส้น 0 ลงมา */}
            <div className="relative grid pt-5.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gridTemplateRows: "minmax(0, 1fr)", height: H + 22 }}>
              {points.map((p, i) => {
                const on = i === selected;
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${p.full} รายได้รวม ${formatBaht(p.total)}`}
                    onClick={() => {
                      setHover(null);
                      onSelect(i);
                    }}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className={`group relative flex h-full flex-col items-center justify-end rounded-t-md ${isLine && (on || hover === i) ? "bg-line-soft/60" : ""}`}
                  >
                    {!isLine && (
                      <>
                        {/* แท่งเยอะ (รายวัน) ตัวเลขจะทับกัน → แสดงเฉพาะแท่งที่เลือก ดูค่าอื่นใน tooltip */}
                        {(n <= 12 || on) && <span className={`mb-1 shrink-0 text-xs whitespace-nowrap ${on ? "font-bold" : "font-medium"} text-ink`}>{short(p.total)}</span>}
                        <span
                          className={`w-[62%] max-w-11 shrink-0 rounded-t transition-colors ${on ? "bg-[#B88A00]" : "bg-brand-yellow group-hover:bg-[#E9B500] group-focus-visible:bg-[#E9B500]"}`}
                          style={{ height: Math.max(2, (p.total / top) * H) }}
                        />
                      </>
                    )}
                  </button>
                );
              })}

              {/* tooltip */}
              {tip !== null && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 rounded-control bg-navy-900 px-3 py-2.5 text-xs text-white shadow-lg"
                  style={{ left: `clamp(96px, ${xPct(tip)}%, calc(100% - 96px))` }}
                >
                  <span className="mb-1 block font-semibold">{points[tip].full}</span>
                  {shown.map((s) => (
                    <span key={s.key} className="flex items-center gap-1.5">
                      <span className="size-2 rounded-sm" style={{ background: s.color === "var(--hhh-navy)" ? "#FFFFFF" : s.color }} />
                      <span className="flex-1">{s.name}</span>
                      <span>{formatBaht(val(points[tip], s.key))}</span>
                    </span>
                  ))}
                  <span className="mt-1 flex justify-between border-t border-white/20 pt-1 font-semibold">
                    <span>รวม</span>
                    <span>{formatBaht(points[tip].total)}</span>
                  </span>
                </div>
              )}
            </div>

            {/* ชื่อเดือน */}
            <div className="mt-1.5 grid gap-0.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
              {points.map((p, i) => {
                const on = i === selected;
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={on}
                    aria-label={`เลือก ${p.full}`}
                    onClick={() => {
                      setHover(null);
                      onSelect(i);
                    }}
                    className={`h-8 rounded-lg text-xs ${on ? "bg-pro-soft font-bold" : "font-medium text-muted-strong hover:bg-line-soft"}`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {isLine && (
              <div className="flex flex-wrap gap-x-4.5 gap-y-1 pt-3 text-xs text-muted-strong">
                {shown.map((s) => (
                  <span key={s.key} className="flex items-center gap-1.5">
                    <svg width="22" height="6" aria-hidden="true">
                      <line x1="1" x2="21" y1="3" y2="3" stroke={s.color} strokeWidth="3" strokeDasharray={s.dash} strokeLinecap="round" />
                    </svg>
                    {s.name}
                    {s.note && ` (${s.note})`}
                  </span>
                ))}
                {zero > 0 && <span>{shown.length ? `อีก ${zero} แพ็กเกจไม่มีรายได้ในช่วงนี้` : "ไม่มีรายได้ในช่วงนี้"}</span>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
