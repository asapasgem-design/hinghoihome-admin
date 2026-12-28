'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AdminLayout from '@/components/AdminLayout';
import { sx } from '@/lib/sx';
import { CUSTOMERS, ENTITLEMENTS, PACKAGES, PAYMENTS, TODAY_ISO } from '@/data/customers';
import type { Customer, CustomerStatus } from '@/data/customers';
import {
  buildProperties, buildTeamMembers, cycleProgress, daysLeft, fmtDate, formatMoney, packageHistoryFor, remainingDaysLabel, TEAM_STATUS_LABELS,
} from '@/lib/customers';
import type { TeamMemberStatus } from '@/lib/customers';
import {
  Badge, CustomerStatusBadge, PackageBadge, Toast,
} from '@/components/customers-ui';
import { ChangePackageModal } from '@/components/ChangePackageModal';
import type { ChangePackageInput } from '@/components/ChangePackageModal';
import { RenewCustomerModal } from '@/components/RenewCustomerModal';
import type { RenewCustomerInput } from '@/components/RenewCustomerModal';
import { SuspendAccountModal } from '@/components/SuspendAccountModal';
import { ReactivateAccountModal } from '@/components/ReactivateAccountModal';
import { PropertiesModal } from '@/components/PropertiesModal';

type DetailTab = 'package' | 'team' | 'packageHistory' | 'payments';

const STATUS_TONE: Record<TeamMemberStatus, 'green' | 'red' | 'yellow'> = {
  active: 'green',
  suspended: 'red',
};

const ghostBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 1px solid var(--neutral-300); border-radius: 8px; background: #FFFFFF; color: var(--neutral-700); cursor: pointer';
const primaryBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 0; border-radius: 8px; background: var(--hhh-yellow); color: var(--hhh-navy); cursor: pointer';
const dangerBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 1px solid var(--red-300); border-radius: 8px; background: #FFFFFF; color: var(--red-700); cursor: pointer';
const btnDisabled = 'opacity: 0.5; cursor: not-allowed;';

function KeyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={sx('display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 13px')}>
      <span style={{ color: 'var(--neutral-500)' }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>{children}</span>
    </div>
  );
}

function PeopleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CrownIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 18h18M4 18l-1-9 5 4 4-7 4 7 5-4-1 9" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21V7l9-4 9 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01" />
    </svg>
  );
}

function TeamStatCard({ icon, tone, label, value, progressPct }: { icon: React.ReactNode; tone: string; label: string; value: React.ReactNode; progressPct?: number }) {
  return (
    <div style={sx('display: flex; align-items: center; gap: 14px; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px 18px; background: #FFFFFF')}>
      <span style={sx(`width: 44px; height: 44px; flex: none; border-radius: var(--card-radius); display: flex; align-items: center; justify-content: center; ${tone}`)}>{icon}</span>
      <div style={sx('display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 4px')}>
        <span style={sx('font-size: 12px; color: var(--neutral-500)')}>{label}</span>
        <strong style={sx('font-size: 20px; font-weight: 700; line-height: 1.1; color: var(--neutral-800)')}>{value}</strong>
        {progressPct !== undefined && (
          <div style={sx('margin-top: 2px; height: 6px; border-radius: 999px; background: var(--neutral-100); overflow: hidden')}>
            <span style={sx(`display: block; height: 100%; border-radius: 999px; background: var(--hhh-yellow); width: ${progressPct}%`)} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerDetailPage() {
  const params = useParams<{ customerId: string }>();
  const customerId = params.customerId;

  const [customers, setCustomers] = useState<Customer[]>(CUSTOMERS);
  const customer = customers.find((c) => c.id === customerId);

  const [tab, setTab] = useState<DetailTab>('package');
  const [suspendedMemberIds, setSuspendedMemberIds] = useState<Set<string>>(new Set());

  const [changePackageOpen, setChangePackageOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [hoverPackage, setHoverPackage] = useState<{ x: number; y: number; name: string; keys: string[] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!customer) {
    return (
      <AdminLayout active="customers" pad={[32, 36]} gap={16}>
        <nav aria-label="breadcrumb" style={sx('font-size: 12.5px; color: var(--neutral-400); display: flex; gap: 6px')}>
          <Link href="/customers" style={sx('color: inherit; text-decoration: underline')}>บัญชีลูกค้า</Link><span>/</span><span>{customerId}</span>
        </nav>
        <div role="status" style={sx('background: #FFFFFF; border: 1px dashed var(--neutral-300); border-radius: var(--card-radius); padding: 24px; font-size: 15px; color: var(--neutral-700)')}>
          ไม่พบลูกค้ารายนี้ — ลูกค้านี้อาจถูกลบหรือรหัสไม่ถูกต้อง
        </div>
        <Link href="/customers" style={sx('width: fit-content; font-size: 14px; font-weight: 600; color: var(--neutral-800); border: 1px solid var(--neutral-200); border-radius: var(--radius-button); padding: 10px 20px; text-decoration: none')}>← กลับไปหน้าบัญชีลูกค้า</Link>
      </AdminLayout>
    );
  }

  const pkg = PACKAGES.find((p) => p.id === customer.packageId) ?? PACKAGES[0];
  const customerPayments = PAYMENTS.filter((p) => p.customerId === customer.id);
  const maxUsers = customer.effectiveMaxUsers ?? pkg.maxUsers;
  const teamMembers = buildTeamMembers(customer, TODAY_ISO).map((m) => (suspendedMemberIds.has(m.id) ? { ...m, status: 'suspended' as const } : m));
  const ownerCount = teamMembers.filter((m) => m.role === 'เจ้าของ').length;
  const staffCount = teamMembers.length - ownerCount;

  const updateCustomer = (patch: Partial<Customer>) => setCustomers((prev) => prev.map((c) => (c.id === customer.id ? { ...c, ...patch } : c)));

  const confirmChangePackage = (input: ChangePackageInput) => {
    const toPackageName = PACKAGES.find((p) => p.id === input.toPackageId)?.name ?? '';
    updateCustomer({ packageId: input.toPackageId, renewsAt: input.endIso, trialEndsAt: undefined });
    const whenLabel = input.effectiveMode === 'immediate' ? 'มีผลทันที' : `มีผลตั้งแต่ ${fmtDate(input.startIso)}`;
    setToast(`เปลี่ยนแพ็กเกจของ ${customer.ownerName} เป็น ${toPackageName} สำเร็จ (${whenLabel})`);
    setChangePackageOpen(false);
  };

  const confirmRenew = (input: RenewCustomerInput) => {
    const nextStatus: CustomerStatus = customer.status === 'grace' || customer.status === 'expired' || customer.status === 'pastDue' ? 'active' : customer.status;
    updateCustomer({ renewsAt: input.endIso, trialEndsAt: undefined, status: nextStatus, graceDaysLeft: undefined });
    setToast(`ต่ออายุ ${customer.ownerName} ถึง ${fmtDate(input.endIso)} แล้ว`);
    setRenewOpen(false);
  };

  const confirmSuspend = (reason: string) => {
    updateCustomer({ status: 'suspended', statusBeforeSuspension: customer.status, adminNote: `ระงับ: ${reason}` });
    setSuspendedMemberIds(new Set(teamMembers.map((m) => m.id)));
    setToast(`ระงับบัญชี ${customer.ownerName} แล้ว (ตัดสิทธิ์ทีมงานทั้งหมด ${teamMembers.length} คน)`);
    setSuspendOpen(false);
  };

  const confirmReactivate = () => {
    updateCustomer({ status: customer.statusBeforeSuspension ?? 'active', statusBeforeSuspension: undefined });
    setSuspendedMemberIds(new Set());
    setToast(`เปิดใช้งานบัญชี ${customer.ownerName} แล้ว`);
    setReactivateOpen(false);
  };

  const effectiveEntitlementKeys = customer.customEntitlementKeys ?? pkg.entitlementKeys;
  const cycle = cycleProgress(customer, TODAY_ISO);
  const priceDisplay = pkg.yearlyPrice === null ? 'ตามสัญญา' : pkg.yearlyPrice === 0 ? 'ฟรี' : `฿${formatMoney(pkg.yearlyPrice)} / ปี`;
  const usagePct = maxUsers > 0 ? Math.min(100, Math.round((customer.userCount / maxUsers) * 100)) : 0;

  const packageHistory = packageHistoryFor(customer, PACKAGES);
  const properties = buildProperties(customer, teamMembers);
  const expiryDaysLeft = daysLeft(customer, TODAY_ISO);

  const paidPayments = customerPayments.filter((p) => p.status === 'paid');
  const latestPaidPayment = [...paidPayments].sort((a, b) => b.date.localeCompare(a.date))[0];
  const currentYear = TODAY_ISO.slice(0, 4);
  const totalRevenue = paidPayments.reduce((t, p) => t + p.amount, 0);
  const currentYearRevenue = paidPayments.filter((p) => p.date.startsWith(currentYear)).reduce((t, p) => t + p.amount, 0);

  return (
    <AdminLayout active="customers" pad={[32, 36]} gap={20}>
      <nav aria-label="breadcrumb" style={sx('font-size: 12.5px; color: var(--neutral-400); display: flex; gap: 6px')}>
        <Link href="/customers" style={sx('color: inherit; text-decoration: underline')}>บัญชีลูกค้า</Link><span>/</span><span style={{ color: 'var(--neutral-700)' }}>{customer.ownerName}</span>
      </nav>

      <div style={sx('display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px')}>
        <div style={sx('display: flex; align-items: center; gap: 12px')}>
          <Link href="/customers" aria-label="กลับไปหน้าบัญชีลูกค้า" title="กลับไปหน้าบัญชีลูกค้า" style={sx('width: 36px; height: 36px; flex: none; border-radius: var(--card-radius); border: 1px solid var(--neutral-300); background: #FFFFFF; color: var(--neutral-700); display: flex; align-items: center; justify-content: center')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          </Link>
          <span style={sx('width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--purple-100); color: var(--purple-800); display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 700')}>{customer.ownerName.charAt(0)}</span>
          <div>
            <div style={sx('font-size: 20px; font-weight: 700; color: var(--neutral-800)')}>{customer.ownerName}</div>
            <div style={sx('font-size: 12px; color: var(--neutral-500)')}>
              <button type="button" onClick={() => setPropertiesOpen(true)} style={sx('font: inherit; border: 0; background: transparent; color: inherit; text-decoration: underline; cursor: pointer; padding: 0')}>{customer.buildingCount} หอพัก</button> · {customer.id}
            </div>
          </div>
        </div>
        <div style={sx('display: flex; align-items: center; gap: 8px; flex-wrap: wrap')}>
          <CustomerStatusBadge status={customer.status} />
          {customer.status === 'suspended' ? (
            <button type="button" onClick={() => setReactivateOpen(true)} style={sx(primaryBtnSm)}>เปิดใช้งานบัญชี</button>
          ) : (
            <button type="button" onClick={() => setSuspendOpen(true)} style={sx(dangerBtnSm)}>ระงับบัญชี</button>
          )}
          <button type="button" disabled={customer.status === 'suspended'} onClick={() => setRenewOpen(true)} style={sx(ghostBtnSm + (customer.status === 'suspended' ? btnDisabled : ''))}>ต่ออายุ</button>
          <button type="button" disabled={customer.status === 'suspended'} onClick={() => setChangePackageOpen(true)} style={sx(primaryBtnSm + (customer.status === 'suspended' ? btnDisabled : ''))}>เปลี่ยนแพ็กเกจ</button>
        </div>
      </div>

      <div style={sx('background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 18px; display: flex; flex-direction: column; gap: 18px')}>
        <div role="tablist" aria-label="มุมมองรายละเอียดลูกค้า" style={sx('display: flex; gap: 32px; border-bottom: 1px solid var(--neutral-200); overflow-x: auto')}>
          {([
            { key: 'package' as const, label: 'แพ็คเกจ' },
            { key: 'team' as const, label: 'ทีมงาน Co-host', count: teamMembers.length },
            { key: 'packageHistory' as const, label: 'ประวัติแพ็คเกจ' },
            { key: 'payments' as const, label: 'การชำระเงิน' },
          ]).map((t) => (
            <button
              key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              style={sx(`font: inherit; font-size: 14px; font-weight: 500; line-height: 1.5; min-height: 44px; padding: 0; margin-bottom: -1px; border: 0; border-bottom: 2px solid ${tab === t.key ? 'var(--neutral-800)' : 'transparent'}; white-space: nowrap; flex-shrink: 0; background: transparent; color: ${tab === t.key ? 'var(--neutral-800)' : 'var(--neutral-500)'}; cursor: pointer; display: inline-flex; align-items: center; gap: 8px`)}
            >
              {t.label}
              {t.count !== undefined && (
                <span style={sx('display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--neutral-200); color: var(--neutral-700); font-size: 12px; font-weight: 700')}>{t.count}</span>
              )}
            </button>
          ))}
        </div>

        {tab === 'package' && (
          <div style={sx('display: flex; flex-direction: column; gap: 16px')}>
            <div style={sx('border: 1px solid var(--yellow-200); border-radius: var(--card-radius); overflow: hidden; background: linear-gradient(135deg, var(--hhh-yellow-50) 0%, #FFFFFF 60%)')}>
              <div style={sx('display: grid; grid-template-columns: minmax(220px, 0.8fr) minmax(0, 1.3fr)')}>
                <div style={sx('padding: 22px; display: flex; flex-direction: column; gap: 14px')}>
                  <div style={sx('display: flex; align-items: center; justify-content: space-between')}>
                    <span style={sx('width: 42px; height: 42px; border-radius: var(--card-radius); background: var(--hhh-yellow); color: var(--hhh-navy); display: flex; align-items: center; justify-content: center; font-weight: 700')}>★</span>
                    <Badge tone="green">แพ็กเกจปัจจุบัน</Badge>
                  </div>
                  <div>
                    <div style={sx('font-size: 22px; font-weight: 700; color: var(--neutral-800)')}>{pkg.name}</div>
                    <p style={sx('margin: 4px 0 0; font-size: 13px; color: var(--neutral-600)')}>{pkg.tagline}</p>
                  </div>
                  <strong style={sx('margin-top: auto; font-size: 28px; font-weight: 700; color: var(--hhh-navy)')}>{priceDisplay}</strong>
                </div>
                <div style={sx('padding: 22px; background: rgba(255,255,255,0.5); display: flex; flex-direction: column; gap: 12px')}>
                  <span style={sx('font-size: 14px; font-weight: 700; color: var(--neutral-800)')}>รอบแพ็กเกจปัจจุบัน</span>
                  {cycle ? (
                    <>
                      <div role="progressbar" aria-valuenow={cycle.pct} aria-valuemin={0} aria-valuemax={100} style={sx('height: 12px; border-radius: 999px; background: var(--neutral-100); overflow: hidden')}>
                        <span style={sx(`display: block; height: 100%; border-radius: 999px; background: ${cycle.overdue ? 'var(--red-600)' : 'var(--hhh-yellow)'}; width: ${Math.max(cycle.pct, cycle.pct === 0 ? 4 : cycle.pct)}%`)} />
                      </div>
                      <span style={sx('font-size: 15px; font-weight: 700; color: var(--neutral-800)')}>{fmtDate(cycle.startIso)} – {fmtDate(cycle.endIso)}</span>
                      <span style={sx(`font-size: 13px; ${cycle.overdue ? 'color: var(--red-600); font-weight: 600;' : 'color: var(--neutral-600);'}`)}>
                        {cycle.overdue ? `เลยกำหนดมาแล้ว ${cycle.overdueDays} วัน` : `เหลือเวลา ${remainingDaysLabel(expiryDaysLeft ?? 0)} ก่อนจะหมดอายุ`}
                      </span>
                    </>
                  ) : (
                    <span style={sx('background: rgba(255,255,255,0.7); border-radius: var(--card-radius); padding: 10px 14px; font-size: 13px; color: var(--neutral-600)')}>แพ็กเกจฟรี ไม่มีรอบการต่ออายุ</span>
                  )}
                  <div style={sx('margin-top: auto; border-top: 1px solid var(--yellow-200); padding-top: 10px; display: flex; flex-direction: column; gap: 6px')}>
                    <KeyRow label="ราคาที่ขายจริง (ปีนี้)">{latestPaidPayment ? `${formatMoney(latestPaidPayment.amount)} บาท` : 'ไม่มีข้อมูล'}</KeyRow>
                    {customer.adminNote && <KeyRow label="หมายเหตุ">{customer.adminNote}</KeyRow>}
                  </div>
                </div>
              </div>
            </div>

            <div style={sx('display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.75fr); gap: 16px; align-items: start')}>
              <section style={sx('background: var(--neutral-50); border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 18px; display: flex; flex-direction: column; gap: 14px')}>
                <div style={sx('display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px')}>
                  <span style={sx('display: flex; flex-direction: column; gap: 4px')}>
                    <span style={sx('display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: var(--neutral-800)')}>
                      ฟีเจอร์ของแพ็กเกจนี้
                    </span>
                    <span style={sx('font-size: 12px; color: var(--neutral-400)')}>สิทธิ์ที่ลูกค้าสามารถใช้งานได้ในแพ็กเกจปัจจุบัน</span>
                  </span>
                  <span style={sx('display: flex; align-items: center; gap: 8px')}>
                    <Badge tone="green">ใช้ได้ {effectiveEntitlementKeys.length} จาก {ENTITLEMENTS.length} ฟีเจอร์</Badge>
                  </span>
                </div>
                <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); overflow: hidden; background: #FFFFFF')}>
                  {ENTITLEMENTS.map((entitlement, index) => {
                    const on = effectiveEntitlementKeys.includes(entitlement.key);
                    return (
                      <div key={entitlement.key} style={sx(`display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border-top: ${index === 0 ? '0' : '1px solid var(--neutral-100)'}`)}>
                        <span style={sx('font-size: 13px; color: var(--neutral-800)')}>{entitlement.label}</span>
                        {on
                          ? <span aria-label="ใช้งานได้" style={sx('color: var(--green-700); font-weight: 700')}>✓</span>
                          : <span aria-label="ใช้งานไม่ได้" style={sx('color: var(--neutral-300); font-weight: 700')}>—</span>}
                      </div>
                    );
                  })}
                </div>
              </section>

              <div style={sx('display: flex; flex-direction: column; gap: 14px')}>
                <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 14px; display: flex; flex-direction: column; gap: 8px')}>
                  <span style={sx('font-size: 13px; font-weight: 700')}>ช่องทางติดต่อ</span>
                  <KeyRow label="เจ้าของบัญชี">{customer.ownerName}</KeyRow>
                  <KeyRow label="อีเมล">{customer.email}</KeyRow>
                  <KeyRow label="เบอร์โทร">{customer.phone}</KeyRow>
                  <KeyRow label="Account ID"><span style={{ fontFamily: 'monospace' }}>{customer.id}</span></KeyRow>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div style={sx('display: flex; flex-direction: column; gap: 14px')}>
            <div style={sx('display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px')}>
              <TeamStatCard icon={<PeopleIcon />} tone="background: var(--purple-100); color: var(--purple-800);" label="ผู้ใช้งานทั้งหมด" value={`${customer.userCount}/${maxUsers} คน`} progressPct={usagePct} />
              <TeamStatCard icon={<CrownIcon />} tone="background: var(--hhh-yellow); color: var(--hhh-navy);" label="จำนวนเจ้าของ" value={ownerCount} />
              <TeamStatCard icon={<PeopleIcon />} tone="background: var(--blue-100); color: var(--blue-800);" label="จำนวนทีมงาน" value={staffCount} />
              <TeamStatCard icon={<BuildingIcon />} tone="background: var(--green-100); color: var(--green-800);" label="สถานที่ที่เพิ่มไปแล้ว" value={`${customer.buildingCount} แห่ง`} />
            </div>

            <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px; display: flex; flex-direction: column; gap: 12px')}>
              <div style={sx('display: flex; align-items: center; justify-content: space-between')}>
                <span style={sx('font-size: 13px; font-weight: 700')}>ทีมงานของลูกค้า</span>
                <span style={sx('font-size: 12px; color: var(--neutral-400)')}>ลูกค้าจัดการเองที่ Setting › กำหนดสิทธิ์</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
              <table className="ds-table" style={sx('width: 100%; min-width: 620px; border-collapse: collapse; font-size: 14px')}>
                <thead>
                  <tr style={sx('text-align: left; background: var(--neutral-50); color: var(--neutral-600); font-size: 12px')}>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>ชื่อ</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>ตำแหน่ง</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>อาคาร</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>สถานะ</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>ใช้งานล่าสุด</th>
                  </tr>
                </thead>
                <tbody>
                  {teamMembers.map((member) => (
                    <tr key={member.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                      <td style={sx('padding: 12px')}>
                        <span style={sx('display: flex; align-items: center; gap: 8px')}>
                          <span style={sx('width: 28px; height: 28px; border-radius: 50%; background: var(--purple-100); color: var(--purple-800); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700')}>{member.name.charAt(0)}</span>
                          <b style={{ fontWeight: 600 }}>{member.name}</b>
                        </span>
                      </td>
                      <td style={sx('padding: 12px; color: var(--neutral-700)')}>{member.role}</td>
                      <td style={sx('padding: 12px; color: var(--neutral-700)')}>{member.buildingScope}</td>
                      <td style={sx('padding: 12px')}><Badge tone={STATUS_TONE[member.status]}>{TEAM_STATUS_LABELS[member.status]}</Badge></td>
                      <td style={sx('padding: 12px; color: var(--neutral-500)')}>{member.lastActiveLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'packageHistory' && (
          <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px; display: flex; flex-direction: column; gap: 12px')}>
            <div style={sx('display: flex; align-items: center; justify-content: space-between')}>
              <span style={sx('font-size: 13px; font-weight: 700')}>ประวัติการใช้แพ็กเกจ</span>
              <span style={sx('font-size: 12px; color: var(--neutral-400)')}>ทั้งหมด {packageHistory.length} รายการ</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="ds-table" style={sx('width: 100%; min-width: 480px; border-collapse: collapse; font-size: 14px')}>
                <thead>
                  <tr style={sx('text-align: left; background: var(--neutral-50); color: var(--neutral-600); font-size: 12px')}>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>แพ็กเกจ</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>เริ่มใช้</th>
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>สิ้นสุด</th>
                  </tr>
                </thead>
                <tbody>
                  {packageHistory.map((entry, index) => (
                    <tr key={`${entry.packageId}-${entry.startedAt}`} style={sx('border-top: 1px solid var(--neutral-100)')}>
                      <td style={sx('padding: 12px')}>
                        <span style={sx('display: flex; align-items: center; gap: 8px; font-weight: 600; color: var(--neutral-800)')}>
                          {entry.packageName}
                          {index === 0 && !entry.endedAt && <Badge tone="green">ใช้งานอยู่</Badge>}
                        </span>
                      </td>
                      <td style={sx('padding: 12px; color: var(--neutral-700)')}>{fmtDate(entry.startedAt)}</td>
                      <td style={sx('padding: 12px; color: var(--neutral-700)')}>{entry.endedAt ? fmtDate(entry.endedAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div style={sx('display: flex; flex-direction: column; gap: 14px')}>
            <div style={sx('display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px')}>
              <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px; display: flex; flex-direction: column; gap: 6px')}>
                <span style={sx('font-size: 12px; color: var(--neutral-500)')}>รายได้สะสม</span>
                <strong style={sx('font-size: 22px; font-weight: 700')}>{formatMoney(totalRevenue)} บาท</strong>
                <span style={sx('font-size: 12px; color: var(--neutral-400)')}>ตั้งแต่เริ่มใช้บริการ</span>
              </div>
              <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px; display: flex; flex-direction: column; gap: 6px')}>
                <span style={sx('font-size: 12px; color: var(--neutral-500)')}>รายได้ปี {Number(currentYear) + 543}</span>
                <strong style={sx('font-size: 22px; font-weight: 700')}>{formatMoney(currentYearRevenue)} บาท</strong>
                <span style={sx('font-size: 12px; color: var(--neutral-400)')}>ยอดชำระสำเร็จในปีนี้</span>
              </div>
            </div>

            <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 16px; display: flex; flex-direction: column; gap: 10px')}>
              <span style={sx('font-size: 13px; font-weight: 700')}>ประวัติการชำระเงิน</span>
              {customerPayments.length === 0 ? (
                <div role="status" style={sx('padding: 28px 16px; text-align: center; color: var(--neutral-500); font-size: 14px; border: 1px dashed var(--neutral-200); border-radius: var(--card-radius)')}>ยังไม่มีรายการชำระเงิน</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="ds-table" style={sx('width: 100%; min-width: 620px; border-collapse: collapse; font-size: 14px')}>
                    <thead>
                      <tr style={sx('text-align: left; background: var(--neutral-50); color: var(--neutral-600); font-size: 12px')}>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>วันที่</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>ช่องทาง</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>รายการ</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')}>แพ็กเกจ</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>จำนวน (บาท)</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>สถานะ</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>เลขอ้างอิง</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerPayments.map((payment) => (
                        <tr key={payment.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                          <td style={sx('padding: 12px')}>{fmtDate(payment.date)}</td>
                          <td style={sx('padding: 12px; color: var(--neutral-700)')}>{payment.method}</td>
                          <td style={sx('padding: 12px; color: var(--neutral-700)')}>{payment.description}</td>
                          <td style={sx('padding: 12px')}>
                            {(() => {
                              const paymentPkg = PACKAGES.find((p) => p.id === payment.packageId);
                              if (!paymentPkg) return <span style={sx('color: var(--neutral-400)')}>—</span>;
                              return (
                                <span
                                  style={sx('display: inline-block; cursor: default; color: var(--neutral-700); text-decoration: underline dotted')}
                                  onMouseEnter={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setHoverPackage({ x: rect.left, y: rect.bottom + 8, name: paymentPkg.name, keys: paymentPkg.entitlementKeys });
                                  }}
                                  onMouseLeave={() => setHoverPackage(null)}
                                >
                                  {paymentPkg.name}
                                </span>
                              );
                            })()}
                          </td>
                          <td style={sx('padding: 12px; text-align: right; font-weight: 600')}>{formatMoney(payment.amount)}</td>
                          <td style={sx('padding: 12px; text-align: right')}>
                            {payment.status === 'paid' ? <Badge tone="green">สำเร็จ</Badge> : <Badge tone="red">ไม่สำเร็จ</Badge>}
                          </td>
                          <td style={sx('padding: 12px; text-align: right; color: var(--neutral-400)')}>{payment.invoiceNo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {changePackageOpen && (
        <ChangePackageModal customer={customer} packages={PACKAGES} entitlements={ENTITLEMENTS} todayIso={TODAY_ISO} onConfirm={confirmChangePackage} onClose={() => setChangePackageOpen(false)} />
      )}
      {renewOpen && (
        <RenewCustomerModal customer={customer} packages={PACKAGES} todayIso={TODAY_ISO} onConfirm={confirmRenew} onClose={() => setRenewOpen(false)} />
      )}
      {suspendOpen && (
        <SuspendAccountModal customer={customer} onConfirm={confirmSuspend} onClose={() => setSuspendOpen(false)} />
      )}
      {reactivateOpen && (
        <ReactivateAccountModal customer={customer} onConfirm={confirmReactivate} onClose={() => setReactivateOpen(false)} />
      )}
      {propertiesOpen && (
        <PropertiesModal properties={properties} onClose={() => setPropertiesOpen(false)} />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      {hoverPackage && (
        <div
          role="tooltip"
          style={sx(`position: fixed; left: ${Math.max(12, Math.min(hoverPackage.x, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 268))}px; top: ${hoverPackage.y}px; z-index: 60; width: 256px; background: #FFFFFF; border: 1px solid var(--neutral-200); border-radius: var(--card-radius); box-shadow: var(--card-shadow); padding: 12px 14px; pointer-events: none`)}
        >
          <b style={sx('display: block; font-size: 13px; font-weight: 700; color: var(--neutral-800); margin-bottom: 6px')}>{hoverPackage.name}</b>
          <ul style={sx('margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px')}>
            {hoverPackage.keys.map((k) => (
              <li key={k} style={sx('display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--neutral-700)')}>
                <span style={sx('color: var(--green-700); font-weight: 700')}>✓</span>
                {ENTITLEMENTS.find((e) => e.key === k)?.label ?? k}
              </li>
            ))}
          </ul>
        </div>
      )}
    </AdminLayout>
  );
}
