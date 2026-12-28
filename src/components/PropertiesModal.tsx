'use client';

import { sx } from '@/lib/sx';
import type { PropertyInfo } from '@/lib/customers';
import { CloseButton, dialogBox, overlay } from './customers-ui';

export interface PropertiesModalProps {
  properties: PropertyInfo[];
  onClose: () => void;
}

export function PropertiesModal({ properties, onClose }: PropertiesModalProps) {
  return (
    <div style={sx(overlay)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="pm-title" style={sx(dialogBox.replace('width: 460px', 'width: 480px'))}>
        <CloseButton onClick={onClose} />
        <div>
          <h2 id="pm-title" style={sx('margin: 0; font-size: 20px; font-weight: 600')}>หอพักของลูกค้า</h2>
          <p style={sx('margin: 4px 0 0; font-size: 14px; color: var(--neutral-500)')}>ทั้งหมด {properties.length} แห่ง</p>
        </div>
        <div style={sx('display: flex; flex-direction: column; gap: 10px')}>
          {properties.map((p, i) => (
            <div key={i} style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 14px')}>
              <div style={sx('font-size: 14px; font-weight: 700; color: var(--neutral-800)')}>{p.name}</div>
              <div style={sx('margin-top: 6px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--neutral-600)')}>
                <span>ที่อยู่: {p.address}</span>
                <span>จำนวนอาคาร: {p.buildingCount} อาคาร</span>
                <span>ผู้ดูแล: {p.managerName}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
