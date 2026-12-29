"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";

/** ครอบป้ายแพ็กเกจ · ชี้ แตะ หรือโฟกัสแล้วแสดงฟีเจอร์ที่เปิดใช้ (หน้าตาเดียวกับกล่องในหน้าลูกค้า) */
export function PackageFeatures({ name, features, children }: { name: string; features: { key: string; name: string }[]; children: ReactNode }) {
  const [at, setAt] = useState<CSSProperties | null>(null);
  const tipId = useId();
  const show = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const left = Math.max(12, Math.min(r.left, window.innerWidth - 268));
    // ครึ่งล่างของจอ: เปิดขึ้นด้านบน ไม่ให้กล่องตกขอบ
    setAt(r.top > window.innerHeight / 2 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  const hide = () => setAt(null);
  // กล่องลอยอยู่กับที่ เลื่อนหน้าหรือลากแถวแล้วจะค้างผิดตำแหน่ง จึงปิดให้
  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("dragstart", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("dragstart", close);
    };
  }, [at]);
  return (
    <>
      <button type="button" aria-describedby={at ? tipId : undefined} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} className="flex max-w-full cursor-[inherit] rounded-md">
        {children}
      </button>
      {/* fixed: ตารางเลื่อนแนวนอนได้ ถ้าใช้ absolute กล่องจะถูกตัด */}
      {at && (
        <div id={tipId} role="tooltip" style={at} className="pointer-events-none fixed z-50 w-64 rounded-lg border border-line bg-surface px-3.5 py-3 text-left text-xs font-normal text-neutral-700 shadow-md">
          <b className="mb-1.5 block text-[13px] font-bold text-neutral-800">{name}</b>
          <ul className="flex flex-col gap-1">
            {features.length === 0 && <li className="text-muted">ไม่มีฟีเจอร์ที่เปิดใช้งาน</li>}
            {features.map((f) => (
              <li key={f.key} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="font-bold text-success">✓</span>
                {f.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
