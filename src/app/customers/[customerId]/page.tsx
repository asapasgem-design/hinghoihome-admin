'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import AdminLayout from '@/components/AdminLayout';
import { sx } from '@/lib/sx';
import { CUSTOMERS, ENTITLEMENTS, PACKAGES, PAYMENTS, TODAY_ISO } from '@/data/customers';
import type { Customer, CustomerStatus } from '@/data/customers';
import {
  addCalendarDuration, buildTeamMembers, cycleProgress, fmtDate, formatMoney, TEAM_STATUS_LABELS,
} from '@/lib/customers';
import type { TeamMember, TeamMemberStatus } from '@/lib/customers';
import {
  Badge, CustomerStatusBadge, PackageBadge, PencilIcon, Toast, Toggle,
} from '@/components/customers-ui';
import { ChangePackageModal } from '@/components/ChangePackageModal';
import type { ChangePackageInput } from '@/components/ChangePackageModal';
import { RenewCustomerModal } from '@/components/RenewCustomerModal';
import type { RenewCustomerInput } from '@/components/RenewCustomerModal';
import { SuspendAccountModal } from '@/components/SuspendAccountModal';
import { ReactivateAccountModal } from '@/components/ReactivateAccountModal';
import { EditEntitlementsModal } from '@/components/EditEntitlementsModal';

type DetailTab = 'package' | 'team' | 'payments';

const STATUS_TONE: Record<TeamMemberStatus, 'green' | 'red' | 'yellow'> = {
  active: 'green',
  linkExpired: 'red',
  pendingConfirm: 'yellow',
  suspended: 'red',
};

const ghostBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 1px solid var(--neutral-300); border-radius: 8px; background: #FFFFFF; color: var(--neutral-700); cursor: pointer';
const primaryBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 0; border-radius: 8px; background: var(--hhh-navy); color: #FFFFFF; cursor: pointer';
const dangerBtnSm = 'font: inherit; font-size: 14px; font-weight: 600; height: 38px; padding: 0 14px; border: 1px solid #FCA5A5; border-radius: 8px; background: #FFFFFF; color: #B91C1C; cursor: pointer';
const btnDisabled = 'opacity: 0.5; cursor: not-allowed;';

function KeyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={sx('display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 13px')}>
      <span style={{ color: 'var(--neutral-500)' }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>{children}</span>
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
  const [editEntitlementsOpen, setEditEntitlementsOpen] = useState(false);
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
  const teamMembers = buildTeamMembers(customer).map((m) => (suspendedMemberIds.has(m.id) ? { ...m, status: 'suspended' as const } : m));

  const updateCustomer = (patch: Partial<Customer>) => setCustomers((prev) => prev.map((c) => (c.id === customer.id ? { ...c, ...patch } : c)));

  const confirmChangePackage = (input: ChangePackageInput) => {
    updateCustomer({ packageId: input.toPackageId });
    setToast(`เปลี่ยนแพ็กเกจของ ${customer.ownerName} เป็นสำเร็จ`);
    setChangePackageOpen(false);
  };

  const confirmRenew = (input: RenewCustomerInput) => {
    const base = customer.renewsAt ?? customer.trialEndsAt ?? TODAY_ISO;
    const nextRenewsAt = addCalendarDuration(base, input.durationValue, input.durationUnit);
    const nextStatus: CustomerStatus = customer.status === 'grace' || customer.status === 'expired' || customer.status === 'pastDue' ? 'active' : customer.status;
    updateCustomer({ renewsAt: nextRenewsAt, trialEndsAt: undefined, status: nextStatus, graceDaysLeft: undefined });
    setToast(`ต่ออายุ ${customer.ownerName} ถึง ${fmtDate(nextRenewsAt)} แล้ว`);
    setRenewOpen(false);
  };

  const confirmSuspend = (reason: string) => {
    updateCustomer({ status: 'suspended', statusBeforeSuspension: customer.status, adminNote: `ระงับ: ${reason}` });
    setToast(`ระงับบัญชี ${customer.ownerName} แล้ว`);
    setSuspendOpen(false);
  };

  const confirmReactivate = () => {
    updateCustomer({ status: customer.statusBeforeSuspension ?? 'active', statusBeforeSuspension: undefined });
    setToast(`เปิดใช้งานบัญชี ${customer.ownerName} แล้ว`);
    setReactivateOpen(false);
  };

  const confirmEditEntitlements = (keys: string[], _reason: string) => {
    const isDefault = keys.length === pkg.entitlementKeys.length && pkg.entitlementKeys.every((k) => keys.includes(k));
    updateCustomer({ customEntitlementKeys: isDefault ? undefined : keys });
    setToast(isDefault ? `รีเซ็ตฟีเจอร์ของ ${customer.ownerName} กลับเป็นค่าเริ่มต้นแล้ว` : `บันทึกฟีเจอร์เฉพาะของ ${customer.ownerName} แล้ว`);
    setEditEntitlementsOpen(false);
  };

  const toggleSuspendMember = (member: TeamMember) => {
    setSuspendedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(member.id)) next.delete(member.id);
      else next.add(member.id);
      return next;
    });
  };

  const isCustomEntitlements = Boolean(customer.customEntitlementKeys);
  const effectiveEntitlementKeys = customer.customEntitlementKeys ?? pkg.entitlementKeys;
  const cycle = cycleProgress(customer, TODAY_ISO);
  const priceDisplay = pkg.yearlyPrice === null ? 'ตามสัญญา' : pkg.yearlyPrice === 0 ? 'ฟรี' : `฿${formatMoney(pkg.yearlyPrice)} / ปี`;
  const coHostMax = Math.max(maxUsers - 1, 0);
  const coHostCount = Math.max(customer.userCount - 1, 0);
  const usagePct = maxUsers > 0 ? Math.min(100, Math.round((customer.userCount / maxUsers) * 100)) : 0;

  const paidPayments = customerPayments.filter((p) => p.status === 'paid');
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
          <span style={sx('width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--purple-100); color: var(--purple-800); display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 700')}>{customer.ownerName.charAt(0)}</span>
          <div>
            <div style={sx('font-size: 20px; font-weight: 700; color: var(--neutral-800)')}>{customer.ownerName}</div>
            <div style={sx('font-size: 12px; color: var(--neutral-500)')}>{customer.email} · {customer.id}</div>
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
          {([['package', 'แพ็คเกจ'], ['team', `ทีมงาน (${teamMembers.length})`], ['payments', 'การชำระเงิน']] as const).map(([key, label]) => (
            <button
              key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key as DetailTab)}
              style={sx(`font: inherit; font-size: 14px; font-weight: 500; line-height: 1.5; min-height: 44px; padding: 0; margin-bottom: -1px; border: 0; border-bottom: 2px solid ${tab === key ? 'var(--neutral-800)' : 'transparent'}; white-space: nowrap; flex-shrink: 0; background: transparent; color: ${tab === key ? 'var(--neutral-800)' : 'var(--neutral-500)'}; cursor: pointer`)}
            >
              {label}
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
                        {cycle.overdue ? `เลยกำหนดมาแล้ว ${cycle.overdueDays} วัน` : `ใช้ไปแล้ว ${cycle.pct}% ของรอบ`}
                      </span>
                    </>
                  ) : (
                    <span style={sx('background: rgba(255,255,255,0.7); border-radius: var(--card-radius); padding: 10px 14px; font-size: 13px; color: var(--neutral-600)')}>แพ็กเกจฟรี ไม่มีรอบการต่ออายุ</span>
                  )}
                  <div style={sx('margin-top: auto; border-top: 1px solid var(--yellow-200); padding-top: 10px; display: flex; flex-direction: column; gap: 6px')}>
                    <KeyRow label="ส่วนลด">ไม่มี</KeyRow>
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
                      {isCustomEntitlements && <Badge tone="purple">ปรับแต่งเฉพาะบัญชีนี้</Badge>}
                    </span>
                    <span style={sx('font-size: 12px; color: var(--neutral-400)')}>สิทธิ์ที่ลูกค้าสามารถใช้งานได้ในแพ็กเกจปัจจุบัน</span>
                  </span>
                  <span style={sx('display: flex; align-items: center; gap: 8px')}>
                    <Badge tone="green">ใช้ได้ {effectiveEntitlementKeys.length} จาก {ENTITLEMENTS.length} ฟีเจอร์</Badge>
                    <button type="button" onClick={() => setEditEntitlementsOpen(true)} style={sx('font: inherit; font-size: 12px; font-weight: 600; height: 32px; padding: 0 12px; border: 1px solid var(--neutral-300); border-radius: 8px; background: #FFFFFF; color: var(--neutral-700); cursor: pointer; display: inline-flex; align-items: center; gap: 6px')}>
                      <PencilIcon /> แก้ไข
                    </button>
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
                  <span style={sx('font-size: 13px; font-weight: 700')}>โควตาผู้ใช้</span>
                  <div style={sx('display: flex; align-items: center; justify-content: space-between; font-size: 14px')}>
                    <span style={{ color: 'var(--neutral-600)' }}>เจ้าของ + Co-host</span>
                    <b style={{ fontFamily: 'monospace' }}>{customer.userCount} / {maxUsers}</b>
                  </div>
                  <div style={sx('height: 8px; border-radius: 999px; background: var(--neutral-100); overflow: hidden')}>
                    <span style={sx(`display: block; height: 100%; border-radius: 999px; background: var(--purple-600); width: ${usagePct}%`)} />
                  </div>
                  <span style={sx('font-size: 12px; color: var(--neutral-400)')}>นับรวมเจ้าของ · Co-host {coHostCount} / {coHostMax} คน</span>
                </div>

                <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 14px; display: flex; flex-direction: column; gap: 8px')}>
                  <span style={sx('font-size: 13px; font-weight: 700')}>ข้อจำกัดและโควตา</span>
                  <KeyRow label="จำนวนตึก/ห้อง">ไม่จำกัด</KeyRow>
                  <KeyRow label="Co-host">{coHostMax} คน (รวมเจ้าของ {maxUsers})</KeyRow>
                  <KeyRow label="Export Excel">ไม่จำกัด</KeyRow>
                  <KeyRow label="Analytics">ไม่จำกัด</KeyRow>
                </div>

                <div style={sx('border: 1px solid var(--neutral-200); border-radius: var(--card-radius); padding: 14px; display: flex; flex-direction: column; gap: 8px')}>
                  <span style={sx('font-size: 13px; font-weight: 700')}>ช่องทางติดต่อ</span>
                  <KeyRow label="เจ้าของ">{customer.ownerName}</KeyRow>
                  <KeyRow label="อีเมล">{customer.email}</KeyRow>
                  <KeyRow label="เบอร์โทร">{customer.phone}</KeyRow>
                  <KeyRow label="รหัส"><span style={{ fontFamily: 'monospace' }}>{customer.id}</span></KeyRow>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'team' && (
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
                    <th scope="col" style={sx('padding: 10px 12px; font-weight: 600')} />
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
                      <td style={sx('padding: 12px')}>
                        <Toggle checked={member.status !== 'suspended'} onChange={() => toggleSuspendMember(member)} label={member.status === 'suspended' ? `เปิดใช้งาน ${member.name}` : `ระงับ ${member.name}`} />
                      </td>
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
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>จำนวน (บาท)</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>สถานะ</th>
                        <th scope="col" style={sx('padding: 10px 12px; font-weight: 600; text-align: right')}>อ้างอิง</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerPayments.map((payment) => (
                        <tr key={payment.id} style={sx('border-top: 1px solid var(--neutral-100)')}>
                          <td style={sx('padding: 12px; font-family: monospace')}>{fmtDate(payment.date)}</td>
                          <td style={sx('padding: 12px; color: var(--neutral-700)')}>{payment.method}</td>
                          <td style={sx('padding: 12px; color: var(--neutral-700)')}>{payment.description}</td>
                          <td style={sx('padding: 12px; text-align: right; font-family: monospace; font-weight: 600')}>{formatMoney(payment.amount)}</td>
                          <td style={sx('padding: 12px; text-align: right')}>
                            {payment.status === 'paid' ? <Badge tone="green">สำเร็จ</Badge> : <Badge tone="red">ไม่สำเร็จ</Badge>}
                          </td>
                          <td style={sx('padding: 12px; text-align: right; font-family: monospace; color: var(--neutral-400)')}>{payment.invoiceNo}</td>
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
      {editEntitlementsOpen && (
        <EditEntitlementsModal customer={customer} pkg={pkg} entitlements={ENTITLEMENTS} onConfirm={confirmEditEntitlements} onClose={() => setEditEntitlementsOpen(false)} />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </AdminLayout>
  );
}
