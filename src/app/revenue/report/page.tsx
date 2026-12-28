import { Suspense } from "react";
import type { Metadata } from "next";
import "../../admin/admin.css";
import { ReportView } from "./ReportView";

export const metadata: Metadata = { title: "รายงานรายได้ · HHH Admin" };

/** อยู่นอก /admin เพื่อไม่ให้มีเมนูข้าง (แบบเดียวกับ /audit/report) */
export default function RevenueReportPage() {
  return (
    <Suspense fallback={null}>
      <ReportView />
    </Suspense>
  );
}
