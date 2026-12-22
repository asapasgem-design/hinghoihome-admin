"use client";

import "./admin.css";
import { usePathname } from "next/navigation";
import TeamLayout from "@/components/AdminLayout";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const active = usePathname().startsWith("/admin/revenue") ? "revenue" : "packages";
  return (
    <TeamLayout active={active}>
      {/* ผู้ใช้คีย์บอร์ดข้ามเมนูไปที่เนื้อหาได้ทันที */}
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-brand-yellow px-4 py-3 font-semibold text-on-yellow focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        ข้ามไปที่เนื้อหา
      </a>
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[1180px] flex-col gap-6 pb-4 font-sans text-ink outline-none">
        {children}
      </main>
    </TeamLayout>
  );
}
