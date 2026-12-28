import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import type { ExportFormat } from "./DownloadModal";

const ITEMS: { format: ExportFormat; label: string; hint: string }[] = [
  { format: "pdf", label: "พิมพ์ / บันทึกเป็น PDF", hint: "ดูตัวอย่างรายงานก่อนพิมพ์" },
  { format: "excel", label: "ดาวน์โหลด Excel (.xlsx)", hint: "จัดหัวตารางและความกว้างคอลัมน์ให้แล้ว" },
];

/** ปุ่ม Export รายงาน + เมนู แบบเดียวกับหน้าประวัติการแก้ไข */
export function ExportMenu({ onPick }: { onPick: (format: ExportFormat) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // ปิดเมื่อคลิกข้างนอก หรือกด Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <Button aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="download" size={16} />
        Export รายงาน
        <Icon name="chevronDown" size={16} />
      </Button>
      {open && (
        <div className="absolute top-full right-0 z-40 mt-1.5 flex w-65 flex-col rounded-xl border border-line bg-surface p-1.5 shadow-[var(--popover-shadow)] max-md:right-auto max-md:left-0">
          {ITEMS.map((it) => (
            <button
              key={it.format}
              type="button"
              className="exp-item flex flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left"
              onClick={() => {
                setOpen(false);
                onPick(it.format);
              }}
            >
              <b className="text-sm font-semibold text-neutral-800">{it.label}</b>
              <span className="text-xs text-muted">{it.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
