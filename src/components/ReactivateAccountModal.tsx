'use client';

import { sx } from '@/lib/sx';
import type { Customer } from '@/data/customers';
import { CloseButton, dialogBox, ghostBtn, overlay, primaryBtn } from './customers-ui';

export interface ReactivateAccountModalProps {
  customer: Customer;
  onConfirm: () => void;
  onClose: () => void;
}

export function ReactivateAccountModal({ customer, onConfirm, onClose }: ReactivateAccountModalProps) {
  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="ra-title" style={sx(dialogBox.replace('width: 460px', 'width: 420px'))}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="ra-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>เปิดใช้งานบัญชี {customer.ownerName}?</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>{customer.email} · {customer.id}</p>
        </div>
        <p style={sx('margin: 0; font-size: 14px; line-height: 1.5; color: var(--neutral-700)')}>ผู้ใช้ทุกคนภายใต้บัญชีนี้จะกลับมาเข้าสู่ระบบได้ตามปกติทันที</p>
        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" onClick={onConfirm} style={{ ...sx(primaryBtn), flex: 1 }}>เปิดใช้งานบัญชี</button>
        </div>
      </div>
    </div>
  );
}
