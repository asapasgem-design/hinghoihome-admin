import "./admin.css";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-page font-sans text-ink md:flex-row">
      {/* ผู้ใช้คีย์บอร์ดข้ามเมนูไปที่เนื้อหาได้ทันที */}
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-brand-yellow px-4 py-3 font-semibold text-on-yellow focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        ข้ามไปที่เนื้อหา
      </a>
      <AdminSidebar />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 pt-6 pb-16 outline-none sm:px-7 sm:pt-7">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
