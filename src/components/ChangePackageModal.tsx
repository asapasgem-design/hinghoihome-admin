'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Button, Select } from '@/components/ui';
import { DateField } from '@/components/ui/DateField';
import { Modal } from '@/components/ui/Modal';
import '@/app/admin/admin.css';
import type { ChangePackageActionType, Customer, PackageEntitlement, PackageTier } from '@/data/customers';
import { addCalendarDuration, computeChangePackageImpact, currentExpirySummary, fmtDate, formatMoney, formatYearlyPrice, tierRank, validateReason } from '@/lib/customers';

export type ChangePackageEffectiveMode = 'immediate' | 'scheduled';

export interface ChangePackageInput {
  actionType: ChangePackageActionType;
  toPackageId: string;
  effectiveMode: ChangePackageEffectiveMode;
  startIso: string;
  endIso: string;
  reason: string;
}

export interface ChangePackageModalProps {
  customer: Customer;
  packages: PackageTier[];
  entitlements: PackageEntitlement[];
  todayIso: string;
  onConfirm: (input: ChangePackageInput) => void;
  onClose: () => void;
}

function ChangePackageIllustration() {
  return <Image src="/customers/change-package.png" alt="" width={200} height={200} className="size-18" unoptimized />;
}

function KeyValueRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-strong">{label}</span>
      <b className="text-ink">{children}</b>
    </div>
  );
}

const toPicker = (dateOnly: string) => new Date(`${dateOnly}T12:00`).toISOString();
const fromPicker = (picked: string): string => {
  const d = new Date(picked);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

const EFFECTIVE_MODES: { key: ChangePackageEffectiveMode; label: string }[] = [
  { key: 'immediate', label: 'มีผลทันที' },
  { key: 'scheduled', label: 'แบบกำหนดเวลา' },
];

export function ChangePackageModal({ customer, packages, entitlements, todayIso, onConfirm, onClose }: ChangePackageModalProps) {
  const fromPackage = packages.find((p) => p.id === customer.packageId) ?? packages[0];
  const currentExpiryIso = customer.renewsAt ?? customer.trialEndsAt;
  const currentExpirySub = currentExpirySummary(customer, todayIso);

  const [actionType, setActionType] = useState<ChangePackageActionType>('upgrade');
  const targetOptions = useMemo(
    () => (actionType === 'upgrade'
      ? packages.filter((p) => tierRank(p.yearlyPrice) > tierRank(fromPackage.yearlyPrice))
      : packages.filter((p) => tierRank(p.yearlyPrice) < tierRank(fromPackage.yearlyPrice))),
    [actionType, packages, fromPackage.yearlyPrice],
  );
  const [toPackageId, setToPackageId] = useState(targetOptions[0]?.id ?? '');

  const [effectiveMode, setEffectiveMode] = useState<ChangePackageEffectiveMode>('immediate');
  const tomorrowIso = addCalendarDuration(todayIso, 1, 'day');
  const [startIso, setStartIso] = useState(todayIso);
  const baseEndIso = currentExpiryIso && currentExpiryIso > todayIso ? currentExpiryIso : addCalendarDuration(todayIso, 1, 'year');
  const [endIso, setEndIso] = useState(baseEndIso);

  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);

  const entitlementLabels = useMemo(() => new Map(entitlements.map((e) => [e.key, e.label])), [entitlements]);

  const selectActionType = (next: ChangePackageActionType) => {
    setActionType(next);
    const nextOptions = next === 'upgrade'
      ? packages.filter((p) => tierRank(p.yearlyPrice) > tierRank(fromPackage.yearlyPrice))
      : packages.filter((p) => tierRank(p.yearlyPrice) < tierRank(fromPackage.yearlyPrice));
    setToPackageId(nextOptions[0]?.id ?? '');
  };

  const selectEffectiveMode = (next: ChangePackageEffectiveMode) => {
    setEffectiveMode(next);
    setStartIso(next === 'immediate' ? todayIso : tomorrowIso);
  };

  const toPackage = targetOptions.find((p) => p.id === toPackageId);
  const impact = toPackage ? computeChangePackageImpact(actionType, fromPackage, toPackage, entitlementLabels) : null;

  const rangeError = endIso <= startIso ? 'วันสิ้นสุดต้องอยู่หลังวันที่เริ่มมีผล' : null;
  const reasonError = reasonTouched ? validateReason(reason) : null;
  const canConfirm = rangeError === null && validateReason(reason) === null && Boolean(toPackageId);

  const handleConfirm = () => {
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm({ actionType, toPackageId, effectiveMode, startIso, endIso, reason: reason.trim() });
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon={<ChangePackageIllustration />}
      iconWidth="md"
      title="เปลี่ยนแพ็กเกจ"
      description={`${customer.ownerName} · ปัจจุบัน: ${fromPackage.name}`}
      footer={
        <>
          <Button className="flex-1" onClick={onClose}>ยกเลิก</Button>
          <Button variant="primary" className="flex-1" disabled={!canConfirm} onClick={handleConfirm}>ยืนยัน</Button>
        </>
      }
    >
      <div className="flex flex-col gap-2 rounded-control bg-page px-3.5 py-3">
        <KeyValueRow label="แพ็กเกจปัจจุบัน">{fromPackage.name}</KeyValueRow>
        <KeyValueRow label="หมดอายุปัจจุบัน">
          {currentExpiryIso ? `${fmtDate(currentExpiryIso)}${currentExpirySub ? ` (${currentExpirySub})` : ''}` : '-'}
        </KeyValueRow>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">1. ประเภทการดำเนินการ</span>
        <div className="flex gap-1 rounded-control border border-line bg-page p-1">
          <button
            type="button"
            onClick={() => selectActionType('upgrade')}
            className={`h-10 flex-1 rounded-control text-sm font-semibold transition ${actionType === 'upgrade' ? 'bg-brand-yellow text-on-yellow' : 'text-muted-strong hover:bg-surface'}`}
          >
            อัปเกรดแพ็กเกจ
          </button>
          <button
            type="button"
            onClick={() => selectActionType('downgrade')}
            className={`h-10 flex-1 rounded-control text-sm font-semibold transition ${actionType === 'downgrade' ? 'bg-brand-yellow text-on-yellow' : 'text-muted-strong hover:bg-surface'}`}
          >
            ดาวน์เกรดแพ็กเกจ
          </button>
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        แพ็กเกจปลายทาง
        <Select label="แพ็กเกจปลายทาง" className="w-full min-w-0!" value={toPackageId} onChange={(e) => setToPackageId(e.target.value)} disabled={targetOptions.length === 0}>
          {targetOptions.length === 0 && <option value="">ไม่มีแพ็กเกจให้เลือก</option>}
          {targetOptions.map((p) => (
            <option key={p.id} value={p.id}>{p.name} · {formatYearlyPrice(p.yearlyPrice)}</option>
          ))}
        </Select>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">2. ช่วงเวลาที่มีผล</span>
        <div className="flex gap-1 rounded-control border border-line bg-page p-1">
          {EFFECTIVE_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => selectEffectiveMode(m.key)}
              className={`h-10 flex-1 rounded-control text-sm font-semibold transition ${effectiveMode === m.key ? 'bg-brand-yellow text-on-yellow' : 'text-muted-strong hover:bg-surface'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {effectiveMode === 'scheduled' ? (
          <DateField
            label="วันที่เริ่มมีผล"
            value={toPicker(startIso)}
            min={tomorrowIso}
            prefix=""
            onChange={(picked) => {
              if (!picked) return;
              const next = fromPicker(picked);
              setStartIso(next);
              if (endIso <= next) setEndIso(addCalendarDuration(next, 1, 'year'));
            }}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">วันที่เริ่มมีผล</span>
            <div className="flex h-11 items-center rounded-xl border border-line-input bg-page px-4 text-sm text-muted-strong">{fmtDate(todayIso)} (วันนี้)</div>
          </div>
        )}
        <DateField
          label="วันสิ้นสุด (หมดอายุใหม่)"
          value={toPicker(endIso)}
          min={addCalendarDuration(startIso, 1, 'day')}
          prefix=""
          onChange={(picked) => picked && setEndIso(fromPicker(picked))}
        />
      </div>
      {rangeError && <span className="-mt-2.5 text-xs text-danger">{rangeError}</span>}

      {impact && (
        <div className="flex flex-col gap-2 rounded-control bg-page px-3.5 py-3">
          <KeyValueRow label="มีผล">{effectiveMode === 'immediate' ? 'ทันทีหลังยืนยัน' : `ตั้งแต่ ${fmtDate(startIso)}`}</KeyValueRow>
          <KeyValueRow label="หมดอายุใหม่">{rangeError ? '-' : fmtDate(endIso)}</KeyValueRow>
          <KeyValueRow label="ผลต่อราคา/ปี">
            {impact.priceDelta === null ? 'ตามสัญญา' : impact.priceDelta === 0 ? 'ไม่เปลี่ยนแปลง' : `${impact.priceDelta > 0 ? '+' : ''}${formatMoney(impact.priceDelta)} บาท`}
          </KeyValueRow>
          {impact.gainedLabels.length > 0 && (
            <KeyValueRow label="สิทธิ์ที่ได้เพิ่ม"><span className="text-success">{impact.gainedLabels.join(', ')}</span></KeyValueRow>
          )}
          {impact.lostLabels.length > 0 && (
            <KeyValueRow label="สิทธิ์ที่จะเสีย"><span className="text-danger-strong">{impact.lostLabels.join(', ')}</span></KeyValueRow>
          )}
        </div>
      )}

      {actionType === 'downgrade' && (
        <div className="flex gap-2.5 rounded-control border border-yellow-200 bg-yellow-50 px-3.5 py-3">
          <span aria-hidden="true" className="text-base text-amber-text-strong">⚠</span>
          <span className="text-xs leading-relaxed text-amber-text-strong">การดาวน์เกรดจะมีผลเมื่อสิ้นสุดรอบปัจจุบัน และอาจทำให้ลูกค้าสูญเสียสิทธิ์การใช้งานบางอย่าง</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
<span>เหตุผล <span className="text-danger">*</span></span>
        <textarea
          value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)}
          placeholder="เช่น ลูกค้าโทรแจ้งโอนเงินแล้ว อ้างอิงเคส #2481"
          className="min-h-20 w-full resize-y rounded-control border border-line-input bg-surface px-3.5 py-2.5 text-base font-normal text-ink focus:border-navy-900 focus-visible:outline-brand-yellow!"
        />
      </label>
      <span className={`-mt-2.5 text-xs ${reasonError ? 'font-medium text-danger-strong' : 'text-muted'}`}>
        {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
      </span>
    </Modal>
  );
}
