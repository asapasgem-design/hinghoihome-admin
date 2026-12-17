'use client';

import { useState } from 'react';
import { Button, Select } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { downloadXlsx } from '@/app/admin/revenue/xlsx';
import type { Sheet } from '@/app/admin/revenue/xlsx';
import type { Customer, EnterpriseLead, PackageTier } from '@/data/customers';
import { fmtDate } from '@/lib/customers';

type ExportPart = 'all' | 'filtered' | 'leads';

const EXPORT_PARTS: Record<ExportPart, string> = {
  all: 'บัญชีลูกค้าทั้งหมด',
  filtered: 'เฉพาะที่กรองอยู่ตอนนี้',
  leads: 'คำขอติดต่อ Enterprise',
};

function customersSheet(rows: Customer[], packages: PackageTier[]): Sheet {
  return {
    name: 'บัญชีลูกค้า',
    rows: [
      ['Account ID', 'ชื่อหอพัก', 'เจ้าของ', 'อีเมล', 'เบอร์โทร', 'แพ็กเกจ', 'สถานะ', 'เริ่มใช้', 'หมดอายุ/ต่ออายุ', 'ผู้ใช้'],
      ...rows.map((c) => {
        const pkg = packages.find((p) => p.id === c.packageId);
        return [
          c.id, c.orgName, c.ownerName, c.email, c.phone,
          pkg?.name ?? c.packageId, c.status,
          fmtDate(c.joinedAt),
          c.renewsAt ? fmtDate(c.renewsAt) : c.trialEndsAt ? fmtDate(c.trialEndsAt) : '-',
          c.userCount,
        ];
      }),
    ],
  };
}

function leadsSheet(leads: EnterpriseLead[]): Sheet {
  return {
    name: 'Enterprise Leads',
    rows: [
      ['วันที่ลงทะเบียน', 'ชื่อ', 'เบอร์โทร', 'สถานะ', 'ผู้ติดต่อ/บันทึก'],
      ...leads.map((l) => [
        l.registeredAt, l.name, l.phone,
        l.status === 'new' ? 'ใหม่' : 'ติดต่อแล้ว',
        l.status === 'contacted' ? `${l.contactedBy ?? ''} · ${l.contactedAt ? fmtDate(l.contactedAt) : ''} · ${l.note ?? ''}` : '-',
      ]),
    ],
  };
}

/** โหมดดาวน์โหลดของหน้าบัญชีลูกค้า — รูปแบบเดียวกับ DownloadModal ของหน้ารายได้ */
export function CustomersExportModal({
  customers, filteredCustomers, leads, packages, onClose,
}: {
  customers: Customer[];
  filteredCustomers: Customer[];
  leads: EnterpriseLead[];
  packages: PackageTier[];
  onClose: () => void;
}) {
  const [part, setPart] = useState<ExportPart>('all');
  const filename = `hhh-customers-${part}.xlsx`;

  const handleDownload = () => {
    const sheet = part === 'leads' ? leadsSheet(leads) : customersSheet(part === 'filtered' ? filteredCustomers : customers, packages);
    downloadXlsx(filename, [sheet]);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="ตั้งค่าการดาวน์โหลด"
      description="ไฟล์ที่ดาวน์โหลดจะเป็น Excel (.xlsx)"
      footer={
        <>
          <Button className="flex-1" onClick={onClose}>ยกเลิก</Button>
          <Button variant="primary" className="flex-1" data-autofocus onClick={handleDownload}>ดาวน์โหลด</Button>
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        ข้อมูลที่ดาวน์โหลด
        <Select label="ข้อมูลที่ดาวน์โหลด" value={part} onChange={(e) => setPart(e.target.value as ExportPart)} className="min-w-0">
          {(Object.keys(EXPORT_PARTS) as ExportPart[]).map((k) => (
            <option key={k} value={k}>{EXPORT_PARTS[k]}</option>
          ))}
        </Select>
      </label>
    </Modal>
  );
}
