import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { STATUS_BADGE, packageBadge } from "@/lib/domain";
import type { AccountStatus, PackageKey } from "@/lib/data/types";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- Page header ----------

export function PageHeader({
  crumbs,
  title,
  description,
  actions,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex min-w-65 flex-1 flex-col gap-1">
        <nav aria-label="breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true">›</span>}
                {c.href ? (
                  <Link href={c.href} className="text-muted hover:text-link">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="text-[28px] leading-tight font-bold">{title}</h1>
        {description && <p className="text-[15px] text-muted-strong">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

// ---------- Badges ----------

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap", className)}>
      {children}
    </span>
  );
}

export function PackageBadge({ pkg }: { pkg: PackageKey }) {
  const b = packageBadge(pkg);
  return <Pill className={b.className}>{b.label}</Pill>;
}

export function StatusBadge({ status }: { status: AccountStatus }) {
  const b = STATUS_BADGE[status];
  return <Pill className={b.className}>{b.label}</Pill>;
}

// ---------- Buttons ----------

type Variant = "primary" | "secondary" | "danger" | "navy" | "link";

const BTN: Record<Variant, string> = {
  primary: "bg-brand-yellow text-on-yellow! font-semibold hover:brightness-95",
  secondary: "border border-line-input bg-surface text-ink! font-medium hover:bg-page",
  danger: "bg-danger text-white! font-semibold hover:bg-danger-strong",
  navy: "bg-navy-900 text-white! font-semibold hover:bg-navy-700",
  link: "px-3! text-link font-semibold underline hover:text-link-hover",
};

const btnBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control px-4.5 text-[15px] transition disabled:cursor-not-allowed disabled:bg-line disabled:text-muted disabled:border-0";

export function Button({ variant = "secondary", className, ...p }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={cx(btnBase, BTN[variant], className)} {...p} />;
}

export function ButtonLink({ variant = "secondary", className, ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(btnBase, BTN[variant], className)} {...p} />;
}

/** ปุ่มไอคอนอย่างเดียว — บังคับ label (ใช้เป็น aria-label + tooltip) */
export function IconLink({
  href,
  icon,
  label,
  tone = "default",
}: {
  href: string;
  icon: IconName;
  label: string;
  tone?: "default" | "danger";
}) {
  return (
    <span className="group relative inline-flex">
      <Link
        href={href}
        aria-label={label}
        className={cx(
          "flex size-11 items-center justify-center rounded-[10px] border border-line bg-surface hover:bg-page",
          tone === "danger" ? "text-danger" : "text-navy-700",
        )}
      >
        <Icon name={icon} size={18} />
      </Link>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md bg-navy-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

// ---------- Form controls ----------

export function Select({
  label,
  active,
  className,
  children,
  ...p
}: ComponentProps<"select"> & { label: string; active?: boolean }) {
  return (
    <span className={cx("relative block min-w-45", className)}>
      <select
        aria-label={label}
        className={cx(
          // items-center: ใน Chromium ช่องเป็น flex (base-select) — จัดข้อความกึ่งกลางแนวตั้ง
          "ui-select h-11 w-full cursor-pointer appearance-none items-center rounded-control border bg-surface pr-10 pl-3.5 text-[15px] text-ink",
          active ? "border-navy-900" : "border-line-input",
        )}
        {...p}
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        size={18}
        strokeWidth={2}
        className="pointer-events-none absolute top-3.25 right-3.5 text-muted-strong"
      />
    </span>
  );
}

export function SearchInput({ label, className, ...p }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={cx("flex h-11 min-w-60 flex-1 items-center gap-2 rounded-control border border-line-input bg-surface px-3.5 focus-within:border-navy-900", className)}>
      <Icon name="search" size={18} strokeWidth={2} className="text-muted" />
      <input type="search" aria-label={label} className="flex-1 bg-transparent text-[15px] outline-none" {...p} />
    </label>
  );
}

// ---------- Pagination ----------

/** หน้าที่ต้องแสดง: หน้าแรก, หน้าสุดท้าย, รอบๆ หน้าปัจจุบัน ที่เหลือเป็น "…" */
function pageItems(page: number, count: number): (number | "…")[] {
  const keep = new Set([1, count, page - 1, page, page + 1].filter((n) => n >= 1 && n <= count));
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

const pageBtn =
  "flex h-9 min-w-9 items-center justify-center rounded-control px-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40";

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number; // 1-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), count);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);

  return (
    <nav
      aria-label="การแบ่งหน้า"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-sm"
    >
      <p className="text-muted-strong">
        แสดง {from}–{to} จาก {total} รายการ
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1}
          aria-label="หน้าก่อนหน้า"
          className={`${pageBtn} border border-line bg-surface text-navy-700 hover:bg-page`}
        >
          <Icon name="chevronRight" size={16} className="rotate-180" />
        </button>
        {pageItems(current, count).map((item, i) =>
          item === "…" ? (
            <span key={`gap-${i}`} aria-hidden="true" className="px-2 text-muted">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-label={`หน้า ${item}`}
              aria-current={item === current ? "page" : undefined}
              className={
                item === current
                  ? `${pageBtn} bg-navy-900 font-semibold text-white`
                  : `${pageBtn} border border-line bg-surface text-navy-700 hover:bg-page`
              }
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(current + 1)}
          disabled={current >= count}
          aria-label="หน้าถัดไป"
          className={`${pageBtn} border border-line bg-surface text-navy-700 hover:bg-page`}
        >
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  );
}

// ---------- Surfaces & states ----------

export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={cx("overflow-hidden rounded-card border border-line bg-surface", className)} {...p} />;
}

export function LoadingState({ label = "กำลังโหลดข้อมูล…", rows = 5 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3 p-5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-line-soft" />
      ))}
    </div>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 p-9 text-center text-muted">
      <p>{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 p-9 text-center">
      <span className="flex size-11 items-center justify-center rounded-control bg-danger-soft text-danger-strong">
        <Icon name="warning" size={22} />
      </span>
      <p className="font-semibold">โหลดข้อมูลไม่สำเร็จ</p>
      <p className="text-sm text-muted-strong">{error.message}</p>
      {onRetry && (
        <Button onClick={onRetry}>
          <Icon name="refresh" size={18} /> ลองอีกครั้ง
        </Button>
      )}
    </div>
  );
}
