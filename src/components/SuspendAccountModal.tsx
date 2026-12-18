'use client';

import { useState } from 'react';
import { sx } from '@/lib/sx';
import type { Customer } from '@/data/customers';
import { validateReason } from '@/lib/customers';
import { CloseButton, dangerBtn, dialogBox, ghostBtn, overlay, primaryBtnDisabled, labelStyle, textareaBase } from './customers-ui';

export interface SuspendAccountModalProps {
  customer: Customer;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export function SuspendAccountModal({ customer, onConfirm, onClose }: SuspendAccountModalProps) {
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
  const validationError = validateReason(reason);
  const reasonError = reasonTouched ? validationError : null;
  const canConfirm = validationError === null;

  const handleConfirm = () => {
    setReasonTouched(true);
    if (!canConfirm) return;
    onConfirm(reason.trim());
  };

  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="sa-title" style={sx(dialogBox)}>
        <CloseButton onClick={onClose} />
        <span aria-hidden="true" style={sx('width: 48px; height: 48px; border-radius: 12px; background: var(--red-100); color: var(--red-700); display: flex; align-items: center; justify-content: center')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M4.9 4.9l14.2 14.2" /></svg>
        </span>
        <div>
          <h2 id="sa-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>ระงับบัญชี {customer.ownerName}?</h2>
          <p style={sx('margin: 4px 0 0; font-size: 13px; color: var(--neutral-500)')}>{customer.email} · {customer.id}</p>
        </div>

        <div style={sx('display: flex; gap: 10px; border-radius: var(--card-radius); border: 1px solid var(--red-200); background: var(--red-50); padding: 12px 14px')}>
          <span aria-hidden="true" style={{ color: 'var(--red-700)', fontWeight: 700 }}>!</span>
          <div style={sx('display: flex; flex-direction: column; gap: 2px')}>
            <b style={sx('font-size: 13px; color: var(--red-700)')}>ลูกค้าจะเข้าระบบไม่ได้ทันที</b>
            <span style={sx('font-size: 12px; line-height: 1.5; color: var(--red-700)')}>ผู้ใช้ทุกคนภายใต้บัญชีนี้จะถูกตัดสิทธิ์การเข้าใช้งานหลังยืนยัน</span>
          </div>
        </div>

        <label style={sx(labelStyle)}>
          เหตุผลที่ระงับ <span style={{ color: 'var(--red-600)' }}>*</span>
          <textarea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setReasonTouched(true)} placeholder="เช่น ตรวจพบการใช้งานผิดเงื่อนไข อ้างอิงเคส #2481" style={sx(textareaBase)} />
        </label>
        <span style={sx(`margin-top: -10px; font-size: 12px; ${reasonError ? 'color: var(--red-700); font-weight: 500;' : 'color: var(--neutral-400);'}`)}>
          {reasonError ?? 'เหตุผลจะถูกบันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
        </span>

        <div style={sx('display: flex; gap: 10px; border-radius: var(--card-radius); background: var(--neutral-50); padding: 12px 14px')}>
          <span aria-hidden="true" style={{ color: 'var(--neutral-500)' }}>🔔</span>
          <span style={sx('font-size: 12px; line-height: 1.5; color: var(--neutral-700)')}>
            ระบบจะแจ้งการระงับบัญชีและเหตุผลไปยัง <strong style={{ color: 'var(--neutral-800)' }}>{customer.email}</strong>
          </span>
        </div>

        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" disabled={!canConfirm} onClick={handleConfirm} style={{ ...sx(canConfirm ? dangerBtn : primaryBtnDisabled), flex: 1 }}>ยืนยันระงับบัญชี</button>
        </div>
      </div>
    </div>
  );
}
