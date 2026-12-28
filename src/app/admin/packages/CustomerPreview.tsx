"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { now, type PackageDraft } from "@/lib/data/api";
import type { PackageKey } from "@/lib/data/types";
import { PACKAGE_COLORS, periodMonths, pricePeriodLabel, webState } from "@/lib/domain";
import { Icon } from "@/components/ui/Icon";

/** ไอคอนหิ่งห้อยมุมขวาบน: วงแหวน + รัศมีเรืองแสง + โลโก้ (ตกแต่งอย่างเดียว) */
export function FireflyMark({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "-top-10 -right-10 size-36" : "-top-9 -right-9 size-32";
  const img = size === "lg" ? "size-20" : "size-18";
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute flex items-center justify-center ${box}`}>
      <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(252,211,38,0.45)_0%,rgba(252,211,38,0.18)_50%,rgba(252,211,38,0)_72%)]" />
      <span className="absolute inset-2 rounded-full border-2 border-brand-yellow/80" />
      <Image src="/hhh-mark.png" alt="" width={80} height={80} unoptimized className={`relative drop-shadow-[0_0_14px_rgba(252,211,38,0.7)] ${img}`} />
    </span>
  );
}

const PER_VIEW = 3;
const WEB_WIDTH = 1000; // ความกว้างหน้าเว็บจริงที่ย่อลงมาแสดง
const MIN_SCALED = 520; // แคบกว่านี้ย่อแล้วอ่านไม่ออก แสดงทีละใบแทน
export const usersLine = (n: number) => `สิทธิ์เข้าใช้งานระบบ ${n} สิทธิ์ (รวมบัญชีหลัก)`;
const placeLine = (n: number | null) => `เพิ่มสถานที่ได้ ${n ? `${n} แห่ง` : "ไม่จำกัด"}`;

export function Mark({ on, dark }: { on: boolean; dark?: boolean }) {
  return on ? (
    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-[#31C48D] text-white">
      <Icon name="check" size={13} strokeWidth={3} />
      <span className="sr-only">มี</span>
    </span>
  ) : (
    <span className={`flex size-5.5 shrink-0 items-center justify-center rounded-full border ${dark ? "border-white/30 text-white/40" : "border-neutral-400 text-neutral-400"}`}>
      <Icon name="close" size={11} strokeWidth={2.6} />
      <span className="sr-only">ไม่มี</span>
    </span>
  );
}

/**
 * ตัวอย่างหน้า "เลือกแพ็กเกจ" ที่ลูกค้าเห็น — สร้างจากร่างที่แก้อยู่ (ยังไม่เผยแพร่)
 * แสดงเฉพาะแพ็กเกจที่เปิด "แสดงบนเว็บ" · ไม่รวม Enterprise (กำหนดเฉพาะลูกค้าแต่ละราย)
 * highlightKey: การ์ดที่กำลังแก้ (มีกรอบ) · ถ้าแพ็กเกจนั้นซ่อนอยู่ จะแสดงแยกด้านล่างพร้อมป้าย "ซ่อนอยู่"
 */
export function CustomerPreview({
  packages,
  features,
  statuses,
  highlightKey,
  actions,
  fit = false,
}: {
  /** แพ็กเกจที่ยังไม่ถูกลบ เรียงตามร่าง */
  packages: PackageDraft[];
  /** ฟีเจอร์ปัจจุบัน (ชื่อใหม่, ไม่รวมที่ลบในร่าง) เรียงตามตาราง */
  features: { key: string; name: string }[];
  /** ป้ายสถานะแพ็กเกจข้างหัวข้อ (หน้าแก้ไข) */
  statuses?: { text: string; tone: "green" | "yellow" }[];
  highlightKey?: PackageKey;
  /** ปุ่มขวาสุดของหัวข้อ (หน้าตัวอย่าง) */
  actions?: React.ReactNode;
  /** ย่อทั้งหน้าเว็บให้พอดีกรอบ แทนการจัดเรียงใหม่ */
  fit?: boolean;
}) {
  // หน้าแก้ไข: ยังไม่ได้แก้อะไร (ป้าย "เผยแพร่แล้ว") → ไม่ชวนกดเผยแพร่ และไม่ขึ้น "กำลังแก้ไข"
  const unpublished = !!statuses?.some((s) => s.tone === "yellow");
  const [startAt, setStartAt] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);
  const webRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!fit || !webRef.current) return;
    const observer = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    observer.observe(webRef.current);
    return () => observer.disconnect();
  }, [fit]);

  const narrow = fit && width > 0 && width < MIN_SCALED;
  const zoom = fit && width >= MIN_SCALED ? Math.min(1, width / WEB_WIDTH) : 1;
  const perView = narrow ? 1 : PER_VIEW;

  const isLive = (p: PackageDraft) => webState(p, now()) === "live";
  const shown = packages.filter((p) => isLive(p) && p.key !== "enterprise");
  const hiddenEdited = packages.find((p) => p.key === highlightKey && !isLive(p) && p.key !== "enterprise");
  // ถ้าแพ็กเกจลดลง ให้ช่วงที่แสดงไม่เลยท้ายรายการ
  const start = Math.min(startAt, Math.max(0, shown.length - perView));
  const page = shown.slice(start, start + perView);
  const paged = shown.length > perView;

  return (
    <section id="customer-preview" aria-labelledby="customer-preview-title" className="@container overflow-clip rounded-card border border-line bg-surface shadow-card">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-5 py-4">
        <div className="flex min-w-40 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="customer-preview-title" className="text-[17px] font-semibold">ตัวอย่างหน้าเว็บ</h2>
        {statuses?.map((s) => (
          <span key={s.text} className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${s.tone === "green" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-amber-text-strong"}`}>
            {s.text}
          </span>
        ))}
        <p className="w-full text-[13px] text-muted-strong">
          {highlightKey && unpublished
            ? "กดบันทึกและเผยแพร่ เพื่อเปิดการใช้งานแพ็กเกจ"
            : unpublished
              ? "แสดงตัวอย่างหน้าเว็บตามการเรียงลำดับ · แก้ไขได้จนกว่าจะกด “บันทึกและเผยแพร่”"
              : hiddenEdited
                ? "ตอนนี้ลูกค้าไม่เห็นแพ็กเกจนี้บนหน้าเว็บ"
                : "แสดงตามที่เผยแพร่อยู่บนหน้าเว็บ"}
        </p>
        </div>
        {actions}
      </header>

      <div ref={webRef}>
      <div className={fit ? "@container" : undefined} style={fit ? { zoom } : undefined}>
      {/* หัวหน้าเว็บลูกค้า (ย่อ) */}
      <div className="relative bg-[linear-gradient(100deg,#2F3B4F_0%,#111928_100%)] px-6 py-5 text-white">
        <span aria-hidden="true" className="absolute top-4 right-[18%] size-2 rounded-full bg-[#FEEF70] shadow-[0_0_10px_4px_rgba(254,239,112,0.5)]" />
        <span aria-hidden="true" className="absolute bottom-5 left-[46%] size-1.5 rounded-full bg-[#FEEF70] shadow-[0_0_8px_3px_rgba(254,239,112,0.45)]" />
        <p className="text-[13px] text-line">หน้าหลัก › เลือกแพ็กเกจ</p>
        <p className="mt-1 text-xl font-semibold">เลือกแพ็กเกจ</p>
      </div>

      <div className="flex flex-col gap-6 bg-neutral-50 px-5 py-7">
        {shown.length === 0 ? (
          highlightKey ? null : (
            <p className="rounded-card border border-dashed border-line-input bg-surface px-5 py-8 text-center text-sm text-muted-strong">
              ยังไม่มีแพ็กเกจแสดงบนเว็บ · เปิด &quot;แสดงบนเว็บ&quot; อย่างน้อย 1 แพ็กเกจในตารางด้านบน
            </p>
          )
        ) : (
          <div className="flex items-center gap-3">
            {paged && (
              <button
                type="button"
                onClick={() => setStartAt(Math.max(0, start - 1))}
                disabled={start === 0}
                aria-label="แพ็กเกจก่อนหน้า"
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm hover:bg-line-soft disabled:invisible"
              >
                <Icon name="arrowLeft" size={20} />
              </button>
            )}
            <ul className="flex flex-1 flex-wrap items-start justify-center gap-4">
              {page.map((p) => (
                <li key={p.key} className={perView === 1 || highlightKey ? "w-full max-w-90" : "w-full @xl:w-[calc((100%-2rem)/3)]"}>
                  <PreviewCard pkg={p} features={features} editing={unpublished && p.key === highlightKey} />
                </li>
              ))}
            </ul>
            {paged && (
              <button
                type="button"
                onClick={() => setStartAt(Math.min(shown.length - perView, start + 1))}
                disabled={start + perView >= shown.length}
                aria-label="แพ็กเกจถัดไป"
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm hover:bg-line-soft disabled:invisible"
              >
                <Icon name="arrowRight" size={20} />
              </button>
            )}
          </div>
        )}
        {hiddenEdited && (
          <div className="mx-auto flex w-full max-w-90 flex-col gap-2 rounded-2xl border-2 border-dashed border-line-input p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-strong">
              <Icon name="eye" size={16} /> {webState(hiddenEdited, now()) === "scheduled" ? "ยังไม่ถึงช่วงแสดง" : "ไม่แสดงหน้าเว็บ"}
            </p>
            <PreviewCard pkg={hiddenEdited} features={features} editing={unpublished} />
          </div>
        )}
        {paged && (
          <p aria-live="polite" className="-mt-2 text-center text-[13px] text-muted-strong">
            แสดง {start + 1}–{start + page.length} จาก {shown.length} แพ็กเกจ
          </p>
        )}


        {shown.length > 0 && (
          <div className="mx-auto flex w-full max-w-190 flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => setCompareOpen((o) => !o)}
              aria-expanded={compareOpen}
              aria-controls="preview-compare"
              className="flex min-h-11 items-center gap-1.5 text-sm text-[#1A56DB] hover:underline"
            >
              ดูรายละเอียดเปรียบเทียบทุกแพ็กเกจ
              <Icon name="chevronDown" size={16} className={compareOpen ? "rotate-180" : ""} />
            </button>
            {compareOpen && (
              <div id="preview-compare" className="w-full overflow-x-auto rounded-lg border border-line bg-surface">
                <table className="w-full min-w-max text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-500">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left font-semibold">ฟีเจอร์</th>
                      {shown.map((p) => (
                        <th key={p.key} scope="col" className="w-30 px-3 py-3 text-center font-semibold">
                          {p.name}
                          <span className="block font-normal">
                            {p.priceYearly ? `${p.priceYearly.toLocaleString("en-US")} บาท${pricePeriodLabel(p).replace(" ", "")}` : "ฟรี"}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {features.map((f) => (
                      <tr key={f.key} className="border-t border-line">
                        <th scope="row" className="px-4 py-3.5 text-left font-normal text-ink">
                          {f.name}
                        </th>
                        {shown.map((p) => (
                          <td key={p.key} className="px-3 py-3.5">
                            <span className="flex justify-center"><Mark on={!!p.features[f.key]} /></span>
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="border-t border-line">
                      <th scope="row" className="px-4 py-3.5 text-left font-normal text-ink">สิทธิ์เข้าใช้งานระบบ</th>
                      {shown.map((p) => (
                        <td key={p.key} className="px-3 py-3.5 text-center text-ink">{p.limits.users} สิทธิ์</td>
                      ))}
                    </tr>
                    <tr className="border-t border-line">
                      <th scope="row" className="px-4 py-3.5 text-left font-normal text-ink">เพิ่มสถานที่</th>
                      {shown.map((p) => (
                        <td key={p.key} className="px-3 py-3.5 text-center text-ink">{p.placeLimit ? `${p.placeLimit} แห่ง` : "ไม่จำกัด"}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
      </div>
    </section>
  );
}

function PreviewCard({
  pkg,
  features,
  editing = false,
}: {
  pkg: PackageDraft;
  features: { key: string; name: string }[];
  editing?: boolean;
}) {
  const style = PACKAGE_COLORS[pkg.color] ?? PACKAGE_COLORS.gray;
  const dark = style.dark;
  const months = periodMonths(pkg);
  const on = features.filter((f) => pkg.features[f.key]);
  return (
    <article
      aria-label={pkg.name}
      className={`relative flex min-h-100 flex-col overflow-hidden rounded-2xl border px-4 pt-8 pb-6 shadow-[0_24px_48px_-32px_rgba(76,86,115,0.35)] @4xl:min-h-110 @4xl:px-6 @4xl:pt-9 @4xl:pb-7 ${style.card} ${editing ? "ring-4 ring-brand-yellow" : ""}`}
    >
      <FireflyMark />
      {editing && (
        <span className="relative mb-2 w-fit rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong">{pkg.isNew ? "แพ็กเกจใหม่" : "กำลังแก้ไข"}</span>
      )}
      <h3 className={`relative pr-12 text-[22px] leading-tight font-medium @4xl:text-2xl ${dark ? "text-brand-yellow" : "text-ink"}`}>{pkg.name}</h3>
      <p className="relative mt-3 flex flex-wrap items-end gap-x-2 gap-y-1">
        <span className="text-[34px] leading-none font-medium tracking-tight @4xl:text-[44px]">
          {pkg.priceYearly ? pkg.priceYearly.toLocaleString("en-US") : "ฟรี"}
        </span>
        {pkg.priceYearly ? (
          <span className="whitespace-nowrap pb-0.5 text-[13px] leading-snug">
            บาท{pricePeriodLabel(pkg).replace(" ", "")}
            {months > 1 && <span className="block font-medium">({Math.round(pkg.priceYearly / months).toLocaleString("en-US")} บาท/เดือน)</span>}
          </span>
        ) : null}
      </p>
      {pkg.description && (
        <p className={`relative mt-4 text-base leading-snug font-semibold @4xl:text-lg ${dark ? "text-[#FFF399]" : "text-[#C27803]"}`}>{pkg.description}</p>
      )}
      <ul className={`relative mt-5 flex flex-col gap-2.5 text-sm leading-snug @4xl:mt-6 @4xl:gap-3 @4xl:text-[15px] ${dark ? "text-white" : "text-ink"}`}>
        {on.map((f) => (
          <li key={f.key} className="flex gap-2.5">
            <Mark on dark={dark} />
            {f.name}
          </li>
        ))}
        <li className="flex gap-2.5">
          <Mark on dark={dark} />
          {usersLine(pkg.limits.users)}
        </li>
        <li className="flex gap-2.5">
          <Mark on dark={dark} />
          {placeLine(pkg.placeLimit)}
        </li>
      </ul>
    </article>
  );
}
