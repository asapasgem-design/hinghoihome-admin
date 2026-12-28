"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";
import { CUSTOMERS } from "@/data/customers";
import * as api from "@/lib/data/api";
import { useQuery } from "@/lib/data/useQuery";
import type { DailyRevenue, FeatureDef, MonthlyRevenue, PackageDef, PackageKey, Payment } from "@/lib/data/types";
import { formatBaht, formatThaiDate } from "@/lib/format";
import { PACKAGE_COLORS, activePackages, packageBadge, packagePriceText } from "@/lib/domain";
import { Button, Card, EmptyState, ErrorState, LoadingState, PackageBadge, PageHeader, Pill } from "@/components/ui";
import { FIXED_SERIES, RevenueChart, type MonthPoint, type Series } from "./RevenueChart";
import { DownloadModal, type ExportFormat } from "./DownloadModal";
import { ExportMenu } from "./ExportMenu";
import { loadRevenue, type RevenueData } from "./load";
import { PeriodPicker } from "./PeriodPicker";
import { inPeriod, periodDates, periodLabel, prevPeriod, type Period } from "./period";
import { TYPE_LABEL, filterPayments, sumRecord, summarize } from "./report";
import { Modal } from "@/components/ui/Modal";

const TZ = "Asia/Bangkok";
const monthShort = new Intl.DateTimeFormat("th-TH", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });
/** "1 มกราคม 2569" */
const dayLong = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const toDate = (ym: string) => new Date(`${ym}-01T00:00:00Z`);
/** "1–12 ต.ค. 2569" */
const dayRange = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
/** "1 ต.ค. 2569 – 12 พ.ย. 2569" */
const datesText = (p: Period) => periodDates(p, api.now()).map(formatThaiDate).join(" – ");
/** "ตั้งแต่ 1 พ.ย. 2569 ถึง 12 พ.ย. 2569" */
const rangeText = (p: Period) => `ตั้งแต่ ${periodDates(p, api.now()).map(formatThaiDate).join(" ถึง ")}`;

export function RevenueView() {
  const query = useQuery(loadRevenue);
  const today = new Date(api.now());
  const yearStart = new Date(`${api.now().slice(0, 4)}-01-01T00:00:00+07:00`);
  // ช่วงเวลาเดียวใช้ทั้งหน้า (KPI, กราฟ, ตารางสรุป, รายการชำระ) · เริ่มที่ปีปัจจุบัน
  const [period, setPeriod] = useState<Period>({ kind: "year", key: api.now().slice(0, 4) });
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  return (
    <>
      <PageHeader
        title="รายได้"
        description={
          <>
            <span className="block">สรุปรายได้แยกตามแพ็กเกจ คำนวณจากราคาที่ลูกค้าชำระจริงหลังหักส่วนลด · ข้อมูลตัวอย่าง</span>
            <span className="block text-sm text-muted-strong">
              ข้อมูลวันที่ {dayLong.format(yearStart)} – {dayLong.format(today)}
            </span>
          </>
        }
        actions={
          query.status === "success" && (
            <>
              <PeriodPicker value={period} onChange={setPeriod} yms={query.data.months.map((m) => m.month)} />
              <ExportMenu onPick={setExporting} />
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
      {query.status === "success" && exporting && <DownloadModal format={exporting} initialPeriod={period} {...query.data} onClose={() => setExporting(null)} />}
    </>
  );
}

function Loaded({ data, period }: { data: RevenueData; period: Period }) {
  const { months, days, payments, pkgs, features } = data;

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

  // กราฟ: รายเดือน → แท่งรายสัปดาห์ กดแล้วดูรายวัน · ไตรมาส/ปี → แท่งรายเดือนในช่วง
  const daily = period.kind === "month";
  const [drill, setDrill] = useState<{ period: string; week: number } | null>(null);
  const week = daily && drill?.period === period.key ? drill.week : null; // เปลี่ยนช่วง → กลับมารายสัปดาห์
  const weekly = daily && week === null;
  const [pick, setPick] = useState<string | null>(null);

  // สัปดาห์ของเดือน: 1–7, 8–14, 15–21, 22–28, 29–สิ้นเดือน
  const weekOf = (date: string) => Math.ceil(Number(date.slice(8)) / 7);
  const thDay = (date: string) => formatThaiDate(`${date}T00:00:00+07:00`);
  const add = (a: Record<PackageKey, number>, b: Record<PackageKey, number>) => {
    const r: Record<PackageKey, number> = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = (r[k] ?? 0) + v;
    return r;
  };
  const weekGroups = [...new Set(days.map((d) => `${d.date.slice(0, 7)}-w${weekOf(d.date)}`))].map((id) => {
    const list = days.filter((d) => `${d.date.slice(0, 7)}-w${weekOf(d.date)}` === id);
    const [first, final] = [list[0].date, list[list.length - 1].date];
    const values = list.reduce<Record<PackageKey, number>>((t, d) => add(t, d.amount), {});
    return {
      id,
      point: { label: `${Number(first.slice(8))}–${Number(final.slice(8))}`, full: `${thDay(first)} – ${thDay(final)}`, values, total: sumRecord(values) },
      count: list.reduce<Record<PackageKey, number>>((t, d) => add(t, d.count), {}),
    };
  });

  // timeline ทั้งหมด (ไว้หา "ก่อนหน้า" ของแท่งแรก) + ช่วงที่แสดง [start, end]
  const timeline = !daily
    ? points.map((p, i) => ({ id: months[i].month, point: p, count: months[i].count }))
    : weekly
      ? weekGroups
      : days.map((d) => ({
          id: d.date,
          point: { label: String(Number(d.date.slice(8))), full: thDay(d.date), values: d.amount, total: sumRecord(d.amount) },
          count: d.count,
        }));
  const inView = !daily
    ? idx
    : timeline.map((t, i) => (t.id.startsWith(period.key) && (week === null || weekOf(t.id) === week) ? i : -1)).filter((i) => i >= 0);
  const start = inView[0] ?? 0;
  const end = inView[inView.length - 1] ?? timeline.length - 1;
  const unit = !daily ? "เดือน" : weekly ? "สัปดาห์" : "วัน";
  // แท่งที่เลือก · ยังไม่ได้เลือก หรืออยู่นอกช่วงที่แสดง → แท่งล่าสุด
  const found = timeline.findIndex((t) => t.id === pick);
  const at = found >= start && found <= end ? found : end;
  const chartDates = week === null ? datesText(period) : `${timeline[start].point.full} – ${timeline[end].point.full}`;

  // กดแท่ง: มุมมองสัปดาห์ = เข้าไปดูรายวันของสัปดาห์นั้น · นอกนั้น = เลือกแท่ง
  function selectBar(i: number) {
    const { id } = timeline[i];
    if (!weekly) return setPick(id);
    setDrill({ period: period.key, week: Number(id.split("-w")[1]) });
    setPick(null);
  }

  // เทียบกับช่วงก่อนหน้า · ช่วงที่ยังไม่จบ (มีวันนี้อยู่) เทียบแค่จำนวนวันเท่ากัน ไม่เทียบกับทั้งช่วง
  const compare = (now: DailyRevenue[], before: DailyRevenue[], name: string) => {
    const part = now.length < before.length && now.some((d) => d.date === nowIso.slice(0, 10)) ? before.slice(0, now.length) : before;
    const [first, final] = [part[0], part[part.length - 1]].map((d) => d && new Date(`${d.date}T00:00:00+07:00`));
    const sum = (list: DailyRevenue[]) => list.reduce((t, d) => t + sumRecord(d.amount), 0);
    return {
      pct: sum(part) ? Math.round(((sum(now) - sum(part)) / sum(part)) * 100) : null,
      name: part === before ? name : dayRange.formatRange(first, final),
    };
  };
  const daysOf = (id: string) => days.filter((d) => d.date.startsWith(id) || `${d.date.slice(0, 7)}-w${weekOf(d.date)}` === id);

  // ---------- KPI ----------
  const rev = (k: PackageKey) => range.reduce((t, m) => t + (m.amount[k] ?? 0), 0);


  const revKeys = [...new Set(months.flatMap((m) => Object.keys(m.amount)))];
  // เส้น/รายละเอียดต่อแพ็กเกจ: ทุกแพ็กเกจในหน้าจัดการแพ็กเกจ + แพ็กเกจที่ลบแล้วแต่เคยมีรายได้ เรียงตามลำดับแพ็กเกจ
  const earning = new Set(revKeys.filter((k) => months.some((m) => (m.amount[k] ?? 0) > 0)));
  const ordered = [...activePackages(pkgs), ...pkgs.filter((p) => p.deletedAt && earning.has(p.key))];
  const series: Series[] = [
    ...ordered.map((p) => {
      const fixed: Partial<Series> | undefined = FIXED_SERIES[p.key];
      return { key: p.key, name: p.name, color: fixed?.color ?? PACKAGE_COLORS[p.color]?.bar ?? "var(--neutral-400)", dash: fixed?.dash, note: fixed?.note };
    }),
    // รายได้ของ key ที่ไม่มีนิยามแพ็กเกจแล้ว — ยังแสดงเพื่อให้ยอดแยกรวมได้เท่ายอดรวม
    ...[...earning].filter((k) => !pkgs.some((p) => p.key === k)).map((k) => ({ key: k, name: k, color: "var(--neutral-400)" })),
  ];
  const topKey = revKeys.reduce<PackageKey | null>((a, k) => (a === null || rev(k) > rev(a) ? k : a), null);
  const topRev = topKey ? rev(topKey) : 0;

  // จำนวนแพ็กเกจที่ขายได้ = จำนวนรายการชำระในช่วง เทียบกับช่วงก่อนหน้าประเภทเดียวกัน
  const soldIn = (p: Period) => months.filter((m) => inPeriod(p, m.month)).reduce((t, m) => t + sumRecord(m.count), 0);
  const sold = soldIn(period);
  const before = prevPeriod(period);
  const revIn = (p: Period) => months.filter((m) => inPeriod(p, m.month)).reduce((t, m) => t + sumRecord(m.amount), 0);
  const revTotal = revIn(period);
  const daysIn = (p: Period) => days.filter((d) => inPeriod(p, d.date));

  const kpis: { label: string; v: string; hint: string; note?: string; trend?: { pct: number | null; name: string } }[] = [
    {
      // ยอดรวมของช่วงที่เลือก (เดือน/ไตรมาส/ปี) เทียบกับช่วงก่อนหน้าประเภทเดียวกัน
      label: `รายได้ ${periodLabel(period)}`,
      v: formatBaht(revTotal),
      hint: datesText(period),
      trend: compare(daysIn(period), daysIn(before.period), `${before.period.kind === "month" ? "เดือน " : ""}${periodLabel(before.period)}`),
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
    },
    {
      label: "แพ็กเกจที่ทำรายได้สูงสุด",
      v: topKey && topRev ? packageBadge(topKey).label : "—",
      hint: topKey && topRev ? formatBaht(topRev) : "ยังไม่มีรายได้ในช่วงนี้",
      note: datesText(period),
    },
  ];

  const sel = timeline[at].point;
  const { pct: diff, name: prevName } = at > 0 ? compare(daysOf(timeline[at].id), daysOf(timeline[at - 1].id), timeline[at - 1].point.full) : { pct: null, name: "" };
  const selCounts = timeline[at].count;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex flex-col gap-1.5 rounded-card border border-line bg-surface px-5 py-4.5 shadow-card">
            <span className="text-sm text-muted-strong">{k.label}</span>
            <span className="text-xl leading-tight font-bold text-neutral-900 sm:text-3xl">{k.v}</span>
            <span className="text-sm text-muted">{k.hint}</span>
            {k.note && <span className="text-sm text-muted">{k.note}</span>}
            {k.trend?.pct != null && (
              <span className={`text-sm font-semibold ${k.trend.pct >= 0 ? "text-success" : "text-danger"}`}>
                {k.trend.pct >= 0 ? "+" : "−"}
                {Math.abs(k.trend.pct)}% เทียบกับ {k.trend.name}
              </span>
            )}
          </div>
        ))}
      </div>

      <section aria-label="กราฟรายได้รายเดือน" className="flex flex-wrap gap-5 rounded-card border border-line bg-surface p-5.5 shadow-card">
        <div className="min-w-0 flex-[999_1_560px]">
          <RevenueChart
            points={timeline.slice(start, end + 1).map((t) => t.point)}
            series={series}
            selected={at - start}
            onSelect={(i) => selectBar(i + start)}
            onBack={
              daily && week !== null
                ? () => {
                    setDrill(null);
                    setPick(`${period.key}-w${week}`);
                  }
                : undefined
            }
            title={`รายได้ราย${unit} ${periodLabel(period)}`}
            dates={chartDates}
            unit={unit}
          />
        </div>
        <aside aria-live="polite" className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5 self-start rounded-control bg-page p-4.5">
          <span className="text-sm text-muted">{sel.full}</span>
          <span className="text-3xl leading-tight font-bold text-neutral-900">{formatBaht(sel.total)}</span>
          <span className="text-sm text-muted-strong">
            {at === 0 ? `ไม่มีข้อมูล${unit}ก่อนหน้า` : diff === null ? `${prevName} ไม่มีรายได้` : <>{diff >= 0 ? "+" : "−"}{Math.abs(diff)}% เทียบกับ <span className="inline-block">{prevName}</span></>}
          </span>
          <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
            {series.map((s) => (
              <div key={s.key} className="flex items-start gap-2 text-sm">
                <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="wrap-anywhere">{s.name}</span>
                  <span className="text-xs text-muted">{selCounts[s.key] ?? 0} แพ็กเกจ</span>
                </span>
                <span className="text-right font-semibold whitespace-nowrap">{formatBaht(sel.values[s.key] ?? 0)}</span>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <PackageSummary range={range} pkgs={pkgs} features={features} dates={rangeText(period)} />

      <PaymentsTable payments={payments} pkgs={pkgs} period={period} />
    </>
  );
}

function PackageSummary({ range, pkgs, features, dates }: { range: MonthlyRevenue[]; pkgs: PackageDef[]; features: FeatureDef[]; dates: string }) {
  const s = summarize(range, pkgs);
  const n = (v: number) => (v ? `${v.toLocaleString("en-US")} ราย` : "—");

  return (
    <Card aria-labelledby="sum-title">
      <div className="flex flex-col gap-0.5 border-b border-line px-4 py-4">
        <h2 id="sum-title" className="text-lg font-semibold">สรุปรายได้ตามแพ็กเกจ</h2>
        <span className="text-sm text-muted">{dates}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="ds-table ds-dense w-full min-w-180 table-fixed text-sm">
          <thead className="bg-page text-left text-xs font-semibold text-muted-strong">
            <tr className="border-b border-line">
              <th scope="col" className="px-3 py-3 xl:px-5.5">แพ็กเกจ</th>
              <th scope="col" className="px-2 py-3 xl:px-3 text-center">ราคาแพ็กเกจ</th>
              <th scope="col" className="px-2 py-3 xl:px-3 text-center">ทดลองใช้งาน</th>
              <th scope="col" className="px-2 py-3 xl:px-3 text-center">ไม่ต่ออายุ</th>
              <th scope="col" className="px-2 py-3 xl:px-3 text-center">ลูกค้าที่จ่ายเงิน</th>
              <th scope="col" className="px-2 py-3 xl:px-3 text-center">รายได้</th>
              <th scope="col" className="px-3 py-3 xl:px-5.5 text-center">สัดส่วนรายได้</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.pkg.key} className="border-b border-line-soft">
                <td className="px-3 py-3 xl:px-5.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <PackageFeatures def={r.pkg} features={features} />
                    {r.pkg.deletedAt && <span className="rounded-full bg-line-soft px-2 text-xs text-muted-strong">ลบแล้ว</span>}
                  </span>
                </td>
                <td className="px-2 py-3 xl:px-3 text-center">{packagePriceText(r.pkg)}</td>
                <td className="px-2 py-3 xl:px-3 text-center">{n(r.trials)}</td>
                <td className="px-2 py-3 xl:px-3 text-center">{n(r.lapsed)}</td>
                <td className="px-2 py-3 xl:px-3 text-center">{n(r.payers)}</td>
                <td className="px-2 py-3 xl:px-3 text-center font-semibold">{formatBaht(r.revenue)}</td>
                <td className="px-3 py-3 xl:px-5.5 text-center">{r.pct}%</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold">
              <th scope="row" className="px-3 py-3 xl:px-5.5 text-left">รวม</th>
              <td />
              <td className="px-2 py-3 xl:px-3 text-center">{s.trials.toLocaleString("en-US")} ราย</td>
              <td className="px-2 py-3 xl:px-3 text-center">{s.lapsed} ราย</td>
              <td className="px-2 py-3 xl:px-3 text-center">{s.payers.toLocaleString("en-US")} ราย</td>
              <td className="px-2 py-3 xl:px-3 text-center">{formatBaht(s.total)}</td>
              <td className="px-3 py-3 xl:px-5.5 text-center">{s.total ? "100%" : "—"}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-line px-4 py-3 text-sm text-muted">
        ลูกค้าที่ทดลองใช้งาน นับ ณ วันสุดท้ายของช่วง
      </p>
    </Card>
  );
}

/** ป้ายแพ็กเกจ · ชี้ แตะ หรือโฟกัสแล้วแสดงฟีเจอร์ที่เปิดใช้ (หน้าตาเดียวกับกล่องในหน้าลูกค้า) */
function PackageFeatures({ def, features }: { def: PackageDef; features: FeatureDef[] }) {
  const [at, setAt] = useState<CSSProperties | null>(null);
  const tipId = useId();
  const on = features.filter((f) => def.features[f.key]);
  const show = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const left = Math.max(12, Math.min(r.left, window.innerWidth - 268));
    // ครึ่งล่างของจอ: เปิดขึ้นด้านบน ไม่ให้กล่องตกขอบ
    setAt(r.top > window.innerHeight / 2 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  const hide = () => setAt(null);
  return (
    <>
      <button type="button" aria-describedby={at ? tipId : undefined} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} className="flex cursor-default rounded-md">
        <PackageBadge pkg={def.key} />
      </button>
      {/* fixed: ตารางเลื่อนแนวนอนได้ ถ้าใช้ absolute กล่องจะถูกตัด */}
      {at && (
        <div id={tipId} role="tooltip" style={at} className="pointer-events-none fixed z-50 w-64 rounded-lg border border-line bg-surface px-3.5 py-3 text-xs text-neutral-700 shadow-md">
          <b className="mb-1.5 block text-[13px] font-bold text-neutral-800">{def.name}</b>
          <ul className="flex flex-col gap-1">
            {on.length === 0 && <li className="text-muted">ไม่มีฟีเจอร์ที่เปิดใช้งาน</li>}
            {on.map((f) => (
              <li key={f.key} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="font-bold text-success">✓</span>
                {f.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

const PREVIEW = 5;

/** ชื่อแพ็กเกจ · ชี้ แตะ หรือโฟกัสแล้วแสดงราคาแพ็กเกจ พร้อมเหตุผลเมื่อยอดที่ชำระไม่เท่าราคา */
function PackagePrice({ def, payment: p }: { def: PackageDef; payment: Payment }) {
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const tipId = useId();
  const show = (e: { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt({ left: r.left + r.width / 2, top: r.top - 6 });
  };
  const hide = () => setAt(null);
  return (
    <>
      <button
        type="button"
        aria-describedby={at ? tipId : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="cursor-help underline decoration-neutral-300 decoration-dotted underline-offset-4 hover:decoration-neutral-500"
      >
        {def.name}
      </button>
      {/* fixed: ตารางเลื่อนแนวนอนได้ ถ้าใช้ absolute กล่องจะถูกตัด */}
      {at && (
        <span
          id={tipId}
          role="tooltip"
          style={at}
          className="pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 rounded-lg bg-navy-900 px-3 py-2 text-left text-xs whitespace-nowrap text-white shadow-lg"
        >
          <span>ราคาแพ็กเกจ <strong className="font-semibold">{packagePriceText(def)}</strong></span>
          {!!p.discount && <span className="text-neutral-300">ส่วนลด {formatBaht(p.discount)}</span>}
          {p.type === "upgrade" && p.amount < (def.priceYearly ?? 0) && <span className="text-neutral-300">ชำระเฉพาะส่วนต่างอัปเกรด</span>}
        </span>
      )}
    </>
  );
}

function PaymentRows({ rows, pkgs }: { rows: Payment[]; pkgs: PackageDef[] }) {
  return (
    <table className="ds-table ds-dense w-full min-w-180 text-sm">
      <thead className="bg-page text-left text-xs font-semibold text-muted-strong">
        <tr className="border-b border-line">
          <th scope="col" className="px-3 xl:px-5.5 py-3">วันที่</th>
          <th scope="col" className="px-2 py-3 xl:px-3">Account ID</th>
          <th scope="col" className="px-2 py-3 xl:px-3">Account</th>
          <th scope="col" className="px-2 py-3 xl:px-3">ประเภท</th>
          <th scope="col" className="px-2 py-3 xl:px-3">แพ็กเกจ</th>
          <th scope="col" className="px-2 py-3 xl:px-3 text-center">จำนวน (บาท)</th>
          <th scope="col" className="px-2 py-3 xl:px-3 text-center">ช่องทาง</th>
          <th scope="col" className="px-2 py-3 xl:px-3 text-center">สถานะ</th>
          <th scope="col" className="px-3 xl:px-5.5 py-3 text-center whitespace-nowrap">เลขอ้างอิง</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => {
          const name = api.accountName(p.accountId);
          const known = CUSTOMERS.some((c) => c.id === p.accountId);
          const def = pkgs.find((x) => x.key === p.package);
          return (
            <tr key={p.id} className="border-b border-line-soft last:border-0">
              <td className="px-3 xl:px-5.5 py-3 whitespace-nowrap">{formatThaiDate(p.paidAt)}</td>
              <td className="px-2 py-3 xl:px-3 whitespace-nowrap">{p.accountId}</td>
              <td className="px-2 py-3 xl:px-3">
                {known ? (
                  <Link href={`/customers/${p.accountId}`} className="block font-medium text-ink!">{name}</Link>
                ) : (
                  <span className="block font-medium">{name}</span>
                )}
              </td>
              <td className="px-2 py-3 xl:px-3 whitespace-nowrap">{TYPE_LABEL[p.type]}</td>
              <td className="px-2 py-3 whitespace-nowrap xl:px-3">{def ? <PackagePrice def={def} payment={p} /> : p.package}</td>
              <td className="px-2 py-3 xl:px-3 text-center tabular-nums">{p.amount.toLocaleString("en-US")}</td>
              <td className="px-2 py-3 xl:px-3 text-center xl:whitespace-nowrap">{p.method ?? "—"}</td>
              {/* shortcut: รายการในข้อมูลสำเร็จทั้งหมด — เมื่อ API มีสถานะรอ/ไม่สำเร็จ ให้เพิ่ม Payment.status */}
              <td className="px-2 py-3 xl:px-3 text-center">
                <Pill className="bg-success-soft text-success">สำเร็จ</Pill>
              </td>
              <td className="px-3 xl:px-5.5 py-3 text-center whitespace-nowrap text-muted">{p.receiptNo ?? "—"}</td>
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4">
        <div className="flex flex-col gap-0.5">
          <h2 id="tx-title" className="text-lg font-semibold">รายการชำระเงิน</h2>
          <span className="text-sm text-muted">{rangeText(period)}</span>
        </div>
        {rows.length > PREVIEW && (
          <Button variant="link" onClick={() => setAll(true)}>ดูรายการทั้งหมด ({rows.length})</Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <PaymentRows rows={rows.slice(0, PREVIEW)} pkgs={pkgs} />
        {rows.length === 0 && <EmptyState>ไม่มีรายการชำระในช่วงนี้</EmptyState>}
      </div>
      {rows.length > PREVIEW && (
        <p className="border-t border-line px-4 py-3 text-sm text-muted">แสดง {PREVIEW} จาก {rows.length} รายการ</p>
      )}
      <Modal
        open={all}
        onClose={() => setAll(false)}
        wide
        title="รายการชำระทั้งหมด"
        description={`${rangeText(period)} · ${rows.length} รายการ`}
        footer={<Button onClick={() => setAll(false)} className="ml-auto">ปิด</Button>}
      >
        <div className="-mx-5.5 overflow-x-auto">
          <PaymentRows rows={rows} pkgs={pkgs} />
        </div>
      </Modal>
    </Card>
  );
}
