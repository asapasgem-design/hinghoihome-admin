"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import * as api from "@/lib/data/api";
import type { PackageDraft } from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { FeatureDef, PackageColor, PackageDef, PackageKey, PackageStats } from "@/lib/data/types";
import { PACKAGE_COLORS, pricePeriodLabel } from "@/lib/domain";
import { Switch } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { Button, ButtonLink, Card, ErrorState, LoadingState, PageHeader, Select } from "@/components/ui";
import { formatThaiDateTime } from "@/lib/format";
import { CustomerPreview } from "./CustomerPreview";
import { LeaveGuard } from "./LeaveGuard";
import { MoveButtons, REVEAL } from "./MoveButtons";
import { WebSchedule, scheduleError } from "./WebSchedule";
import { ReasonField } from "./ReasonField";
import {
  LIMITS,
  NO_EDITS,
  clearSavedDraft,
  setNotice,
  getSavedDraft,
  newDraftId,
  saveSavedDraft,
  orderedKeys,
  restoreOwn,
  TERMS,
  buildChanges,
  displayName,
  featureName,
  featureNameTaken,
  previewFeatures,
  toDrafts,
  webCount,
  type FeatureEdits,
  type PendingMove,
} from "./shared";

interface Data {
  pkgs: PackageDef[];
  features: FeatureDef[];
  stats: PackageStats[];
}

async function load(): Promise<Data> {
  const [pkgs, features, stats] = await Promise.all([api.listPackages(), api.listFeatures(), api.getPackageStats()]);
  return { pkgs, features, stats };
}

const NEW_KEY = "new_1";
const LIST = "/admin/packages";
const inputCls = "h-11 w-full rounded-xl border border-line-input bg-surface px-4 text-sm focus:border-brand-focus";
const iconBtn = "flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-strong hover:bg-line-soft hover:text-ink";
const crumbs = (label: string) => [{ label: "จัดการแพ็กเกจ", href: LIST }, { label }];

/** ร่างแพ็กเกจใหม่ (ซ่อนจากเว็บ) · ยังไม่มีฟีเจอร์ · Limit คัดลอกจากแพ็กเกจต้นแบบ · วางก่อน Enterprise */
function withNewDraft(base: PackageDraft[], from: PackageDraft): PackageDraft[] {
  const fresh: PackageDraft = {
    key: NEW_KEY,
    name: "",
    color: "green",
    description: "",
    note: "",
    paymentUrl: "",
    order: 0,
    onSale: true, // ขายได้ทุกแพ็กเกจ
    showOnWeb: false,
    priceYearly: null,
    durationMonths: 12,
    placeLimit: null,
    features: {},
    limits: { ...from.limits },
    isNew: true,
  };
  const ent = base.findIndex((d) => d.key === "enterprise");
  const at = ent === -1 ? base.length : ent;
  return [...base.slice(0, at), fresh, ...base.slice(at)];
}

export function PackageEditView({ mode }: { mode: "edit" | "new" }) {
  const params = useParams<{ key?: string }>();
  const query = useQuery(load);
  const editKey = mode === "edit" ? decodeURIComponent(params.key ?? "") : NEW_KEY;
  const draftParam = useSearchParams().get("draft") ?? undefined;
  // Cache Components เก็บสถานะของหน้าที่ออกไปแล้วไว้ → ทุกครั้งที่กลับเข้าหน้านี้ ให้ฟอร์มเริ่มใหม่จากแบบร่าง/ค่าที่เผยแพร่จริง
  const [nonce, setNonce] = useState(0);
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) setNonce((n) => n + 1);
    shown.current = true;
  }, []);

  if (query.status !== "success") {
    return (
      <>
        <PageHeader crumbs={crumbs(mode === "new" ? "สร้างแพ็กเกจใหม่" : "แก้ไขแพ็กเกจ")} title={mode === "new" ? "สร้างแพ็กเกจใหม่" : "แก้ไขแพ็กเกจ"} />
        <Card>
          {query.status === "loading" ? <LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} /> : <ErrorState error={query.error} onRetry={query.reload} />}
        </Card>
      </>
    );
  }

  const base = toDrafts(query.data.pkgs);
  // Enterprise กำหนดตามสัญญาของลูกค้าแต่ละราย — ไม่จัดการในหน้านี้
  if (mode === "edit" && (editKey === "enterprise" || !base.some((d) => d.key === editKey))) {
    return (
      <>
        <PageHeader crumbs={crumbs("ไม่พบแพ็กเกจ")} title="ไม่พบแพ็กเกจนี้" />
        <Card className="flex flex-col items-start gap-3 p-6">
          <p className="text-sm text-muted-strong">แพ็กเกจ &quot;{editKey}&quot; ไม่มีอยู่หรือถูกลบไปแล้ว</p>
          <ButtonLink href={LIST}>
            <Icon name="arrowLeft" size={18} /> กลับไปหน้าแพ็กเกจ
          </ButtonLink>
        </Card>
      </>
    );
  }
  // key: เปลี่ยนเมื่อเปิดแบบร่าง/เปิดใหม่ เพื่อให้ฟอร์มเริ่มจากค่าที่ถูกต้องเสมอ
  return <Editor key={`${mode}-${editKey}-${draftParam ?? "fresh"}-${nonce}`} data={query.data} mode={mode} editKey={editKey} draftId={mode === "new" ? draftParam : undefined} />;
}

function Editor({ data, mode, editKey, draftId }: { data: Data; mode: "edit" | "new"; editKey: PackageKey; draftId?: string }) {
  const router = useRouter();
  const { pkgs, features, stats } = data;
  const base = useMemo(() => toDrafts(pkgs), [pkgs]);
  const rawAccounts = (k: PackageKey) => stats.find((s) => s.key === k)?.accounts ?? 0;
  const templates = base.filter((d) => d.key !== "enterprise");

  // แพ็กเกจใหม่กลับไปแก้ร่างเดิมเฉพาะตอนกดมาจาก "แก้ต่อ" (?draft=1) · หน้าแก้ไขแพ็กเกจเดิมโหลดร่างเสมอ
  // แพ็กเกจเดิมเก็บร่างตามรหัสแพ็กเกจ · แพ็กเกจใหม่เก็บตามรหัสร่างของตัวเอง (หน้าว่างเสมอถ้าไม่ได้เปิดมาจากร่าง)
  const [storeKey, setStoreKey] = useState<string | undefined>(mode === "edit" ? editKey : draftId);
  const [saved] = useState(() => (storeKey ? getSavedDraft(storeKey) : undefined));
  const [fromKey, setFromKey] = useState(saved?.fromKey ?? "");
  const [drafts, setDrafts] = useState<PackageDraft[]>(() => {
    const list = mode === "new" ? withNewDraft(base, base.find((d) => d.key === fromKey) ?? base[0]) : base;
    return saved ? list.map((d) => (d.key === editKey ? restoreOwn(saved, base.find((b) => b.key === editKey)) : d)) : list;
  });
  const [edits, setEdits] = useState<FeatureEdits>(saved?.edits ?? NO_EDITS);
  // ย้ายลูกค้า: รอไว้จนกด "บันทึกและเผยแพร่" · ระหว่างรอ แพ็กเกจนี้นับว่าไม่มีลูกค้า (ลบพร้อมกันได้)
  // แพ็กเกจปลายทางถูกลบไปหลังบันทึกร่าง → ต้องเลือกใหม่
  const lostMove = !!saved?.move && !base.some((d) => d.key === saved.move!.to);
  const [move, setMove] = useState<PendingMove | undefined>(lostMove ? undefined : saved?.move);
  const accounts = (k: PackageKey) => (move && k === editKey ? 0 : rawAccounts(k));
  // ---------- ฟีเจอร์: แก้ชื่อ/คำอธิบาย และเพิ่มใหม่ ----------
  const [renaming, setRenaming] = useState<{ key: string; name: string; error: string | null } | null>(null);
  const [adding, setAdding] = useState<{ name: string; error: string | null } | null>(null);
  // ---------- ลบแพ็กเกจ ----------
  const [deleting, setDeleting] = useState(!lostMove && !!saved?.deleting);
  const [askDelete, setAskDelete] = useState(false);
  const [moving, setMoving] = useState(false);
  // ---------- เผยแพร่ ----------
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draft = drafts.find((d) => d.key === editKey)!;
  const n = rawAccounts(editKey);
  const set = (fn: (d: PackageDraft) => PackageDraft) => setDrafts((prev) => prev.map((d) => (d.key === editKey ? fn(d) : d)));

  // ---------- ชื่อ ----------
  const name = draft.name.trim();
  const nameError = !name
    ? "กรอกชื่อแพ็กเกจ"
    : drafts.some((d) => d.key !== editKey && !d.deleted && d.name.trim() === name)
      ? "มีแพ็กเกจชื่อนี้แล้ว"
      : null;
  const linkError = draft.paymentUrl.trim() && !/^https?:\/\/\S+$/i.test(draft.paymentUrl.trim()) ? "ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://" : null;

  // ---------- ฟีเจอร์ ----------
  // หน้าสร้างใหม่แสดงเฉพาะฟีเจอร์ที่อยู่ในแพ็กเกจนี้ · หน้าแก้ไขแสดงทั้งหมดพร้อมสวิตช์
  const rows = orderedKeys(features, edits)
    .filter((k) => mode === "edit" || draft.features[k])
    .map((k) => ({ key: k, isNew: edits.extra.some((x) => x.key === k) }));
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [moved, setMoved] = useState(""); // บอกโปรแกรมอ่านหน้าจอหลังเลื่อนลำดับ
  /** ระหว่างลาก: ย้ายแถวที่ลากไปอยู่ตำแหน่งของแถวที่เมาส์ชี้ทันที (ช่องว่างจางๆ ย้ายตาม · ตัวอย่างเปลี่ยนตาม) */
  const reorderOver = (targetKey: string) => {
    if (!dragKey || dragKey === targetKey) return;
    const all = orderedKeys(features, edits);
    const ti = all.indexOf(targetKey);
    const keys = all.filter((x) => x !== dragKey);
    keys.splice(ti, 0, dragKey);
    setEdits((e) => ({ ...e, order: keys }));
  };
  const nudgeFeature = (k: string, dir: -1 | 1) => {
    const at = rows.findIndex((r) => r.key === k) + dir;
    const other = rows[at]?.key;
    if (!other) return;
    const keys = orderedKeys(features, edits);
    const i = keys.indexOf(k);
    const j = keys.indexOf(other);
    [keys[i], keys[j]] = [keys[j], keys[i]];
    setEdits((e) => ({ ...e, order: keys }));
    setMoved(`${fName(k)} อยู่ลำดับที่ ${at + 1}`);
  };
  const fName = (k: string) => featureName(k, features, edits);
  const toggleFeature = (k: string, v: boolean) => set((d) => ({ ...d, features: { ...d.features, [k]: v } }));
  const saveRename = () => {
    if (!renaming) return;
    const nm = renaming.name.trim();
    if (!nm) return setRenaming({ ...renaming, error: "กรอกชื่อฟีเจอร์" });
    if (featureNameTaken(nm, features, edits, renaming.key)) return setRenaming({ ...renaming, error: "มีฟีเจอร์ชื่อนี้แล้ว" });
    const k = renaming.key;
    setEdits((e) => {
      if (e.extra.some((x) => x.key === k)) return { ...e, extra: e.extra.map((x) => (x.key === k ? { ...x, name: nm } : x)) };
      const orig = features.find((f) => f.key === k)!;
      const renamed = { ...e.renamed };
      if (nm === orig.name) delete renamed[k];
      else renamed[k] = nm;
      return { ...e, renamed };
    });
    setRenaming(null);
  };
  const toggleDeleteFeature = (k: string) => {
    if (edits.extra.some((x) => x.key === k)) {
      setEdits((e) => ({ ...e, extra: e.extra.filter((x) => x.key !== k) }));
      setDrafts((prev) =>
        prev.map((d) => {
          const f = { ...d.features };
          delete f[k];
          return { ...d, features: f };
        }),
      );
    } else {
      setEdits((e) => ({ ...e, deletedKeys: e.deletedKeys.includes(k) ? e.deletedKeys.filter((x) => x !== k) : [...e.deletedKeys, k] }));
    }
    if (renaming?.key === k) setRenaming(null);
  };
  const addFeature = () => {
    if (!adding) return;
    const nm = adding.name.trim();
    if (!nm) return setAdding({ ...adding, error: "กรอกชื่อฟีเจอร์" });
    // หน้าสร้างใหม่: พิมพ์ชื่อฟีเจอร์ที่มีอยู่แล้วแต่ยังไม่อยู่ในแพ็กเกจ = เพิ่มเข้าแพ็กเกจเลย
    const existing = mode === "new" ? features.find((f) => featureName(f.key, features, edits) === nm && !draft.features[f.key]) : undefined;
    if (existing) {
      toggleFeature(existing.key, true);
      return setAdding(null);
    }
    if (featureNameTaken(nm, features, edits)) return setAdding({ ...adding, error: "มีฟีเจอร์ชื่อนี้แล้ว" });
    const k = `custom_${Date.now().toString(36)}`;
    setEdits((e) => ({ ...e, extra: [...e.extra, { key: k, name: nm }], order: e.order && [k, ...e.order] }));
    // เปิดเฉพาะแพ็กเกจที่กำลังแก้ · แพ็กเกจอื่นปิดไว้ก่อน (เปิดได้ในหน้าของแพ็กเกจนั้น)
    setDrafts((prev) => prev.map((d) => ({ ...d, features: { ...d.features, [k]: d.key === editKey } })));
    setAdding(null);
  };

  // ---------- ลบแพ็กเกจ ----------
  const moveOptions = drafts.filter((d) => !d.deleted && d.key !== "enterprise" && d.key !== editKey);
  // ปลายทางที่เลือกไว้สำหรับย้ายลูกค้า
  const [moveTarget, setMoveTarget] = useState<PackageKey | undefined>(undefined);
  const chosenTarget = moveOptions.some((d) => d.key === (move?.to ?? moveTarget)) ? (move?.to ?? moveTarget) : undefined;
  // ย้ายไปแพ็กเกจตามที่เผยแพร่อยู่ ไม่ใช่ค่าที่กำลังแก้ค้างไว้
  const movePkgs = [
    { label: "จาก", pkg: pkgs.find((p) => p.key === editKey), box: "border-line bg-page" },
    { label: "ย้ายเป็น", pkg: pkgs.find((p) => p.key === chosenTarget), box: "border-2 border-brand-yellow bg-yellow-50" },
  ];
  // ต้องมีแพ็กเกจแสดงบนเว็บอย่างน้อย 1 ตัวเสมอ (ไม่นับตัวนี้)
  const others = webCount(drafts.filter((d) => d.key !== editKey));
  const deleteBlocked =
    accounts(editKey) > 0
      ? `ลบไม่ได้ เพราะยังมีลูกค้าใช้อยู่ ${n.toLocaleString("en-US")} ราย · ย้ายลูกค้าออกก่อน`
      : others === 0
        ? "ต้องมีอย่างน้อย 1 แพ็กเกจที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด · เปิดแพ็กเกจอื่นก่อน"
        : null;
  const effective = deleting ? drafts.map((d) => (d.key === editKey ? { ...d, deleted: true } : d)) : drafts;

  const built = buildChanges({ base, drafts: effective, features, edits, accounts });
  const moveText = move && `ย้ายลูกค้า ${n.toLocaleString("en-US")} ราย จาก ${displayName(base.find((d) => d.key === editKey)!)} ไป ${displayName(drafts.find((d) => d.key === move.to)!)}`;
  const changes = moveText ? [{ text: moveText, before: "—", after: moveText }, ...built.changes] : built.changes;
  const impact = built.impact + (move ? n : 0);
  const onWebCount = webCount(effective);
  const webOk = onWebCount >= 1;
  // ช่วงเดิมที่หมดไปแล้วไม่ขวางการแก้ส่วนอื่น
  const was = base.find((d) => d.key === editKey);
  const badSchedule = (draft.webFrom !== was?.webFrom || draft.webUntil !== was?.webUntil) && !!scheduleError(draft);
  const canPublish = changes.length > 0 && webOk && (deleting || (!nameError && !linkError && !badSchedule));

  // มีสิ่งที่แก้หลังเปิดหน้านี้ (เทียบกับตอนเปิด · ร่างที่บันทึกไว้แล้วไม่นับ)
  const snapshot = JSON.stringify([draft, edits, move, deleting]);
  const [opened] = useState(snapshot);
  const dirty = changes.length > 0 && snapshot !== opened;

  /** เก็บร่างไว้ก่อน ยังไม่เผยแพร่ — กลับมาแก้ต่อและเผยแพร่ทีหลังได้ */
  const saveDraft = () => {
    const key = storeKey ?? newDraftId();
    setStoreKey(key);
    saveSavedDraft(key, { own: draft, was, edits, fromKey, move, deleting });
    setNotice(`บันทึกร่าง ${name || "แพ็กเกจใหม่"} แล้ว`);
    router.push(LIST);
  };
  const discardDraft = () => {
    if (storeKey) clearSavedDraft(storeKey);
    router.push(LIST);
  };
  // ป้ายสถานะเดียวกับในตารางแพ็กเกจ
  const previewStatuses: { text: string; tone: "green" | "yellow" }[] =
    mode === "new" || changes.length > 0 || saved
      ? [{ text: "ยังไม่เผยแพร่", tone: "yellow" }]
      : [{ text: "เผยแพร่แล้ว", tone: "green" }];
  const openConfirm = () => {
    setError(null);
    // เหตุผลที่กรอกตอนย้ายไว้แล้ว ไม่ต้องพิมพ์ซ้ำ (แก้ได้)
    if (move) setReason((r) => r || move.reason);
    setConfirmOpen(true);
  };
  const closeConfirm = () => {
    setConfirmOpen(false);
    setReason("");
  };
  const closeMove = () => {
    setMoving(false);
    setReason("");
  };
  const confirmMove = () => {
    if (!reason.trim() || !chosenTarget) return;
    setMove({ to: chosenTarget, reason: reason.trim() });
    closeMove();
  };
  const publish = async () => {
    if (!reason.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.publishPackages({
        move: move && { from: editKey, to: move.to },
        packages: effective.map((d, i) => ({ ...d, order: i })),
        newFeatures: edits.extra.map((e) => ({ key: e.key, name: e.name, permissionKeys: [] })),
        renamedFeatures: Object.keys(edits.renamed)
          .filter((k) => !edits.deletedKeys.includes(k))
          .map((k) => ({ key: k, name: fName(k) })),
        deletedFeatures: edits.deletedKeys,
        featureOrder: orderedKeys(features, edits).filter((k) => !edits.deletedKeys.includes(k)),
        reason,
        summary: changes.map((c) => c.text),
        before: changes.map((c) => c.before).join(" · "),
        after: changes.map((c) => c.text).join(" · "),
        impactAccounts: impact,
      });
      if (storeKey) clearSavedDraft(storeKey);
      if (deleting) {
        const gone = displayName(base.find((d) => d.key === editKey)!);
        const moved = move ? ` · ย้ายลูกค้า ${n.toLocaleString("en-US")} ราย ไป ${displayName(drafts.find((d) => d.key === move.to)!)}` : "";
        setNotice(`ลบ ${gone} แล้ว${moved}`);
      } else setNotice(`เผยแพร่ ${displayName({ ...draft, name })} แล้ว`);
      router.push(LIST);
    } catch (e) {
      setError(e instanceof Error ? e.message : "เผยแพร่ไม่สำเร็จ");
      setBusy(false);
    }
  };

  const title = mode === "new" ? "สร้างแพ็กเกจใหม่" : `แก้ไข ${displayName(base.find((d) => d.key === editKey)!)}`;
  const section = "flex flex-col gap-4 p-5";
  const h2 = "text-lg leading-normal font-semibold text-neutral-900";

  return (
    <>
      <PageHeader crumbs={crumbs(mode === "new" ? "สร้างแพ็กเกจใหม่" : displayName(draft))} title={title} />

      <div className="grid items-start gap-5 min-[1180px]:grid-cols-2">
        <div className="flex flex-col gap-5">
          {saved && (
            <div className="flex flex-wrap items-center gap-3 rounded-card bg-yellow-50 px-4 py-3 text-sm">
              <span className="min-w-50 flex-1">แก้ต่อจากแบบร่างที่บันทึกไว้เมื่อ {formatThaiDateTime(saved.savedAt)} · ยังไม่ได้เผยแพร่
                {lostMove && <span className="block font-medium text-danger-strong">แพ็กเกจปลายทางที่เลือกย้ายลูกค้าไว้ถูกลบแล้ว · เลือกปลายทางใหม่</span>}
              </span>
              <Button onClick={discardDraft} className="h-9 px-3 text-sm">ทิ้งร่าง</Button>
            </div>
          )}
          {/* ---------- ข้อมูลการ์ด ---------- */}
          <Card className={section}>
            <h2 className={h2}>ข้อมูลการ์ด</h2>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                ชื่อแพ็กเกจ <span className="text-danger-strong" aria-hidden="true">*</span>
              </span>
              <input
                value={draft.name}
                onChange={(e) => set((d) => ({ ...d, name: e.target.value }))}
                maxLength={60}
                placeholder="เช่น หิ่งห้อยพลัส"
                aria-invalid={!!nameError}
                aria-describedby="pkg-name-error"
                className={inputCls}
              />
              {nameError && (draft.name !== "" || mode === "edit") && (
                <span id="pkg-name-error" role="alert" className="text-sm text-danger-strong">{nameError}</span>
              )}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">สีการ์ด</span>
              <Select label="สีการ์ด" value={draft.color} onChange={(e) => set((d) => ({ ...d, color: e.target.value as PackageColor }))} className="w-full">
                {(Object.keys(PACKAGE_COLORS) as PackageColor[]).map((c) => (
                  <option key={c} value={c}>{PACKAGE_COLORS[c].label}</option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                คำอธิบายแพ็กเกจ <span className="font-normal text-muted">(ไม่บังคับ · แสดงใต้ราคาบนการ์ด)</span>
              </span>
              <textarea
                value={draft.description}
                onChange={(e) => set((d) => ({ ...d, description: e.target.value }))}
                rows={2}
                maxLength={120}
                placeholder="เช่น สำหรับอาคารขนาดเล็ก เริ่มต้นใช้งานได้ทันที"
                className="rounded-xl border border-line-input bg-surface px-4 py-2.5 text-sm focus:border-brand-focus"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                ลิงก์การชำระเงิน <span className="font-normal text-muted">(ไม่บังคับ)</span>
              </span>
              <input
                type="url"
                value={draft.paymentUrl}
                onChange={(e) => set((d) => ({ ...d, paymentUrl: e.target.value }))}
                placeholder="https://"
                aria-invalid={!!linkError}
                className={inputCls}
              />
              {linkError && <span role="alert" className="text-sm text-danger-strong">{linkError}</span>}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                หมายเหตุ
              </span>
              <textarea
                value={draft.note}
                onChange={(e) => set((d) => ({ ...d, note: e.target.value }))}
                rows={2}
                maxLength={200}
                className="rounded-xl border border-line-input bg-surface px-4 py-2.5 text-sm focus:border-brand-focus"
              />
            </label>
          </Card>

          
          <>
              {/* ---------- ฟีเจอร์ ---------- */}
              <Card>
                <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
                  <span className="flex min-w-50 flex-1 flex-col">
                    <h2 className={h2}>ฟีเจอร์</h2>
                    <span className="text-xs text-muted-strong">
                      {mode === "new" ? "รายการที่จะอยู่ในแพ็กเกจนี้" : "สวิตช์ = เปิด/ปิดในแพ็กเกจนี้ · ชื่อและการเพิ่ม/ลบฟีเจอร์ มีผลกับทุกแพ็กเกจ"}
                    </span>
                  </span>
                  <Button onClick={() => setAdding(adding ? null : { name: "", error: null })} aria-expanded={!!adding}>
                    <Icon name="plus" size={18} /> เพิ่มฟีเจอร์ใหม่
                  </Button>
                </div>
                {mode === "new" && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
                    <span aria-hidden="true" className="text-sm font-semibold">เริ่มจากแพ็กเกจ</span>
                    <Select
                      label="เริ่มจากแพ็กเกจ"
                      className="w-56"
                      value={fromKey}
                      onChange={(e) => {
                        const t = templates.find((x) => x.key === e.target.value);
                        if (!t) return;
                        setFromKey(t.key);
                        set((d) => ({ ...d, features: { ...t.features, ...Object.fromEntries(edits.extra.map((x) => [x.key, true])) } }));
                      }}
                    >
                      <option value="" disabled>เลือกแพ็กเกจ</option>
                      {templates.map((t) => (
                        <option key={t.key} value={t.key}>{displayName(t)}</option>
                      ))}
                    </Select>
                  </div>
                )}
                {adding && (
                  <form
                    className="flex flex-col gap-3 border-b border-line bg-yellow-50/60 px-5 py-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      addFeature();
                    }}
                  >
                    <input autoFocus value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value, error: null })} placeholder="ชื่อฟีเจอร์ใหม่" aria-label="ชื่อฟีเจอร์ใหม่" className={inputCls} />
                    {adding.error && <p role="alert" className="text-sm text-danger-strong">{adding.error}</p>}
                    <span className="flex justify-end gap-2">
                      <Button onClick={() => setAdding(null)}>ยกเลิก</Button>
                      <Button type="submit" variant="primary">เพิ่มฟีเจอร์</Button>
                    </span>
                  </form>
                )}
                {rows.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-muted-strong">ยังไม่มีฟีเจอร์</p>
                )}
                <span aria-live="polite" className="sr-only">{moved}</span>
                <ul className="divide-y divide-line-soft">
                  {rows.map((r, i) => {
                    const deleted = edits.deletedKeys.includes(r.key);
                    const nm = fName(r.key);
                    return (
                      <li
                        key={r.key}
                        onDragOver={(e) => {
                          if (!dragKey) return;
                          e.preventDefault();
                          reorderOver(r.key);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragKey(null);
                        }}
                        className={`group/row flex items-center gap-2 px-5 py-3 transition-colors max-md:gap-1 max-md:px-3 max-md:py-1.5 ${dragKey === r.key ? "bg-yellow-50 opacity-40 ring-2 ring-inset ring-brand-yellow/70" : deleted ? "bg-danger-soft/40" : r.isNew ? "bg-yellow-50" : ""}`}
                      >
                        <button
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            const row = e.currentTarget.closest("li");
                            if (row) e.dataTransfer.setDragImage(row, 24, row.clientHeight / 2);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", r.key);
                            setDragKey(r.key);
                          }}
                          onDragEnd={() => setDragKey(null)}
                          onKeyDown={(e) => {
                            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                            e.preventDefault();
                            nudgeFeature(r.key, e.key === "ArrowUp" ? -1 : 1);
                          }}
                          aria-label={`เรียงลำดับ ${nm} · กด ↑ ↓ หรือลาก`}
                          title="ลากหรือกด ↑ ↓ เพื่อเรียงลำดับ"
                          className="flex h-10 w-6 shrink-0 cursor-grab max-md:hidden items-center justify-center rounded text-muted-strong hover:text-ink active:cursor-grabbing"
                        >
                          <Icon name="grip" size={18} strokeWidth={3} />
                        </button>
                        <MoveButtons name={nm} first={i === 0} last={i === rows.length - 1} onMove={(dir) => nudgeFeature(r.key, dir)} className={`flex-col md:-mx-2 ${REVEAL}`} />
                        {renaming?.key === r.key ? (
                          <form
                            className="flex min-w-0 flex-1 flex-col gap-1.5"
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveRename();
                            }}
                            onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                          >
                            <input autoFocus value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value, error: null })} aria-label={`ชื่อใหม่ของ ${nm}`} className="h-10 rounded-xl border border-line-input bg-surface px-3 text-sm focus:border-brand-focus" />
                            {renaming.error && <span role="alert" className="text-xs text-danger-strong">{renaming.error}</span>}
                            <span className="flex justify-end gap-2">
                              <Button onClick={() => setRenaming(null)}>ยกเลิก</Button>
                              <Button type="submit" variant="primary">บันทึก</Button>
                            </span>
                          </form>
                        ) : (
                          <>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1.5">
                              <span className={`text-sm font-medium ${deleted ? "text-muted line-through" : ""}`}>
                                {nm}
                                {r.isNew && <span className="ml-1.5 rounded-md bg-yellow-200 px-2.5 py-0.5 text-xs font-medium text-amber-text-strong">ใหม่</span>}
                                {deleted && <span className="ml-1.5 rounded-md bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger-strong">จะถูกลบจากทุกแพ็กเกจ</span>}
                              </span>
                            </span>
                            {deleted ? (
                              <Button onClick={() => toggleDeleteFeature(r.key)} className="h-10 px-3 text-sm">
                                <Icon name="refresh" size={16} /> ย้อนกลับ
                              </Button>
                            ) : (
                              <>
                                {mode === "edit" && <Switch label={`${nm} ใน${draft.name || "แพ็กเกจนี้"}`} checked={!!draft.features[r.key]} tone="yellow" onChange={(v) => toggleFeature(r.key, v)} />}
                                {(mode === "edit" || r.isNew) && (
                                <button type="button" onClick={() => setRenaming({ key: r.key, name: nm, error: null })} aria-label={`แก้ชื่อ ${nm}`} title="แก้ชื่อ" className={iconBtn}>
                                  <Icon name="pencil" size={18} />
                                </button>
                                )}
                                <button type="button" onClick={() => (mode === "new" && !r.isNew ? toggleFeature(r.key, false) : toggleDeleteFeature(r.key))} aria-label={`ลบฟีเจอร์ ${nm}`} title="ลบฟีเจอร์" className={`${iconBtn} hover:bg-danger-soft hover:text-danger-strong`}>
                                  <Icon name="trash" size={18} />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>

              {/* ---------- เงื่อนไข ---------- */}
              <Card className={section}>
                <h2 className={h2}>เงื่อนไขและจำนวนสิทธิ์</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {TERMS.map((t) => (
                    <label key={t.key} className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold">
                        {t.name} <span className="font-normal text-muted">({t.unit})</span>
                      </span>
                      <input
                        inputMode="numeric"
                        value={draft[t.key] ?? ""}
                        placeholder={t.empty}
                        onChange={(e) => {
                          const v = Number(e.target.value.replace(/\D/g, "").slice(0, 7));
                          set((d) => ({ ...d, [t.key]: v > 0 ? v : null }));
                        }}
                        className={`${inputCls} tabular-nums`}
                      />
                      {t.hint && <span className="text-sm whitespace-pre-line text-muted-strong">{t.hint}</span>}
                    </label>
                  ))}
                  {LIMITS.map((l) => (
                    <label key={l.key} className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold">{l.name}</span>
                      <input
                        inputMode="numeric"
                        value={draft.limits[l.key] || ""}
                        onChange={(e) => {
                          const v = Number(e.target.value.replace(/\D/g, "").slice(0, 4));
                          set((d) => ({ ...d, limits: { ...d.limits, [l.key]: v } }));
                        }}
                        // ลบจนว่างเพื่อพิมพ์ใหม่ได้ · ออกจากช่องแล้วอย่างน้อย 1
                        onBlur={() => set((d) => ({ ...d, limits: { ...d.limits, [l.key]: Math.max(1, d.limits[l.key]) } }))}
                        className={`${inputCls} tabular-nums`}
                      />
                      <span className="text-sm text-muted-strong">{l.hint}</span>
                    </label>
                  ))}
                </div>
              </Card>

              {/* ---------- การแสดงบนเว็บ ---------- */}
              <Card className={section}>
                <h2 className={h2}>การแสดงบนเว็บ</h2>
                <WebSchedule allowOff value={draft} onChange={(w) => set((d) => ({ ...d, showOnWeb: w.showOnWeb, webFrom: w.webFrom, webUntil: w.webUntil, onSale: w.showOnWeb || d.onSale }))} />
                {!deleting && !webOk && <p role="alert" className="text-sm text-danger-strong">ต้องมีอย่างน้อย 1 แพ็กเกจที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด · เปิดแพ็กเกจอื่นก่อน</p>}
              </Card>

              {/* ---------- ย้ายลูกค้า ---------- */}
              {mode === "edit" && n > 0 && (
                <Card className="flex flex-col gap-3 p-5">
                  <h2 className={h2}>ย้ายลูกค้า</h2>
                  {move ? (
                    <>
                      <p role="status" className="text-sm">
                        จะย้ายลูกค้า <strong>{n.toLocaleString("en-US")} ราย</strong> ไป <strong>{displayName(drafts.find((d) => d.key === move.to)!)}</strong> เมื่อบันทึกและเผยแพร่
                      </p>
                      <span className="flex justify-end">
                        <Button onClick={() => { setMoveTarget(move.to); setMove(undefined); setDeleting(false); }}>ยกเลิกการย้าย</Button>
                      </span>
                    </>
                  ) : moveOptions.length === 0 ? (
                    <p className="text-sm text-muted-strong">ไม่มีแพ็กเกจปลายทางให้ย้ายลูกค้า</p>
                  ) : (
                    <>
                      <p className="text-sm">มีลูกค้าใช้แพ็กเกจนี้ <strong>{n.toLocaleString("en-US")} ราย</strong></p>
                      <label className="flex max-w-90 flex-col gap-1.5">
                        <span className="text-sm font-semibold">ย้ายลูกค้าทั้งหมดไปที่</span>
                        <Select label="ย้ายลูกค้าทั้งหมดไปที่" value={chosenTarget ?? ""} onChange={(e) => setMoveTarget(e.target.value)} className="w-full">
                          <option value="">เลือกแพ็กเกจ</option>
                          {moveOptions.map((d) => (
                            <option key={d.key} value={d.key}>{displayName(d)}</option>
                          ))}
                        </Select>
                      </label>
                      <span className="flex justify-end">
                        <Button onClick={() => setMoving(true)} disabled={!chosenTarget}>ย้ายลูกค้าทั้งหมด</Button>
                      </span>
                    </>
                  )}
                </Card>
              )}

              {/* ---------- ลบแพ็กเกจ ---------- */}
              {mode === "edit" && (
                <Card className="flex flex-col gap-3 border-danger-strong/40 p-5">
                  <h2 className={h2}>ลบแพ็กเกจ</h2>
                  {deleting ? (
                    <p role="status" className="text-sm text-danger-strong">
                      แพ็กเกจ <strong>{displayName(draft)}</strong> จะถูกลบเมื่อกดบันทึกและเผยแพร่
                    </p>
                  ) : (
                    deleteBlocked && <p className="text-sm text-muted-strong">{deleteBlocked}</p>
                  )}
                  <span className="flex justify-end">
                    {deleting ? (
                      <Button onClick={() => setDeleting(false)}>ยกเลิกการลบ</Button>
                    ) : (
                      <Button className="border-(--red-300)! enabled:text-(--red-700)!" disabled={!!deleteBlocked} onClick={() => setAskDelete(true)}>
                        <Icon name="trash" size={18} /> ลบแพ็กเกจนี้
                      </Button>
                    )}
                  </span>
                </Card>
              )}
          </>

          {/* ---------- แถบเผยแพร่ ---------- */}
          <div className={`${dirty || saved ? "save-bar sticky bottom-3 z-10" : ""} flex flex-wrap items-center gap-3 rounded-card border-2 border-brand-yellow bg-yellow-50 px-5 py-3.5 shadow-sm max-sm:gap-2 max-sm:px-3`}>
            <span className="w-full text-sm text-neutral-800">
              {mode === "new" ? <><strong>แพ็กเกจใหม่ · ยังไม่เผยแพร่</strong>{!name && " · กรอกชื่อแพ็กเกจก่อนเผยแพร่"}</> : changes.length ? <strong>แก้ไข {changes.length} รายการ</strong> : "ยังไม่มีการแก้ไข"}
              {mode === "edit" && changes.length > 0 && ` · กระทบลูกค้า ${impact.toLocaleString("en-US")} ราย`}
            </span>
            <ButtonLink href={LIST} className="ml-auto max-sm:px-3">ยกเลิก</ButtonLink>
            <Button onClick={saveDraft} disabled={changes.length === 0} className="max-sm:px-3">บันทึกร่าง</Button>
            <Button variant="primary" onClick={openConfirm} disabled={!canPublish} className="max-sm:px-3">บันทึกและเผยแพร่</Button>
          </div>
        </div>

        <div className="min-[1180px]:sticky min-[1180px]:top-24">
          {deleting ? (
            <Card className="p-5">
              <p className="text-center text-sm text-muted-strong">แพ็กเกจนี้จะหายจากหน้าเว็บเมื่อบันทึกและเผยแพร่</p>
            </Card>
          ) : (
            <CustomerPreview packages={effective.filter((d) => d.key === editKey && !d.deleted)} features={previewFeatures(features, edits)} statuses={previewStatuses} highlightKey={editKey} />
          )}
        </div>
      </div>

      <LeaveGuard when={dirty} message={`การแก้ไข ${displayName(draft) || "แพ็กเกจใหม่"} ที่ยังไม่บันทึกจะหายไป · ถ้าจะกลับมาทำต่อ ให้กด "บันทึกร่าง" ก่อน`} />

      <Modal
        open={askDelete}
        onClose={() => setAskDelete(false)}
        title={`ลบ ${displayName(draft)}?`}
        description="ยังไม่ลบตอนนี้ · ยกเลิกได้จนกว่าจะกดบันทึกและเผยแพร่"
        footer={
          <>
            <Button onClick={() => setAskDelete(false)} className="ml-auto">ยกเลิก</Button>
            <Button variant="danger" onClick={() => { setDeleting(true); setAskDelete(false); }}>
              ลบแพ็กเกจ
            </Button>
          </>
        }
      >
        <p className="flex items-start gap-3 rounded-control border border-red-300 bg-danger-tint px-3.5 py-3 text-sm text-danger-strong">
          <Icon name="trash" size={20} className="shrink-0" />
          <span>แพ็กเกจ <strong>{displayName(draft)}</strong> จะถูกลบเมื่อกดบันทึกและเผยแพร่</span>
        </p>
      </Modal>

      <Modal
        open={moving}
        onClose={closeMove}
        title="ยืนยันการย้ายลูกค้า"
        description={`ลูกค้า ${n.toLocaleString("en-US")} ราย · จะมีผลเมื่อบันทึกและเผยแพร่`}
        footer={
          <>
            <Button onClick={closeMove} className="ml-auto">ยกเลิก</Button>
            <Button variant="primary" onClick={confirmMove} disabled={!reason.trim()}>
              ย้ายลูกค้า
            </Button>
          </>
        }
      >
        <dl className="mb-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          {movePkgs.map(({ label, pkg, box }, i) => (
            <Fragment key={label}>
              {i > 0 && <Icon name="arrowRight" size={22} strokeWidth={2.2} className="shrink-0 rotate-90 self-center sm:rotate-0" />}
              {pkg && (
                <div className={`flex flex-1 flex-col gap-0.5 rounded-control border px-3.5 py-3 ${box}`}>
                  <dt className="text-xs font-medium text-muted-strong">{label}</dt>
                  <dd className="text-base font-semibold">{pkg.name}</dd>
                  <dd className="text-[13px] text-muted-strong">{pkg.priceYearly ? `${pkg.priceYearly.toLocaleString("en-US")} บาท ${pricePeriodLabel(pkg)}` : "ฟรี"}</dd>
                </div>
              )}
            </Fragment>
          ))}
        </dl>
        <ReasonField value={reason} onChange={setReason} />
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={closeConfirm}
        title="ยืนยันการเผยแพร่"
        description={mode === "new" ? "มีผลทันที" : `มีผลทันที · กระทบลูกค้า ${impact.toLocaleString("en-US")} ราย`}
        footer={
          <>
            <Button onClick={closeConfirm} className="ml-auto">ยกเลิก</Button>
            <Button variant={deleting ? "danger" : "primary"} onClick={publish} disabled={!reason.trim() || busy}>
              {busy ? "กำลังเผยแพร่…" : deleting ? "ลบและเผยแพร่" : "เผยแพร่"}
            </Button>
          </>
        }
      >
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base">
          {changes.map((c, i) => (
            <li key={i} className={deleting && c.text === `ลบ ${displayName(base.find((d) => d.key === editKey)!)}` ? "text-danger-strong" : undefined}>{c.text}</li>
          ))}
        </ul>
        <ReasonField value={reason} onChange={setReason} className="mt-4" />
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger-strong">{error}</p>}
      </Modal>
    </>
  );
}
