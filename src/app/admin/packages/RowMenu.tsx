import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export type RowAction = { label: string; onClick: () => void; danger?: boolean };

const ITEM = 44; // สูงต่อรายการ (h-11)

/** เมนู ⋯ ท้ายแถว — popover ของเบราว์เซอร์: ไม่โดนการ์ดตัดขอบ · กดข้างนอกหรือ Esc เพื่อปิด */
export function RowMenu({ label, actions }: { label: string; actions: RowAction[] }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // เมนูลอยอยู่กับที่ เลื่อนหน้าแล้วจะหลุดจากปุ่ม จึงปิดให้
  useEffect(() => {
    if (!open) return;
    const close = () => menu.current?.hidePopover();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} aria-expanded={open} aria-label={label} title="ตัวเลือกเพิ่มเติม" className="ml-3 flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-strong hover:bg-line-soft hover:text-ink max-md:ml-1 max-md:size-11">
        <Icon name="more" size={20} strokeWidth={3} />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        onBeforeToggle={(e) => {
          if (e.newState !== "open" || !button.current) return;
          const r = button.current.getBoundingClientRect();
          const height = actions.length * ITEM + 14;
          const below = r.bottom + 4 + height <= window.innerHeight;
          e.currentTarget.style.top = `${below ? r.bottom + 4 : r.top - 4 - height}px`;
          e.currentTarget.style.right = `${document.documentElement.clientWidth - r.right}px`;
        }}
        onToggle={(e) => setOpen(e.newState === "open")}
        className="fixed inset-auto m-0 min-w-40 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-[var(--popover-shadow)]"
      >
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => {
              menu.current?.hidePopover();
              a.onClick();
            }}
            className={`flex h-11 w-full items-center rounded-lg px-3 text-left text-sm whitespace-nowrap ${a.danger ? "text-danger-strong hover:bg-danger-soft" : "hover:bg-line-soft"}`}
          >
            {a.label}
          </button>
        ))}
      </div>
    </>
  );
}
