'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { sx } from '@/lib/sx';

// ---------- สไตล์ที่ใช้ร่วมกันในหน้า/modal ของบัญชีลูกค้า (รูปแบบเดียวกับ Topbar.tsx) ----------
export const overlay = 'position: fixed; inset: 0; z-index: 100; background: rgba(17, 24, 39, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px; overflow-y: auto';
export const dialogBox = 'width: 460px; max-width: 100%; box-sizing: border-box; background: #FFFFFF; color: #1F2937; border-radius: 16px; padding: 24px; box-shadow: 0 20px 48px rgba(0, 0, 0, 0.3); display: flex; flex-direction: column; gap: 16px; position: relative; max-height: calc(100vh - 32px); overflow-y: auto';
export const ghostBtn = 'font: inherit; font-size: 14px; font-weight: 500; min-height: 44px; padding: 0 18px; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; color: #1F2937; cursor: pointer';
export const primaryBtn = 'font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: #1E2235; color: #FFFFFF; cursor: pointer';
export const primaryBtnDisabled = 'font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: #E5E7EB; color: #9CA3AF; cursor: not-allowed';
export const dangerBtn = 'font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: #DC2626; color: #FFFFFF; cursor: pointer';
export const labelStyle = 'display: flex; flex-direction: column; gap: 6px; min-width: 0; font-size: 13px; font-weight: 500; color: #374151';
export const fieldBase = "font: inherit; font-weight: 400; box-sizing: border-box; width: 100%; border-radius: 8px; border: 1px solid #D1D5DB; background: #FFFFFF; padding: 0 12px; height: 44px;";
export const textareaBase = "font: inherit; font-weight: 400; box-sizing: border-box; width: 100%; border-radius: 8px; border: 1px solid #D1D5DB; background: #FFFFFF; padding: 10px 12px; min-height: 96px; resize: vertical;";
export const infoBox = 'display: flex; flex-direction: column; gap: 6px; border-radius: 10px; background: #F9FAFB; border: 1px solid #E5E7EB; padding: 12px 14px; font-size: 13px';
export const kvRow = 'display: flex; align-items: baseline; justify-content: space-between; gap: 12px';
export const closeBtnStyle = 'position: absolute; top: 10px; right: 10px; width: 40px; height: 40px; border: 0; border-radius: 10px; background: transparent; color: #6B7280; cursor: pointer; display: flex; align-items: center; justify-content: center';

export function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="ปิด" onClick={onClick} style={sx(closeBtnStyle)}>
      <CloseIcon />
    </button>
  );
}

export function KeyValueRow({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div style={sx(kvRow)}>
      <span style={{ color: '#4B5563' }}>{label}</span>
      <span style={{ fontWeight: strong === false ? 400 : 600, textAlign: 'right' }}>{children}</span>
    </div>
  );
}

// ---------- Badge ----------
export type BadgeTone = 'yellow' | 'green' | 'red' | 'blue' | 'purple' | 'gray' | 'navy';

const TONE_STYLE: Record<BadgeTone, string> = {
  yellow: 'background: #FEF3C7; color: #92400E;',
  green: 'background: #DCFCE7; color: #166534;',
  red: 'background: #FEE2E2; color: #B91C1C;',
  blue: 'background: #DBEAFE; color: #1E40AF;',
  purple: 'background: #EDE9FE; color: #5B21B6;',
  gray: 'background: #F3F4F6; color: #374151;',
  navy: 'background: #1E2235; color: #F6C945;',
};

export function Badge({ tone = 'gray', children, title }: { tone?: BadgeTone; children: ReactNode; title?: string }) {
  return (
    <span title={title} style={sx(`display: inline-flex; align-items: center; white-space: nowrap; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 700; ${TONE_STYLE[tone]}`)}>
      {children}
    </span>
  );
}

// ---------- Badge เฉพาะทาง ----------
import type { CustomerStatus } from '@/data/customers';
import { CUSTOMER_STATUS_LABELS } from '@/lib/customers';

const STATUS_TONE: Record<CustomerStatus, BadgeTone> = {
  trial: 'blue',
  active: 'green',
  grace: 'yellow',
  expired: 'red',
  pastDue: 'red',
  suspended: 'red',
};

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{CUSTOMER_STATUS_LABELS[status]}</Badge>;
}

const PACKAGE_TONE: Record<string, BadgeTone> = {
  basic: 'gray',
  pro: 'yellow',
  premium: 'navy',
  enterprise: 'purple',
};

export function PackageBadge({ packageId, name, custom }: { packageId: string; name: string; custom?: boolean }) {
  return <Badge tone={custom ? 'blue' : (PACKAGE_TONE[packageId] ?? 'gray')}>{custom ? 'แพ็กเกจเฉพาะลูกค้า' : name}</Badge>;
}

// ---------- Toggle (สวิตช์เปิด/ปิด) ----------
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      style={sx(`position: relative; width: 40px; height: 24px; flex: none; border: 0; border-radius: 999px; cursor: pointer; transition: background-color .15s ease; background: ${checked ? '#1E2235' : '#D1D5DB'}`)}
    >
      <span
        aria-hidden="true"
        style={{
          position: 'absolute', top: 3, left: checked ? 19 : 3, width: 18, height: 18, borderRadius: '50%',
          background: '#FFFFFF', transition: 'left .15s ease', boxShadow: '0 1px 2px rgba(0,0,0,0.25)',
        }}
      />
    </button>
  );
}

// ---------- ไอคอนเล็ก (เส้น, สไตล์เดียวกับไอคอนอื่นในโปรเจกต์) ----------
export function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function RefreshIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 2v6h-6" /><path d="M3 12a9 9 0 0 1 15-6.7L21 8" /><path d="M3 22v-6h6" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

const iconBtnStyle = (disabled?: boolean) => sx(`width: 34px; height: 34px; flex: none; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; color: #374151; text-decoration: none; cursor: ${disabled ? 'not-allowed' : 'pointer'}; opacity: ${disabled ? '0.5' : '1'}; display: inline-flex; align-items: center; justify-content: center`);

export function IconActionButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} style={iconBtnStyle(disabled)}>
      {children}
    </button>
  );
}

export function IconActionLink({ label, href, children }: { label: string; href: string; children: ReactNode }) {
  return (
    <a aria-label={label} title={label} href={href} style={iconBtnStyle(false)}>
      {children}
    </a>
  );
}

// ---------- Toast ----------
export interface ToastAction {
  label: string;
  href: string;
}

export function Toast({ message, action, onClose }: { message: string; action?: ToastAction; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);

  return (
    <div
      role="status"
      style={sx('position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 200; display: flex; align-items: center; gap: 14px; max-width: calc(100vw - 32px); background: #1E2235; color: #FFFFFF; border-radius: 12px; padding: 14px 16px; box-shadow: 0 12px 32px rgba(17, 24, 39, 0.35); font-size: 13.5px')}
    >
      <span style={{ minWidth: 0 }}>{message}</span>
      {action && (
        <a href={action.href} style={sx('font-weight: 700; color: #F6C945; text-decoration: none; white-space: nowrap')}>
          {action.label}
        </a>
      )}
      <button type="button" aria-label="ปิดการแจ้งเตือน" onClick={onClose} style={sx('border: 0; background: transparent; color: #C7CCD8; cursor: pointer; flex: none; display: flex; align-items: center; justify-content: center; width: 24px; height: 24px')}>
        <CloseIcon />
      </button>
    </div>
  );
}
