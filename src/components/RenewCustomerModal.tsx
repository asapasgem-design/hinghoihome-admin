'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button, Select } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import '@/app/admin/admin.css';
import type { Customer, PackageTier } from '@/data/customers';
import { addCalendarDuration, currentExpirySummary, fmtDate, validateReason } from '@/lib/customers';

export type RenewalDurationUnit = 'day' | 'month' | 'year';

export interface RenewCustomerInput {
  durationValue: number;
  durationUnit: RenewalDurationUnit;
  reason: string;
}

export interface RenewCustomerModalProps {
  customer: Customer;
  packages: PackageTier[];
  todayIso: string;
  onConfirm: (input: RenewCustomerInput) => void;
  onClose: () => void;
}

const SHORTCUTS: Array<{ value: number; unit: RenewalDurationUnit; label: string }> = [
  { value: 30, unit: 'day', label: '30 วัน' },
  { value: 6, unit: 'month', label: '6 เดือน' },
  { value: 1, unit: 'year', label: '1 ปี' },
];

function RenewIllustration() {
  return <Image src="/customers/renew-subscription.png" alt="" width={200} height={200} className="size-18" unoptimized />;
}

function KeyValueRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-strong">{label}</span>
      <b className="text-ink">{children}</b>
    </div>
  );
}

export function RenewCustomerModal({ customer, packages, todayIso, onConfirm, onClose }: RenewCustomerModalProps) {
  const currentPackage = packages.find((p) => p.id === customer.packageId);
  const currentExpiryIso = customer.renewsAt ?? customer.trialEndsAt;
  const currentExpirySub = currentExpirySummary(customer, todayIso);
  const baseIso = currentExpiryIso ?? todayIso;

  const [durationValue, setDurationValue] = useState('30');
  const [durationUnit, setDurationUnit] = useState<RenewalDurationUnit>('day');
  const [durationTouched, setDurationTouched] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);

  const duration = Number(durationValue);
  const durationValidationError = !durationValue.trim()
    ? 'กรุณาระบุระยะเวลา'
    : !Number.isInteger(duration) || duration <= 0
      ? 'กรุณาระบุจำนวนเต็มที่มากกว่า 0'
      : null;
  const durationError = durationTouched ? durationValidationError : null;
  const renewalUntilIso = durationValidationError ? baseIso : addCalendarDuration(baseIso, duration, durationUnit);
  const reasonError = reasonTouched ? validateReason(reason) : null;
  const canConfirm = durationValidationError === null && validateReason(reason) === null;

  const selectShortcut = (value: number, unit: RenewalDurationUnit) => {
    setDurationValue(String(value));
    setDurationUnit(unit);
    setDurationTouched(false);
  };

  const handleConfirm = () => {
    setDurationTouched(true);
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm({ durationValue: duration, durationUnit, reason: reason.trim() });
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon={<RenewIllustration />}
      iconWidth="md"
      title="ต่ออายุ"
      description={`${customer.orgName} · ${customer.id}`}
      footer={
        <>
          <Button className="flex-1" onClick={onClose}>ยกเลิก</Button>
          <Button variant="primary" className="flex-1" disabled={!canConfirm} onClick={handleConfirm}>ยืนยันต่ออายุ</Button>
        </>
      }
    >
      <div className="flex flex-col gap-2 rounded-control bg-page px-3.5 py-3">
        <KeyValueRow label="แพ็กเกจปัจจุบัน">{currentPackage?.name ?? '-'}</KeyValueRow>
        <KeyValueRow label="หมดอายุปัจจุบัน">
          {currentExpiryIso ? `${fmtDate(currentExpiryIso)}${currentExpirySub ? ` (${currentExpirySub})` : ''}` : '-'}
        </KeyValueRow>
      </div>

      <div className="flex flex-wrap gap-2">
        {SHORTCUTS.map((s) => {
          const on = duration === s.value && durationUnit === s.unit;
          return (
            <button
              key={`${s.value}-${s.unit}`}
              type="button"
              onClick={() => selectShortcut(s.value, s.unit)}
              className={`h-9 rounded-full px-4 text-[13px] font-semibold transition ${on ? 'bg-brand-yellow text-on-yellow' : 'border border-line-input bg-surface text-ink hover:bg-page'}`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span>ระยะเวลาที่ต่ออายุ <span className="text-danger">*</span></span>
        <div className="grid grid-cols-[minmax(0,1fr)_130px] gap-2">
          <input
            type="number" min={1} step={1} inputMode="numeric" value={durationValue}
            onChange={(e) => setDurationValue(e.target.value)} onBlur={() => setDurationTouched(true)}
            aria-label="จำนวนระยะเวลาที่ต่ออายุ" placeholder="ระบุจำนวน"
            className={`h-11 rounded-control border bg-surface px-3.5 text-[15px] font-normal text-ink focus-visible:outline-brand-yellow! ${durationError ? 'border-danger' : 'border-line-input focus:border-navy-900'}`}
          />
          <Select label="หน่วยระยะเวลาที่ต่ออายุ" className="min-w-0!" value={durationUnit} onChange={(e) => setDurationUnit(e.target.value as RenewalDurationUnit)}>
            <option value="day">วัน</option>
            <option value="month">เดือน</option>
            <option value="year">ปี</option>
          </Select>
        </div>
      </label>
      {durationError && <span className="-mt-2.5 text-xs text-danger">{durationError}</span>}

      <div className="flex flex-col gap-2 rounded-control bg-page px-3.5 py-3">
        <KeyValueRow label="มีผล">ทันทีหลังยืนยัน</KeyValueRow>
        <KeyValueRow label="Grace สิ้นสุดใหม่">{durationValidationError ? '-' : fmtDate(renewalUntilIso)}</KeyValueRow>
      </div>

      <div className="flex gap-2.5 rounded-control border border-yellow-200 bg-yellow-50 px-3.5 py-3">
        <span aria-hidden="true" className="text-[15px] text-amber-text-strong">⚠</span>
        <span className="text-[12.5px] leading-relaxed text-amber-text-strong">การต่ออายุจะเลื่อนการลดเป็นเบสิคอัตโนมัติออกไปตามระยะเวลาที่เลือก</span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span>เหตุผล <span className="text-danger">*</span></span>
        <textarea
          value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)}
          placeholder="เช่น ลูกค้าโทรแจ้งว่ากำลังรอโอนเงิน อ้างอิงเคส #2481"
          className="min-h-20 w-full resize-y rounded-control border border-line-input bg-surface px-3.5 py-2.5 text-[15px] font-normal text-ink focus:border-navy-900 focus-visible:outline-brand-yellow!"
        />
      </label>
      <span className={`-mt-2.5 text-[12.5px] ${reasonError ? 'font-medium text-danger-strong' : 'text-muted'}`}>
        {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
      </span>
    </Modal>
  );
}
