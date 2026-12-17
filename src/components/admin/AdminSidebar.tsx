import Image from "next/image";
import { Suspense } from "react";
import { ActiveNav, NavLinks } from "./AdminNav";

export function AdminSidebar() {
  return (
    <aside className="flex w-full flex-col gap-5 bg-navy-900 px-3.5 py-5 md:sticky md:top-0 md:h-screen md:w-62 md:shrink-0">
      <div className="flex flex-col gap-2 px-2">
        {/* โลโก้ตัวอักษรขาวสำหรับพื้นกรมท่า (SVG ห่อภาพความละเอียดสูง) */}
        <Image src="/hhh-logo-light.svg" alt="Hinghoihome" width={163} height={30} unoptimized priority />
        <span className="self-start rounded-full bg-brand-yellow px-2.5 py-0.5 text-xs font-semibold text-on-yellow">
          Admin Portal · ทีมงาน HHH
        </span>
      </div>

      {/* pathname มีเฉพาะตอน runtime → แสดงเมนูแบบไม่มี active ระหว่าง prerender */}
      <Suspense fallback={<NavLinks pathname={null} />}>
        <ActiveNav />
      </Suspense>

      <div className="mt-auto hidden items-center gap-2.5 border-t border-navy-700 px-2 pt-3 md:flex">
        <span className="flex size-9 items-center justify-center rounded-full bg-info-soft text-sm font-semibold text-[#1E3A8A]">
          A
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-medium text-white">Admin A</span>
          <span className="text-xs text-[#9CA3AF]">ทีม Sales &amp; Support</span>
        </span>
      </div>
    </aside>
  );
}
