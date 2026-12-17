"use client";

import { useState } from "react";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { ActivityLog, FeatureDef, PackageDef, PackageKey, PackageStats } from "@/lib/data/types";
import { Switch } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";
import { Button, ButtonLink, Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";
import { formatThaiDateTime } from "@/lib/format";
import { CustomerPreview } from "./CustomerPreview";
import { MAX_ON_WEB, NO_EDITS, buildChanges, displayName, getSavedDraft, listNewDrafts, previewFeatures, priceUnit, toDrafts, webCount } from "./shared";

interface Data {
  pkgs: PackageDef[];
  features: FeatureDef[];
  stats: PackageStats[];
  /** ประวัติการแก้นิยามแพ็กเกจ (audit log ระดับระบบ) ล่าสุดก่อน */
  history: ActivityLog[];
}

async function load(): Promise<Data> {
  const [pkgs, features, stats, activity] = await Promise.all([api.listPackages(), api.listFeatures(), api.getPackageStats(), api.listActivity()]);
  const history = activity.filter((a) => a.accountId === null && a.action.startsWith("แก้นิยามแพ็กเกจ"));
  return { pkgs, features, stats, history };
}

const HEADER = {
  crumbs: [{ label: "Admin" }, { label: "แพ็กเกจและสิทธิ์" }],
  title: "แพ็กเกจและสิทธิ์",
};

export function PackagesView() {
  const query = useQuery(load);
  if (query.status !== "success") {
    return (
      <>
        <PageHeader {...HEADER} description="แพ็กเกจที่แสดงในหน้าเลือกแพ็กเกจของลูกค้า" />
        <Card>
          {query.status === "loading" ? <LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} /> : <ErrorState error={query.error} onRetry={query.reload} />}
        </Card>
      </>
    );
  }
  return <PackageList data={query.data} onChanged={query.reload} />;
}

function PackageList({ data, onChanged }: { data: Data; onChanged: () => void }) {
  const { pkgs, features, stats, history } = data;
  const base = toDrafts(pkgs);
  // Enterprise กำหนดเฉพาะลูกค้าแต่ละราย — ไม่อยู่ในรายการนี้
  const newDrafts = listNewDrafts();
  const baseRows = base.filter((d) => d.key !== "enterprise");
  // ลำดับที่จัดอยู่ (ยังไม่เผยแพร่) — ลากหรือกด ↑ ↓ ที่ไอคอนจุด เหมือนการเรียงฟีเจอร์
  const [order, setOrder] = useState<PackageKey[] | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [dragKey, setDragKey] = useState<PackageKey | null>(null);
  const rows = order ? [...baseRows].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) : baseRows;
  const orderChanged = !!order && order.join() !== baseRows.map((d) => d.key).join();
  const orderedBase = [...rows, ...base.filter((d) => d.key === "enterprise")];
  const reorderOver = (t: PackageKey) => {
    if (!dragKey || dragKey === t) return;
    const keys = rows.map((r) => r.key);
    const rest = keys.filter((k) => k !== dragKey);
    rest.splice(keys.indexOf(t), 0, dragKey);
    setOrder(rest);
  };
  const nudge = (k: PackageKey, dir: -1 | 1) => {
    const keys = rows.map((r) => r.key);
    const i = keys.indexOf(k);
    const j = i + dir;
    if (j < 0 || j >= keys.length) return;
    [keys[i], keys[j]] = [keys[j], keys[i]];
    setOrder(keys);
  };
  const onWeb = webCount(base);
  const stat = (k: PackageKey) => stats.find((s) => s.key === k);

  // ---------- เปิด/ซ่อนบนเว็บ (ต้องระบุเหตุผล + บันทึกประวัติ) ----------
  const [toggling, setToggling] = useState<PackageKey | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = base.find((d) => d.key === toggling);
  const turnOn = target ? !target.showOnWeb : false;
  const next = orderedBase.map((d) => (d.key === toggling ? { ...d, showOnWeb: turnOn, onSale: turnOn ? true : d.onSale } : d));
  const { changes } = buildChanges({ base, drafts: next, features, edits: NO_EDITS, accounts: (k) => stat(k)?.accounts ?? 0 });

  const blockReason = (d: (typeof base)[number]) =>
    !d.showOnWeb && onWeb >= MAX_ON_WEB
        ? `แสดงได้สูงสุด ${MAX_ON_WEB} แพ็กเกจ · ปิดแพ็กเกจอื่นก่อน`
        : d.showOnWeb && onWeb === 1
          ? "ต้องมีอย่างน้อย 1 แพ็กเกจบนเว็บ"
          : null;

  const close = () => {
    setToggling(null);
    setOrderOpen(false);
    setReason("");
    setError(null);
  };
  const confirm = async () => {
    if (!reason.trim() || busy || (!target && !orderOpen)) return;
    setBusy(true);
    setError(null);
    try {
      await api.publishPackages({
        packages: next.map((d, i) => ({ ...d, order: i })),
        newFeatures: [],
        reason,
        summary: changes.map((c) => c.text),
        before: changes.map((c) => c.before).join(" · "),
        after: changes.map((c) => c.text).join(" · "),
        impactAccounts: 0,
      });
      setOrder(null);
      close();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const th = "px-1 py-3 text-left text-xs font-semibold text-muted-strong md:px-3 md:text-[13px]";
  const td = "px-1 py-3 align-middle text-sm md:px-3 md:py-3.5 md:text-[15px]";

  return (
    <>
      <PageHeader
        {...HEADER}
        description={
          <>
            รายละเอียดแพ็กเกจที่แสดงในหน้าเว็บ · เลือกแสดงในเว็บได้ สูงสุดได้ไม่เกิน {MAX_ON_WEB} แพ็กเกจ
          </>
        }
        actions={
          <>
            <ButtonLink href="#customer-preview">
              <Icon name="eye" size={18} /> ดูตัวอย่างหน้าเว็บ
            </ButtonLink>
            <ButtonLink variant="primary" href="/admin/packages/new">
              <Icon name="plus" size={18} /> สร้างแพ็กเกจใหม่
            </ButtonLink>
          </>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-page">
              <tr>
                <th scope="col" className={`${th} hidden md:table-cell`}><span className="sr-only">ลำดับ</span></th>
                <th scope="col" className={th}>แพ็กเกจ</th>
                <th scope="col" className={th}>ราคาแพ็กเกจ</th>
                <th scope="col" className={`${th} hidden xl:table-cell`}>สิทธิ์ (รวมเจ้าของ)</th>
                <th scope="col" className={th}>จำนวน account</th>
                <th scope="col" className={`${th} hidden md:table-cell`}>สถานะ</th>
                <th scope="col" className={th}>แสดงบนเว็บ</th>
                <th scope="col" className={th}><span className="sr-only">แก้ไข</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((d) => {
                const s = stat(d.key);
                const unit = priceUnit(d.durationMonths);
                const blocked = blockReason(d);
                return (
                  <tr
                    key={d.key}
                    onDragOver={(e) => {
                      if (!dragKey) return;
                      e.preventDefault();
                      reorderOver(d.key);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragKey(null);
                    }}
                    className={dragKey === d.key ? "bg-yellow-50 opacity-40" : ""}
                  >
                    <td className={`${td} hidden md:table-cell`}>
                      <button
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          const row = e.currentTarget.closest("tr");
                          if (row) e.dataTransfer.setDragImage(row, 24, row.clientHeight / 2);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", d.key);
                          setDragKey(d.key);
                        }}
                        onDragEnd={() => setDragKey(null)}
                        onKeyDown={(e) => {
                          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                          e.preventDefault();
                          nudge(d.key, e.key === "ArrowUp" ? -1 : 1);
                        }}
                        aria-label={`เรียงลำดับ ${displayName(d)} · กด ↑ ↓ หรือลาก`}
                        title="ลากหรือกด ↑ ↓ เพื่อเรียงลำดับ"
                        className="flex h-10 w-7 cursor-grab items-center justify-center rounded text-muted-strong hover:text-ink active:cursor-grabbing"
                      >
                        <Icon name="grip" size={18} strokeWidth={3} />
                      </button>
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                        {displayName(d)}
                        {getSavedDraft(d.key) && <span className="rounded-full bg-yellow-100 px-2 text-xs font-semibold text-amber-text-strong md:hidden">กำลังแก้ไข</span>}
                      </span>
                      {d.description && <span className="mt-0.5 block text-[13px] text-muted-strong">{d.description}</span>}
                    </td>
                    <td className={`${td} tabular-nums`}>
                      {d.priceYearly ? `${d.priceYearly.toLocaleString("en-US")} ${unit ?? "บาท"}` : "ฟรี"}
                    </td>
                    <td className={`${td} hidden tabular-nums xl:table-cell`}>{d.limits.users}</td>
                    <td className={`${td} tabular-nums`}>{(s?.accounts ?? 0).toLocaleString("en-US")}</td>
                    <td className={`${td} hidden md:table-cell`}>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-green-100 px-2 text-xs font-semibold text-green-800">เผยแพร่แล้ว</span>
                        {getSavedDraft(d.key) && <span className="rounded-full bg-yellow-100 px-2 text-xs font-semibold text-amber-text-strong">กำลังแก้ไข</span>}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex items-center gap-2" title={blocked ?? undefined}>
                        <Switch
                          label={`แสดงบนเว็บ ${displayName(d)}`}
                          checked={d.showOnWeb}
                          tone="yellow"
                          disabled={!!blocked}
                          onChange={() => setToggling(d.key)}
                        />
                        <span className="flex flex-col text-[13px] leading-snug text-muted-strong">
                          <span className="hidden 2xl:inline">{d.showOnWeb ? "แสดงบนเว็บ" : "ไม่แสดง"}</span>
                          {blocked && d.showOnWeb && <span className="text-xs">{blocked}</span>}
                        </span>
                      </span>
                    </td>
                    <td className={`${td} text-right`}>
                      <Link href={`/admin/packages/${encodeURIComponent(d.key)}`} aria-label={`แก้ไข ${displayName(d)}`} title="แก้ไข" className="inline-flex size-11 items-center justify-center rounded-[10px] border border-line bg-surface text-navy-700 hover:bg-page">
                        <Icon name="pencil" size={18} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {newDrafts.map(({ id, draft: newDraft }) => (
                <tr key={id} className="bg-yellow-50/60">
                  <td className={`${td} hidden md:table-cell`} />
                  <td className={td}>
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                      {newDraft.name || "ยังไม่ตั้งชื่อ"}
                      <span className="rounded-full bg-yellow-100 px-2 text-xs font-semibold text-amber-text-strong md:hidden">แบบร่าง</span>
                    </span>
                    {newDraft.description && <span className="mt-0.5 block text-[13px] text-muted-strong">{newDraft.description}</span>}
                  </td>
                  <td className={`${td} tabular-nums`}>
                    {newDraft.priceYearly ? `${newDraft.priceYearly.toLocaleString("en-US")} ${priceUnit(newDraft.durationMonths) ?? "บาท"}` : "ฟรี"}
                  </td>
                  <td className={`${td} hidden tabular-nums xl:table-cell`}>{newDraft.limits.users}</td>
                  <td className={`${td} tabular-nums`}>0</td>
                  <td className={`${td} hidden md:table-cell`}>
                    <span className="rounded-full bg-yellow-100 px-2 text-xs font-semibold text-amber-text-strong">แบบร่าง · ยังไม่เผยแพร่</span>
                  </td>
                  <td className={td}>
                    <Switch label={`แสดงบนเว็บ ${newDraft.name || "แพ็กเกจใหม่"}`} checked={false} disabled onChange={() => {}} />
                  </td>
                  <td className={`${td} text-right`}>
                    <Link href={`/admin/packages/new?draft=${id}`} aria-label={`แก้ต่อแบบร่าง ${newDraft.name || "แพ็กเกจใหม่"}`} title="แก้ต่อ" className="inline-flex size-11 items-center justify-center rounded-[10px] border border-line bg-surface text-navy-700 hover:bg-page">
                      <Icon name="pencil" size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {orderChanged && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line bg-yellow-50 px-4 py-3">
            <Button onClick={() => setOrder(null)}>ยกเลิก</Button>
            <span className="min-w-50 flex-1 text-sm">เรียงลำดับแพ็กเกจใหม่แล้ว · ยังไม่เผยแพร่</span>
            <Button variant="primary" onClick={() => setOrderOpen(true)}>บันทึกและเผยแพร่</Button>
          </div>
        )}
        <p className="border-t border-line px-4 py-3 text-[13px] text-muted-strong">
          แสดงแพ็กเกจบนเว็บได้ไม่เกิน {MAX_ON_WEB} แพ็กเกจ กดเลื่อนเพื่อเปลี่ยนลำดับการแสดงผล
        </p>
      </Card>

      <CustomerPreview packages={base} features={previewFeatures(features, NO_EDITS)} />

      <section aria-labelledby="pkg-history-title" className="overflow-hidden rounded-card border border-line bg-surface">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
          <h2 id="pkg-history-title" className="flex-1 text-[17px] font-semibold">ประวัติการแก้ไขแพ็กเกจ</h2>
          <ButtonLink href="/audit" className="h-9 px-3 text-sm">ดูกิจกรรมทั้งหมด</ButtonLink>
        </header>
        {history.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-strong">ยังไม่มีการแก้ไข · ทุกครั้งที่เผยแพร่ ระบบจะบันทึกผู้แก้ เหตุผล และค่าก่อน/หลังไว้ที่นี่</p>
        ) : (
          <ol className="divide-y divide-line">
            {history.slice(0, 5).map((h) => (
              <li key={h.id} className="flex flex-col gap-1 px-5 py-3.5 text-sm">
                <span className="text-[13px] text-muted-strong">
                  {formatThaiDateTime(h.at)} · {h.actor.name} ({h.actor.role})
                </span>
                <span className="text-ink">{h.action.replace(/^แก้นิยามแพ็กเกจ /, "")}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Modal
        open={!!target || orderOpen}
        onClose={close}
        title={orderOpen ? "เรียงลำดับแพ็กเกจใหม่" : target ? `${turnOn ? "แสดง" : "ซ่อน"} ${displayName(target)} ${turnOn ? "บนเว็บ" : "จากเว็บ"}` : ""}
        description="มีผลกับหน้าเลือกแพ็กเกจของลูกค้าทันที"
        footer={
          <>
            <Button onClick={close}>ยกเลิก</Button>
            <Button variant="primary" onClick={confirm} disabled={!reason.trim() || busy} className="ml-auto">{busy ? "กำลังบันทึก…" : "ยืนยันและเผยแพร่"}</Button>
          </>
        }
      >
        {orderOpen && <p className="mb-3 text-sm text-muted-strong">ลำดับนี้ใช้กับการ์ดในหน้าเลือกแพ็กเกจของลูกค้า</p>}
        {turnOn && target && !target.onSale && <p className="mb-3 text-sm text-muted-strong">แพ็กเกจนี้ปิดขายอยู่ · ระบบจะเปิดขายให้ด้วย</p>}
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">
            เหตุผล <span className="text-danger-strong" aria-hidden="true">*</span>
          </span>
          <textarea
            data-autofocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="เช่น ปิดโปรโมชันชั่วคราว"
            className="rounded-control border border-line-input bg-surface px-3.5 py-2.5 text-[15px] focus:border-navy-900"
          />
          <span className="text-[13px] text-muted-strong">บันทึกในประวัติการแก้ไขพร้อมชื่อผู้แก้</span>
        </label>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-strong">{error}</p>}
      </Modal>
    </>
  );
}
