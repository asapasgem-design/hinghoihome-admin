'use client';

import { useState } from 'react';
import { sx } from '@/lib/sx';
import type { Customer, PackageEntitlement, PackageTier } from '@/data/customers';
import { validateReason } from '@/lib/customers';
import { CloseButton, dialogBox, ghostBtn, overlay, primaryBtn, primaryBtnDisabled, Toggle, labelStyle, textareaBase } from './customers-ui';

export interface EditEntitlementsModalProps {
  customer: Customer;
  pkg: PackageTier;
  entitlements: PackageEntitlement[];
  onConfirm: (keys: string[], reason: string) => void;
  onClose: () => void;
}

/** การแก้ไขฟีเจอร์เฉพาะบัญชีนี้ — สวิตช์ใดถูกปิด/เปิดต่างจากแพ็กเกจ ทำให้บัญชีนี้กลายเป็น
 *  "แพ็กเกจเฉพาะลูกค้า" ในตารางบัญชีลูกค้า */
export function EditEntitlementsModal({ customer, pkg, entitlements, onConfirm, onClose }: EditEntitlementsModalProps) {
  const [keys, setKeys] = useState<Set<string>>(new Set(customer.customEntitlementKeys ?? pkg.entitlementKeys));
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);

  const isDefault = keys.size === pkg.entitlementKeys.length && pkg.entitlementKeys.every((key) => keys.has(key));
  const reasonError = reasonTouched ? validateReason(reason) : null;
  const canConfirm = validateReason(reason) === null;

  const toggleKey = (key: string) => {
    setKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const resetToDefault = () => setKeys(new Set(pkg.entitlementKeys));

  const handleConfirm = () => {
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm(Array.from(keys), reason.trim());
  };

  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="ee-title" style={sx(dialogBox.replace('width: 460px', 'width: 520px'))}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="ee-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>แก้ไขฟีเจอร์เฉพาะลูกค้า</h2>
          <p style={sx('margin: 4px 0 0; font-size: 13px; color: var(--neutral-500)')}>
            {customer.ownerName} · แพ็กเกจ {pkg.name} — สวิตช์ = เปิด/ปิดเฉพาะบัญชีนี้ ไม่กระทบลูกค้ารายอื่นที่ใช้แพ็กเกจเดียวกัน
          </p>
        </div>

        <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); overflow: hidden')}>
          {entitlements.map((entitlement, index) => (
            <div
              key={entitlement.key}
              style={sx(`display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-top: ${index === 0 ? '0' : '1px solid var(--neutral-100)'}; background: ${index % 2 === 1 ? 'var(--neutral-50)' : '#FFFFFF'}`)}
            >
              <span style={sx('font-size: 13px; font-weight: 500; color: var(--neutral-800)')}>{entitlement.label}</span>
              <Toggle
                checked={keys.has(entitlement.key)}
                onChange={() => toggleKey(entitlement.key)}
                label={`${keys.has(entitlement.key) ? 'ปิด' : 'เปิด'}ฟีเจอร์ ${entitlement.label} สำหรับ ${customer.ownerName}`}
              />
            </div>
          ))}
        </div>

        {!isDefault && (
          <button type="button" onClick={resetToDefault} style={sx('width: fit-content; font: inherit; font-size: 12px; font-weight: 600; color: var(--neutral-600); background: transparent; border: 0; cursor: pointer; padding: 0')}>
            ↺ รีเซ็ตกลับเป็นค่าเริ่มต้นของแพ็กเกจ {pkg.name}
          </button>
        )}

        <label style={sx(labelStyle)}>
          เหตุผล <span style={{ color: 'var(--red-600)' }}>*</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)} placeholder="เช่น ลูกค้าขอใช้ Analytics เพิ่มเป็นกรณีพิเศษ อ้างอิงเคส #2481" style={sx(textareaBase)} />
        </label>
        <span style={sx(`margin-top: -10px; font-size: 12px; ${reasonError ? 'color: var(--red-700); font-weight: 500;' : 'color: var(--neutral-400);'}`)}>
          {reasonError ?? 'บันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
        </span>

        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" disabled={!canConfirm} onClick={handleConfirm} style={{ ...sx(canConfirm ? primaryBtn : primaryBtnDisabled), flex: 1 }}>บันทึก</button>
        </div>
      </div>
    </div>
  );
}
