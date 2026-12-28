"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { CustomerPreview } from "./CustomerPreview";

type Props = Pick<React.ComponentProps<typeof CustomerPreview>, "packages" | "features" | "statuses"> & { onClose: () => void };
type Mode = "half" | "full";

const MODES: { id: Mode; label: string }[] = [
  { id: "half", label: "ครึ่งจอ" },
  { id: "full", label: "เต็มจอ" },
];

/** ตัวอย่างหน้าเว็บ — เต็มจอเป็น modal · ครึ่งจออยู่ด้านขวา หน้าแอดมินยังใช้ได้ */
export function PreviewDialog({ onClose, ...preview }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("full");
  const full = mode === "full";

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (full) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.show();
      document.documentElement.dataset.preview = "half"; // admin.css ดันหน้าแอดมินไปทางซ้าย
    }
    return () => {
      dialog.close();
      document.body.style.overflow = "";
      delete document.documentElement.dataset.preview;
    };
  }, [full]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // มีกล่องยืนยันเปิดซ้อนอยู่ ให้ Esc ปิดแค่กล่องนั้น
      if (e.key !== "Escape" || document.querySelectorAll("dialog[open]").length > 1) return;
      e.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-label="ตัวอย่างหน้าเว็บ"
      className={`fixed inset-y-0 right-0 m-0 h-dvh max-h-none max-w-none overflow-y-auto bg-page text-ink ${full ? "left-0 w-screen" : "left-auto z-45 w-(--preview-w) border-l border-line shadow-[-16px_0_40px_-24px_rgba(17,24,39,0.35)]"}`}
    >
      <div className={full ? "mx-auto w-full max-w-260 px-4 py-4" : ""}>
        {/* ปุ่มกลับอยู่เหนือกล่อง และติดบนเวลาเลื่อน */}
        <div className={`sticky top-0 z-10 bg-page ${full ? "pb-3" : "border-b border-line px-4 py-3 shadow-[0_8px_16px_-6px_rgba(17,24,39,0.18)]"}`}>
          <Button variant="primary" onClick={onClose}>
            <Icon name="arrowLeft" size={18} /> กลับ
          </Button>
        </div>
        <div className={full ? "rounded-card shadow-[0_12px_32px_-12px_rgba(17,24,39,0.25)]" : "p-3 [&>section]:shadow-[0_8px_24px_-10px_rgba(17,24,39,0.25)]"}>
        <CustomerPreview
          {...preview}
          fit
          actions={
            <div role="group" aria-label="ขนาดตัวอย่าง" className="flex rounded-control border border-line bg-page p-1">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={`h-9 rounded-[8px] px-3 text-sm ${mode === m.id ? "bg-surface font-semibold shadow-sm" : "text-muted-strong"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
        />
        </div>
      </div>
    </dialog>
  );
}
