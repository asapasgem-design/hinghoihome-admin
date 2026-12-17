"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/not-included/customers", label: "ลูกค้า", icon: "chart" },
  { href: "/admin/packages", label: "แพ็กเกจและสิทธิ์", icon: "layers" },
  { href: "/admin/revenue", label: "รายได้", icon: "baht" },
  { href: "/audit", label: "กิจกรรมลูกค้า", icon: "history" },
];

export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="เมนูแอดมิน" className="flex flex-row gap-1 overflow-x-auto md:flex-col">
      {NAV.map((item) => {
        const active = !!pathname && (pathname === item.href || pathname.startsWith(item.href + "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-12 shrink-0 items-center gap-3 rounded-control px-3.5 text-[15px] whitespace-nowrap transition-colors ${
              active ? "bg-navy-700 font-semibold text-brand-yellow" : "font-medium text-line hover:bg-navy-700/60"
            }`}
          >
            <Icon name={item.icon} strokeWidth={1.8} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}
