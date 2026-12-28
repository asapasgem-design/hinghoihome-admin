'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import '@/app/admin/admin.css';
import type { Customer } from '@/data/customers';
import { validateReason } from '@/lib/customers';

export interface SuspendAccountModalProps {
  customer: Customer;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

function SuspendIllustration() {
  return <Image src="/customers/suspend-account.png" alt="" width={200} height={200} className="size-18" unoptimized />;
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
    <Modal
      open
      onClose={onClose}
      icon={<SuspendIllustration />}
      iconWidth="md"
      title={`ระงับบัญชี ${customer.ownerName}?`}
      description={`${customer.email} · ${customer.id}`}
      footer={
        <>
          <Button className="flex-1" onClick={onClose}>ยกเลิก</Button>
          <Button variant="danger" className="flex-1" disabled={!canConfirm} onClick={handleConfirm}>ยืนยันระงับบัญชี</Button>
        </>
      }
    >
      <div className="flex gap-2.5 rounded-control border border-danger-soft bg-danger-tint px-3.5 py-3">
        <span aria-hidden="true" className="text-base font-bold text-danger-strong">!</span>
        <div className="flex flex-col gap-0.5">
          <b className="text-sm text-danger-strong">ลูกค้าจะเข้าระบบไม่ได้ทันที</b>
          <span className="text-xs leading-relaxed text-danger-strong">ผู้ใช้ทุกคนภายใต้บัญชีนี้จะถูกตัดสิทธิ์การเข้าใช้งานหลังยืนยัน และจะออกบิลค่าไฟฟ้าไม่ได้จนกว่าจะเปิดใช้งานอีกครั้ง (มิเตอร์ไฟฟ้าจะไม่ถูกตัด)</span>
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        <span>เหตุผลที่ระงับ <span className="text-danger">*</span></span>
        <textarea
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setReasonTouched(true)}
          placeholder="เช่น ตรวจพบการใช้งานผิดเงื่อนไข อ้างอิงเคส #2481"
          className="min-h-24 w-full resize-y rounded-control border border-line-input bg-surface px-3.5 py-2.5 text-base font-normal text-ink focus:border-navy-900 focus-visible:outline-brand-yellow!"
        />
      </label>
      <span className={`-mt-2.5 text-xs ${reasonError ? 'font-medium text-danger-strong' : 'text-muted'}`}>
        {reasonError ?? 'เหตุผลจะถูกบันทึกใน Audit log พร้อมชื่อผู้ดำเนินการ'}
      </span>

      <div className="flex gap-2.5 rounded-control bg-page px-3.5 py-3">
        <Icon name="bell" size={16} className="shrink-0 text-muted-strong" />
        <span className="text-xs leading-relaxed text-ink">
          ระบบจะแจ้งการระงับบัญชีและเหตุผลไปยัง <strong className="text-ink">{customer.email}</strong>
        </span>
      </div>
    </Modal>
  );
}
