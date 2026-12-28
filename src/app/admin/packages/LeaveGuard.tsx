"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { dialogBox, ghostBtn } from "@/components/customers-ui";
import { Button } from "@/components/ui";
import { sx } from "@/lib/sx";

/** Navigation API (ยังไม่มีใน type ของ TypeScript) — ใช้ดักปุ่มย้อนกลับของเบราว์เซอร์ */
type TraverseEvent = Event & { navigationType: string; destination: { key: string } };
const navigationApi = () => (window as unknown as { navigation?: EventTarget & { traverseTo(key: string): unknown } }).navigation;

/**
 * ถามก่อนออกจากหน้าเมื่อมีสิ่งที่ยังไม่บันทึก: กดลิงก์ในเว็บ, ปุ่มย้อนกลับ, ปิด/รีเฟรชแท็บ
 * หน้าตาเดียวกับกล่อง "ออกจากระบบ?" ใน Topbar แต่ปุ่มหลักเป็นสีเหลืองเหมือนกล่องอื่นในหน้าแพ็กเกจ
 * shortcut: ปุ่มย้อนกลับดักได้เฉพาะเบราว์เซอร์ที่มี Navigation API, และไม่ดัก router.push (เช่น ออกจากระบบ)
 */
export function LeaveGuard({ when, message }: { when: boolean; message: string }) {
  const router = useRouter();
  const [leave, setLeave] = useState<{ go: () => void } | null>(null);
  const leaving = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (leave && !dialog.current?.open) dialog.current?.showModal();
  }, [leave]);

  useEffect(() => {
    if (!when) return;
    leaving.current = false;
    const nav = navigationApi();
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a?.href || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      e.preventDefault(); // next/link ไม่เปลี่ยนหน้าเมื่อถูก preventDefault
      setLeave({ go: () => router.push(url.pathname + url.search + url.hash) });
    };
    const onTraverse = (e: Event) => {
      const { navigationType, destination } = e as TraverseEvent;
      if (leaving.current || navigationType !== "traverse" || !e.cancelable) return;
      e.preventDefault();
      setLeave({ go: () => nav?.traverseTo(destination.key) });
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onUnload);
    nav?.addEventListener("navigate", onTraverse);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onUnload);
      nav?.removeEventListener("navigate", onTraverse);
    };
  }, [when, router]);

  if (!leave) return null;
  return (
    <dialog ref={dialog} role="alertdialog" aria-labelledby="leave-title" aria-describedby="leave-desc" onClose={() => setLeave(null)} className="m-auto max-w-[calc(100vw-2rem)] overflow-visible bg-transparent p-0 backdrop:bg-[rgb(17_25_40/0.5)]">
      <div style={sx(dialogBox.replace("width: 460px", "width: 400px"))}>
        <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-xl bg-yellow-100 text-yellow-700">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
        </span>
        <div>
          <h2 id="leave-title" className="text-xl leading-normal font-semibold text-neutral-900">ออกจากหน้านี้?</h2>
          <p id="leave-desc" className="mt-1.5 text-sm leading-normal text-neutral-600">{message}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} style={sx(ghostBtn)}>ยกเลิก</button>
          <Button variant="primary" onClick={() => { leaving.current = true; dialog.current?.close(); leave.go(); }}>ออกจากหน้านี้</Button>
        </div>
      </div>
    </dialog>
  );
}
