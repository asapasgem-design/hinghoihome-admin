import { Icon } from "@/components/ui/Icon";

/** ปุ่มเลื่อนขึ้น/ลง — ทางเลือกแทนการลาก (จอสัมผัสลากไม่ได้) · ใส่ REVEAL ให้โผล่เฉพาะเมื่อชี้หรือโฟกัสแถว */
export function MoveButtons({ name, first, last, onMove, className = "" }: { name: string; first: boolean; last: boolean; onMove: (dir: -1 | 1) => void; className?: string }) {
  return (
    <span className={`flex shrink-0 ${className}`}>
      {([-1, 1] as const).map((dir) => {
        const end = dir < 0 ? first : last;
        return (
          // aria-disabled แทน disabled: เลื่อนจนสุดแล้วโฟกัสไม่หลุด
          <button
            key={dir}
            type="button"
            aria-disabled={end}
            onClick={() => !end && onMove(dir)}
            aria-label={`เลื่อน ${name} ${dir < 0 ? "ขึ้น" : "ลง"}`}
            title={dir < 0 ? "เลื่อนขึ้น" : "เลื่อนลง"}
            className="flex size-6 items-center justify-center rounded text-muted-strong hover:bg-line-soft hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-30 pointer-coarse:size-9 max-md:size-11"
          >
            <Icon name="chevronDown" size={18} className={dir < 0 ? "rotate-180" : ""} />
          </button>
        );
      })}
    </span>
  );
}

/** ใช้เมาส์บนจอใหญ่: ซ่อนไว้จนกว่าจะชี้หรือโฟกัสแถว (แถวต้องมี group/row) */
export const REVEAL = "md:pointer-fine:opacity-0 group-hover/row:opacity-100! group-focus-within/row:opacity-100!";
