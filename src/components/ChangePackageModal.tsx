'use client';

import { useMemo, useState } from 'react';
import { sx } from '@/lib/sx';
import type { ChangePackageActionType, Customer, PackageEntitlement, PackageTier } from '@/data/customers';
import { computeChangePackageImpact, currentExpirySummary, fmtDate, formatMoney, formatYearlyPrice, tierRank, validateReason } from '@/lib/customers';
import { CloseButton, dialogBox, fieldBase, ghostBtn, infoBox, KeyValueRow, overlay, primaryBtn, primaryBtnDisabled, labelStyle, textareaBase } from './customers-ui';

export interface ChangePackageInput {
  actionType: ChangePackageActionType;
  toPackageId: string;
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

const segBtn = (on: boolean) => sx(`font: inherit; font-size: 13px; font-weight: 600; min-height: 40px; flex: 1 1 0; border: 0; border-radius: 8px; cursor: pointer; ${on ? 'background: #FFFFFF; color: var(--neutral-800); box-shadow: 0 1px 2px rgba(0,0,0,0.12);' : 'background: transparent; color: var(--neutral-600);'}`);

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

  const toPackage = targetOptions.find((p) => p.id === toPackageId);
  const impact = toPackage ? computeChangePackageImpact(actionType, fromPackage, toPackage, entitlementLabels) : null;

  const reasonError = reasonTouched ? validateReason(reason) : null;
  const canConfirm = validateReason(reason) === null && Boolean(toPackageId);

  const handleConfirm = () => {
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm({ actionType, toPackageId, reason: reason.trim() });
  };

  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="cp-title" style={sx(dialogBox)}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="cp-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>เปลี่ยนแพ็กเกจ</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>{customer.ownerName} · ปัจจุบัน: {fromPackage.name}</p>
        </div>

        <div style={sx(infoBox)}>
          <KeyValueRow label="แพ็กเกจปัจจุบัน">{fromPackage.name}</KeyValueRow>
          <KeyValueRow label="หมดอายุปัจจุบัน">
            {currentExpiryIso ? `${fmtDate(currentExpiryIso)}${currentExpirySub ? ` (${currentExpirySub})` : ''}` : '-'}
          </KeyValueRow>
        </div>

        <div style={sx('display: flex; flex-direction: column; gap: 8px')}>
          <span style={sx('font-size: 14px; font-weight: 600')}>1. ประเภทการดำเนินการ</span>
          <div style={sx('display: flex; gap: 4px; padding: 4px; border-radius: var(--card-radius); background: var(--neutral-100)')}>
            <button type="button" style={segBtn(actionType === 'upgrade')} onClick={() => selectActionType('upgrade')}>อัปเกรดแพ็กเกจ</button>
            <button type="button" style={segBtn(actionType === 'downgrade')} onClick={() => selectActionType('downgrade')}>ดาวน์เกรดแพ็กเกจ</button>
          </div>
        </div>

        <label style={sx(labelStyle)}>
          แพ็กเกจปลายทาง
          <select value={toPackageId} onChange={(e) => setToPackageId(e.target.value)} disabled={targetOptions.length === 0} style={sx(fieldBase)}>
            {targetOptions.length === 0 && <option value="">ไม่มีแพ็กเกจให้เลือก</option>}
            {targetOptions.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {formatYearlyPrice(p.yearlyPrice)}</option>
            ))}
          </select>
        </label>

        {impact && (
          <div style={sx(infoBox)}>
            <KeyValueRow label="มีผล">{impact.effectiveDateLabel}</KeyValueRow>
            <KeyValueRow label="ผลต่อราคา/ปี">
              {impact.priceDelta === null ? 'ตามสัญญา' : impact.priceDelta === 0 ? 'ไม่เปลี่ยนแปลง' : `${impact.priceDelta > 0 ? '+' : ''}${formatMoney(impact.priceDelta)} บาท`}
            </KeyValueRow>
            {impact.gainedLabels.length > 0 && (
              <KeyValueRow label="สิทธิ์ที่ได้เพิ่ม"><span style={{ color: 'var(--green-700)' }}>{impact.gainedLabels.join(', ')}</span></KeyValueRow>
            )}
            {impact.lostLabels.length > 0 && (
              <KeyValueRow label="สิทธิ์ที่จะเสีย"><span style={{ color: 'var(--red-700)' }}>{impact.lostLabels.join(', ')}</span></KeyValueRow>
            )}
          </div>
        )}

        {actionType === 'downgrade' && (
          <div style={sx('display: flex; gap: 10px; border-radius: var(--card-radius); border: 1px solid var(--yellow-200); background: var(--yellow-50); padding: 12px 16px')}>
            <span aria-hidden="true" style={{ color: 'var(--yellow-700)' }}>⚠</span>
            <span style={sx('font-size: 12px; line-height: 1.5; color: var(--yellow-800)')}>การดาวน์เกรดจะมีผลเมื่อสิ้นสุดรอบปัจจุบัน และอาจทำให้ลูกค้าสูญเสียสิทธิ์การใช้งานบางอย่าง</span>
          </div>
        )}

        <label style={sx(labelStyle)}>
          เหตุผล <span style={{ color: 'var(--red-600)' }}>*</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)} placeholder="เช่น ลูกค้าโทรแจ้งโอนเงินแล้ว อ้างอิงเคส #2481" style={sx(textareaBase)} />
        </label>
        <span style={sx(`margin-top: -10px; font-size: 12px; ${reasonError ? 'color: var(--red-700); font-weight: 500;' : 'color: var(--neutral-400);'}`)}>
          {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
        </span>

        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" disabled={!canConfirm} onClick={handleConfirm} style={{ ...sx(canConfirm ? primaryBtn : primaryBtnDisabled), flex: 1 }}>ยืนยัน</button>
        </div>
      </div>
    </div>
  );
}
