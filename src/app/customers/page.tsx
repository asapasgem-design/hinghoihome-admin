'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
      style={sx(`text-align: left; font: inherit; cursor: pointer; background: #FFFFFF; border-radius: var(--card-radius); padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; border: 1px solid ${selected ? 'var(--hhh-navy)' : 'var(--neutral-200)'}; box-shadow: ${selected ? '0 0 0 2px rgba(30,34,53,0.12), var(--card-shadow)' : 'var(--card-shadow)'}`)}
    >
      <span style={sx(`width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; ${tone}`)}><Icon name={icon} size={18} strokeWidth={2} /></span>
      <strong style={sx('font-size: 26px; font-weight: 700; line-height: 1.1')}>{value}</strong>
      <span style={sx('font-size: 13px; color: var(--neutral-600)')}>{label}</span>
    </button>
  );
}

function ExpiryCell({ customer, pkg, left }: { customer: Customer; pkg?: PackageTier; left: number | null }) {
  if (pkg?.yearlyPrice === 0) return <span style={sx('font-size: 13px; color: var(--neutral-400)')}>ฟรี</span>;
  if (pkg?.yearlyPrice === null) {
    return (
      <span style={sx('display: flex; flex-direction: column')}>
        <span style={sx('font-size: 13px; color: var(--neutral-700)')}>ตามสัญญา</span>
        {customer.renewsAt && <span style={sx('font-size: 12px; color: var(--neutral-400)')}>{fmtDate(customer.renewsAt)}</span>}
      </span>
    );
  }
  const dateIso = customer.renewsAt ?? customer.trialEndsAt;
  if (!dateIso) return <span style={sx('font-size: 13px; color: var(--neutral-400)')}>-</span>;
  const sub = customer.status === 'grace'
    ? `(Grace เหลือ ${customer.graceDaysLeft ?? 0} วัน)`
    : left !== null && left < 0 ? `(เลยมา ${Math.abs(left)} วัน)`
      : left !== null ? `(อีก ${left} วัน)` : undefined;
  const urgent = customer.status === 'expired' || (left !== null && left <= 30);
  return (
    <span style={sx('display: flex; flex-direction: column')}>
      <span style={sx('font-size: 13px; color: var(--neutral-700)')}>{fmtDate(dateIso)}</span>
      {sub && <span style={sx(`font-size: 12px; ${urgent ? 'color: var(--red-700); font-weight: 600;' : 'color: var(--neutral-400);'}`)}>{sub}</span>}
    </span>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={null}>
      <CustomersContent />
    </Suspense>
  );
}

function CustomersContent() {
  // เปิดแท็บคำขอติดต่อโดยตรงได้ด้วย /customers?tab=leads
  const params = useSearchParams();
  const initialTab: PageTab = params.get('tab') === 'leads' ? 'leads' : 'accounts';
  const [tab, setTab] = useState<PageTab>(initialTab);
  const [customers, setCustomers] = useState<Customer[]>(CUSTOMERS);
  const [leads, setLeads] = useState<EnterpriseLead[]>(ENTERPRISE_LEADS);

  const [query, setQuery] = useState('');
  // ลิงก์จากการ์ดหน้าภาพรวม:
  // /customers?status=expiring7 = เฉพาะลูกค้าที่ใกล้หมดอายุภายใน 7 วัน
  // /customers?status=grace     = เฉพาะลูกค้าที่อยู่ในช่วง Grace Period
  const statusParam = params.get('status');
  const [status, setStatus] = useState<CustomerStatusFilter>(statusParam === 'expiring7' ? 'expiringIn7' : statusParam === 'grace' ? 'grace' : 'all');
  const [packageId, setPackageId] = useState('all');
  const [page, setPage] = useState(1);

  const [leadQuery, setLeadQuery] = useState('');
  const [leadStatus, setLeadStatus] = useState<EnterpriseLeadFilter>('all');

  const [changePackageTarget, setChangePackageTarget] = useState<Customer | null>(null);
  const [markLeadTarget, setMarkLeadTarget] = useState<EnterpriseLead | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: ToastAction } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [hoverPackage, setHoverPackage] = useState<{ x: number; y: number; name: string; keys: string[] } | null>(null);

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
    setToast({ message: `เปลี่ยนแพ็กเกจของ ${changePackageTarget.ownerName} เรียบร้อย` });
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

      <div role="tablist" aria-label="มุมมองบัญชีลูกค้า" style={sx('display: flex; gap: 32px; border-bottom: 1px solid var(--neutral-200); overflow-x: auto')}>
        {([
          ['accounts', 'บัญชีลูกค้า'],
          ['leads', 'คำขอติดต่อ'],
        ] as const).map(([key, label]) => (
          <button
            key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            style={sx(`font: inherit; font-size: 14px; font-weight: 500; line-height: 1.5; min-height: 44px; padding: 0; margin-bottom: -1px; border: 0; border-bottom: 2px solid ${tab === key ? 'var(--neutral-800)' : 'transparent'}; white-space: nowrap; flex-shrink: 0; background: transparent; color: ${tab === key ? 'var(--neutral-800)' : 'var(--neutral-500)'}; cursor: pointer; display: inline-flex; align-items: center; gap: 8px`)}
          >
            {label}
            {key === 'leads' && newLeadCount > 0 && (
              <span style={sx('font-size: 12px; font-weight: 500; background: var(--yellow-100); color: var(--yellow-800); border-radius: 6px; padding: 2px 10px')}>ใหม่ {newLeadCount}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'accounts' ? (
        <div style={sx('display: flex; flex-direction: column; gap: 16px')}>
          <div style={sx('display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px')}>
            <KpiCard label="ลูกค้าทั้งหมด" value={counts.all} tone="background: var(--neutral-100); color: var(--neutral-700);" icon="building" selected={status === 'all'} onClick={() => selectStatus('all')} />
            <KpiCard label="ทดลองใช้" value={counts.trial} tone="background: var(--blue-100); color: var(--blue-800);" icon="calendar" selected={status === 'trial'} onClick={() => selectStatus('trial')} />
            <KpiCard label="อยู่ใน Grace Period" value={counts.grace} tone="background: var(--yellow-100); color: var(--yellow-800);" icon="warning" selected={status === 'grace'} onClick={() => selectStatus('grace')} />
            <KpiCard label="หมดอายุ" value={counts.expired} tone="background: var(--red-100); color: var(--red-700);" icon="ban" selected={status === 'expired'} onClick={() => selectStatus('expired')} />
          </div>

          {status === 'expiringIn7' && (
            <div role="status" style={sx('display: flex; align-items: center; gap: 10px; flex-wrap: wrap; background: var(--yellow-50); color: var(--yellow-800); border: 1px solid var(--yellow-200); border-radius: var(--card-radius); padding: 12px 16px; font-size: 14px; font-weight: 500')}>
              แสดงเฉพาะลูกค้าที่ใกล้หมดอายุภายใน 7 วัน ({filtered.length} ราย)
              <button type="button" onClick={() => { setStatus('all'); setPage(1); }} style={sx('font: inherit; border: 0; background: transparent; color: inherit; text-decoration: underline; cursor: pointer; padding: 0')}>ล้างตัวกรอง</button>
            </div>
          )}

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

          <div style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); overflow: hidden')}>
            <div>
              <div style={{ overflowX: 'auto' }}>
                <table className="ds-table" style={sx('width: 100%; min-width: 1040px; border-collapse: collapse; font-size: 14px')}>
                  <thead>
                    <tr style={sx('text-align: left; background: var(--neutral-50); color: var(--neutral-600); font-size: 12px')}>
                      <th scope="col" style={sx('padding: 12px 12px 12px 16px; font-weight: 600')}>Account ID</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>Account</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>แพ็กเกจ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>สถานะ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>เริ่มใช้</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>หมดอายุ</th>
                      <th scope="col" style={sx('padding: 12px; font-weight: 600')}>จำนวนสิทธิ์</th>
                      <th scope="col" style={sx('padding: 12px 16px 12px 12px; font-weight: 600; text-align: right')} />
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((customer) => {
                      const left = daysLeft(customer, TODAY_ISO);
                      const pkg = PACKAGES.find((p) => p.id === customer.packageId);
                      const maxUsers = customer.effectiveMaxUsers ?? pkg?.maxUsers ?? '-';
                      return (
                        <tr key={customer.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                          <td style={sx('padding: 14px 12px 14px 16px; font-family: monospace; font-weight: 600; color: var(--neutral-700)')}>{customer.id}</td>
                          <td style={sx('padding: 14px 12px')}>
                            <Link href={`/customers/${customer.id}`} style={sx('display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit')}>
                              <span style={sx('width: 34px; height: 34px; flex: none; border-radius: 50%; background: var(--purple-100); color: var(--purple-800); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700')}>{customer.ownerName.charAt(0)}</span>
                              <span style={sx('display: flex; flex-direction: column; min-width: 0')}>
                                <b style={sx('font-size: 14px; font-weight: 600; color: var(--neutral-800)')}>{customer.ownerName}</b>
                                <span style={sx('font-size: 12px; color: var(--neutral-500)')}>{customer.phone}</span>
                              </span>
                            </Link>
                          </td>
                          <td style={sx('padding: 14px 12px')}>
                            <span
                              style={sx('display: inline-block; cursor: default')}
                              onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setHoverPackage({
                                  x: rect.left,
                                  y: rect.bottom + 8,
                                  name: pkg?.name ?? customer.packageId,
                                  keys: customer.customEntitlementKeys ?? pkg?.entitlementKeys ?? [],
                                });
                              }}
                              onMouseLeave={() => setHoverPackage(null)}
                            >
                              <PackageBadge packageId={customer.packageId} name={pkg?.name ?? customer.packageId} />
                            </span>
                          </td>
                          <td style={sx('padding: 14px 12px')}><CustomerStatusBadge status={customer.status} /></td>
                          <td style={sx('padding: 14px 12px; color: var(--neutral-700)')}>{pkg?.yearlyPrice === 0 ? '-' : fmtDate(customer.joinedAt)}</td>
                          <td style={sx('padding: 14px 12px')}><ExpiryCell customer={customer} pkg={pkg} left={left} /></td>
                          <td style={sx('padding: 14px 12px; font-family: monospace; color: var(--neutral-700)')}>{customer.userCount} / {maxUsers}</td>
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
                  <div role="status" style={sx('padding: 48px 16px; text-align: center; color: var(--neutral-500); font-size: 14px')}>ไม่พบลูกค้าตามเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา</div>
                )}
              </div>
            </div>

            {pageItems.length > 0 && (
              <div style={sx('display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-top: 1px solid var(--neutral-200); flex-wrap: wrap')}>
                <span style={sx('font-size: 14px; line-height: 1.5; color: var(--neutral-700)')}>แสดง <b style={sx('font-weight: 600; color: var(--neutral-900)')}>{(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}</b> จาก <b style={sx('font-weight: 600; color: var(--neutral-900)')}>{filtered.length}</b> รายการ</span>
                <nav aria-label="การแบ่งหน้า" style={sx('display: flex; border: 1px solid var(--neutral-300); border-radius: var(--radius-control); overflow: hidden')}>
                  <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} style={sx(pageItemStyle(false, safePage <= 1, true))}>ก่อนหน้า</button>
                  {pageNumbers(safePage, pageCount).map((n, i) => n === '…'
                    ? <span key={`gap-${i}`} aria-hidden="true" style={sx(pageItemStyle(false, false) + '; cursor: default')}>…</span>
                    : <button key={n} type="button" aria-label={`หน้า ${n}`} aria-current={n === safePage ? 'page' : undefined} onClick={() => setPage(n)} style={sx(pageItemStyle(n === safePage, false))}>{n}</button>)}
                  <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} style={sx(pageItemStyle(false, safePage >= pageCount))}>ถัดไป</button>
                </nav>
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
                  style={sx(`font: inherit; font-size: 14px; font-weight: 500; line-height: 1.5; min-height: 40px; padding: 0 14px; border: 0; border-radius: 6px; cursor: pointer; ${leadStatus === key ? 'background: var(--hhh-navy); color: #FFFFFF;' : 'background: transparent; color: var(--neutral-500);'}`)}
                >
                  {label} ({leadCounts[key]})
                </button>
              ))}
            </div>
          </div>

          <div style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); overflow: hidden')}>
            <div style={{ overflowX: 'auto' }}>
              <table className="ds-table" style={sx('width: 100%; min-width: 820px; border-collapse: collapse; font-size: 14px')}>
                <thead>
                  <tr style={sx('text-align: left; background: var(--neutral-50); color: var(--neutral-600); font-size: 12px')}>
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
                    <tr key={lead.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                      <td style={sx('padding: 14px 12px 14px 16px; color: var(--neutral-700)')}>{fmtDateTime(lead.registeredAt)}</td>
                      <td style={sx('padding: 14px 12px; font-weight: 600; color: var(--neutral-800)')}>{lead.name}</td>
                      <td style={sx('padding: 14px 12px; font-family: monospace; color: var(--neutral-700)')}>{lead.phone}</td>
                      <td style={sx('padding: 14px 12px')}>
                        {lead.status === 'new'
                          ? <span style={sx('display: inline-flex; border-radius: 6px; padding: 2px 10px; font-size: 12px; font-weight: 500; background: var(--yellow-100); color: var(--yellow-800);')}>ใหม่</span>
                          : <span style={sx('display: inline-flex; border-radius: 6px; padding: 2px 10px; font-size: 12px; font-weight: 500; background: var(--green-100); color: var(--green-800);')}>ติดต่อแล้ว</span>}
                      </td>
                      <td style={sx('padding: 14px 12px; color: var(--neutral-500); max-width: 320px')}>
                        {lead.status === 'contacted' ? `${lead.contactedBy} · ${lead.contactedAt ? fmtDate(lead.contactedAt) : ''} · ${lead.note}` : '-'}
                      </td>
                      <td style={sx('padding: 14px 16px 14px 12px; text-align: right')}>
                        {lead.status === 'new' && (
                          <button type="button" onClick={() => setMarkLeadTarget(lead)} style={sx('font: inherit; font-size: 12px; font-weight: 600; line-height: 1.5; min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-button); background: var(--hhh-yellow); color: var(--neutral-800); cursor: pointer')}>ติดต่อแล้ว</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredLeads.length === 0 && (
                <div role="status" style={sx('padding: 48px 16px; text-align: center; color: var(--neutral-500); font-size: 14px')}>ไม่พบรายการ ลองปรับตัวกรองหรือคำค้นหา</div>
              )}
            </div>
          </div>

          <p style={sx('margin: 0; font-size: 12px; line-height: 1.5; color: var(--neutral-500)')}>รายการที่ติดต่อแล้วจะไม่แสดงเป็นรายการใหม่อีก แต่ยังค้นหาและดูย้อนหลังได้ที่หน้านี้เสมอ</p>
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
      {hoverPackage && (
        <div
          role="tooltip"
          style={sx(`position: fixed; left: ${Math.max(12, Math.min(hoverPackage.x, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 268))}px; top: ${hoverPackage.y}px; z-index: 60; width: 256px; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 12px 14px; pointer-events: none`)}
        >
          <b style={sx('display: block; font-size: 13px; font-weight: 700; color: var(--neutral-800); margin-bottom: 6px')}>{hoverPackage.name}</b>
          <ul style={sx('margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px')}>
            {hoverPackage.keys.length === 0 ? (
              <li style={sx('font-size: 12px; color: var(--neutral-500)')}>ไม่มีฟีเจอร์ที่เปิดใช้งาน</li>
            ) : (
              hoverPackage.keys.map((k) => (
                <li key={k} style={sx('display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--neutral-700)')}>
                  <span style={sx('color: var(--green-700); font-weight: 700')}>✓</span>
                  {ENTITLEMENTS.find((e) => e.key === k)?.label ?? k}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </AdminLayout>
  );
}

/** ปุ่มเลขหน้าแบบ Figma (Pagination Default): ปุ่มติดกันเป็นกลุ่ม หน้าปัจจุบันพื้นเหลืองอ่อน */
function pageItemStyle(active: boolean, disabled: boolean, first = false) {
  return `font: inherit; font-size: 14px; font-weight: 500; line-height: 1.5; min-width: 40px; min-height: 36px; padding: 6px 12px; border: 0; ${first ? '' : 'border-left: 1px solid var(--neutral-300);'} background: ${active ? 'var(--hhh-yellow-50)' : '#FFFFFF'}; color: ${active ? 'var(--yellow-800)' : 'var(--neutral-500)'}; display: inline-flex; align-items: center; justify-content: center; cursor: ${disabled ? 'not-allowed' : 'pointer'}; opacity: ${disabled ? '0.5' : '1'}`;
}

/** หน้าที่ต้องแสดง: หน้าแรก, หน้าสุดท้าย, รอบๆ หน้าปัจจุบัน ที่เหลือเป็น "…" */
function pageNumbers(page: number, count: number): (number | '…')[] {
  const keep = [...new Set([1, count, page - 1, page, page + 1])].filter((n) => n >= 1 && n <= count).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  keep.forEach((n, i) => {
    if (i > 0 && n - keep[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}
