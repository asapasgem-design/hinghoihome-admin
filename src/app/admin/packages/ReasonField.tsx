import { useId } from "react";

const QUICK_REASONS = ["ปรับราคา", "จัดโปรโมชัน", "ปิดแพ็กเกจเก่า", "แก้ข้อมูลผิด"];

/** เหตุผล (บังคับ) — กดปุ่มเพื่อเติม แล้วแก้ต่อหรือพิมพ์เองได้ */
export function ReasonField({ value, onChange, className = "" }: { value: string; onChange: (v: string) => void; className?: string }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">
        เหตุผล <span className="text-danger-strong" aria-hidden="true">*</span>
      </label>
      <div role="group" aria-label="เหตุผลที่ใช้บ่อย" className="flex flex-wrap gap-2">
        {QUICK_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={value === r}
            onClick={() => onChange(r)}
            className={`min-h-11 rounded-full border px-3.5 text-[13px] md:min-h-9 ${value === r ? "border-brand-yellow bg-brand-yellow font-semibold text-on-yellow" : "border-neutral-200 bg-surface text-ink hover:bg-page"}`}
          >
            {r}
          </button>
        ))}
      </div>
      <textarea
        id={id}
        data-autofocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        required
        placeholder="กดเลือกด้านบน หรือพิมพ์เอง"
        className="rounded-xl border border-line-input bg-surface px-4 py-2.5 text-sm focus:border-brand-focus"
      />
      <span className="text-xs text-muted-strong">บันทึกในประวัติการแก้ไขพร้อมชื่อผู้แก้</span>
    </div>
  );
}
