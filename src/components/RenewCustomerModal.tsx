'use client';

import { useState } from 'react';
import { sx } from '@/lib/sx';
import type { Customer, PackageTier } from '@/data/customers';
import { addCalendarDuration, currentExpirySummary, fmtDate, validateReason } from '@/lib/customers';
import { CloseButton, dialogBox, fieldBase, ghostBtn, infoBox, KeyValueRow, overlay, primaryBtn, primaryBtnDisabled, labelStyle, textareaBase } from './customers-ui';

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

const chipStyle = (on: boolean) => sx(`font: inherit; font-size: 13px; font-weight: 600; min-height: 36px; padding: 0 14px; border-radius: 999px; cursor: pointer; ${on ? 'background: var(--hhh-navy); color: #FFFFFF; border: 1px solid var(--hhh-navy);' : 'background: #FFFFFF; color: var(--neutral-700); border: 1px solid var(--neutral-300);'}`);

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
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="rn-title" style={sx(dialogBox)}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="rn-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>ต่ออายุ</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>{customer.ownerName} · {customer.id}</p>
        </div>

        <div style={sx(infoBox)}>
          <KeyValueRow label="แพ็กเกจปัจจุบัน">{currentPackage?.name ?? '-'}</KeyValueRow>
          <KeyValueRow label="หมดอายุปัจจุบัน">
            {currentExpiryIso ? `${fmtDate(currentExpiryIso)}${currentExpirySub ? ` (${currentExpirySub})` : ''}` : '-'}
          </KeyValueRow>
        </div>

        <div style={sx('display: flex; flex-wrap: wrap; gap: 8px')}>
          {SHORTCUTS.map((s) => (
            <button key={`${s.value}-${s.unit}`} type="button" style={chipStyle(duration === s.value && durationUnit === s.unit)} onClick={() => selectShortcut(s.value, s.unit)}>
              {s.label}
            </button>
          ))}
        </div>

        <div>
          <span style={sx('display: block; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: var(--neutral-700)')}>ระยะเวลาที่ต่ออายุ <span style={{ color: 'var(--red-600)' }}>*</span></span>
          <div style={sx('display: grid; grid-template-columns: minmax(0,1fr) 130px; gap: 8px')}>
            <input
              type="number" min={1} step={1} inputMode="numeric" value={durationValue}
              onChange={(e) => setDurationValue(e.target.value)} onBlur={() => setDurationTouched(true)}
              aria-label="จำนวนระยะเวลาที่ต่ออายุ" placeholder="ระบุจำนวน"
              style={{ ...sx(fieldBase), borderColor: durationError ? 'var(--red-500)' : 'var(--neutral-300)', background: durationError ? 'var(--red-50)' : '#FFFFFF' }}
            />
            <select value={durationUnit} onChange={(e) => setDurationUnit(e.target.value as RenewalDurationUnit)} aria-label="หน่วยระยะเวลาที่ต่ออายุ" style={sx(fieldBase)}>
              <option value="day">วัน</option>
              <option value="month">เดือน</option>
              <option value="year">ปี</option>
            </select>
          </div>
        </div>
        {durationError && <span style={sx('margin-top: -12px; font-size: 12px; color: var(--red-600)')}>{durationError}</span>}

        <div style={sx(infoBox)}>
          <KeyValueRow label="มีผล">ทันทีหลังยืนยัน</KeyValueRow>
          <KeyValueRow label="วันหมดอายุใหม่">{durationValidationError ? '-' : fmtDate(renewalUntilIso)}</KeyValueRow>
        </div>

        <div style={sx('display: flex; gap: 10px; border-radius: var(--card-radius); border: 1px solid var(--yellow-200); background: var(--yellow-50); padding: 12px 16px')}>
          <span aria-hidden="true" style={{ color: 'var(--yellow-700)' }}>⚠</span>
          <span style={sx('font-size: 12px; line-height: 1.5; color: var(--yellow-800)')}>การต่ออายุจะเลื่อนการลดเป็นเบสิคอัตโนมัติออกไปตามระยะเวลาที่เลือก</span>
        </div>

        <label style={sx(labelStyle)}>
          เหตุผล <span style={{ color: 'var(--red-600)' }}>*</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)} placeholder="เช่น ลูกค้าโทรแจ้งว่ากำลังรอโอนเงิน อ้างอิงเคส #2481" style={sx(textareaBase)} />
        </label>
        <span style={sx(`margin-top: -10px; font-size: 12px; ${reasonError ? 'color: var(--red-700); font-weight: 500;' : 'color: var(--neutral-400);'}`)}>
          {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
        </span>

        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" disabled={!canConfirm} onClick={handleConfirm} style={{ ...sx(canConfirm ? primaryBtn : primaryBtnDisabled), flex: 1 }}>ยืนยันต่ออายุ</button>
        </div>
      </div>
    </div>
  );
}
