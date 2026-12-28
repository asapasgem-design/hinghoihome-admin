'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui';
import { DateField } from '@/components/ui/DateField';
import { Modal } from '@/components/ui/Modal';
import '@/app/admin/admin.css';
import type { Customer, PackageTier } from '@/data/customers';
import { addCalendarDuration, currentExpirySummary, fmtDate, validateReason } from '@/lib/customers';

export interface RenewCustomerInput {
  startIso: string;
  endIso: string;
  reason: string;
}

export interface RenewCustomerModalProps {
  customer: Customer;
  packages: PackageTier[];
  todayIso: string;
  onConfirm: (input: RenewCustomerInput) => void;
  onClose: () => void;
}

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

const toPicker = (dateOnly: string) => new Date(`${dateOnly}T12:00`).toISOString();
const fromPicker = (picked: string): string => {
  const d = new Date(picked);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

export function RenewCustomerModal({ customer, packages, todayIso, onConfirm, onClose }: RenewCustomerModalProps) {
  const currentPackage = packages.find((p) => p.id === customer.packageId);
  const currentExpiryIso = customer.renewsAt ?? customer.trialEndsAt;
  const currentExpirySub = currentExpirySummary(customer, todayIso);
  const baseIso = currentExpiryIso && currentExpiryIso > todayIso ? currentExpiryIso : todayIso;

  const [startIso, setStartIso] = useState(baseIso);
  const [endIso, setEndIso] = useState(() => addCalendarDuration(baseIso, 30, 'day'));
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);

  const rangeError = endIso <= startIso ? 'วันสิ้นสุดต้องอยู่หลังวันที่เริ่มต่ออายุ' : null;
  const reasonError = reasonTouched ? validateReason(reason) : null;
  const canConfirm = rangeError === null && validateReason(reason) === null;

  const handleStartChange = (picked: string | null) => {
    if (!picked) return;
    const next = fromPicker(picked);
    setStartIso(next);
    if (endIso <= next) setEndIso(addCalendarDuration(next, 30, 'day'));
  };

  const handleConfirm = () => {
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm({ startIso, endIso, reason: reason.trim() });
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon={<RenewIllustration />}
      iconWidth="md"
      title="ต่ออายุ"
      description={`${customer.ownerName} · ${customer.id}`}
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

      <div className="grid grid-cols-2 gap-3">
        <DateField
          label="วันที่เริ่มต่ออายุ"
          value={toPicker(startIso)}
          min={todayIso}
          prefix=""
          floating
          onChange={handleStartChange}
        />
        <DateField
          label="วันที่สิ้นสุด (หมดอายุใหม่)"
          value={toPicker(endIso)}
          min={addCalendarDuration(startIso, 1, 'day')}
          prefix=""
          floating
          presets={[
            { label: '30 วัน', value: toPicker(addCalendarDuration(startIso, 30, 'day')) },
            { label: '6 เดือน', value: toPicker(addCalendarDuration(startIso, 6, 'month')) },
            { label: '1 ปี', value: toPicker(addCalendarDuration(startIso, 1, 'year')) },
          ]}
          onChange={(picked) => picked && setEndIso(fromPicker(picked))}
        />
      </div>
      {rangeError && <span className="-mt-2.5 text-xs text-danger">{rangeError}</span>}

      <div className="flex flex-col gap-2 rounded-control bg-page px-3.5 py-3">
        <KeyValueRow label="มีผล">{startIso <= todayIso ? 'ทันทีหลังยืนยัน' : `ตั้งแต่ ${fmtDate(startIso)}`}</KeyValueRow>
        <KeyValueRow label="Grace สิ้นสุดใหม่">{rangeError ? '-' : fmtDate(endIso)}</KeyValueRow>
      </div>

      <div className="flex gap-2.5 rounded-control border border-yellow-200 bg-yellow-50 px-3.5 py-3">
        <span aria-hidden="true" className="text-base text-amber-text-strong">⚠</span>
        <span className="text-xs leading-relaxed text-amber-text-strong">การต่ออายุจะเลื่อนการลดเป็นเบสิคอัตโนมัติออกไปตามวันที่สิ้นสุดที่เลือก</span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span>เหตุผล <span className="text-danger">*</span></span>
        <textarea
          value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)}
          placeholder="เช่น ลูกค้าโทรแจ้งว่ากำลังรอโอนเงิน อ้างอิงเคส #2481"
          className="min-h-20 w-full resize-y rounded-control border border-line-input bg-surface px-3.5 py-2.5 text-base font-normal text-ink focus:border-navy-900 focus-visible:outline-brand-yellow!"
        />
      </label>
      <span className={`-mt-2.5 text-xs ${reasonError ? 'font-medium text-danger-strong' : 'text-muted'}`}>
        {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
      </span>
    </Modal>
  );
}
