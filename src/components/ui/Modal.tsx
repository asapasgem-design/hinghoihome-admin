"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * กล่องยืนยัน — ใช้ <dialog> ของเบราว์เซอร์ จึงได้ focus trap, Esc ปิด
 * และกันคลิกพื้นหลังมาโดยตรง ไม่ต้องเขียนเอง
 * โฟกัสแรกไปที่ element ที่ใส่ data-autofocus (ถ้าไม่มี ใช้ปุ่มปิด)
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  wide,
  icon,
  iconWidth = 'sm',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  /** กว้างขึ้นสำหรับตาราง */
  wide?: boolean;
  /** ภาพประกอบด้านบน → หัวกล่องจัดกึ่งกลาง ไม่มีเส้นคั่น */
  icon?: ReactNode;
  /** ความกว้างตอนมีไอคอนประกอบ — "sm" (ค่าเริ่มต้น) สำหรับ dialog ยืนยันสั้นๆ, "md" สำหรับฟอร์มที่มีเนื้อหาเยอะ */
  iconWidth?: 'sm' | 'md';
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  // <dialog> กันโฟกัสหลังฉากให้แล้ว แต่ไม่กันสกรอลล์ — ล็อกเอง
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto ${wide ? "w-[min(60rem,calc(100vw-2rem))]" : icon && iconWidth === "sm" ? "w-[min(24rem,calc(100vw-2rem))]" : "w-[min(34rem,calc(100vw-2rem))]"} rounded-card border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-navy-900/45`}
    >
      <div className="flex max-h-[85vh] flex-col">
        <header
          className={
            icon
              ? "relative flex flex-col items-center gap-3 px-5.5 pt-8 pb-2 text-center"
              : "flex items-start gap-3 border-b border-line-soft px-5.5 pt-5 pb-4"
          }
        >
          {icon}
          <div className={icon ? "flex flex-col gap-1" : "flex min-w-0 flex-1 flex-col gap-1"}>
            <h2 className={icon ? "text-[22px] font-bold" : "text-[17px] font-semibold"}>{title}</h2>
            {description && <p className="text-sm text-muted-strong">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className={`${icon ? "absolute top-3 right-3" : "-mt-1.5 -mr-2"} flex size-11 shrink-0 items-center justify-center rounded-[10px] text-muted-strong hover:bg-page hover:text-ink`}
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="flex flex-col gap-4 overflow-y-auto px-5.5 py-4.5">{children}</div>

        {footer && <footer className={`flex flex-wrap gap-2.5 px-5.5 py-4 ${icon ? "pb-6" : "border-t border-line-soft"}`}>{footer}</footer>}
      </div>
    </dialog>
  );
}
