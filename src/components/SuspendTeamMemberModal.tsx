'use client';

import { sx } from '@/lib/sx';
import type { TeamMember } from '@/lib/customers';
import { CloseButton, dangerBtn, dialogBox, ghostBtn, overlay } from './customers-ui';

export interface SuspendTeamMemberModalProps {
  member: TeamMember;
  onConfirm: () => void;
  onClose: () => void;
}

export function SuspendTeamMemberModal({ member, onConfirm, onClose }: SuspendTeamMemberModalProps) {
  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="stm-title" style={sx(dialogBox.replace('width: 460px', 'width: 420px'))}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="stm-title" style={sx('margin: 0; font-size: 20px; font-weight: 600')}>ระงับผู้ใช้งานนี้?</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>{member.name} · {member.role}</p>
        </div>
        <p style={sx('margin: 0; font-size: 14px; line-height: 1.5; color: var(--neutral-700)')}>{member.name} จะไม่สามารถเข้าสู่ระบบได้จนกว่าจะเปิดใช้งานอีกครั้ง</p>
        <div style={sx('display: flex; gap: 10px; margin-top: 4px')}>
          <button type="button" onClick={onClose} style={{ ...sx(ghostBtn), flex: 1 }}>ยกเลิก</button>
          <button type="button" onClick={onConfirm} style={{ ...sx(dangerBtn), flex: 1 }}>ระงับการใช้งาน</button>
        </div>
      </div>
    </div>
  );
}
