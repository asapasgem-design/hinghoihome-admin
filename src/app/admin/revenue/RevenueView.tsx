"use client";

import Link from "next/link";
import { useState } from "react";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { DailyRevenue, MonthlyRevenue, PackageDef, PackageKey, Payment } from "@/lib/data/types";
import { formatBaht, formatThaiDate } from "@/lib/format";
import { PACKAGE_COLORS, activePackages, packageBadge, packagePriceText } from "@/lib/domain";
import { Button, Card, EmptyState, ErrorState, LoadingState, PackageBadge, PageHeader } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { FIXED_SERIES, RevenueChart, type MonthPoint, type Series } from "./RevenueChart";
import { DownloadModal } from "./DownloadModal";
import { PeriodPicker } from "./PeriodPicker";
import { inPeriod, periodDates, periodLabel, prevPeriod, type Period } from "./period";
import { TYPE_LABEL, filterPayments, sumRecord, summarize } from "./report";
import { Modal } from "@/components/ui/Modal";

interface Data {
  months: MonthlyRevenue[];
  days: DailyRevenue[];
  payments: Payment[];
  pkgs: PackageDef[];
}

async function load(): Promise<Data> {
  const [months, days, payments, pkgs] = await Promise.all([
    api.getMonthlyRevenue(),
    api.getDailyRevenue(),
    api.listPayments(),
    api.listPackages(),
  ]);
  return { months, days, payments, pkgs };
}

const TZ = "Asia/Bangkok";
const monthShort = new Intl.DateTimeFormat("th-TH", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });
/** "1 มกราคม 2569" */
const dayLong = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const toDate = (ym: string) => new Date(`${ym}-01T00:00:00Z`);
/** "1 ต.ค. 2569 – 12 พ.ย. 2569" */
const datesText = (p: Period) => periodDates(p, api.now()).map(formatThaiDate).join(" – ");

export function RevenueView() {
  const query = useQuery(load);
  const today = new Date(api.now());
  const yearStart = new Date(`${api.now().slice(0, 4)}-01-01T00:00:00+07:00`);
  // ช่วงเวลาเดียวใช้ทั้งหน้า (KPI, กราฟ, ตารางสรุป, รายการชำระ) · เริ่มที่ปีปัจจุบัน
  const [period, setPeriod] = useState<Period>({ kind: "year", key: api.now().slice(0, 4) });
  const [downloading, setDownloading] = useState(false);

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Admin" }, { label: "รายได้" }]}
        title="รายได้แยกตามแพ็กเกจ"
        description={
          <>
            <span className="block">คำนวณจากราคาที่ลูกค้าชำระจริงหลังหักส่วนลด · ข้อมูลตัวอย่าง</span>
            <span className="block text-sm text-muted">
              ข้อมูลวันที่ {dayLong.format(yearStart)} – {dayLong.format(today)}
            </span>
          </>
        }
        actions={
          query.status === "success" && (
            <>
              <PeriodPicker value={period} onChange={setPeriod} yms={query.data.months.map((m) => m.month)} />
              <Button
                variant="primary"
                onClick={() => setDownloading(true)}
              >
                <Icon name="download" size={18} />
                ดาวน์โหลดรายงาน
              </Button>
            </>
          )
        }
      />
      {query.status === "loading" && (
        <Card>
          <LoadingState label="กำลังโหลดข้อมูลรายได้…" rows={7} />
        </Card>
      )}
      {query.status === "error" && (
        <Card>
          <ErrorState error={query.error} onRetry={query.reload} />
        </Card>
      )}
      {query.status === "success" && <Loaded data={query.data} period={period} />}
      {query.status === "success" && downloading && <DownloadModal initialPeriod={period} {...query.data} onClose={() => setDownloading(false)} />}
    </>
  );
}

function Loaded({ data, period }: { data: Data; period: Period }) {
  const { months, days, payments, pkgs } = data;

  // ยอดเงินล็อกตามราคา ณ วันที่ชำระ (ไม่คูณราคาปัจจุบัน)
  const points: MonthPoint[] = months.map((m) => {
    const d = toDate(m.month);
    return { label: monthShort.format(d), full: monthLong.format(d), values: m.amount, total: sumRecord(m.amount) };
  });

  const nowIso = api.now();
  const cur = Math.max(0, months.findIndex((m) => m.month === nowIso.slice(0, 7)));
  const idx = months.map((m, i) => (inPeriod(period, m.month) ? i : -1)).filter((i) => i >= 0);
  const range = idx.map((i) => months[i]);
  const last = idx[idx.length - 1] ?? cur;

  // กราฟ: รายเดือน → แท่งรายวันของเดือนนั้น · ไตรมาส/ปี → แท่งรายเดือนในช่วง
  // timeline ทั้งหมด (ไว้หา "ก่อนหน้า" ของแท่งแรก) + ช่วงที่แสดง [start, end]
  const daily = period.kind === "month";
  const timeline = daily
    ? days.map((d) => ({
        point: { label: String(Number(d.date.slice(8))), full: formatThaiDate(`${d.date}T00:00:00+07:00`), values: d.amount, total: sumRecord(d.amount) },
        count: d.count,
      }))
    : points.map((p, i) => ({ point: p, count: months[i].count }));
  const inView = daily ? days.map((d, i) => (d.date.startsWith(period.key) ? i : -1)).filter((i) => i >= 0) : idx;
  const start = inView[0] ?? 0;
  const end = inView[inView.length - 1] ?? timeline.length - 1;
  const unit = daily ? "วัน" : "เดือน";

  // เปลี่ยนช่วง → เลือกแท่งล่าสุดของช่วง
  const [selected, setSelected] = useState(end);
  const [seenKey, setSeenKey] = useState(period.key);
  const changed = seenKey !== period.key;
  if (changed) {
    setSeenKey(period.key);
    setSelected(end);
  }
  // render นี้ยังเห็นค่าเก่า (index ของ timeline อีกแบบ) → ใช้แท่งล่าสุดของช่วงใหม่ไปก่อน
  const at = changed ? end : selected;

  // ---------- KPI ----------
  const rev = (k: PackageKey) => range.reduce((t, m) => t + (m.amount[k] ?? 0), 0);


  const revKeys = [...new Set(months.flatMap((m) => Object.keys(m.amount)))];
  // เส้น/รายละเอียดต่อแพ็กเกจ: ทุกแพ็กเกจที่มีรายได้ (รวมแพ็กเกจที่แอดมินสร้างเพิ่มหรือลบแล้ว) เรียงตามลำดับแพ็กเกจ
  const earning = new Set(revKeys.filter((k) => months.some((m) => (m.amount[k] ?? 0) > 0)));
  const ordered = [...activePackages(pkgs), ...pkgs.filter((p) => p.deletedAt)].filter((p) => earning.has(p.key));
  const series: Series[] = [
    ...ordered.map((p) => {
      const fixed: Partial<Series> | undefined = FIXED_SERIES[p.key];
      return { key: p.key, name: p.name, color: fixed?.color ?? PACKAGE_COLORS[p.color]?.bar ?? "#9CA3AF", dash: fixed?.dash, note: fixed?.note };
    }),
    // รายได้ของ key ที่ไม่มีนิยามแพ็กเกจแล้ว — ยังแสดงเพื่อให้ยอดแยกรวมได้เท่ายอดรวม
    ...[...earning].filter((k) => !pkgs.some((p) => p.key === k)).map((k) => ({ key: k, name: k, color: "#9CA3AF" })),
  ];
  const topKey = revKeys.reduce<PackageKey | null>((a, k) => (a === null || rev(k) > rev(a) ? k : a), null);
  const topRev = topKey ? rev(topKey) : 0;

  // จำนวนแพ็กเกจที่ขายได้ = จำนวนรายการชำระในช่วง เทียบกับช่วงก่อนหน้าประเภทเดียวกัน
  const soldIn = (p: Period) => months.filter((m) => inPeriod(p, m.month)).reduce((t, m) => t + sumRecord(m.count), 0);
  const sold = soldIn(period);
  const before = prevPeriod(period);
  const soldPrev = soldIn(before.period);
  const revIn = (p: Period) => months.filter((m) => inPeriod(p, m.month)).reduce((t, m) => t + sumRecord(m.amount), 0);
  const revTotal = revIn(period);
  const revPrev = revIn(before.period);

  const kpis: { label: string; v: string; hint: string; note?: string; trend?: { pct: number | null; vs: string } }[] = [
    {
      // ยอดรวมของช่วงที่เลือก (เดือน/ไตรมาส/ปี) เทียบกับช่วงก่อนหน้าประเภทเดียวกัน
      label: `รายได้ ${periodLabel(period)}`,
      v: formatBaht(revTotal),
      hint: datesText(period),
      trend: { pct: revPrev ? Math.round(((revTotal - revPrev) / revPrev) * 100) : null, vs: before.vs },
    },
    {
      // นับเป็นจำนวน Account ID (ไม่ใช่จำนวนแพ็กเกจ) ณ วันสุดท้ายของช่วงที่เลือก (ถ้าช่วงยังไม่จบ = ณ วันนี้)
      label: "จำนวนลูกค้า (Account ID)",
      v: `${months[last].accounts.toLocaleString("en-US")} ราย`,
      hint: "จำนวน Account ID ทั้งหมด",
      note: `ณ ${formatThaiDate(periodDates(period, nowIso)[1])}`,
    },
    {
      label: "จำนวนแพ็กเกจที่ขายได้",
      v: `${sold.toLocaleString("en-US")} แพ็กเกจ`,
      hint: datesText(period),
      trend: { pct: soldPrev ? Math.round(((sold - soldPrev) / soldPrev) * 100) : null, vs: before.vs },
    },
    {
      label: "แพ็กเกจที่ทำรายได้สูงสุด",
      v: topKey && topRev ? packageBadge(topKey).label : "—",
      hint: topKey && topRev ? formatBaht(topRev) : "ยังไม่มีรายได้ในช่วงนี้",
      note: datesText(period),
    },
  ];

  const sel = timeline[at].point;
  const prev = at > 0 ? timeline[at - 1].point.total : 0;
  const diff = at > 0 && prev ? Math.round(((sel.total - prev) / prev) * 100) : null;
  const selCounts = timeline[at].count;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex flex-col gap-1.5 rounded-card border border-line bg-surface px-5 py-4.5">
            <span className="text-sm text-muted-strong">{k.label}</span>
            <span className="text-[22px] leading-tight font-bold sm:text-[26px]">{k.v}</span>
            <span className="text-[13px] text-muted">{k.hint}</span>
            {k.note && <span className="text-[13px] text-muted">{k.note}</span>}
            {k.trend?.pct != null && (
              <span className={`text-[13px] font-semibold ${k.trend.pct >= 0 ? "text-success" : "text-danger"}`}>
                {k.trend.pct >= 0 ? "+" : "−"}
                {Math.abs(k.trend.pct)}% จาก{k.trend.vs}
              </span>
            )}
          </div>
        ))}
      </div>

      <section aria-label="กราฟรายได้รายเดือน" className="flex flex-wrap gap-5 rounded-card border border-line bg-surface p-5.5">
        <div className="min-w-0 flex-[999_1_560px]">
          <RevenueChart
            points={timeline.slice(start, end + 1).map((t) => t.point)}
            series={series}
            selected={at - start}
            onSelect={(i) => setSelected(i + start)}
            title={`${daily ? "รายได้รายวัน" : "รายได้รายเดือน"} ${periodLabel(period)}`}
            unit={unit}
          />
        </div>
        <aside aria-live="polite" className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5 self-start rounded-control bg-page p-4.5">
          <span className="text-[13px] text-muted">{sel.full}</span>
          <span className="text-[26px] font-bold">{formatBaht(sel.total)}</span>
          <span className="text-[13px] text-muted-strong">
            {at === 0 ? `ไม่มีข้อมูล${unit}ก่อนหน้า` : diff === null ? `${unit}ก่อนหน้าไม่มีรายได้` : `${diff >= 0 ? "+" : ""}${diff}% จาก${unit}ก่อน`}
          </span>
          <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
            {series.map((s) => (
              <div key={s.key} className="flex items-start gap-2 text-sm">
                <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />
                <span className="flex flex-1 flex-col">
                  <span className="whitespace-nowrap">{s.name}</span>
                  <span className="text-xs text-muted">{selCounts[s.key] ?? 0} รายการ</span>
                </span>
                <span className="text-right font-semibold whitespace-nowrap">{formatBaht(sel.values[s.key] ?? 0)}</span>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <PackageSummary range={range} pkgs={pkgs} label={periodLabel(period)} />

      <PaymentsTable payments={payments} pkgs={pkgs} period={period} />
    </>
  );
}

function PackageSummary({ range, pkgs, label }: { range: MonthlyRevenue[]; pkgs: PackageDef[]; label: string }) {
  const s = summarize(range, pkgs);
  const n = (v: number) => (v ? `${v.toLocaleString("en-US")} ราย` : "—");

  return (
    <Card aria-labelledby="sum-title">
      <div className="flex flex-col gap-0.5 border-b border-line px-5.5 py-4">
        <h2 id="sum-title" className="text-lg font-semibold">สรุปรายได้ตามแพ็กเกจ</h2>
        <span className="text-[13px] text-muted">{label}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-215 table-fixed text-sm">
          <thead className="bg-page text-left text-[13px] font-semibold text-muted-strong">
            <tr className="border-b border-line">
              <th scope="col" className="px-5.5 py-3">แพ็กเกจ</th>
              <th scope="col" className="px-3 py-3">ราคาแพ็กเกจ</th>
              <th scope="col" className="px-3 py-3 text-right">ลูกค้าที่จ่ายเงิน</th>
              <th scope="col" className="px-3 py-3 text-right">ทดลองใช้งาน</th>
              <th scope="col" className="px-3 py-3 text-right">ไม่ต่ออายุ</th>
              <th scope="col" className="px-3 py-3 text-right">รายได้</th>
              <th scope="col" className="px-5.5 py-3">สัดส่วนรายได้</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.pkg.key} className="border-b border-line-soft">
                <td className="px-5.5 py-3">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <PackageBadge pkg={r.pkg.key} />
                    {r.pkg.deletedAt && <span className="rounded-full bg-line-soft px-2 text-xs text-muted-strong">ลบแล้ว</span>}
                  </span>
                </td>
                <td className="px-3 py-3">{packagePriceText(r.pkg)}</td>
                <td className="px-3 py-3 text-right">{n(r.payers)}</td>
                <td className="px-3 py-3 text-right">{n(r.trials)}</td>
                <td className="px-3 py-3 text-right">{n(r.lapsed)}</td>
                <td className="px-3 py-3 text-right font-semibold">{formatBaht(r.revenue)}</td>
                <td className="px-5.5 py-3">
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-2 max-w-35 flex-1 overflow-hidden rounded-full bg-line-soft">
                      <span className="block h-full rounded-full" style={{ width: `${r.pct}%`, background: PACKAGE_COLORS[r.pkg.color]?.bar ?? "#9CA3AF" }} />
                    </span>
                    {r.pct}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold">
              <th scope="row" className="px-5.5 py-3 text-left">รวม</th>
              <td />
              <td className="px-3 py-3 text-right">{s.payers.toLocaleString("en-US")} ราย</td>
              <td className="px-3 py-3 text-right">{s.trials.toLocaleString("en-US")} ราย</td>
              <td className="px-3 py-3 text-right">{s.lapsed} ราย</td>
              <td className="px-3 py-3 text-right">{formatBaht(s.total)}</td>
              <td className="px-5.5 py-3">{s.total ? "100%" : "—"}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-line px-5.5 py-3 text-[13px] text-muted">
        ลูกค้าที่ทดลองใช้งาน นับ ณ วันสุดท้ายของช่วง
      </p>
    </Card>
  );
}

const PREVIEW = 5;

function PaymentRows({ rows, pkgs }: { rows: Payment[]; pkgs: PackageDef[] }) {
  return (
    <table className="w-full min-w-225 text-sm">
      <thead className="bg-page text-left text-[13px] font-semibold text-muted-strong">
        <tr className="border-b border-line">
          <th scope="col" className="px-5.5 py-3">วันที่</th>
          <th scope="col" className="px-3 py-3">Account</th>
          <th scope="col" className="px-3 py-3">ประเภท</th>
          <th scope="col" className="px-3 py-3">แพ็กเกจ</th>
          <th scope="col" className="px-3 py-3">ราคาแพ็กเกจ</th>
          <th scope="col" className="px-3 py-3 text-right">ส่วนลด</th>
          <th scope="col" className="px-3 py-3 text-right">ชำระจริง</th>
          <th scope="col" className="px-5.5 py-3">ช่องทาง</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => {
          const name = api.accountName(p.accountId);
          const known = name !== p.accountId && api.accountExists(p.accountId);
          const def = pkgs.find((x) => x.key === p.package);
          return (
            <tr key={p.id} className="border-b border-line-soft last:border-0">
              <td className="px-5.5 py-3 whitespace-nowrap">{formatThaiDate(p.paidAt)}</td>
              <td className="px-3 py-3">
                {known ? (
                  <Link href={`/admin/customers/${p.accountId}`} className="block font-medium">{name}</Link>
                ) : (
                  <span className="block font-medium">{name}</span>
                )}
                <span className="text-xs text-muted">{p.accountId}</span>
              </td>
              <td className="px-3 py-3 whitespace-nowrap">{TYPE_LABEL[p.type]}</td>
              <td className="px-3 py-3">{def?.name ?? p.package}</td>
              <td className="px-3 py-3 whitespace-nowrap">{def ? packagePriceText(def) : "—"}</td>
              <td className="px-3 py-3 text-right">{p.discount ? formatBaht(p.discount) : "—"}</td>
              <td className="px-3 py-3 text-right font-semibold">{formatBaht(p.amount)}</td>
              <td className="px-5.5 py-3 whitespace-nowrap">{p.method ?? "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function PaymentsTable({ payments, pkgs, period }: { payments: Payment[]; pkgs: PackageDef[]; period: Period }) {
  const [all, setAll] = useState(false);
  const rows = filterPayments(payments, period);

  return (
    <Card aria-labelledby="tx-title">
      <div className="flex flex-col gap-0.5 border-b border-line px-5.5 py-4">
        <h2 id="tx-title" className="text-lg font-semibold">รายการชำระเงิน</h2>
        <span className="text-[13px] text-muted">{periodLabel(period)}</span>
      </div>
      <div className="overflow-x-auto">
        <PaymentRows rows={rows.slice(0, PREVIEW)} pkgs={pkgs} />
        {rows.length === 0 && <EmptyState>ไม่มีรายการชำระในช่วงนี้</EmptyState>}
      </div>
      {rows.length > PREVIEW && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-5.5 py-3">
          <span className="text-[13px] text-muted">แสดง {PREVIEW} จาก {rows.length} รายการ</span>
          <Button variant="link" onClick={() => setAll(true)}>ดูรายการทั้งหมด ({rows.length})</Button>
        </div>
      )}
      <Modal
        open={all}
        onClose={() => setAll(false)}
        wide
        title="รายการชำระทั้งหมด"
        description={`${periodLabel(period)} · ${rows.length} รายการ`}
        footer={<Button onClick={() => setAll(false)} className="ml-auto">ปิด</Button>}
      >
        <div className="-mx-5.5 overflow-x-auto">
          <PaymentRows rows={rows} pkgs={pkgs} />
        </div>
      </Modal>
    </Card>
  );
}
