import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardEdit,
  Database,
  Download,
  FileWarning,
  Layers,
  MinusCircle,
  Printer,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  evaluateIndicatorTarget,
  formatIndicatorValue,
  getThaiMonthLabel,
  getThaiMonthShort,
  ICU_INDICATORS,
  INDICATOR_MAP,
  PAYMENT_SCHEMES,
  SCHEME_MAP,
  THAI_MONTHS,
  toBuddhistYear,
} from '../constants/indicators';
import {
  IcuIndicatorEntry,
  IndicatorCategory,
  IndicatorId,
  PaymentScheme,
  PeriodMode,
  SchemeFilter,
} from '../types/icu';

interface DashboardViewProps {
  entries: IcuIndicatorEntry[];
  loading: boolean;
  year: number;
  month: number;
  periodMode: PeriodMode;
  schemeFilter: SchemeFilter;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onPeriodModeChange: (mode: PeriodMode) => void;
  onSchemeFilterChange: (scheme: SchemeFilter) => void;
  onJumpToEntry: (scheme: PaymentScheme, indicatorId?: IndicatorId) => void;
  onJumpToActionPlans: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

const CATEGORY_META: Record<
  IndicatorCategory,
  { label: string; barColor: string; trackColor: string }
> = {
  patient_safety: {
    label: 'ความปลอดภัยผู้ป่วย',
    barColor: 'bg-sky-500',
    trackColor: 'bg-sky-100',
  },
  infection_control: {
    label: 'การควบคุมการติดเชื้อ',
    barColor: 'bg-teal-500',
    trackColor: 'bg-teal-100',
  },
  clinical_outcome: {
    label: 'ผลลัพธ์ทางคลินิก',
    barColor: 'bg-violet-500',
    trackColor: 'bg-violet-100',
  },
  service_readiness: {
    label: 'คุณภาพบริการและความพร้อม',
    barColor: 'bg-amber-500',
    trackColor: 'bg-amber-100',
  },
};

export function DashboardView({
  entries,
  loading,
  year,
  month,
  periodMode,
  schemeFilter,
  onYearChange,
  onMonthChange,
  onPeriodModeChange,
  onSchemeFilterChange,
  onJumpToEntry,
  onJumpToActionPlans,
  onSeedSampleData,
  seeding,
}: DashboardViewProps) {
  const [selectedTrendIndicator, setSelectedTrendIndicator] =
    useState<IndicatorId>('IND_03');
  const [inspectEntry, setInspectEntry] = useState<IcuIndicatorEntry | null>(
    null
  );

  const periodEntries = useMemo(() => {
    return entries.filter((e) => {
      if (periodMode === 'monthly' && e.month !== month) return false;
      if (schemeFilter !== 'all' && e.scheme !== schemeFilter) return false;
      return true;
    });
  }, [entries, periodMode, month, schemeFilter]);

  const periodAllSchemesEntries = useMemo(() => {
    return entries.filter((e) =>
      periodMode === 'monthly' ? e.month === month : true
    );
  }, [entries, periodMode, month]);

  const stats = useMemo(() => {
    const totalSlots =
      (periodMode === 'monthly' ? 1 : 12) *
      ICU_INDICATORS.length *
      (schemeFilter === 'all' ? 3 : 1);
    const recorded = periodEntries.length;
    const met = periodEntries.filter((e) => e.isMet).length;
    const missed = recorded - met;
    const passRate = recorded > 0 ? (met / recorded) * 100 : 0;
    const completionRate = totalSlots > 0 ? (recorded / totalSlots) * 100 : 0;
    return { totalSlots, recorded, met, missed, passRate, completionRate };
  }, [periodEntries, periodMode, schemeFilter]);

  const schemeChartData = useMemo(() => {
    return PAYMENT_SCHEMES.map((s) => {
      const list = periodAllSchemesEntries.filter((e) => e.scheme === s.id);
      const metCount = list.filter((e) => e.isMet).length;
      const missedCount = list.length - metCount;
      const rate = list.length > 0 ? Math.round((metCount / list.length) * 100) : 0;
      return {
        schemeId: s.id,
        name: s.label,
        ผ่านเกณฑ์: metCount,
        ไม่ผ่านเกณฑ์: missedCount,
        total: list.length,
        passRate: rate,
      };
    });
  }, [periodAllSchemesEntries]);

  const categoryBreakdown = useMemo(() => {
    const cats: IndicatorCategory[] = [
      'patient_safety',
      'infection_control',
      'clinical_outcome',
      'service_readiness',
    ];
    return cats.map((cat) => {
      const ids = new Set(
        ICU_INDICATORS.filter((i) => i.category === cat).map((i) => i.id)
      );
      const list = periodEntries.filter((e) => ids.has(e.indicatorId));
      const met = list.filter((e) => e.isMet).length;
      const missed = list.length - met;
      const pct = list.length > 0 ? Math.round((met / list.length) * 100) : 0;
      return {
        category: cat,
        ...CATEGORY_META[cat],
        total: list.length,
        met,
        missed,
        pct,
      };
    });
  }, [periodEntries]);

  const yearlyMonthlyTrend = useMemo(() => {
    return THAI_MONTHS.map((m) => {
      const monthItems = entries.filter((e) => {
        if (e.month !== m.value) return false;
        if (schemeFilter !== 'all' && e.scheme !== schemeFilter) return false;
        return true;
      });
      const met = monthItems.filter((e) => e.isMet).length;
      const missed = monthItems.length - met;
      const passRate =
        monthItems.length > 0
          ? Math.round((met / monthItems.length) * 1000) / 10
          : null;
      return {
        month: m.short,
        fullMonth: m.label,
        ผ่านเกณฑ์: met,
        ไม่ผ่านเกณฑ์: missed,
        อัตราผ่านเกณฑ์: passRate,
      };
    });
  }, [entries, schemeFilter]);

  const indicatorYearlyTrend = useMemo(() => {
    return THAI_MONTHS.map((m) => {
      const row: Record<string, string | number | null> = {
        month: m.short,
      };
      for (const s of PAYMENT_SCHEMES) {
        const match = entries.find(
          (e) =>
            e.month === m.value &&
            e.scheme === s.id &&
            e.indicatorId === selectedTrendIndicator
        );
        row[s.label] = match ? match.value : null;
      }
      return row;
    });
  }, [entries, selectedTrendIndicator]);

  const trendIndDef = INDICATOR_MAP[selectedTrendIndicator];

  const matrixRows = useMemo(() => {
    return ICU_INDICATORS.map((ind) => {
      const cells: Record<
        PaymentScheme,
        {
          displayValue: string;
          isMet: boolean | null;
          count: number;
          missedCount: number;
          entry?: IcuIndicatorEntry;
        }
      > = {
        sso: { displayValue: '-', isMet: null, count: 0, missedCount: 0 },
        cash: { displayValue: '-', isMet: null, count: 0, missedCount: 0 },
        ucep: { displayValue: '-', isMet: null, count: 0, missedCount: 0 },
      };

      for (const s of PAYMENT_SCHEMES) {
        const matched = periodAllSchemesEntries.filter(
          (e) => e.indicatorId === ind.id && e.scheme === s.id
        );
        if (matched.length === 0) continue;

        if (periodMode === 'monthly') {
          const single = matched[0];
          cells[s.id] = {
            displayValue: formatIndicatorValue(single.value, ind),
            isMet: single.isMet,
            count: 1,
            missedCount: single.isMet ? 0 : 1,
            entry: single,
          };
        } else {
          let aggValue: number;
          if (!ind.hasDenominator) {
            aggValue = matched.reduce((sum, item) => sum + item.value, 0);
          } else {
            const totalDen = matched.reduce((sum, item) => sum + item.denominator, 0);
            const totalNum = matched.reduce((sum, item) => sum + item.numerator, 0);
            if (totalDen > 0) {
              aggValue =
                Math.round(((totalNum / totalDen) * ind.multiplier) * 100) / 100;
            } else {
              aggValue =
                Math.round(
                  (matched.reduce((sum, item) => sum + item.value, 0) /
                    matched.length) *
                    100
                ) / 100;
            }
          }
          const missedMonths = matched.filter((m) => !m.isMet).length;
          const aggMet =
            missedMonths === 0 && evaluateIndicatorTarget(ind.id, aggValue);
          cells[s.id] = {
            displayValue: formatIndicatorValue(aggValue, ind),
            isMet: aggMet,
            count: matched.length,
            missedCount: missedMonths,
            entry: matched.find((m) => !m.isMet) ?? matched[0],
          };
        }
      }

      return { indicator: ind, cells };
    });
  }, [periodAllSchemesEntries, periodMode]);

  const handleExportCsv = () => {
    const header = [
      'ปี พ.ศ.',
      'เดือน',
      'รหัสตัวชี้วัด',
      'ชื่อตัวชี้วัด',
      'เป้าหมาย',
      'สิทธิ์การรักษา',
      'ผลลัพธ์',
      'ตัวตั้ง',
      'ตัวหาร',
      'สถานะ',
      'รายละเอียดเหตุการณ์',
      'แนวทางการแก้ไข',
      'ผู้บันทึก',
    ];
    const rows = periodEntries
      .slice()
      .sort((a, b) => a.month - b.month || a.indicatorId.localeCompare(b.indicatorId))
      .map((e) => {
        const ind = INDICATOR_MAP[e.indicatorId];
        const scheme = SCHEME_MAP[e.scheme];
        return [
          toBuddhistYear(e.year),
          getThaiMonthLabel(e.month),
          e.indicatorId,
          ind.name,
          ind.targetLabel,
          scheme.label,
          e.value,
          e.numerator,
          e.denominator,
          e.isMet ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์',
          e.incidentDetail.replace(/\r?\n/g, ' '),
          e.correctiveAction.replace(/\r?\n/g, ' '),
          e.recordedBy,
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(',');
      });

    const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const suffix =
      periodMode === 'monthly'
        ? `${toBuddhistYear(year)}_${String(month).padStart(2, '0')}`
        : `${toBuddhistYear(year)}_all_year`;
    link.download = `ICU_KPI_RajthaneeNongkae_${suffix}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const periodHeading =
    periodMode === 'monthly'
      ? `ประจำเดือน${getThaiMonthLabel(month)} พ.ศ. ${toBuddhistYear(year)}`
      : `สรุปภาพรวมประจำปี พ.ศ. ${toBuddhistYear(year)}`;

  return (
    <div className="space-y-6">
      {/* Vibrant Sunlit Clinical Banner */}
      <div className="bg-gradient-to-r from-sky-500 via-cyan-500 to-teal-500 rounded-2xl p-6 sm:p-7 text-white flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-white/90 mb-1">
            โรงพยาบาลราชธานีหนองแค · แผนกผู้ป่วยวิกฤต (ICU)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            แดชบอร์ดภาพรวมตัวชี้วัดคุณภาพ
          </h1>
          <p className="text-sm sm:text-base text-white/95 font-medium mt-1">
            {periodHeading}
          </p>
        </div>

        {/* Export & Print Tools */}
        <div className="flex flex-wrap items-center gap-2.5 no-print shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={periodEntries.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-sm font-semibold text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            ส่งออก CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sky-700 hover:bg-sky-50 text-sm font-bold transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์รายงาน
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-sky-100 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs no-print">
        <div className="flex flex-wrap items-center gap-3">
          {/* Monthly / Yearly Toggle */}
          <div className="inline-flex items-center p-1 bg-sky-50 rounded-xl border border-sky-100">
            <button
              type="button"
              onClick={() => onPeriodModeChange('monthly')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodMode === 'monthly'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-700 hover:text-sky-700'
              }`}
            >
              มุมมองรายเดือน
            </button>
            <button
              type="button"
              onClick={() => onPeriodModeChange('yearly')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodMode === 'yearly'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-700 hover:text-sky-700'
              }`}
            >
              มุมมองรายปี
            </button>
          </div>

          {/* Year Select */}
          <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200/80 rounded-xl px-3.5 py-2">
            <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
            <label htmlFor="dash-year" className="text-sm font-medium text-slate-700">
              ปี พ.ศ.
            </label>
            <select
              id="dash-year"
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="text-sm font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer tabular-nums"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {toBuddhistYear(y)}
                </option>
              ))}
            </select>
          </div>

          {/* Month Select */}
          {periodMode === 'monthly' && (
            <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200/80 rounded-xl px-3.5 py-2">
              <label htmlFor="dash-month" className="text-sm font-medium text-slate-700">
                เดือน
              </label>
              <select
                id="dash-month"
                value={month}
                onChange={(e) => onMonthChange(Number(e.target.value))}
                className="text-sm font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                {THAI_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Scheme Filter */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl">
          <button
            type="button"
            onClick={() => onSchemeFilterChange('all')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              schemeFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ทุกสิทธิ์รวม
          </button>
          {PAYMENT_SCHEMES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSchemeFilterChange(s.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                schemeFilter === s.id
                  ? s.activeTabClass
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-36 bg-white border border-sky-100 rounded-2xl p-5 animate-pulse"
            >
              <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
              <div className="h-9 w-24 bg-slate-200 rounded mb-2" />
              <div className="h-3.5 w-40 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* 4 Vibrant Luminous KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-sky-50 to-cyan-50/80 border border-sky-200/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-sky-900">
                  อัตราการผ่านเป้าหมายรวม
                </span>
                <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-sky-950">
                  {stats.recorded > 0 ? `${stats.passRate.toFixed(1)}%` : '—'}
                </p>
                <p className="text-sm text-sky-800/85 mt-1.5 font-medium tabular-nums">
                  {stats.recorded > 0
                    ? `ผ่าน ${stats.met} จาก ${stats.recorded} รายการที่บันทึก`
                    : 'ยังไม่มีข้อมูลในช่วงเวลาที่เลือก'}
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-sky-50/70 border border-indigo-200/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-indigo-900">
                  ความครบถ้วนการบันทึก
                </span>
                <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Layers className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-indigo-950">
                  {stats.recorded}
                  <span className="text-lg font-semibold text-indigo-400">
                    {' '}
                    / {stats.totalSlots}
                  </span>
                </p>
                <div className="w-full h-2 bg-indigo-100 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${Math.min(100, stats.completionRate)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-teal-50/80 border border-emerald-200/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-emerald-900">
                  ตัวชี้วัดผ่านเกณฑ์เป้าหมาย
                </span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-emerald-700">
                  {stats.met}
                </p>
                <p className="text-sm text-emerald-800/85 mt-1.5 font-medium">
                  ได้มาตรฐานตามเป้าหมายแผนก ICU
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-rose-50 to-orange-50/70 border border-rose-200/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-rose-900">
                  ไม่ผ่านเกณฑ์ / ต้องแก้ไข
                </span>
                <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-rose-600">
                    {stats.missed}
                  </p>
                  <p className="text-sm text-rose-800/85 mt-1.5 font-medium">
                    มีรายละเอียดและแนวทางแก้ไข
                  </p>
                </div>
                {stats.missed > 0 && (
                  <button
                    type="button"
                    onClick={onJumpToActionPlans}
                    className="inline-flex items-center gap-1 text-sm font-bold text-rose-700 hover:text-rose-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ดูแนวทาง
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Empty State Banner */}
          {periodAllSchemesEntries.length === 0 && (
            <div className="bg-gradient-to-r from-amber-50 via-sky-50 to-teal-50 border border-sky-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 no-print">
              <div className="max-w-xl">
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                  ยังไม่มีข้อมูลตัวชี้วัด{periodHeading}
                </h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  ท่านสามารถเริ่มบันทึกตัวชี้วัดทั้ง 14 ข้อ แยกตามสิทธิ์การรักษา
                  (ประกันสังคม, เงินสด, UCEP) หรือทดลองโหลดข้อมูลตัวอย่าง 10 รายการสำหรับเดือน
                  {getThaiMonthLabel(month)} เพื่อชมกราฟวิเคราะห์และแนวทางการแก้ไข
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onJumpToEntry('sso')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white text-sm font-bold transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ClipboardEdit className="w-4 h-4" />
                  เริ่มบันทึกข้อมูลเดือนนี้
                </button>
                <button
                  type="button"
                  onClick={onSeedSampleData}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 text-sm font-bold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  <Database className="w-4 h-4 text-teal-500" />
                  {seeding ? 'กำลังโหลดตัวอย่าง...' : 'โหลดข้อมูลตัวอย่าง (10 รายการ)'}
                </button>
              </div>
            </div>
          )}

          {/* Charts Section */}
          {periodMode === 'yearly' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-white border border-sky-100 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    แนวโน้มผลการดำเนินงานรายเดือน (พ.ศ. {toBuddhistYear(year)})
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    เปรียบเทียบจำนวนตัวชี้วัดผ่านเกณฑ์ ไม่ผ่านเกณฑ์ และร้อยละความสำเร็จตลอด 12 เดือน
                  </p>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={yearlyMonthlyTrend}
                      margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 13, fill: '#334155', fontWeight: 500 }}
                        axisLine={{ stroke: '#CBD5E1' }}
                      />
                      <YAxis
                        yAxisId="left"
                        allowDecimals={false}
                        tick={{ fontSize: 13, fill: '#334155' }}
                        axisLine={{ stroke: '#CBD5E1' }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 100]}
                        unit="%"
                        tick={{ fontSize: 13, fill: '#0EA5E9', fontWeight: 600 }}
                        axisLine={{ stroke: '#CBD5E1' }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '14px',
                          border: '1px solid #BAE6FD',
                          fontSize: '13px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '13px' }} />
                      <Bar
                        yAxisId="left"
                        dataKey="ผ่านเกณฑ์"
                        stackId="a"
                        fill="#10B981"
                        maxBarSize={30}
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="ไม่ผ่านเกณฑ์"
                        stackId="a"
                        fill="#F43F5E"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={30}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="อัตราผ่านเกณฑ์"
                        stroke="#0EA5E9"
                        strokeWidth={3}
                        dot={{ r: 4.5, fill: '#0EA5E9' }}
                        connectNulls
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-5 bg-white border border-sky-100 rounded-2xl p-5 sm:p-6 flex flex-col shadow-xs">
                <div className="mb-4">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h2 className="text-lg font-bold text-slate-900">
                      แนวโน้มรายตัวชี้วัดแยกตามสิทธิ์
                    </h2>
                    <span className="text-sm font-mono font-bold text-teal-700 tabular-nums">
                      เป้า {trendIndDef.targetLabel}
                    </span>
                  </div>
                  <select
                    aria-label="เลือกตัวชี้วัดสำหรับดูแนวโน้มรายปี"
                    value={selectedTrendIndicator}
                    onChange={(e) =>
                      setSelectedTrendIndicator(e.target.value as IndicatorId)
                    }
                    className="w-full px-3.5 py-2.5 bg-sky-50/70 border border-sky-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 cursor-pointer"
                  >
                    {ICU_INDICATORS.map((ind) => (
                      <option key={ind.id} value={ind.id}>
                        {String(ind.order).padStart(2, '0')}. {ind.name} ({ind.targetLabel})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="h-64 w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={indicatorYearlyTrend}
                      margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: '#334155' }}
                      />
                      <YAxis tick={{ fontSize: 12, fill: '#334155' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '14px',
                          border: '1px solid #BAE6FD',
                          fontSize: '13px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '13px' }} />
                      <ReferenceLine
                        y={trendIndDef.targetValue}
                        stroke="#F43F5E"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        label={{
                          value: `เป้า ${trendIndDef.targetLabel}`,
                          position: 'insideTopRight',
                          fill: '#E11D48',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />
                      {PAYMENT_SCHEMES.map((s) => (
                        <Line
                          key={s.id}
                          type="monotone"
                          dataKey={s.label}
                          stroke={s.accentHex}
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          connectNulls
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-white border border-sky-100 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">
                    เปรียบเทียบผลการประเมินแยกตามสิทธิ์การรักษา
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    จำนวนตัวชี้วัดที่ผ่านเกณฑ์และไม่ผ่านเกณฑ์ของสิทธิ์ ประกันสังคม · เงินสด · UCEP
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={schemeChartData}
                      margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 14, fill: '#0F172A', fontWeight: 600 }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 13, fill: '#334155' }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '14px',
                          border: '1px solid #BAE6FD',
                          fontSize: '13px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '13px' }} />
                      <Bar
                        dataKey="ผ่านเกณฑ์"
                        fill="#10B981"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={48}
                      />
                      <Bar
                        dataKey="ไม่ผ่านเกณฑ์"
                        fill="#F43F5E"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-5 bg-white border border-sky-100 rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-xs">
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-slate-900">
                    สรุปแยกตามหมวดหมู่ตัวชี้วัด
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    อัตราการผ่านเกณฑ์ในแต่ละด้านคุณภาพการพยาบาล
                  </p>
                </div>
                <div className="space-y-4">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-bold text-slate-800">
                          {cat.label}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-700">
                          {cat.total > 0
                            ? `${cat.met}/${cat.total} ผ่าน (${cat.pct}%)`
                            : 'ยังไม่บันทึก'}
                        </span>
                      </div>
                      <div className={`w-full h-3 ${cat.trackColor} rounded-full overflow-hidden`}>
                        <div
                          className={`h-full rounded-full transition-all ${cat.barColor}`}
                          style={{
                            width: cat.total > 0 ? `${cat.pct}%` : '0%',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-sm text-slate-600">
                  <span>
                    สิทธิ์ที่แสดง:{' '}
                    <strong className="text-slate-900">
                      {schemeFilter === 'all' ? 'ทุกสิทธิ์รวม' : SCHEME_MAP[schemeFilter].label}
                    </strong>
                  </span>
                  <span className="font-mono tabular-nums font-bold text-sky-700">
                    14 ตัวชี้วัดหลัก
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 14 Indicators × 3 Schemes Comprehensive Matrix Table */}
          <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-5 sm:p-6 border-b border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  ตารางสรุปตัวชี้วัดทั้ง 14 ข้อ แยกตามสิทธิ์การรักษา
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  {periodMode === 'monthly'
                    ? 'คลิกที่ตัวเลขเพื่อแก้ไขข้อมูล หรือคลิกที่รายการที่ไม่ผ่านเกณฑ์เพื่อดูรายละเอียดและแนวทางการแก้ไข'
                    : 'แสดงค่าเฉลี่ย/ผลรวมสะสมตลอดทั้งปี พ.ศ. ' +
                      toBuddhistYear(year) +
                      ' (หากมีเดือนใดไม่ผ่านเกณฑ์จะแสดงเครื่องหมายแจ้งเตือน)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onJumpToEntry('sso')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-bold transition-colors whitespace-nowrap shrink-0 no-print cursor-pointer"
              >
                <ClipboardEdit className="w-4 h-4" />
                บันทึก / แก้ไขข้อมูล
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[840px]">
                <thead>
                  <tr className="bg-sky-50/80 border-b border-sky-100 text-sm font-bold text-slate-700">
                    <th className="py-4 px-4 w-14 text-center">#</th>
                    <th className="py-4 px-4">ตัวชี้วัดคุณภาพแผนกผู้ป่วยวิกฤต</th>
                    <th className="py-4 px-4 whitespace-nowrap">เป้าหมาย</th>
                    {PAYMENT_SCHEMES.map((s) => (
                      <th
                        key={s.id}
                        className="py-4 px-4 text-right whitespace-nowrap"
                      >
                        <span style={{ color: s.accentHex }}>{s.label}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm sm:text-[15px]">
                  {matrixRows.map(({ indicator, cells }) => (
                    <tr
                      key={indicator.id}
                      className="hover:bg-sky-50/40 transition-colors"
                    >
                      <td className="py-4 px-4 text-center font-mono font-bold text-sky-600 tabular-nums text-base">
                        {String(indicator.order).padStart(2, '0')}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-bold text-slate-900 leading-snug">
                          {indicator.name}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                          {indicator.categoryLabel}
                        </p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap font-mono text-sm font-bold text-teal-700 tabular-nums">
                        {indicator.targetLabel}
                      </td>
                      {PAYMENT_SCHEMES.map((s) => {
                        const cell = cells[s.id];
                        const isHiddenByFilter =
                          schemeFilter !== 'all' && schemeFilter !== s.id;
                        return (
                          <td
                            key={s.id}
                            className={`py-4 px-4 text-right whitespace-nowrap ${
                              isHiddenByFilter ? 'opacity-30' : ''
                            }`}
                          >
                            {cell.isMet === null ? (
                              <button
                                type="button"
                                onClick={() => onJumpToEntry(s.id, indicator.id)}
                                className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-sky-600 font-medium transition-colors cursor-pointer"
                              >
                                <MinusCircle className="w-4 h-4" />
                                รอบันทึก
                              </button>
                            ) : cell.isMet ? (
                              <button
                                type="button"
                                onClick={() => onJumpToEntry(s.id, indicator.id)}
                                className="inline-flex flex-col items-end group cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-700 tabular-nums text-base group-hover:underline">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                  {cell.displayValue}
                                </span>
                                <span className="text-xs font-semibold text-emerald-600">
                                  {periodMode === 'yearly'
                                    ? `ผ่าน (${cell.count} เดือน)`
                                    : 'ผ่านเกณฑ์'}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (cell.entry) {
                                    setInspectEntry(cell.entry);
                                  } else {
                                    onJumpToEntry(s.id, indicator.id);
                                  }
                                }}
                                className="inline-flex flex-col items-end group cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-rose-600 tabular-nums text-base group-hover:underline">
                                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                                  {cell.displayValue}
                                </span>
                                <span className="text-xs font-bold text-rose-600">
                                  {periodMode === 'yearly'
                                    ? `ไม่ผ่าน ${cell.missedCount} เดือน · ดูแนวทาง`
                                    : 'ไม่ผ่านเกณฑ์ · ดูแนวทาง'}
                                </span>
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Missed Indicator Detail & Corrective Action Modal */}
      {inspectEntry && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setInspectEntry(null)}
        >
          <div
            className="bg-white border border-sky-100 rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                  <FileWarning className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-rose-600">
                    ไม่ผ่านเกณฑ์เป้าหมาย · {SCHEME_MAP[inspectEntry.scheme].label} ·{' '}
                    {getThaiMonthShort(inspectEntry.month)} {toBuddhistYear(inspectEntry.year)}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    {INDICATOR_MAP[inspectEntry.indicatorId].order}.{' '}
                    {INDICATOR_MAP[inspectEntry.indicatorId].name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectEntry(null)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-sky-50/70 border border-sky-100">
              <div>
                <p className="text-sm text-slate-600 font-medium">ผลลัพธ์ที่วัดได้</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 mt-0.5">
                  {formatIndicatorValue(
                    inspectEntry.value,
                    INDICATOR_MAP[inspectEntry.indicatorId]
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600 font-medium">เกณฑ์เป้าหมาย</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-teal-700 mt-0.5">
                  {INDICATOR_MAP[inspectEntry.indicatorId].targetLabel}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm font-bold text-rose-800 mb-1.5">
                  รายละเอียดตัวชี้วัด / สาเหตุของอุบัติการณ์
                </p>
                <p className="text-sm sm:text-base text-slate-800 bg-rose-50/60 border border-rose-200/80 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                  {inspectEntry.incidentDetail || '—'}
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-sky-900 mb-1.5">
                  แนวทางการแก้ไขและป้องกันการเกิดซ้ำ
                </p>
                <p className="text-sm sm:text-base text-slate-800 bg-sky-50/70 border border-sky-200/80 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                  {inspectEntry.correctiveAction || '—'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-sm text-slate-600">
              <span>ผู้บันทึก: {inspectEntry.recordedBy}</span>
              <button
                type="button"
                onClick={() => {
                  const targetScheme = inspectEntry.scheme;
                  const targetInd = inspectEntry.indicatorId;
                  setInspectEntry(null);
                  onJumpToEntry(targetScheme, targetInd);
                }}
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold transition-colors cursor-pointer"
              >
                แก้ไขข้อมูลนี้
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
