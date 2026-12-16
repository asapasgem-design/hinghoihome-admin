"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

/** keyboard สำหรับ radiogroup: ลูกศรเลื่อนและเลือก (WAI-ARIA radio pattern) */
function useRadioKeys<K>(options: { key: K }[], value: K, onChange: (k: K) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const last = options.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i === 0 ? last : i - 1)
      : null;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next].key);
    refs.current[next]?.focus();
  };
  const tabIndex = (k: K, i: number) =>
    k === value || (i === 0 && !options.some((o) => o.key === value)) ? 0 : -1;
  return { refs, onKeyDown, tabIndex };
}

/** ตัวเลือกแบบแถบ (เช่น ตามแพ็กเกจ | เปิด | ปิด) */
export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
}: {
  label: string;
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  size?: "sm" | "md";
}) {
  const { refs, onKeyDown, tabIndex } = useRadioKeys(options, value, onChange);
  return (
    <span role="radiogroup" aria-label={label} className="inline-flex gap-0.5 rounded-[10px] bg-line-soft p-0.75">
      {options.map((o, i) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={tabIndex(o.key, i)}
            onClick={() => onChange(o.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`rounded-lg px-3 text-sm whitespace-nowrap ${size === "sm" ? "h-11 md:h-9" : "h-11"} ${
              on ? "bg-surface font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.15)]" : "font-medium text-muted-strong hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </span>
  );
}

/** ตัวเลือกแบบการ์ด (เช่น เลือกแพ็กเกจ, ระงับ/ลบ) */
export function RadioCards<K extends string>({
  label,
  options,
  value,
  onChange,
  className = "grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5",
  tone,
}: {
  label: string;
  options: { key: K; content: ReactNode }[];
  value: K;
  onChange: (k: K) => void;
  className?: string;
  tone?: (k: K) => "default" | "danger";
}) {
  const { refs, onKeyDown, tabIndex } = useRadioKeys(options, value, onChange);
  return (
    <div role="radiogroup" aria-label={label} className={className}>
      {options.map((o, i) => {
        const on = o.key === value;
        const danger = tone?.(o.key) === "danger";
        return (
          <button
            key={o.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={tabIndex(o.key, i)}
            onClick={() => onChange(o.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`flex flex-col gap-1 rounded-[14px] px-4 py-3.5 text-left transition ${
              on
                ? danger
                  ? "border-2 border-danger bg-danger-tint"
                  : "border-2 border-navy-900 bg-yellow-50"
                : "border border-line bg-surface hover:bg-page"
            }`}
          >
            {o.content}
          </button>
        );
      })}
    </div>
  );
}

/** ช่องตัวเลขพร้อมปุ่ม − / + (ค่าต่ำสุด min) */
export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 999,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const btn =
    "flex size-11 items-center justify-center rounded-[10px] border border-line-input bg-surface text-lg font-semibold hover:bg-page disabled:cursor-not-allowed disabled:text-line-input";
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className={btn} aria-label={`ลด ${label}`} disabled={value <= min} onClick={() => onChange(clamp(value - 1))}>
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          if (!Number.isNaN(n)) onChange(clamp(n));
        }}
        className="h-11 w-16 rounded-[10px] border border-line-input text-center text-[17px] font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={btn} aria-label={`เพิ่ม ${label}`} disabled={value >= max} onClick={() => onChange(clamp(value + 1))}>
        +
      </button>
    </span>
  );
}

/** สวิตช์เปิด/ปิด (role="switch") · changed = แก้แล้วแต่ยังไม่เผยแพร่ (กรอบเหลือง) */
export function Switch({
  label,
  checked,
  onChange,
  tone = "navy",
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  changed?: boolean;
  tone?: "navy" | "yellow";
  /** ดูอย่างเดียว (เช่น ยังไม่ได้กดแก้ไข) */
  disabled?: boolean;
}) {
  const onBg = tone === "yellow" ? "bg-brand-yellow" : "bg-navy-900";
  return (
    // พื้นที่กด 44px ตามเป้าสัมผัสขั้นต่ำ แม้ตัวสวิตช์จะเล็กกว่า
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className="group inline-flex h-11 min-w-11 items-center justify-center disabled:cursor-default"
    >
      <span
        className={`flex h-6.5 w-11.5 items-center rounded-full p-0.75 transition-colors ${checked ? `${onBg} justify-end` : "justify-start bg-line ring-1 ring-muted ring-inset"}`}
      >
        <span className="size-5 rounded-full bg-white shadow ring-1 ring-black/10" />
      </span>
    </button>
  );
}
