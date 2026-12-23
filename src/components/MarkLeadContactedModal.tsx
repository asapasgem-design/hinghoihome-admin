'use client';

import { useState } from 'react';
import { sx } from '@/lib/sx';
import type { EnterpriseLead } from '@/data/customers';
import { CloseButton, dialogBox, ghostBtn, overlay, primaryBtn, primaryBtnDisabled, textareaBase } from './customers-ui';

export interface MarkLeadContactedModalProps {
  lead: EnterpriseLead;
  onConfirm: (note: string) => void;
  onClose: () => void;
}

export function MarkLeadContactedModal({ lead, onConfirm, onClose }: MarkLeadContactedModalProps) {
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);
  const error = touched && !note.trim() ? 'กรุณาระบุบันทึกการติดต่อ' : null;
  const canConfirm = Boolean(note.trim());

  const handleConfirm = () => {
    setTouched(true);
    if (canConfirm) onConfirm(note.trim());
  };

  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="ml-title" style={sx(dialogBox.replace('width: 460px', 'width: 440px'))}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="ml-title" style={sx('margin: 0; font-size: 20px; font-weight: 600; line-height: 1.5; color: var(--neutral-900)')}>บันทึกว่าติดต่อแล้ว</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>{lead.name} · {lead.phone}</p>
        </div>

        <label style={sx('display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 500; color: var(--neutral-700)')}>
          บันทึกการติดต่อ <span style={{ color: 'var(--red-600)' }}>*</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => setTouched(true)} placeholder="เช่น ใช้หิ่งห้อยพรีเมี่ยมแทน หรือ ยังไม่พร้อม ขอติดต่อกลับภายหลัง" style={sx(textareaBase)} />
        </label>
        <span style={sx(`margin-top: -10px; font-size: 12px; ${error ? 'color: var(--red-700); font-weight: 500;' : 'color: var(--neutral-400);'}`)}>
          {error ?? 'แสดงในคอลัมน์ "ผู้ติดต่อ / บันทึก"'}
        </span>

        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" disabled={!canConfirm} onClick={handleConfirm} style={{ ...sx(canConfirm ? primaryBtn : primaryBtnDisabled), flex: 1 }}>ยืนยัน</button>
        </div>
      </div>
    </div>
  );
}
