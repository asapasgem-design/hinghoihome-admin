"use client";

import { useCallback, useState } from "react";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { FeatureDef, PackageDef, PackageKey, PackageStats } from "@/lib/data/types";
import { Switch } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";
import { Button, ButtonLink, Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";
import { PackageHistory } from "./PackageHistory";
import { PreviewDialog } from "./PreviewDialog";
import { WebSchedule, scheduleError } from "./WebSchedule";
import { isAlwaysOnWeb, isOnWeb, webState, type WebWindow } from "@/lib/domain";
import { formatThaiDateTime } from "@/lib/format";
import { NO_EDITS, buildChanges, displayName, getSavedDraft, listNewDrafts, previewFeatures, priceUnit, toDrafts, webCount } from "./shared";

interface Data {
  pkgs: PackageDef[];
  features: FeatureDef[];
  stats: PackageStats[];
}

async function load(): Promise<Data> {
  const [pkgs, features, stats] = await Promise.all([api.listPackages(), api.listFeatures(), api.getPackageStats()]);
  return { pkgs, features, stats };
}

const HEADER = {
  title: "จัดการแพ็กเกจ",
};

/** คัดลอกลิงก์ชำระเงินของแพ็กเกจ · ไม่มีลิงก์ = ขีด */
function CopyLink({ url, name }: { url: string; name: string }) {
  const [result, setResult] = useState("");
  if (!url) return <span className="text-muted">—</span>;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setResult("คัดลอกแล้ว");
    } catch {
      setResult("คัดลอกไม่ได้");
    }
    setTimeout(() => setResult(""), 2000);
  };
  const ok = result === "คัดลอกแล้ว";
  return (
    <span className="inline-flex items-center">
      <button type="button" onClick={copy} title={result || `คัดลอกลิงก์: ${url}`} aria-label={`คัดลอกลิงก์ชำระเงิน ${name}`} className={`flex size-11 items-center justify-center rounded-lg hover:bg-line-soft ${ok ? "text-success" : result ? "text-danger-strong" : "text-muted-strong hover:text-ink"}`}>
        <Icon name={ok ? "check" : result ? "close" : "copy"} size={18} />
      </button>
      <span aria-live="polite" className="sr-only">{result}</span>
    </span>
  );
}

export function PackagesView() {
  const query = useQuery(load);
  // ระหว่างโหลดซ้ำหลังเผยแพร่ ให้คงหน้าเดิมไว้ ตัวอย่างหน้าเว็บจะได้ไม่ปิดเอง
  const [data, setData] = useState<Data>();
  if (query.data && query.data !== data) setData(query.data);
  if (!data || query.status === "error") {
    return (
      <>
        <PageHeader {...HEADER} description="กำหนดแพ็กเกจ ราคา และสิทธิ์ที่ลูกค้าเห็นในหน้าเลือกแพ็กเกจ" />
        <Card>
          {query.status === "error" ? <ErrorState error={query.error} onRetry={query.reload} /> : <LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} />}
        </Card>
      </>
    );
  }
  return <PackageList data={data} onChanged={query.reload} />;
}

function PackageList({ data, onChanged }: { data: Data; onChanged: () => void }) {
  const { pkgs, features, stats } = data;
  const base = toDrafts(pkgs);
  // Enterprise กำหนดเฉพาะลูกค้าแต่ละราย — ไม่อยู่ในรายการนี้
  const newDrafts = listNewDrafts();
  const baseRows = base.filter((d) => d.key !== "enterprise");
  // ลำดับที่จัดอยู่ (ยังไม่เผยแพร่) — ลากหรือกด ↑ ↓ ที่ไอคอนจุด เหมือนการเรียงฟีเจอร์
  const [order, setOrder] = useState<PackageKey[] | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const closePreview = useCallback(() => setPreviewOpen(false), []);
  const [dragKey, setDragKey] = useState<PackageKey | null>(null);
  // แพ็กเกจที่แสดงบนเว็บอยู่บนเสมอ ตามลำดับที่เห็นบนเว็บ
  const isOn = (d: WebWindow) => isOnWeb(d, api.now());
  const webFirst = (list: typeof baseRows) => [...list.filter(isOn), ...list.filter((d) => !isOn(d))];
  const published = webFirst(baseRows);
  const rows = order ? webFirst([...baseRows].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))) : published;
  const orderChanged = !!order && rows.map((d) => d.key).join() !== published.map((d) => d.key).join();
  // ข้อมูลใหม่มาถึง: ล้างลำดับร่างเมื่อตรงกับที่เผยแพร่แล้วเท่านั้น เปิด/ปิดสวิตช์ไม่ทิ้งลำดับที่จัดค้างไว้
  const [seen, setSeen] = useState(pkgs);
  if (seen !== pkgs) {
    setSeen(pkgs);
    if (!orderChanged) setOrder(null);
  }
  const enterprise = base.filter((d) => d.key === "enterprise");
  const orderedBase = [...rows, ...enterprise];
  const reorderOver = (t: PackageKey) => {
    // เรียงได้เฉพาะกลุ่มที่แสดงบนเว็บ
    if (!dragKey || dragKey === t || !rows.some((r) => r.key === t && isOn(r))) return;
    const keys = rows.map((r) => r.key);
    const rest = keys.filter((k) => k !== dragKey);
    rest.splice(keys.indexOf(t), 0, dragKey);
    setOrder(rest);
  };
  const nudge = (k: PackageKey, dir: -1 | 1) => {
    const keys = rows.map((r) => r.key);
    const i = keys.indexOf(k);
    const j = i + dir;
    if (j < 0 || j >= keys.length || !isOn(rows[j])) return;
    [keys[i], keys[j]] = [keys[j], keys[i]];
    setOrder(keys);
  };
  const onWeb = webCount(base);
  const stat = (k: PackageKey) => stats.find((s) => s.key === k);

  // ---------- เปิด/ซ่อนบนเว็บ (ต้องระบุเหตุผล + บันทึกประวัติ) ----------
  const [toggling, setToggling] = useState<(WebWindow & { key: PackageKey }) | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = base.find((d) => d.key === toggling?.key);
  const turnOn = !!target && !!toggling?.showOnWeb && !isOn(target);
  const showing = !!toggling?.showOnWeb;
  // เปิดใหม่ = ไปต่อท้ายกลุ่มที่แสดง · ปิด = ลงไปอยู่กลุ่มล่าง
  // สวิตช์เผยแพร่ตามลำดับที่เผยแพร่อยู่ ลำดับร่างรอปุ่ม "บันทึกและเผยแพร่"
  const toggled = (target ? [...published, ...enterprise] : orderedBase).map((d) => (d.key === toggling?.key ? { ...d, ...toggling, onSale: showing || d.onSale } : d));
  const next = target && showing === isOn(target)
    ? toggled // แก้แค่ช่วงเวลา ลำดับเดิม
    : target
    ? [...toggled.filter((d) => isOn(d) && d.key !== toggling?.key), ...toggled.filter((d) => d.key === toggling?.key), ...toggled.filter((d) => !isOn(d) && d.key !== toggling?.key)]
    : toggled;
  const { changes } = buildChanges({ base, drafts: next, features, edits: NO_EDITS, accounts: (k) => stat(k)?.accounts ?? 0 });

  const blockReason = (d: (typeof base)[number]) =>
    isAlwaysOnWeb(d, api.now()) && onWeb === 1 ? "ต้องมีอย่างน้อย 1 แพ็กเกจที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด" : null;
  // แก้ช่วงเวลาแล้วไม่เหลือแพ็กเกจที่แสดงแบบไม่มีวันสิ้นสุด
  const webError = toggling && webCount(next) === 0 ? "ต้องมีอย่างน้อย 1 แพ็กเกจที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด · เปิดแพ็กเกจอื่นก่อน" : null;
  const canConfirm = !!reason.trim() && !busy && !webError && changes.length > 0 && !(toggling && scheduleError(toggling));

  const close = () => {
    setToggling(null);
    setOrderOpen(false);
    setReason("");
    setError(null);
  };
  const confirm = async () => {
    if (!canConfirm || (!target && !orderOpen)) return;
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
      close();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const th = "px-1 py-3 text-left text-xs font-semibold text-muted-strong md:whitespace-nowrap md:px-2";
  const td = "px-1 py-3 align-middle text-sm md:px-2 md:py-3.5";

  return (
    <>
      <PageHeader
        {...HEADER}
        description={
          <>
            เลือกและเรียงลำดับแพ็กเกจที่แสดงบนหน้าเว็บ
          </>
        }
        actions={
          <>
            <Button onClick={() => setPreviewOpen(true)}>
              <Icon name="eye" size={18} /> ดูตัวอย่างหน้าเว็บ
            </Button>
            <ButtonLink variant="primary" href="/admin/packages/new">
              <Icon name="plus" size={18} /> สร้างแพ็กเกจใหม่
            </ButtonLink>
          </>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="ds-table ds-dense w-full">
            <thead className="border-b border-line bg-page">
              <tr>
                <th scope="col" className={`${th} hidden text-center! md:table-cell`}>ลำดับ</th>
                <th scope="col" className={`${th} md:w-68`}>แพ็กเกจ</th>
                <th scope="col" className={th}>ราคาแพ็กเกจ</th>
                <th scope="col" className={`${th} preview-optional hidden text-center! xl:table-cell`}>สิทธิ์ (รวมเจ้าของ)</th>
                <th scope="col" className={`${th} text-center!`}>จำนวน account</th>
                <th scope="col" className={`${th} preview-optional text-center!`}>ลิงก์ชำระเงิน</th>
                <th scope="col" className={`${th} preview-optional hidden text-center! md:table-cell`}>สถานะ</th>
                <th scope="col" className={th}>แสดงบนเว็บ</th>
                <th scope="col" className={th}><span className="sr-only">แก้ไข</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((d, i) => {
                const s = stat(d.key);
                const unit = priceUnit(d.durationMonths);
                const blocked = blockReason(d);
                return (
                                    <tr
                    key={d.key}
                    draggable={isOn(d)}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", d.key);
                      setDragKey(d.key);
                    }}
                    onDragEnd={() => setDragKey(null)}
                    onDragOver={(e) => {
                      if (!dragKey) return;
                      e.preventDefault();
                      reorderOver(d.key);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragKey(null);
                    }}
                    className={dragKey === d.key ? "bg-yellow-50 opacity-40" : isOn(d) ? "cursor-grab active:cursor-grabbing" : ""}
                  >
                    <td className={`${td} hidden md:table-cell`}>
                      {isOn(d) && (
                      <span className="flex items-center justify-center gap-1">
                      <button
                        type="button"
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
                      <span className="tabular-nums text-muted-strong">{i + 1}</span>
                      </span>
                      )}
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                        {displayName(d)}
                        {getSavedDraft(d.key) && <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong md:hidden">กำลังแก้ไข</span>}
                      </span>
                      {d.description && <span className="mt-0.5 pkg-desc block max-w-62 text-sm xl:w-62 text-muted-strong">{d.description}</span>}
                      {d.note && <span className="mt-1 block text-xs text-muted">หมายเหตุ: {d.note}</span>}
                    </td>
                    <td className={`${td} tabular-nums md:whitespace-nowrap`}>
                      {d.priceYearly ? `${d.priceYearly.toLocaleString("en-US")} ${unit ?? "บาท"}` : "ฟรี"}
                    </td>
                    <td className={`${td} preview-optional hidden text-center tabular-nums xl:table-cell`}>{d.limits.users}</td>
                    <td className={`${td} text-center tabular-nums`}>{(s?.accounts ?? 0).toLocaleString("en-US")}</td>
                    <td className={`${td} preview-optional text-center`}>
                      <CopyLink url={d.paymentUrl} name={displayName(d)} />
                    </td>
                    <td className={`${td} preview-optional hidden text-center md:table-cell`}>
                      <span className="flex flex-col items-center gap-1.5">
                        <span className="rounded-md bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">เผยแพร่แล้ว</span>
                        {webState(d, api.now()) === "scheduled" && <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-amber-text-strong"><Icon name="warning" size={12} />ยังไม่ถึงเวลาแสดง</span>}
                        {webState(d, api.now()) === "ended" && <span className="rounded-md bg-line-soft px-2.5 py-0.5 text-xs font-medium text-navy-700">หมดช่วงแสดง</span>}
                        {getSavedDraft(d.key) && <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong">กำลังแก้ไข</span>}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-col items-start" title={blocked ?? undefined}>
                        <Switch
                          label={`แสดงบนเว็บ ${displayName(d)}`}
                          checked={isOn(d)}
                          tone="yellow"
                          disabled={!!blocked}
                          onChange={(v) => setToggling({ key: d.key, showOnWeb: v, webFrom: undefined, webUntil: undefined })}
                        />
                        {d.showOnWeb && (
                          <button
                            type="button"
                            onClick={() => setToggling({ key: d.key, showOnWeb: true, webFrom: d.webFrom, webUntil: d.webUntil })}
                            aria-label={`ตั้งช่วงเวลาแสดงบนเว็บ ${displayName(d)}`}
                            className="web-dates min-h-6 text-left text-xs leading-snug text-muted hover:text-ink hover:underline"
                          >
                            {d.webFrom && <span className="block whitespace-nowrap">เริ่ม {formatThaiDateTime(d.webFrom)}</span>}
                            {d.webUntil && <span className="block whitespace-nowrap">ถึง {formatThaiDateTime(d.webUntil)}</span>}
                            {!d.webFrom && !d.webUntil && "ไม่มีวันสิ้นสุด"}
                          </button>
                        )}
                      </span>
                    </td>
                    <td className={`${td} text-right`}>
                      <Link draggable={false} href={`/admin/packages/${encodeURIComponent(d.key)}`} aria-label={`แก้ไข ${displayName(d)}`} title="แก้ไข" className="inline-flex size-[34px] flex-none items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700! hover:text-neutral-700! hover:bg-page">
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
                      <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong md:hidden">แบบร่าง</span>
                    </span>
                    {newDraft.description && <span className="mt-0.5 pkg-desc block max-w-62 text-sm xl:w-62 text-muted-strong">{newDraft.description}</span>}
                    {newDraft.note && <span className="mt-1 block text-xs text-muted">หมายเหตุ: {newDraft.note}</span>}
                  </td>
                  <td className={`${td} tabular-nums md:whitespace-nowrap`}>
                    {newDraft.priceYearly ? `${newDraft.priceYearly.toLocaleString("en-US")} ${priceUnit(newDraft.durationMonths) ?? "บาท"}` : "ฟรี"}
                  </td>
                  <td className={`${td} preview-optional hidden text-center tabular-nums xl:table-cell`}>{newDraft.limits.users}</td>
                  <td className={`${td} text-center tabular-nums`}>0</td>
                  <td className={`${td} preview-optional text-center`}>
                    <CopyLink url={newDraft.paymentUrl} name={newDraft.name || "แพ็กเกจใหม่"} />
                  </td>
                  <td className={`${td} preview-optional hidden text-center md:table-cell`}>
                    <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong">แบบร่าง · ยังไม่เผยแพร่</span>
                  </td>
                  <td className={td}>
                    <Switch label={`แสดงบนเว็บ ${newDraft.name || "แพ็กเกจใหม่"}`} checked={false} disabled onChange={() => {}} />
                  </td>
                  <td className={`${td} text-right`}>
                    <Link href={`/admin/packages/new?draft=${id}`} aria-label={`แก้ต่อแบบร่าง ${newDraft.name || "แพ็กเกจใหม่"}`} title="แก้ต่อ" className="inline-flex size-[34px] flex-none items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700! hover:text-neutral-700! hover:bg-page">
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
        <p className="border-t border-line px-4 py-3 text-sm text-muted-strong">
          กดลากรายการ เพื่อเรียงลำดับแพ็กเกจที่แสดงบนเว็บ
        </p>
      </Card>

      <PackageHistory />

      {previewOpen && <PreviewDialog packages={orderedBase} features={previewFeatures(features, NO_EDITS)} statuses={[orderChanged ? { text: "ยังไม่เผยแพร่", tone: "yellow" } : { text: "เผยแพร่แล้ว", tone: "green" }]} onClose={closePreview} />}

      <Modal
        open={!!target || orderOpen}
        onClose={close}
        title={orderOpen ? "เรียงลำดับแพ็กเกจใหม่" : target ? `${showing ? "แสดง" : "ซ่อน"} ${displayName(target)} ${showing ? "บนเว็บ" : "จากเว็บ"}` : ""}
        description={showing ? "มีผลกับหน้าเลือกแพ็กเกจของลูกค้าตามเวลาที่ตั้ง" : "มีผลกับหน้าเลือกแพ็กเกจของลูกค้าทันที"}
        footer={
          <>
            <Button onClick={close}>ยกเลิก</Button>
            <Button variant="primary" onClick={confirm} disabled={!canConfirm} className="ml-auto">{busy ? "กำลังบันทึก…" : "ยืนยันและเผยแพร่"}</Button>
          </>
        }
      >
        {orderOpen && <p className="mb-3 text-sm text-muted-strong">ลำดับนี้ใช้กับการ์ดในหน้าเลือกแพ็กเกจของลูกค้า</p>}
        {turnOn && target && !target.onSale && <p className="mb-3 text-sm text-muted-strong">แพ็กเกจนี้ปิดขายอยู่ · ระบบจะเปิดขายให้ด้วย</p>}
        {toggling && showing && (
          <div className="mb-4 flex flex-col gap-2">
            <WebSchedule key={toggling.key} value={toggling} onChange={(w) => setToggling({ ...w, key: toggling.key })} />
            {webError && <p role="alert" className="text-sm text-danger-strong">{webError}</p>}
          </div>
        )}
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
            className="rounded-xl border border-line-input bg-surface px-4 py-2.5 text-sm focus:border-brand-focus"
          />
          <span className="text-xs text-muted-strong">บันทึกในประวัติการแก้ไขพร้อมชื่อผู้แก้</span>
        </label>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-strong">{error}</p>}
      </Modal>
    </>
  );
}
