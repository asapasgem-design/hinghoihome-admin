import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import Audit from './pages/Audit.jsx';
import AuditReport from './pages/AuditReport.jsx';
import NotIncluded from './pages/NotIncluded.jsx';
import Login from './pages/Login.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/audit" element={<Audit />} />
      <Route path="/audit/report" element={<AuditReport />} />
      <Route path="/login" element={<Login />} />
      {/* หน้าที่มีลิงก์ถึงแต่ไม่ได้รวมในโปรเจกต์นี้ */}
      <Route path="/not-included/:page" element={<NotIncluded />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
