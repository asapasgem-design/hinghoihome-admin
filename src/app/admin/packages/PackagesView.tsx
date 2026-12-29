"use client";

import { useCallback, useEffect, useState } from "react";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { PackageColor, FeatureDef, PackageDef, PackageKey, PackageStats } from "@/lib/data/types";
import { Switch } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { PackageFeatures } from "@/components/ui/PackageFeatures";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";
import { Button, ButtonLink, Card, ErrorState, LoadingState, PageHeader, Pagination, Pill, SearchInput, Select } from "@/components/ui";
import { Toast } from "@/components/customers-ui";
import { PackageHistory } from "./PackageHistory";
import { LeaveGuard } from "./LeaveGuard";
import { MoveButtons, REVEAL } from "./MoveButtons";
import { PreviewDialog } from "./PreviewDialog";
import { WebSchedule, scheduleError } from "./WebSchedule";
import { ReasonField } from "./ReasonField";
import { PACKAGE_COLORS, isAlwaysOnWeb, isOnWeb, priceCell, webState, type WebWindow } from "@/lib/domain";
import { formatThaiDate, formatThaiDateTime } from "@/lib/format";
import { NO_EDITS, buildChanges, displayName, getNotice, getSavedDraft, listNewDrafts, previewFeatures, setNotice, toDrafts, webCount } from "./shared";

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

const PAGE_SIZE = 15;
/** ซ่อนปุ่มเปิดหน้าชำระเงิน (/pay/[key]) ไว้ก่อน · เปลี่ยนเป็น true เพื่อแสดง */
const SHOW_PAY_LINK: boolean = false;

/** ชื่อแพ็กเกจเป็นป้ายสี ชี้แล้วเห็นฟีเจอร์ · แบบเดียวกับหน้ารายได้และหน้าลูกค้า */
function NameBadge({ name, pkg, features }: { name: string; pkg: { color: PackageColor; features: Record<string, boolean> }; features: { key: string; name: string }[] }) {
  return (
    <span className="flex max-w-62">
      <PackageFeatures name={name} features={features.filter((f) => pkg.features[f.key])}>
        <Pill className={`truncate ${PACKAGE_COLORS[pkg.color].badge}`}>{name}</Pill>
      </PackageFeatures>
    </span>
  );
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
  const [toast, setToast] = useState(getNotice);
  useEffect(() => setNotice(null), []);
  const closePreview = useCallback(() => setPreviewOpen(false), []);
  const [dragKey, setDragKey] = useState<PackageKey | null>(null);
  const [moved, setMoved] = useState(""); // บอกโปรแกรมอ่านหน้าจอหลังเลื่อนลำดับ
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
    setMoved(`${displayName(rows[i])} อยู่ลำดับที่ ${j + 1}`);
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
  const unscheduling = !!target && !showing && webState(target, api.now()) === "scheduled";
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
      setToast(unscheduling ? `ยกเลิกกำหนดเวลาแสดง ${displayName(target!)} แล้ว` : target ? `${turnOn ? "แสดง" : showing ? "ปรับช่วงเวลาแสดง" : "ซ่อน"} ${displayName(target)} ${showing ? "บนเว็บ" : "จากเว็บ"}แล้ว` : "เรียงลำดับแพ็กเกจใหม่แล้ว");
      close();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  // ---------- ค้นหา / กรอง (แบบเดียวกับหน้าบัญชีลูกค้า) ----------
  const [q, setQ] = useState("");
  // ตัวเลือกตรงกับป้ายในคอลัมน์ "สถานะ"
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const filtering = q.trim() !== "" || status !== "all";
  const statusMatch = (d: (typeof rows)[number]) =>
    status === "all" || (status === "draft") === !!getSavedDraft(d.key);
  const textMatch = (d: { name: string; description: string; note: string }) =>
    `${d.name} ${d.description} ${d.note}`.toLowerCase().includes(q.trim().toLowerCase());
  // เลขลำดับยังเป็นตำแหน่งจริงบนเว็บ แม้กรองอยู่
  const shownRows = rows
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => textMatch({ ...d, name: displayName(d) }) && statusMatch(d));
  const shownDrafts = newDrafts.filter(({ draft }) => (status === "all" || status === "draft") && textMatch(draft));
  // ---------- แบ่งหน้า (แบบเดียวกับหน้าอื่น) · ร่างแพ็กเกจใหม่ต่อท้ายรายการ ----------
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const total = shownRows.length + shownDrafts.length;
  const size = showAll ? Math.max(total, 1) : PAGE_SIZE;
  const current = Math.min(page, Math.max(1, Math.ceil(total / size)));
  const from = (current - 1) * size;
  const pageRows = shownRows.slice(from, from + size);
  const pageDrafts = shownDrafts.slice(Math.max(0, from - shownRows.length), Math.max(0, from + size - shownRows.length));

  const th = "px-1 py-3 text-left text-xs font-semibold text-muted-strong md:whitespace-nowrap md:px-2";
  const td = "px-1 py-2 align-middle text-sm md:px-2";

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

      <div className="flex flex-wrap gap-2.5">
        <SearchInput label="ค้นหาแพ็กเกจ" placeholder="ค้นหาชื่อแพ็กเกจ หรือคำอธิบาย" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <Select label="สถานะ" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }} className="w-50">
          <option value="all">ทุกสถานะ</option>
          <option value="published">เผยแพร่แล้ว</option>
          <option value="draft">ยังไม่เผยแพร่</option>
        </Select>
      </div>

      <Card>
        {/* relative: ข้อความ sr-only ในตารางต้องถูกตัดตามกรอบ ไม่งั้นมือถือล้นจอ */}
        <div className="relative overflow-x-auto">
          <table className="ds-table ds-dense ds-short w-full">
            <thead className="border-b border-line bg-page">
              <tr>
                <th scope="col" className={`${th} hidden md:table-cell`}>ลำดับ</th>
                <th scope="col" className={`${th} min-w-34 md:w-68`}>แพ็กเกจ</th>
                <th scope="col" className={`${th} text-center! max-[1180px]:whitespace-normal!`}>ราคาแพ็กเกจ <span className="inline-block">(บาท)</span></th>
                <th scope="col" className={`${th} preview-optional hidden text-center! min-[1420px]:table-cell`}>สิทธิ์ (รวมเจ้าของ)</th>
                <th scope="col" className={`${th} text-center! max-[1180px]:whitespace-normal!`}>จำนวน Account <span className="inline-block">(ราย)</span></th>
                <th scope="col" className={`${th} preview-optional text-center!`}>ลิงก์ชำระเงิน</th>
                <th scope="col" className={`${th} preview-optional hidden text-center! min-[1510px]:table-cell`}>วันที่จัดทำ</th>
                <th scope="col" className={`${th} preview-optional hidden text-center! md:table-cell`}>สถานะ</th>
                <th scope="col" className={`${th} md:w-40`}>แสดงบนเว็บ</th>
                <th scope="col" className={th}><span className="sr-only">แก้ไข</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageRows.map(({ d, i }) => {
                const s = stat(d.key);
                const def = pkgs.find((p) => p.key === d.key)!;
                const blocked = blockReason(d);
                const move = !filtering && isOn(d) && { name: displayName(d), first: i === 0, last: !rows[i + 1] || !isOn(rows[i + 1]), onMove: (dir: -1 | 1) => nudge(d.key, dir) };
                return (
                                    <tr
                    key={d.key}
                    draggable={!filtering && isOn(d)}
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
                    className={`group/row ${dragKey === d.key ? "bg-yellow-50 opacity-40" : !filtering && isOn(d) ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <td className={`${td} hidden md:table-cell`}>
                      {isOn(d) && (
                      <span className="flex items-center gap-1">
                      {!filtering && (
                        <button
                          type="button"
                          onKeyDown={(e) => {
                            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                            e.preventDefault();
                            nudge(d.key, e.key === "ArrowUp" ? -1 : 1);
                          }}
                          aria-label={`เรียงลำดับ ${displayName(d)} · กด ↑ ↓ หรือลาก`}
                          title="ลากหรือกด ↑ ↓ เพื่อเรียงลำดับ"
                          className="-ml-1.5 flex h-10 w-7 cursor-grab items-center justify-center rounded text-muted-strong hover:text-ink active:cursor-grabbing"
                        >
                          <Icon name="grip" size={18} strokeWidth={3} />
                        </button>
                      )}
                      <span className="tabular-nums text-muted-strong">{i + 1}</span>
                      {move && <MoveButtons {...move} className={`-ml-1 flex-col ${REVEAL}`} />}
                      </span>
                      )}
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                        <NameBadge name={displayName(d)} pkg={d} features={features} />
                        {getSavedDraft(d.key) && <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong md:hidden">ยังไม่เผยแพร่</span>}
                      </span>
                      {d.description && <span title={d.description} className={`mt-1 pkg-desc max-w-62 text-sm min-[1310px]:w-62 text-muted-strong ${d.note ? "line-clamp-1" : "line-clamp-2"}`}>{d.description}</span>}
                      {d.note && <span title={d.note} className="mt-1 line-clamp-1 max-w-62 text-xs text-muted">หมายเหตุ: {d.note}</span>}
                    </td>
                    <td className={`${td} text-center tabular-nums md:whitespace-nowrap`}>
                      {priceCell(d)}
                    </td>
                    <td className={`${td} preview-optional hidden text-center tabular-nums min-[1420px]:table-cell`}>{d.limits.users}</td>
                    <td className={`${td} text-center tabular-nums`}>{(s?.accounts ?? 0).toLocaleString("en-US")}</td>
                    <td className={`${td} preview-optional text-center`}>
                      <span className="inline-flex items-center">
                        {SHOW_PAY_LINK && d.paymentUrl && (
                          <Link draggable={false} href={`/pay/${encodeURIComponent(d.key)}`} title="เปิดหน้าชำระเงิน" aria-label={`เปิดหน้าชำระเงิน ${displayName(d)}`} className="flex size-11 items-center justify-center rounded-lg text-link! hover:bg-line-soft hover:text-link-hover!">
                            <Icon name="external" size={18} />
                          </Link>
                        )}
                        <CopyLink url={d.paymentUrl} name={displayName(d)} />
                      </span>
                    </td>
                    <td className={`${td} preview-optional hidden text-center whitespace-nowrap min-[1510px]:table-cell`}>
                      {formatThaiDate(def.createdAt)}
                      <span className="mt-0.5 block text-xs text-muted">{def.createdBy}</span>
                    </td>
                    <td className={`${td} preview-optional hidden text-center md:table-cell`}>
                      <span className="flex flex-col items-center gap-1.5">
                        {getSavedDraft(d.key)
                          ? <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-amber-text-strong">ยังไม่เผยแพร่</span>
                          : <span className="rounded-md bg-green-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-green-800">เผยแพร่แล้ว</span>}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-col items-start" title={blocked ?? undefined}>
                        <Switch
                          label={`แสดงบนเว็บ ${displayName(d)}`}
                          checked={webState(d, api.now()) === "live"}
                          tone="yellow"
                          disabled={!!blocked}
                          // รอแสดงอยู่ → เปิดหน้าต่างพร้อมช่วงเวลาเดิม
                          onChange={(v) => setToggling(webState(d, api.now()) === "scheduled" ? { key: d.key, showOnWeb: true, webFrom: d.webFrom, webUntil: d.webUntil } : { key: d.key, showOnWeb: v, webFrom: undefined, webUntil: undefined })}
                        />
                        {isOn(d) && (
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
                    <td className={`${td} text-center`}>
                      <span className="flex items-center justify-end gap-1 md:justify-center">
                      {move && <MoveButtons {...move} className="md:hidden" />}
                      <Link draggable={false} href={`/admin/packages/${encodeURIComponent(d.key)}`} aria-label={`แก้ไข ${displayName(d)}`} title="แก้ไข" className="inline-flex size-[34px] max-md:size-11 flex-none items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700! hover:text-neutral-700! hover:bg-page">
                        <Icon name="pencil" size={18} />
                      </Link>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {pageDrafts.map(({ id, draft: newDraft, edits }) => (
                <tr key={id} className="bg-yellow-50/60">
                  <td className={`${td} hidden md:table-cell`} />
                  <td className={td}>
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <NameBadge name={newDraft.name || "ยังไม่ตั้งชื่อ"} pkg={newDraft} features={previewFeatures(features, edits)} />
                      <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong md:hidden">ยังไม่เผยแพร่</span>
                    </span>
                    {newDraft.description && <span title={newDraft.description} className={`mt-1 pkg-desc max-w-62 text-sm min-[1310px]:w-62 text-muted-strong ${newDraft.note ? "line-clamp-1" : "line-clamp-2"}`}>{newDraft.description}</span>}
                    {newDraft.note && <span title={newDraft.note} className="mt-1 line-clamp-1 max-w-62 text-xs text-muted">หมายเหตุ: {newDraft.note}</span>}
                  </td>
                  <td className={`${td} text-center tabular-nums md:whitespace-nowrap`}>
                    {priceCell({ ...newDraft, key: id })}
                  </td>
                  <td className={`${td} preview-optional hidden text-center tabular-nums min-[1420px]:table-cell`}>{newDraft.limits.users}</td>
                  <td className={`${td} text-center tabular-nums`}>0</td>
                  <td className={`${td} preview-optional text-center`}>
                    <CopyLink url={newDraft.paymentUrl} name={newDraft.name || "แพ็กเกจใหม่"} />
                  </td>
                  <td className={`${td} preview-optional hidden text-center whitespace-nowrap min-[1510px]:table-cell`}><span className="text-muted">—</span></td>
                  <td className={`${td} preview-optional hidden text-center md:table-cell`}>
                    <span className="rounded-md bg-yellow-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-amber-text-strong">ยังไม่เผยแพร่</span>
                  </td>
                  <td className={td}>
                    <Switch label={`แสดงบนเว็บ ${newDraft.name || "แพ็กเกจใหม่"}`} checked={false} disabled onChange={() => {}} />
                  </td>
                  <td className={`${td} text-center`}>
                    <Link href={`/admin/packages/new?draft=${id}`} aria-label={`แก้ต่อแบบร่าง ${newDraft.name || "แพ็กเกจใหม่"}`} title="แก้ต่อ" className="inline-flex size-[34px] max-md:size-11 flex-none items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-700! hover:text-neutral-700! hover:bg-page">
                      <Icon name="pencil" size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
              {total === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-muted-strong" role="status">ไม่พบแพ็กเกจตามเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <p className="text-sm text-muted-strong">
            {filtering ? "ล้างคำค้นหาและตัวกรองเพื่อเรียงลำดับแพ็กเกจ" : (
              <>
                <span className="max-md:hidden">สามารถกดลากรายการแพ็กเกจที่แสดงหน้าเว็บ เพื่อเรียงลำดับได้</span>
                <span className="md:hidden">กดลูกศรท้ายรายการ เพื่อเรียงลำดับแพ็กเกจ</span>
              </>
            )}
          </p>
          <span aria-live="polite" className="sr-only">{moved}</span>
          {total > PAGE_SIZE && (
            <Button variant="link" onClick={() => { setShowAll(!showAll); setPage(1); }}>
              {showAll ? `แสดงหน้าละ ${PAGE_SIZE} รายการ` : `ดูทั้งหมด (${total})`}
            </Button>
          )}
        </div>
        {total > 0 && <Pagination page={current} pageSize={size} total={total} onPageChange={setPage} />}
      </Card>

      {orderChanged && (
        <div className="save-bar sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-card border-2 border-brand-yellow bg-yellow-50 px-4 py-3 shadow-sm">
          <span className="min-w-50 flex-1 text-sm">เรียงลำดับแพ็กเกจใหม่แล้ว · ยังไม่เผยแพร่</span>
          <Button onClick={() => setOrder(null)}>ยกเลิก</Button>
          <Button variant="primary" onClick={() => setOrderOpen(true)}>บันทึกและเผยแพร่</Button>
        </div>
      )}

      <PackageHistory />
      <LeaveGuard when={orderChanged} message="ลำดับแพ็กเกจที่จัดใหม่ยังไม่ได้บันทึก จะกลับไปเป็นลำดับเดิม" />

      {previewOpen && <PreviewDialog packages={orderedBase} features={previewFeatures(features, NO_EDITS)} statuses={[orderChanged ? { text: "ยังไม่เผยแพร่", tone: "yellow" } : { text: "เผยแพร่แล้ว", tone: "green" }]} onClose={closePreview} />}

      <Modal
        open={!!target || orderOpen}
        onClose={close}
        title={orderOpen ? "เรียงลำดับแพ็กเกจใหม่" : unscheduling ? `ยกเลิกกำหนดเวลาแสดง ${displayName(target!)}` : target ? `${showing ? "แสดง" : "ซ่อน"} ${displayName(target)} ${showing ? "บนเว็บ" : "จากเว็บ"}` : ""}
        description={showing ? "มีผลกับหน้าเลือกแพ็กเกจของลูกค้าตามเวลาที่ตั้ง" : "มีผลกับหน้าเลือกแพ็กเกจของลูกค้าทันที"}
        footer={
          <>
            <Button onClick={close} className="ml-auto">ยกเลิก</Button>
            <Button variant="primary" onClick={confirm} disabled={!canConfirm}>{busy ? "กำลังบันทึก…" : "ยืนยัน"}</Button>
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
        <ReasonField value={reason} onChange={setReason} />
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-strong">{error}</p>}
      </Modal>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </>
  );
}
