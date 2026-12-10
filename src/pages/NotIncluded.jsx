import { Link, useParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import { sx } from '../lib/sx.js';

const NAMES = {
  customers: ['บัญชีลูกค้า', 'customers'],
  'customers-active': ['บัญชีลูกค้า: กรอง Active', 'customers'],
  'customers-grace': ['บัญชีลูกค้า: กรอง Grace', 'customers'],
  customer: ['รายละเอียดลูกค้า', 'customers'],
  leads: ['คำขอติดต่อ Enterprise', 'customers'],
  packages: ['จัดการแพ็คเกจ', 'packages'],
  revenue: ['รายได้', 'revenue'],
  accounts: ['จัดการบัญชี Admin', 'accounts'],
};

export default function NotIncluded() {
  const { page } = useParams();
  const [title, active] = NAMES[page] || ['หน้านี้', 'overview'];
  return (
    <AdminLayout active={active} mainStyle="flex: 999 1 560px; min-width: 0; padding: 32px 36px 48px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px">
      <h1 style={sx('margin: 0; font-size: 28px; font-weight: 600')}>{title}</h1>
      <div role="status" style={sx('background: #FFFFFF; border: 1px dashed #D1D5DB; border-radius: 12px; padding: 24px; font-size: 15px; color: #374151; max-width: 640px')}>
        หน้านี้ไม่ได้รวมอยู่ในโปรเจกต์นี้ โปรเจกต์นี้มีเฉพาะหน้า <b>ภาพรวม</b> และ <b>ประวัติการแก้ไข</b>
        <div style={sx('display: flex; gap: 16px; margin-top: 16px; font-weight: 600')}>
          <Link to="/">← ภาพรวม</Link>
          <Link to="/audit">ประวัติการแก้ไข →</Link>
        </div>
      </div>
    </AdminLayout>
  );
}
