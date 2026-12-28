import type { PackageDraft } from "@/lib/data/api";
import type { FeatureDef, LimitKey, PackageDef, PackageKey } from "@/lib/data/types";
import { now } from "@/lib/data/api";
import { PACKAGE_COLORS, activePackages, isAlwaysOnWeb, type WebWindow } from "@/lib/domain";
import { formatThaiDateTime } from "@/lib/format";

/** ชื่อที่แสดงของแพ็กเกจ (Enterprise ใช้ "หิ่งห้อย Enterprise") */
export const displayName = (d: { key: PackageKey; name: string }) =>
  d.key === "enterprise" && d.name === "Enterprise" ? "หิ่งห้อย Enterprise" : d.name;

export const LIMITS: { key: LimitKey; name: string; unit: string; hint: string }[] = [
  { key: "users", name: "จำนวนสิทธิ์", unit: "รวมเจ้าของ", hint: "จำนวนบัญชีที่ใช้งานร่วมกันได้" },
];

export function toDrafts(pkgs: PackageDef[]): PackageDraft[] {
  return activePackages(pkgs).map((p, i) => ({
    key: p.key,
    name: p.name,
    color: p.color,
    description: p.description ?? "",
    note: p.note ?? "",
    paymentUrl: p.paymentUrl ?? "",
    order: i,
    onSale: p.onSale,
    showOnWeb: p.showOnWeb,
    webFrom: p.webFrom,
    webUntil: p.webUntil,
    priceYearly: p.priceYearly,
    durationMonths: p.durationMonths,
    placeLimit: p.placeLimit,
    features: { ...p.features },
    limits: { ...p.limits },
  }));
}

export type TermKey = "durationMonths" | "priceYearly" | "placeLimit";

export const fmtDuration = (v: number | null) => (!v ? "ไม่มีกำหนด" : v % 12 === 0 ? `${v / 12} ปี` : `${v} เดือน`);
export const fmtPrice = (v: number | null) => (v ? `${v.toLocaleString("en-US")} บาท` : "ฟรี");
export const fmtPlace = (v: number | null) => (v ? `${v} แห่ง` : "ไม่จำกัด");
/** หน่วยราคา ตามระยะเวลาใช้งาน */
export const priceUnit = (m: number | null) =>
  !m ? null : m === 12 ? "บาท/ปี" : m % 12 === 0 ? `บาท/${m / 12} ปี` : `บาท/${m} เดือน`;

/** เงื่อนไขแพ็กเกจ — เว้นว่างหรือ 0 = ค่า "empty" */
export const TERMS: { key: TermKey; name: string; hint?: string; unit: string; empty: string; fmt: (v: number | null) => string }[] = [
  { key: "durationMonths", name: "ระยะเวลาใช้งาน", hint: "กรอกจำนวนเดือนต่อแพ็กเกจ\nเว้นว่าง = ไม่มีหมดอายุ", unit: "เดือน", empty: "ไม่มีกำหนด", fmt: fmtDuration },
  { key: "priceYearly", name: "ราคาแพ็กเกจ", hint: "ราคาต่อรอบระยะเวลาใช้งาน\nเว้นว่าง = ฟรี", unit: "บาท", empty: "ฟรี", fmt: fmtPrice },
  { key: "placeLimit", name: "เพิ่มสถานที่", hint: "จำนวนสถานที่ที่เพิ่มได้\nเว้นว่าง = ไม่จำกัด", unit: "แห่ง", empty: "ไม่จำกัด", fmt: fmtPlace },
];

/** "ไม่มีวันสิ้นสุด" หรือ "12 พ.ย. 2569 00:00 – ไม่มีวันสิ้นสุด" */
const fmtWindow = (w: WebWindow) =>
  w.webFrom || w.webUntil ? `${w.webFrom ? formatThaiDateTime(w.webFrom) : "ทันที"} – ${w.webUntil ? formatThaiDateTime(w.webUntil) : "ไม่มีวันสิ้นสุด"}` : "ไม่มีวันสิ้นสุด";

export interface NewFeature {
  key: string;
  name: string;
}

/** การแก้ฟีเจอร์ในร่าง (มีผลกับทุกแพ็กเกจ) */
export interface FeatureEdits {
  extra: NewFeature[];
  renamed: Record<string, string>;
  deletedKeys: string[];
  /** ลำดับฟีเจอร์ที่แอดมินจัดในร่าง (ทุก key รวมที่ถูกลบ) · ไม่มี = ลำดับเดิม */
  order?: string[];
}

export const NO_EDITS: FeatureEdits = { extra: [], renamed: {}, deletedKeys: [] };

/** ลำดับฟีเจอร์ทั้งหมด (รวมที่ถูกลบในร่าง) — ตามลำดับที่แอดมินจัด ถ้าไม่ได้จัดใช้ที่เพิ่มใหม่ (ล่าสุดก่อน) + ลำดับเดิม */
export const orderedKeys = (features: FeatureDef[], e: FeatureEdits): string[] => {
  const base = [...e.extra.map((x) => x.key).reverse(), ...features.map((f) => f.key)];
  if (!e.order) return base;
  const rank = (k: string) => {
    const i = e.order!.indexOf(k);
    return i === -1 ? Infinity : i;
  };
  return [...base].sort((a, b) => rank(a) - rank(b));
};

export interface Change {
  text: string;
  before: string;
  after: string;
  pkg?: PackageKey;
}

/** ชื่อปัจจุบันของฟีเจอร์ (รวมที่เปลี่ยนชื่อในร่าง) */
export const featureName = (key: string, features: FeatureDef[], e: FeatureEdits) =>
  e.extra.find((x) => x.key === key)?.name ?? e.renamed[key] ?? features.find((f) => f.key === key)?.name ?? key;

/** รายการฟีเจอร์ปัจจุบันสำหรับตัวอย่างหน้าลูกค้า (ไม่รวมที่ลบ + ที่เพิ่มใหม่) */
export const previewFeatures = (features: FeatureDef[], e: FeatureEdits) =>
  orderedKeys(features, e)
    .filter((k) => !e.deletedKeys.includes(k))
    .map((k) => ({ key: k, name: featureName(k, features, e) }));

/** ชื่อซ้ำกับฟีเจอร์อื่นที่ยังไม่ถูกลบ */
export const featureNameTaken = (name: string, features: FeatureDef[], e: FeatureEdits, exceptKey?: string) =>
  [...features.map((f) => f.key), ...e.extra.map((x) => x.key)].some(
    (key) => key !== exceptKey && !e.deletedKeys.includes(key) && featureName(key, features, e) === name,
  );

/** รายการที่เปลี่ยนจากค่าเดิม + จำนวนลูกค้าที่กระทบ (ใช้สรุปก่อนเผยแพร่และเขียน audit log) */
export function buildChanges({
  base,
  drafts,
  features,
  edits,
  accounts,
}: {
  base: PackageDraft[];
  drafts: PackageDraft[];
  features: FeatureDef[];
  edits: FeatureEdits;
  accounts: (k: PackageKey) => number;
}): { changes: Change[]; impact: number } {
  const { extra, renamed, deletedKeys } = edits;
  const draftOf = (k: PackageKey) => drafts.find((d) => d.key === k)!;
  const baseOf = (k: PackageKey) => base.find((d) => d.key === k) ?? draftOf(k);
  const pkgName = (k: PackageKey) => {
    const d = drafts.find((x) => x.key === k);
    return d ? displayName(d) : k;
  };
  const nameOf = (key: string) => featureName(key, features, edits);
  const live = drafts.filter((d) => !d.deleted);
  const EDITABLE = live.filter((d) => d.key !== "enterprise").map((d) => d.key);

  const changes: Change[] = [];
  const affected = new Set<PackageKey>();
  for (const d of drafts) {
    if (d.isNew) {
      if (!d.deleted) changes.push({ text: `เพิ่มแพ็กเกจ ${d.name}`, before: "—", after: d.name });
      continue;
    }
    const b = baseOf(d.key);
    if (d.deleted) {
      changes.push({ text: `ลบ ${displayName(b)}`, before: displayName(b), after: "—" });
      continue;
    }
    if (d.name.trim() !== b.name) changes.push({ text: `เปลี่ยนชื่อแพ็กเกจ ${displayName(b)} → ${d.name.trim()}`, before: b.name, after: d.name.trim() });
    if (d.description !== b.description)
      changes.push({ text: `เปลี่ยนคำอธิบาย ${pkgName(d.key)}`, before: b.description || "—", after: d.description || "—" });
    if (d.note !== b.note) changes.push({ text: `เปลี่ยนหมายเหตุ ${pkgName(d.key)}`, before: b.note || "—", after: d.note || "—" });
    if (d.paymentUrl !== b.paymentUrl) changes.push({ text: `เปลี่ยนลิงก์การชำระเงิน ${pkgName(d.key)}`, before: b.paymentUrl || "—", after: d.paymentUrl || "—" });
    if (d.color !== b.color)
      changes.push({ text: `เปลี่ยนสี ${pkgName(d.key)} → ${PACKAGE_COLORS[d.color].label}`, before: PACKAGE_COLORS[b.color].label, after: PACKAGE_COLORS[d.color].label });
    if (d.showOnWeb !== b.showOnWeb)
      changes.push({ text: `${d.showOnWeb ? "แสดงบนเว็บ" : "ซ่อนจากเว็บ"} ${pkgName(d.key)}`, before: b.showOnWeb ? "แสดงบนเว็บ" : "ไม่แสดง", after: d.showOnWeb ? "แสดงบนเว็บ" : "ไม่แสดง" });
    if (d.showOnWeb && fmtWindow(d) !== fmtWindow(b))
      changes.push({ text: `ช่วงเวลาแสดงบนเว็บ ${pkgName(d.key)}: ${fmtWindow(d)}`, before: b.showOnWeb ? fmtWindow(b) : "ไม่แสดง", after: fmtWindow(d) });
    if (d.onSale !== b.onSale)
      changes.push({ text: `${d.onSale ? "เปิดขาย" : "ปิดขาย"} ${pkgName(d.key)}`, before: b.onSale ? "เปิดขาย" : "ปิดขาย", after: d.onSale ? "เปิดขาย" : "ปิดขาย" });
  }
  const order = (list: PackageDraft[]) => list.filter((d) => !d.isNew && !d.deleted).map((d) => d.key).join(",");
  if (order(drafts) !== order(base.filter((b) => drafts.some((d) => d.key === b.key && !d.deleted)))) {
    const seq = live.map((d) => displayName(d)).join(" → ");
    changes.push({ text: `เรียงลำดับแพ็กเกจใหม่: ${seq}`, before: base.map((d) => displayName(d)).join(" → "), after: seq });
  }
  for (const t of TERMS) {
    for (const k of EDITABLE) {
      const v = draftOf(k)[t.key];
      const b = baseOf(k)[t.key];
      if (v !== b) changes.push({ text: `${t.name} ${pkgName(k)} ${t.fmt(b)} → ${t.fmt(v)}`, before: `${t.name} ${pkgName(k)} ${t.fmt(b)}`, after: t.fmt(v), pkg: k });
    }
  }
  for (const f of features) {
    if (deletedKeys.includes(f.key)) {
      changes.push({ text: `ลบฟีเจอร์ ${f.name} (ทุกแพ็กเกจ)`, before: f.name, after: "—" });
      for (const k of EDITABLE) if (baseOf(k).features[f.key]) affected.add(k);
      continue;
    }
    if (renamed[f.key]) {
      changes.push({ text: `เปลี่ยนชื่อฟีเจอร์ ${f.name} → ${renamed[f.key]} (ทุกแพ็กเกจ)`, before: f.name, after: renamed[f.key] });
      for (const k of EDITABLE) if (baseOf(k).features[f.key]) affected.add(k);
    }
    for (const k of EDITABLE) {
      const v = !!draftOf(k).features[f.key];
      if (v !== !!baseOf(k).features[f.key])
        changes.push({ text: `${v ? "เปิด" : "ปิด"} ${nameOf(f.key)} ใน${pkgName(k)}`, before: `${f.name} ${pkgName(k)}: ${v ? "ปิด" : "เปิด"}`, after: `${v ? "เปิด" : "ปิด"}`, pkg: k });
    }
  }
  for (const l of LIMITS) {
    for (const k of EDITABLE) {
      const v = draftOf(k).limits[l.key];
      const b = baseOf(k).limits[l.key];
      if (v !== b) changes.push({ text: `${l.name} ${pkgName(k)} ${b}→${v}`, before: `${l.name} ${pkgName(k)} ${b}`, after: String(v), pkg: k });
    }
  }
  for (const e of extra) {
    const on = EDITABLE.filter((k) => draftOf(k).features[e.key]).map((k) => pkgName(k));
    changes.push({ text: `เพิ่มฟีเจอร์ ${e.name}${on.length ? ` (${on.join(", ")})` : ""}`, before: "—", after: e.name });
    for (const k of EDITABLE) if (draftOf(k).features[e.key]) affected.add(k);
  }
  const liveOrder = (e: FeatureEdits) => orderedKeys(features, e).filter((k) => !deletedKeys.includes(k));
  if (edits.order && liveOrder(edits).join() !== liveOrder({ ...edits, order: undefined }).join()) {
    const seq = liveOrder(edits).map((k) => nameOf(k)).join(" → ");
    changes.push({ text: `เรียงลำดับฟีเจอร์ใหม่: ${seq}`, before: liveOrder({ ...edits, order: undefined }).map((k) => nameOf(k)).join(" → "), after: seq });
  }
  for (const c of changes) if (c.pkg) affected.add(c.pkg);
  const impact = [...affected].reduce((t, k) => t + accounts(k), 0);
  return { changes, impact };
}

/** จำนวนแพ็กเกจหลักที่แสดงบนเว็บแบบไม่มีวันสิ้นสุด (ไม่นับ Enterprise และตัวที่มีวันสิ้นสุด/ยังไม่ถึงเวลา) */
export const webCount = (drafts: PackageDraft[]) => drafts.filter((d) => !d.deleted && d.key !== "enterprise" && isAlwaysOnWeb(d, now())).length;

export type PendingMove = { to: PackageKey };

/** ร่างที่บันทึกไว้ (ยังไม่เผยแพร่) ต่อหน้าแก้ไข: key แพ็กเกจ หรือ "new_1" สำหรับแพ็กเกจใหม่ · mock อยู่ในหน่วยความจำเหมือนข้อมูลอื่น รีโหลดหน้าแล้วหาย */
export interface SavedDraft {
  /** เฉพาะแพ็กเกจที่แก้ — แพ็กเกจอื่นใช้ค่าที่เผยแพร่ล่าสุดเสมอ */
  own: PackageDraft;
  /** ค่าที่เผยแพร่อยู่ตอนบันทึกร่าง · ไม่มี = แพ็กเกจใหม่ */
  was?: PackageDraft;
  edits: FeatureEdits;
  fromKey: PackageKey;
  /** ย้ายลูกค้าที่รอเผยแพร่ */
  move?: PendingMove;
  /** ลบแพ็กเกจที่รอเผยแพร่ */
  deleting?: boolean;
  savedAt: string;
}
/** เปิดร่างต่อ: ใช้ค่าในร่างเฉพาะช่องที่แก้ไว้ ช่องอื่นตามที่เผยแพร่ล่าสุด (ไม่ย้อนการแก้ที่เผยแพร่หลังบันทึกร่าง) */
export function restoreOwn({ own, was }: SavedDraft, current?: PackageDraft): PackageDraft {
  if (!was || !current) return own;
  const edited = Object.entries(own).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(was[k as keyof PackageDraft]));
  return { ...current, ...Object.fromEntries(edited) };
}
/** ข้อความแจ้งผลหลังเผยแพร่ ให้หน้ารายการแสดงครั้งเดียว */
let notice: string | null = null;
export const getNotice = () => notice;
export const setNotice = (v: string | null) => { notice = v; };
const savedDrafts = new Map<string, SavedDraft>();
export const getSavedDraft = (key: string) => savedDrafts.get(key);
export const saveSavedDraft = (key: string, d: Omit<SavedDraft, "savedAt">) => savedDrafts.set(key, { ...d, savedAt: new Date().toISOString() });
export const clearSavedDraft = (key: string) => savedDrafts.delete(key);
/** รหัสร่างของแพ็กเกจใหม่ (แต่ละแพ็กเกจใหม่มีร่างของตัวเอง) */
export const newDraftId = () => `draft_${Date.now().toString(36)}`;
/** ร่างแพ็กเกจใหม่ที่ค้างอยู่ทั้งหมด สำหรับแสดงเป็นแถวในตาราง */
export const listNewDrafts = () =>
  [...savedDrafts.entries()]
    .filter(([k]) => k.startsWith("draft_"))
    .map(([id, v]) => ({ id, draft: v.own, savedAt: v.savedAt }));
