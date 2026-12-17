'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/AdminLayout';
import { Button, Select } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import '@/app/admin/admin.css';
import { sx } from '@/lib/sx';
import { CustomersExportModal } from './ExportModal';
import {
  CUSTOMERS, ENTERPRISE_LEADS, ENTITLEMENTS, PACKAGES, TODAY_ISO,
} from '@/data/customers';
import type { Customer, EnterpriseLead, PackageTier } from '@/data/customers';
import {
  countCustomers, countLeads, daysLeft, filterCustomers, filterLeads, fmtDate, fmtDateTime,
} from '@/lib/customers';
import type { CustomerStatusFilter, EnterpriseLeadFilter } from '@/lib/customers';
import {
  CustomerStatusBadge, fieldBase, IconActionButton, IconActionLink, EyeIcon, PackageBadge, RefreshIcon, Toast,
} from '@/components/customers-ui';
import type { ToastAction } from '@/components/customers-ui';
import { ChangePackageModal } from '@/components/ChangePackageModal';
import type { ChangePackageInput } from '@/components/ChangePackageModal';
import { MarkLeadContactedModal } from '@/components/MarkLeadContactedModal';

const PAGE_SIZE = 10;
type PageTab = 'accounts' | 'leads';

function KpiCard({ label, value, tone, icon, selected, onClick }: { label: string; value: number; tone: string; icon: IconName; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={sx(`text-align: left; font: inherit; cursor: pointer; background: #FFFFFF; border-radius: 12px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; border: 1px solid ${selected ? '#1E2235' : '#E5E7EB'}; box-shadow: ${selected ? '0 0 0 2px rgba(30,34,53,0.12)' : 'none'}`)}
    >
      <span style={sx(`width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; ${tone}`)}><Icon name={icon} size={18} strokeWidth={2} /></span>
      <strong style={sx('font-size: 26px; font-weight: 700; line-height: 1.1')}>{value}</strong>
      <span style={sx('font-size: 13px; color: #4B5563')}>{label}</span>
    </button>
  );
}

function ExpiryCell({ customer, pkg, left }: { customer: Customer; pkg?: PackageTier; left: number | null }) {
  if (pkg?.yearlyPrice === 0) return <span style={sx('font-size: 13px; color: #9CA3AF')}>ฟรี</span>;
  if (pkg?.yearlyPrice === null) {
    return (
      <span style={sx('display: flex; flex-direction: column')}>
        <span style={sx('font-size: 13px; color: #374151')}>ตามสัญญา</span>
        {customer.renewsAt && <span style={sx('font-size: 11.5px; color: #9CA3AF')}>{fmtDate(customer.renewsAt)}</span>}
      </span>
    );
  }
  const dateIso = customer.renewsAt ?? customer.trialEndsAt;
  if (!dateIso) return <span style={sx('font-size: 13px; color: #9CA3AF')}>-</span>;
  const sub = customer.status === 'grace'
    ? `(Grace เหลือ ${customer.graceDaysLeft ?? 0} วัน)`
    : left !== null && left < 0 ? `(เลยมา ${Math.abs(left)} วัน)`
      : left !== null ? `(อีก ${left} วัน)` : undefined;
  const urgent = customer.status === 'expired' || (left !== null && left <= 30);
  return (
    <span style={sx('display: flex; flex-direction: column')}>
      <span style={sx('font-size: 13px; color: #374151')}>{fmtDate(dateIso)}</span>
      {sub && <span style={sx(`font-size: 11.5px; ${urgent ? 'color: #B91C1C; font-weight: 600;' : 'color: #9CA3AF;'}`)}>{sub}</span>}
    </span>
  );
}

export default function CustomersPage() {
  const [tab, setTab] = useState<PageTab>('accounts');
  const [customers, setCustomers] = useState<Customer[]>(CUSTOMERS);
  const [leads, setLeads] = useState<EnterpriseLead[]>(ENTERPRISE_LEADS);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<CustomerStatusFilter>('all');
  const [packageId, setPackageId] = useState('all');
  const [page, setPage] = useState(1);

  const [leadQuery, setLeadQuery] = useState('');
  const [leadStatus, setLeadStatus] = useState<EnterpriseLeadFilter>('all');

  const [changePackageTarget, setChangePackageTarget] = useState<Customer | null>(null);
  const [markLeadTarget, setMarkLeadTarget] = useState<EnterpriseLead | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: ToastAction } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const counts = useMemo(() => countCustomers(customers, TODAY_ISO), [customers]);
  const filtered = useMemo(() => filterCustomers(customers, PACKAGES, TODAY_ISO, { query, status, packageId }), [customers, query, status, packageId]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const leadCounts = useMemo(() => countLeads(leads), [leads]);
  const filteredLeads = useMemo(() => filterLeads(leads, leadStatus, leadQuery), [leads, leadStatus, leadQuery]);
  const newLeadCount = leads.filter((l) => l.status === 'new').length;

  const selectStatus = (next: CustomerStatusFilter) => {
    setStatus((prev) => (prev === next ? 'all' : next));
    setPage(1);
  };

  const confirmChangePackage = (input: ChangePackageInput) => {
    if (!changePackageTarget) return;
    setCustomers((prev) => prev.map((c) => (c.id === changePackageTarget.id ? { ...c, packageId: input.toPackageId } : c)));
    setToast({ message: `เปลี่ยนแพ็กเกจของ ${changePackageTarget.orgName} เรียบร้อย` });
    setChangePackageTarget(null);
  };

  const confirmMarkLeadContacted = (note: string) => {
    if (!markLeadTarget) return;
    setLeads((prev) => prev.map((l) => (l.id === markLeadTarget.id ? { ...l, status: 'contacted', contactedBy: 'แอดมินมิ้น', contactedAt: TODAY_ISO, note } : l)));
    setToast({ message: `บันทึกว่าติดต่อ ${markLeadTarget.name} แล้ว` });
    setMarkLeadTarget(null);
  };

  return (
    <AdminLayout active="customers" pad={[32, 36]} gap={20}>
      <div style={sx('display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap')}>
        <h1 style={sx('margin: 0; font-size: 24px; font-weight: 600')}>บัญชีลูกค้า</h1>
        <Button variant="primary" onClick={() => setExportOpen(true)}>
          <Icon name="download" size={16} />
          Export รายงาน
        </Button>
      </div>

      <div role="tablist" aria-label="มุมมองบัญชีลูกค้า" style={sx('display: flex; gap: 4px; border-bottom: 1px solid #E5E7EB')}>
        {([
          ['accounts', 'บัญชีลูกค้า'],
          ['leads', 'คำขอติดต่อ Enterprise'],
        ] as const).map(([key, label]) => (
          <button
            key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            style={sx(`font: inherit; font-size: 13.5px; font-weight: 600; min-height: 40px; padding: 0 4px; margin-bottom: -1px; border: 0; border-bottom: 2px solid ${tab === key ? '#1E2235' : 'transparent'}; background: transparent; color: ${tab === key ? '#1F2937' : '#6B7280'}; cursor: pointer; display: inline-flex; align-items: center; gap: 8px`)}
          >
            {label}
            {key === 'leads' && newLeadCount > 0 && (
              <span style={sx('font-size: 11px; font-weight: 700; background: #FEF3C7; color: #92400E; border-radius: 999px; padding: 1px 8px')}>ใหม่ {newLeadCount}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'accounts' ? (
        <div style={sx('display: flex; flex-direction: column; gap: 16px')}>
          <div style={sx('display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px')}>
            <KpiCard label="ลูกค้าทั้งหมด" value={counts.all} tone="background: #F3F4F6; color: #374151;" icon="building" selected={status === 'all'} onClick={() => selectStatus('all')} />
            <KpiCard label="ทดลองใช้" value={counts.trial} tone="background: #DBEAFE; color: #1E40AF;" icon="calendar" selected={status === 'trial'} onClick={() => selectStatus('trial')} />
            <KpiCard label="อยู่ใน Grace Period" value={counts.grace} tone="background: #FEF3C7; color: #92400E;" icon="warning" selected={status === 'grace'} onClick={() => selectStatus('grace')} />
            <KpiCard label="หมดอายุ" value={counts.expired} tone="background: #FEE2E2; color: #B91C1C;" icon="ban" selected={status === 'expired'} onClick={() => selectStatus('expired')} />
          </div>

          <div style={sx('display: flex; flex-wrap: wrap; gap: 10px')}>
            <input
              type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="ค้นหาชื่อหอพัก เจ้าของ อีเมล หรือรหัสลูกค้า"
              style={{ ...sx(fieldBase), flex: '1 1 320px', minWidth: 0 }}
            />
            <Select
              label="แพ็กเกจ" className="w-50"
              value={packageId} onChange={(e) => { setPackageId(e.target.value); setPage(1); }}
            >
              <option value="all">ทุกแพ็กเกจ</option>
              {PACKAGES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>

          <div style={sx('background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden')}>
            <div>
              <div style={{ overflowX: 'auto' }}>
                <table style={sx('width: 100%; min-width: 1040px; border-collapse: collapse; font-size: 13.5px')}>
                  <thead>
                    <tr style={sx('text-align: left; background: #F9FAFB; color: #4B5563; font-size: 12.5px')}>
                      <th scope="col" style={sx('padding: 12px 12px 12px 16px; font-weight: 600')}>Account ID</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>ชื่อ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>แพ็กเกจ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>สถานะ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>เริ่มใช้</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>หมดอายุ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>ผู้ใช้</th>
                      <th scope="col" style={sx('padding: 12px 16px 12px 12px; font-weight: 600; text-align: right')} />
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((customer) => {
                      const left = daysLeft(customer, TODAY_ISO);
                      const pkg = PACKAGES.find((p) => p.id === customer.packageId);
                      const maxUsers = customer.effectiveMaxUsers ?? pkg?.maxUsers ?? '-';
                      return (
                        <tr key={customer.id} style={sx('border-top: 1px solid #F3F4F6')}>
                          <td style={sx('padding: 14px 12px 14px 16px; font-family: monospace; font-weight: 600; color: #374151')}>{customer.id}</td>
                          <td style={sx('padding: 14px 12px')}>
                            <Link href={`/customers/${customer.id}`} style={sx('display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit')}>
                              <span style={sx('width: 34px; height: 34px; flex: none; border-radius: 50%; background: #EDE9FE; color: #5B21B6; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700')}>{customer.ownerName.charAt(0)}</span>
                              <span style={sx('display: flex; flex-direction: column; min-width: 0')}>
                                <b style={sx('font-size: 13.5px; font-weight: 600; color: #1F2937')}>{customer.ownerName}</b>
                                <span style={sx('font-size: 12px; color: #6B7280')}>{customer.phone}</span>
                              </span>
                            </Link>
                          </td>
                          <td style={sx('padding: 14px 12px')}>
                            <PackageBadge packageId={customer.packageId} name={pkg?.name ?? customer.packageId} />
                          </td>
                          <td style={sx('padding: 14px 12px')}><CustomerStatusBadge status={customer.status} /></td>
                          <td style={sx('padding: 14px 12px; color: #374151')}>{pkg?.yearlyPrice === 0 ? '-' : fmtDate(customer.joinedAt)}</td>
                          <td style={sx('padding: 14px 12px')}><ExpiryCell customer={customer} pkg={pkg} left={left} /></td>
                          <td style={sx('padding: 14px 12px; font-family: monospace; color: #374151')}>{customer.userCount} / {maxUsers}</td>
                          <td style={sx('padding: 14px 16px 14px 12px; text-align: right')}>
                            <span style={sx('display: inline-flex; gap: 6px')}>
                              <IconActionLink label="ดูรายละเอียด" href={`/customers/${customer.id}`}><EyeIcon /></IconActionLink>
                              <IconActionButton label="เปลี่ยนแพ็กเกจ" disabled={customer.status === 'suspended'} onClick={() => setChangePackageTarget(customer)}><RefreshIcon /></IconActionButton>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {pageItems.length === 0 && (
                  <div role="status" style={sx('padding: 48px 16px; text-align: center; color: #6B7280; font-size: 13.5px')}>ไม่พบลูกค้าตามเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา</div>
                )}
              </div>
            </div>

            {pageItems.length > 0 && (
              <div style={sx('display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-top: 1px solid #F3F4F6; flex-wrap: wrap')}>
                <span style={sx('font-size: 13px; color: #4B5563')}>แสดงผล {(safePage - 1) * PAGE_SIZE + 1}-{Math.min(safePage * PAGE_SIZE, filtered.length)} จาก {filtered.length} รายการ</span>
                <div style={sx('display: flex; gap: 6px')}>
                  <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} style={sx(`font: inherit; font-size: 13px; min-height: 34px; padding: 0 12px; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; cursor: ${safePage <= 1 ? 'not-allowed' : 'pointer'}; opacity: ${safePage <= 1 ? '0.5' : '1'}`)}>ก่อนหน้า</button>
                  <span style={sx('font-size: 13px; color: #374151; padding: 0 6px; display: flex; align-items: center')}>{safePage} / {pageCount}</span>
                  <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} style={sx(`font: inherit; font-size: 13px; min-height: 34px; padding: 0 12px; border: 1px solid #D1D5DB; border-radius: 8px; background: #FFFFFF; cursor: ${safePage >= pageCount ? 'not-allowed' : 'pointer'}; opacity: ${safePage >= pageCount ? '0.5' : '1'}`)}>ถัดไป</button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={sx('display: flex; flex-direction: column; gap: 14px')}>
          <div style={sx('display: flex; flex-wrap: wrap; align-items: center; gap: 10px')}>
            <input
              type="search" value={leadQuery} onChange={(e) => setLeadQuery(e.target.value)}
              placeholder="ชื่อ หรือเบอร์โทร" style={{ ...sx(fieldBase), flex: '1 1 260px', minWidth: 0 }}
            />
            <div style={sx('display: flex; gap: 6px; margin-left: auto')}>
              {([['all', 'ทั้งหมด'], ['new', 'ใหม่'], ['contacted', 'ติดต่อแล้ว']] as const).map(([key, label]) => (
                <button
                  key={key} type="button" onClick={() => setLeadStatus(key)}
                  style={sx(`font: inherit; font-size: 13px; font-weight: 600; min-height: 36px; padding: 0 14px; border-radius: 999px; cursor: pointer; ${leadStatus === key ? 'background: #1E2235; color: #FFFFFF; border: 1px solid #1E2235;' : 'background: #FFFFFF; color: #374151; border: 1px solid #D1D5DB;'}`)}
                >
                  {label} ({leadCounts[key]})
                </button>
              ))}
            </div>
          </div>

          <div style={sx('background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden')}>
            <div style={{ overflowX: 'auto' }}>
              <table style={sx('width: 100%; min-width: 820px; border-collapse: collapse; font-size: 13.5px')}>
                <thead>
                  <tr style={sx('text-align: left; background: #F9FAFB; color: #4B5563; font-size: 12.5px')}>
                    <th scope="col" style={sx('padding: 12px 12px 12px 16px; font-weight: 600')}>วันที่ลงทะเบียน</th>
                    <th scope="col" style={sx('padding: 12px; font-weight: 600')}>ชื่อ - นามสกุล</th>
                    <th scope="col" style={sx('padding: 12px; font-weight: 600')}>เบอร์โทร</th>
                    <th scope="col" style={sx('padding: 12px; font-weight: 600')}>สถานะ</th>
                    <th scope="col" style={sx('padding: 12px; font-weight: 600')}>ผู้ติดต่อ / บันทึก</th>
                    <th scope="col" style={sx('padding: 12px 16px 12px 12px; font-weight: 600; text-align: right')} />
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead) => (
                    <tr key={lead.id} style={sx('border-top: 1px solid #F3F4F6')}>
                      <td style={sx('padding: 14px 12px 14px 16px; color: #374151')}>{fmtDateTime(lead.registeredAt)}</td>
                      <td style={sx('padding: 14px 12px; font-weight: 600; color: #1F2937')}>{lead.name}</td>
                      <td style={sx('padding: 14px 12px; font-family: monospace; color: #374151')}>{lead.phone}</td>
                      <td style={sx('padding: 14px 12px')}>
                        {lead.status === 'new'
                          ? <span style={sx('display: inline-flex; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 700; background: #FEF3C7; color: #92400E;')}>ใหม่</span>
                          : <span style={sx('display: inline-flex; border-radius: 999px; padding: 3px 10px; font-size: 12px; font-weight: 700; background: #DCFCE7; color: #166534;')}>ติดต่อแล้ว</span>}
                      </td>
                      <td style={sx('padding: 14px 12px; color: #6B7280; max-width: 320px')}>
                        {lead.status === 'contacted' ? `${lead.contactedBy} · ${lead.contactedAt ? fmtDate(lead.contactedAt) : ''} · ${lead.note}` : '-'}
                      </td>
                      <td style={sx('padding: 14px 16px 14px 12px; text-align: right')}>
                        {lead.status === 'new' && (
                          <button type="button" onClick={() => setMarkLeadTarget(lead)} style={sx('font: inherit; font-size: 12.5px; font-weight: 600; min-height: 34px; padding: 0 14px; border: 0; border-radius: 8px; background: #F6C945; color: #1E2235; cursor: pointer')}>ติดต่อแล้ว</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredLeads.length === 0 && (
                <div role="status" style={sx('padding: 48px 16px; text-align: center; color: #6B7280; font-size: 13.5px')}>ไม่พบรายการ ลองปรับตัวกรองหรือคำค้นหา</div>
              )}
            </div>
          </div>

          <p style={sx('margin: 0; font-size: 12.5px; color: #6B7280')}>รายการที่ติดต่อแล้วจะไม่แสดงเป็นรายการใหม่อีก แต่ยังค้นหาและดูย้อนหลังได้ที่หน้านี้เสมอ</p>
        </div>
      )}

      {changePackageTarget && (
        <ChangePackageModal
          customer={changePackageTarget} packages={PACKAGES} entitlements={ENTITLEMENTS} todayIso={TODAY_ISO}
          onConfirm={confirmChangePackage} onClose={() => setChangePackageTarget(null)}
        />
      )}
      {markLeadTarget && (
        <MarkLeadContactedModal lead={markLeadTarget} onConfirm={confirmMarkLeadContacted} onClose={() => setMarkLeadTarget(null)} />
      )}
      {exportOpen && (
        <CustomersExportModal customers={customers} filteredCustomers={filtered} leads={leads} packages={PACKAGES} onClose={() => setExportOpen(false)} />
      )}
      {toast && <Toast message={toast.message} action={toast.action} onClose={() => setToast(null)} />}
    </AdminLayout>
  );
}
