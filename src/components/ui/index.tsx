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
  crumbs?: { label: string; href?: string }[];
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex min-w-65 flex-1 flex-col gap-1">
        {crumbs && crumbs.length > 0 && (
        <nav aria-label="breadcrumb" className="text-[12.5px] text-muted-strong">
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">/</span>}
                {c.href ? (
                  <Link href={c.href} className="text-inherit! underline hover:text-inherit!">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={i === crumbs.length - 1 ? "page" : undefined} className="text-neutral-700">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        )}
        <h1 className="text-2xl leading-tight font-semibold">{title}</h1>
        {description && <p className="text-sm text-muted-strong">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

// ---------- Badges ----------

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cx("inline-block rounded-md px-2.5 py-0.5 text-xs leading-normal font-medium whitespace-nowrap", className)}>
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
  primary: "bg-brand-yellow text-neutral-800! hover:text-neutral-800! font-semibold hover:brightness-95",
  secondary: "border border-neutral-200 bg-surface text-neutral-800! hover:text-neutral-800! font-semibold hover:bg-page",
  danger: "bg-danger text-white! hover:text-white! font-semibold hover:bg-danger-strong",
  navy: "bg-navy-900 text-white! hover:text-white! font-semibold hover:bg-navy-700",
  link: "px-3! text-link! font-semibold underline hover:text-link-hover!",
};

const btnBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm transition disabled:cursor-not-allowed disabled:bg-line disabled:text-muted! disabled:border-0";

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
          "flex size-[34px] items-center justify-center rounded-lg border border-neutral-300 bg-white hover:bg-page",
          tone === "danger" ? "text-danger! hover:text-danger!" : "text-neutral-700! hover:text-neutral-700!",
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
          "ui-select h-11 w-full cursor-pointer appearance-none items-center rounded-xl border bg-surface pr-10 pl-4 text-sm text-ink",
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
    <label className={cx("flex h-11 min-w-60 flex-1 items-center gap-2 rounded-xl border border-line-input bg-surface px-4 focus-within:border-brand-focus", className)}>
      <Icon name="search" size={18} strokeWidth={2} className="text-muted" />
      <input type="search" aria-label={label} className="ds-bare flex-1 bg-transparent text-sm outline-none" {...p} />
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
  "flex min-h-9 min-w-10 items-center justify-center border-l border-line-input px-3 py-1.5 text-sm leading-normal font-medium transition first:border-l-0 disabled:cursor-not-allowed disabled:opacity-50";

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
      className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3.5 text-sm"
    >
      <p className="text-neutral-700">
        แสดง {from}–{to} จาก {total} รายการ
      </p>
      <div className="flex overflow-hidden rounded-control border border-line-input">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1}
          aria-label="หน้าก่อนหน้า"
          className={`${pageBtn} bg-surface text-neutral-500 hover:bg-page hover:text-neutral-800`}
        >
          <Icon name="chevronRight" size={16} className="rotate-180" />
        </button>
        {pageItems(current, count).map((item, i) =>
          item === "…" ? (
            <span key={`gap-${i}`} aria-hidden="true" className={`${pageBtn} text-neutral-500`}>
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
                  ? `${pageBtn} bg-brand-50 text-yellow-800`
                  : `${pageBtn} bg-surface text-neutral-500 hover:bg-page hover:text-neutral-800`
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
          className={`${pageBtn} bg-surface text-neutral-500 hover:bg-page hover:text-neutral-800`}
        >
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </nav>
  );
}

// ---------- Surfaces & states ----------

export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={cx("overflow-hidden rounded-card border border-line bg-surface shadow-card", className)} {...p} />;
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
