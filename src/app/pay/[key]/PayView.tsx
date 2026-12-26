"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Mark, usersLine } from "@/app/admin/packages/CustomerPreview";
import { displayName, fmtDuration } from "@/app/admin/packages/shared";
import { ErrorState, LoadingState } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import * as api from "@/lib/data/api";
import type { FeatureDef, PackageDef } from "@/lib/data/types";
import { useQuery } from "@/lib/data/useQuery";
import { PACKAGE_COLORS, activePackages, addPeriod } from "@/lib/domain";
import { formatThaiDate } from "@/lib/format";

const BACK = "/admin/packages";
const CARD_FEE = 0.03;
const VAT = 0.07;

type Method = "card" | "qr" | "wallet";
const METHODS: { key: Method; name: string; hint: string; next?: string }[] = [
  { key: "card", name: "บัตรเครดิต, บัตรเดบิต", hint: "Visa, Mastercard, JCB" },
  { key: "qr", name: "QR PromptPay", hint: "สแกนจ่ายผ่านแอปธนาคาร", next: "กดชำระเงินเพื่อแสดง QR แล้วสแกนจ่ายผ่านแอปธนาคาร" },
  { key: "wallet", name: "TrueMoney Wallet", hint: "จ่ายผ่านแอป TrueMoney Wallet", next: "กดชำระเงินเพื่อไปยืนยันการจ่ายในแอป TrueMoney Wallet" },
];

const round2 = (n: number) => Math.round(n * 100) / 100;
const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ราคาแพ็กเกจรวม VAT แล้ว จึงถอด VAT ออกมาแสดง · ค่าธรรมเนียมคิดเฉพาะจ่ายด้วยบัตร */
function breakdown(price: number, method: Method) {
  const net = round2(price / (1 + VAT));
  const fee = method === "card" ? round2(price * CARD_FEE) : 0;
  return { net, vat: round2(price - net), fee, total: round2(price + fee) };
}

const digits = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);

/** MM/YY ใช้ได้ถึงสิ้นเดือนที่ระบุ */
function expiryOk(mmyy: string) {
  const month = Number(mmyy.slice(0, 2));
  const [year, thisMonth] = api.now().split("-").map(Number);
  return month >= 1 && month <= 12 && (2000 + Number(mmyy.slice(2))) * 12 + month >= year * 12 + thisMonth;
}

async function load() {
  const [pkgs, features] = await Promise.all([api.listPackages(), api.listFeatures()]);
  return { pkgs, features };
}

export function PayView() {
  const key = decodeURIComponent(String(useParams().key));
  const query = useQuery(load);
  const pkg = query.data && activePackages(query.data.pkgs).find((p) => p.key === key);

  return (
    <div className="min-h-dvh bg-surface text-ink">
      <header className="flex h-16 items-center justify-between border-b border-line px-5 md:px-14">
        <Image src="/hhh-mark.png" alt="Hinghoihome" width={36} height={36} unoptimized />
        <Link href={BACK} aria-label="ปิดหน้าชำระเงิน" className="flex size-11 items-center justify-center rounded-lg text-muted-strong! hover:bg-line-soft">
          <Icon name="close" size={24} />
        </Link>
      </header>
      <main className="mx-auto w-full max-w-190 px-5 pt-8 pb-16">
        {query.status === "error" ? (
          <ErrorState error={query.error} onRetry={query.reload} />
        ) : !query.data ? (
          <LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} />
        ) : !pkg ? (
          <Unavailable text="ไม่พบแพ็กเกจนี้ อาจถูกลบไปแล้ว" />
        ) : !pkg.priceYearly ? (
          <Unavailable text={`${displayName(pkg)} ไม่มียอดที่ต้องชำระ`} />
        ) : !pkg.onSale ? (
          <Unavailable text={`${displayName(pkg)} ปิดขายแล้ว`} />
        ) : (
          <Checkout pkg={pkg} price={pkg.priceYearly} features={query.data.features} />
        )}
      </main>
    </div>
  );
}

function Unavailable({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <h1 className="text-xl font-semibold">{text}</h1>
      <Link href={BACK} className="text-link! underline">กลับไปเลือกแพ็กเกจ</Link>
    </div>
  );
}

const inputCls = "h-12 w-full rounded-xl border border-line-input bg-surface px-4 text-base";

function Checkout({ pkg, price, features }: { pkg: PackageDef; price: number; features: FeatureDef[] }) {
  const [method, setMethod] = useState<Method>("card");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [done, setDone] = useState(false);

  const { net, vat, fee, total } = breakdown(price, method);
  const badExpiry = card.expiry.length === 4 && !expiryOk(card.expiry);
  const ready =
    method !== "card" || (card.number.length === 16 && !!card.name.trim() && card.expiry.length === 4 && !badExpiry && card.cvv.length === 3);
  const setField = (field: keyof typeof card, value: string) => {
    setCard((c) => ({ ...c, [field]: value }));
    setDone(false);
  };

  const style = PACKAGE_COLORS[pkg.color] ?? PACKAGE_COLORS.gray;
  const start = api.now();
  const months = pkg.durationMonths;
  const lines = [
    ...features.filter((f) => pkg.features[f.key]).map((f) => f.name),
    usersLine(pkg.limits.users),
    ...(pkg.placeLimit ? [`เพิ่มสถานที่ได้ ${pkg.placeLimit} แห่ง`] : []),
  ];

  return (
    <>
      <nav aria-label="เส้นทาง" className="flex items-center gap-3 text-sm">
        <Link href={BACK} className="text-link! underline">หน้าหลัก</Link>
        <Icon name="chevronRight" size={16} className="text-muted" />
        <Link href={BACK} className="text-link! underline">เลือกแพ็กเกจ</Link>
        <Icon name="chevronRight" size={16} className="text-muted" />
        <span aria-current="page" className="text-muted-strong">ชำระเงิน</span>
      </nav>
      <div className="mt-5 mb-7 flex items-center gap-1">
        <Link href={BACK} aria-label="ย้อนกลับ" className="-ml-3 flex size-11 items-center justify-center rounded-lg text-muted-strong! hover:bg-line-soft">
          <Icon name="chevronRight" size={20} className="rotate-180" />
        </Link>
        <h1 className="text-2xl font-semibold">ชำระเงิน</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          // shortcut: ตัวอย่างหน้าจอ ไม่ส่งข้อมูลบัตรไปไหน, เปลี่ยนเมื่อต่อผู้ให้บริการรับชำระเงินจริง
          if (ready) setDone(true);
        }}
        className="grid items-start gap-8 md:grid-cols-2 md:gap-12"
      >
        <div>
          <fieldset>
            <legend className="mb-3 text-base font-semibold">เลือกช่องทางชำระเงิน</legend>
            <div className="flex flex-col gap-4">
              {METHODS.map((m) => {
                const on = m.key === method;
                return (
                  <label
                    key={m.key}
                    className={`relative cursor-pointer rounded-xl border p-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link ${on ? "border-[#FF9F1C] ring-1 ring-[#FF9F1C]" : "border-line-input hover:bg-page"}`}
                  >
                    <input type="radio" name="method" checked={on} onChange={() => { setMethod(m.key); setDone(false); }} className="sr-only" />
                    <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-medium ${on ? "bg-indigo-100 text-indigo-800" : "bg-line-soft"}`}>{m.name}</span>
                    <span className="mt-2.5 block text-sm text-muted-strong">{m.hint}</span>
                    <span aria-hidden="true" className={`absolute top-5 right-4 size-4.5 rounded-full ${on ? "border-5 border-[#FF9F1C]" : "border border-line-input bg-page"}`} />
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-7 border-t border-line pt-7">
            {method === "card" ? (
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-3 text-base font-semibold">ข้อมูลบัตร</legend>
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  หมายเลขบัตร
                  <input inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={card.number.replace(/(\d{4})(?=\d)/g, "$1 ")} onChange={(e) => setField("number", digits(e.target.value, 16))} className={inputCls} />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  ชื่อบนบัตร
                  <input autoComplete="off" placeholder="สมชาย ใจดี" value={card.name} onChange={(e) => setField("name", e.target.value)} className={inputCls} />
                </label>
                <div className="grid grid-cols-2 items-start gap-4">
                  <label className="flex flex-col gap-1.5 text-sm font-medium">
                    วันหมดอายุ
                    <input inputMode="numeric" autoComplete="off" placeholder="MM/YY" aria-invalid={badExpiry} value={card.expiry.replace(/^(\d{2})(?=\d)/, "$1/")} onChange={(e) => setField("expiry", digits(e.target.value, 4))} className={inputCls} />
                    {badExpiry && <span role="alert" className="font-normal text-danger-strong">วันหมดอายุไม่ถูกต้อง</span>}
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-medium">
                    CVV
                    <input type="password" inputMode="numeric" autoComplete="off" placeholder="CVV" value={card.cvv} onChange={(e) => setField("cvv", digits(e.target.value, 3))} className={inputCls} />
                  </label>
                </div>
              </fieldset>
            ) : (
              <p className="text-sm text-muted-strong">{METHODS.find((m) => m.key === method)?.next}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <section aria-label={`รายละเอียด ${displayName(pkg)}`} className={`relative min-h-100 overflow-hidden rounded-2xl border px-6 pt-14 pb-9 ${style.card}`}>
            <span aria-hidden="true" className="pointer-events-none absolute -top-14 -right-12 flex size-44 items-center justify-center rounded-full border-2 border-brand-yellow">
              <Image src="/hhh-mark.png" alt="" width={144} height={144} unoptimized className="size-36" />
            </span>
            <h2 className={`relative pr-20 text-[26px] leading-tight md:text-3xl font-medium break-words ${style.dark ? "text-brand-yellow" : ""}`}>{displayName(pkg)}</h2>
            <p className="relative mt-5 text-sm">
              ระยะเวลาใช้งาน {fmtDuration(months)}{months && months % 12 === 0 ? ` (${months} เดือน)` : ""}
              {months && <span className="mt-0.5 block text-base">{formatThaiDate(start)} - {formatThaiDate(addPeriod(start, pkg))}</span>}
            </p>
            <ul className="relative mt-9 flex flex-col gap-4 text-[15px] leading-snug">
              {lines.map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <Mark on dark={style.dark} />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="สรุปยอดชำระ" className="rounded-xl bg-page p-4 text-sm">
            <dl className="flex flex-col gap-4">
              <Row label="ราคาแพ็กเกจ" value={net} />
              <Row label="ภาษีมูลค่าเพิ่ม" value={vat} />
              {fee > 0 && <Row label="ค่าธรรมเนียมบัตรเครดิต / เดบิต 3%" value={fee} />}
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-4">
                <dt>ยอดชำระทั้งหมด</dt>
                <dd className="tabular-nums"><strong className="text-xl font-semibold">{money(total)}</strong> บาท</dd>
              </div>
            </dl>
            <button type="submit" disabled={!ready} className="mt-5 h-12 w-full rounded-xl bg-brand-yellow text-base font-semibold text-on-yellow hover:bg-brand-focus disabled:bg-yellow-100 disabled:text-muted">
              ชำระเงิน {money(total)} บาท
            </button>
            <p role="status" className="mt-3 text-center text-muted-strong empty:hidden">
              {done ? "นี่คือหน้าตัวอย่าง ยังไม่มีการตัดเงินจริง" : !ready ? "กรอกข้อมูลบัตรให้ครบเพื่อชำระเงิน" : ""}
            </p>
          </section>
        </div>
      </form>
    </>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap tabular-nums">{money(value)} บาท</dd>
    </div>
  );
}
