import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Calendar,
  CheckCircle2,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  calculateRateFromCounts,
  evaluateIndicatorTarget,
  getThaiMonthLabel,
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
  IndicatorDraft,
  IndicatorId,
  PaymentScheme,
} from '../types/icu';
import { UpsertIcuEntryInput } from '../services/icuService';

interface MonthlyEntryViewProps {
  ownerId: string;
  recordedBy: string;
  entries: IcuIndicatorEntry[];
  year: number;
  month: number;
  activeScheme: PaymentScheme;
  focusIndicatorId: IndicatorId | null;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onSchemeChange: (scheme: PaymentScheme) => void;
  onClearFocusIndicator: () => void;
  onSaveBatch: (inputs: UpsertIcuEntryInput[]) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

const CATEGORY_FILTERS: { id: 'all' | IndicatorCategory; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด (14)' },
  { id: 'patient_safety', label: 'ความปลอดภัยผู้ป่วย' },
  { id: 'infection_control', label: 'การควบคุมการติดเชื้อ' },
  { id: 'clinical_outcome', label: 'ผลลัพธ์ทางคลินิก' },
  { id: 'service_readiness', label: 'คุณภาพบริการและความพร้อม' },
];

export function MonthlyEntryView({
  ownerId,
  recordedBy,
  entries,
  year,
  month,
  activeScheme,
  focusIndicatorId,
  onYearChange,
  onMonthChange,
  onSchemeChange,
  onClearFocusIndicator,
  onSaveBatch,
  onDeleteEntry,
}: MonthlyEntryViewProps) {
  const [drafts, setDrafts] = useState<Record<IndicatorId, IndicatorDraft>>(
    {} as Record<IndicatorId, IndicatorDraft>
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | IndicatorCategory>('all');
  const [searchText, setSearchText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingOneId, setSavingOneId] = useState<IndicatorId | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<IndicatorId | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [invalidIds, setInvalidIds] = useState<Set<IndicatorId>>(new Set());
  const cardRefs = useRef<Partial<Record<IndicatorId, HTMLDivElement | null>>>({});

  const existingMap = useMemo(() => {
    const map = new Map<IndicatorId, IcuIndicatorEntry>();
    for (const e of entries) {
      if (e.year === year && e.month === month && e.scheme === activeScheme) {
        map.set(e.indicatorId, e);
      }
    }
    return map;
  }, [entries, year, month, activeScheme]);

  const schemeFillCounts = useMemo(() => {
    const counts: Record<PaymentScheme, { filled: number; missed: number }> = {
      sso: { filled: 0, missed: 0 },
      cash: { filled: 0, missed: 0 },
      ucep: { filled: 0, missed: 0 },
    };
    for (const e of entries) {
      if (e.year === year && e.month === month) {
        counts[e.scheme].filled += 1;
        if (!e.isMet) counts[e.scheme].missed += 1;
      }
    }
    return counts;
  }, [entries, year, month]);

  useEffect(() => {
    const nextDrafts = {} as Record<IndicatorId, IndicatorDraft>;
    for (const ind of ICU_INDICATORS) {
      const existing = existingMap.get(ind.id);
      nextDrafts[ind.id] = {
        indicatorId: ind.id,
        valueStr: existing ? String(existing.value) : '',
        numeratorStr:
          existing && existing.numerator > 0 ? String(existing.numerator) : '',
        denominatorStr:
          existing && existing.denominator > 0
            ? String(existing.denominator)
            : '',
        incidentDetail: existing?.incidentDetail ?? '',
        correctiveAction: existing?.correctiveAction ?? '',
        dirty: false,
        existingId: existing?.id,
      };
    }
    setDrafts(nextDrafts);
    setValidationError(null);
    setInvalidIds(new Set());
    setConfirmDeleteId(null);
  }, [existingMap]);

  useEffect(() => {
    if (focusIndicatorId && cardRefs.current[focusIndicatorId]) {
      setCategoryFilter('all');
      setSearchText('');
      setTimeout(() => {
        cardRefs.current[focusIndicatorId]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        onClearFocusIndicator();
      }, 120);
    }
  }, [focusIndicatorId, onClearFocusIndicator]);

  const updateDraft = (
    id: IndicatorId,
    updater: (prev: IndicatorDraft) => IndicatorDraft
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: updater(prev[id]),
    }));
    setInvalidIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleNumeratorOrDenominatorChange = (
    id: IndicatorId,
    field: 'numeratorStr' | 'denominatorStr',
    raw: string
  ) => {
    const ind = INDICATOR_MAP[id];
    updateDraft(id, (prev) => {
      const next = { ...prev, [field]: raw, dirty: true };
      const num = parseFloat(next.numeratorStr);
      const den = parseFloat(next.denominatorStr);
      if (ind.hasDenominator) {
        const calc = calculateRateFromCounts(num, den, ind);
        if (calc !== null) {
          next.valueStr = String(calc);
        }
      } else if (next.numeratorStr.trim() !== '' && !Number.isNaN(num) && num >= 0) {
        next.valueStr = String(num);
      }
      return next;
    });
  };

  const handleDirectValueChange = (id: IndicatorId, raw: string) => {
    updateDraft(id, (prev) => ({
      ...prev,
      valueStr: raw,
      dirty: true,
    }));
  };

  const dirtyList = useMemo(() => {
    return ICU_INDICATORS.filter((ind) => {
      const d = drafts[ind.id];
      return d && d.dirty && d.valueStr.trim() !== '';
    });
  }, [drafts]);

  const validateDraftForSave = (
    indId: IndicatorId
  ): { ok: true; input: UpsertIcuEntryInput } | { ok: false; message: string } => {
    const d = drafts[indId];
    const ind = INDICATOR_MAP[indId];
    if (!d || d.valueStr.trim() === '') {
      return { ok: false, message: `กรุณาระบุค่าตัวชี้วัดข้อ ${ind.order}` };
    }
    const val = Number(d.valueStr);
    if (Number.isNaN(val) || val < 0 || val > BLUEPRINT_LIMITS.VALUE_MAX) {
      return {
        ok: false,
        message: `ค่าตัวชี้วัดข้อ ${ind.order} ต้องเป็นตัวเลขระหว่าง 0 ถึง ${BLUEPRINT_LIMITS.VALUE_MAX.toLocaleString()}`,
      };
    }

    const met = evaluateIndicatorTarget(indId, val);
    if (!met) {
      if (d.incidentDetail.trim().length === 0) {
        return {
          ok: false,
          message: `ข้อ ${ind.order} (${ind.shortName}) ไม่ผ่านเกณฑ์เป้าหมาย กรุณาระบุรายละเอียดตัวชี้วัด`,
        };
      }
      if (d.correctiveAction.trim().length === 0) {
        return {
          ok: false,
          message: `ข้อ ${ind.order} (${ind.shortName}) ไม่ผ่านเกณฑ์เป้าหมาย กรุณาระบุแนวทางการแก้ไข`,
        };
      }
    }

    const numVal = d.numeratorStr.trim() ? Number(d.numeratorStr) : 0;
    const denVal = d.denominatorStr.trim() ? Number(d.denominatorStr) : 0;

    return {
      ok: true,
      input: {
        ownerId,
        year,
        month,
        indicatorId: indId,
        scheme: activeScheme,
        value: val,
        numerator: Number.isFinite(numVal) && numVal >= 0 ? numVal : 0,
        denominator: Number.isFinite(denVal) && denVal >= 0 ? denVal : 0,
        incidentDetail: d.incidentDetail.trim(),
        correctiveAction: d.correctiveAction.trim(),
        recordedBy,
        existingDocId: d.existingId,
      },
    };
  };

  const handleSaveAllDirty = async () => {
    if (dirtyList.length === 0) return;
    setValidationError(null);
    const inputs: UpsertIcuEntryInput[] = [];
    const badIds = new Set<IndicatorId>();
    let firstError: string | null = null;

    for (const ind of dirtyList) {
      const check = validateDraftForSave(ind.id);
      if (check.ok) {
        inputs.push(check.input);
      } else {
        badIds.add(ind.id);
        if (!firstError) firstError = check.message;
      }
    }

    if (badIds.size > 0) {
      setInvalidIds(badIds);
      setValidationError(
        firstError ?? 'กรุณากรอกรายละเอียดและแนวทางการแก้ไขในข้อที่ไม่ผ่านเกณฑ์ให้ครบถ้วน'
      );
      const firstBadId = Array.from(badIds)[0];
      cardRefs.current[firstBadId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }

    setSaving(true);
    try {
      await onSaveBatch(inputs);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOne = async (indId: IndicatorId) => {
    setValidationError(null);
    const check = validateDraftForSave(indId);
    if (!check.ok) {
      setInvalidIds(new Set([indId]));
      setValidationError(check.message);
      cardRefs.current[indId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }

    setSavingOneId(indId);
    try {
      await onSaveBatch([check.input]);
    } finally {
      setSavingOneId(null);
    }
  };

  const visibleIndicators = useMemo(() => {
    return ICU_INDICATORS.filter((ind) => {
      if (categoryFilter !== 'all' && ind.category !== categoryFilter) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        return (
          ind.name.toLowerCase().includes(q) ||
          ind.targetLabel.toLowerCase().includes(q) ||
          String(ind.order).includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, searchText]);

  const activeSchemeDef = SCHEME_MAP[activeScheme];

  return (
    <div className="space-y-6 pb-20">
      {/* Vibrant Header Banner */}
      <div className="bg-gradient-to-r from-teal-500 via-emerald-500 to-sky-500 rounded-2xl p-6 sm:p-7 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-white/90 mb-1">
            บันทึกข้อมูลรายเดือน · แยกตามสิทธิ์การรักษา
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            บันทึกตัวชี้วัดแผนกผู้ป่วยวิกฤต (14 ตัวชี้วัด)
          </h1>
          <p className="text-sm sm:text-base text-white/95 font-medium mt-1">
            เดือน{getThaiMonthLabel(month)} พ.ศ. {toBuddhistYear(year)} · สิทธิ์{activeSchemeDef.label}
          </p>
        </div>

        {/* Save All CTA */}
        <button
          type="button"
          onClick={handleSaveAllDirty}
          disabled={dirtyList.length === 0 || saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-teal-700 hover:bg-teal-50 disabled:bg-white/30 disabled:text-white/70 text-sm font-bold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving
            ? 'กำลังบันทึก...'
            : dirtyList.length > 0
            ? `บันทึกที่แก้ไขทั้งหมด (${dirtyList.length} ข้อ)`
            : 'ไม่มีรายการรอการบันทึก'}
        </button>
      </div>

      {/* Period + Payment Scheme Selector Card */}
      <div className="bg-white border border-sky-100 rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200 rounded-xl px-3.5 py-2">
              <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
              <label htmlFor="entry-year" className="text-sm font-medium text-slate-700">
                ปี พ.ศ.
              </label>
              <select
                id="entry-year"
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

            <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200 rounded-xl px-3.5 py-2">
              <label htmlFor="entry-month" className="text-sm font-medium text-slate-700">
                เดือน
              </label>
              <select
                id="entry-month"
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
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="ค้นหาตัวชี้วัด..."
              className="w-full pl-10 pr-4 py-2.5 bg-sky-50/50 border border-sky-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
            />
          </div>
        </div>

        {/* 3 Payment Scheme Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          {PAYMENT_SCHEMES.map((s, idx) => {
            const isSelected = activeScheme === s.id;
            const info = schemeFillCounts[s.id];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSchemeChange(s.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? `${s.softBgClass} ${s.borderClass} ring-2 ring-offset-1 shadow-xs`
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
                style={
                  isSelected
                    ? { ['--tw-ring-color' as string]: s.accentHex }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-base font-bold"
                    style={{ color: isSelected ? s.accentHex : '#0F172A' }}
                  >
                    {idx + 1}. สิทธิ์{s.label}
                  </span>
                  <span className="text-sm font-mono font-bold tabular-nums text-slate-700">
                    {info.filled}/14
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">
                  {s.description}
                  {info.missed > 0 && (
                    <span className="text-rose-600 font-bold">
                      {' '}
                      · ไม่ผ่าน {info.missed} ข้อ
                    </span>
                  )}
                </p>
              </button>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === c.id
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'bg-sky-50/70 text-slate-700 hover:bg-sky-100 hover:text-sky-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Validation Error Alert */}
      {validationError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-300 flex items-start gap-3 text-rose-800"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm sm:text-base font-semibold leading-relaxed">
            {validationError}
          </div>
        </div>
      )}

      {/* 14 Indicator Entry Cards */}
      <div className="space-y-4">
        {visibleIndicators.map((ind) => {
          const d = drafts[ind.id];
          if (!d) return null;

          const hasValue = d.valueStr.trim() !== '' && !Number.isNaN(Number(d.valueStr));
          const numericValue = hasValue ? Number(d.valueStr) : null;
          const isMet =
            numericValue !== null ? evaluateIndicatorTarget(ind.id, numericValue) : null;
          const isOutOfTarget = isMet === false;
          const isHighlightedInvalid = invalidIds.has(ind.id);
          const isSaved = Boolean(d.existingId) && !d.dirty;

          return (
            <div
              key={ind.id}
              ref={(el) => {
                cardRefs.current[ind.id] = el;
              }}
              className={`bg-white rounded-2xl border p-5 sm:p-6 transition-colors shadow-xs ${
                isHighlightedInvalid
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : isOutOfTarget
                  ? 'border-rose-200 bg-rose-50/25'
                  : 'border-sky-100'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-base tabular-nums shrink-0 ${
                      isOutOfTarget
                        ? 'bg-rose-500 text-white'
                        : isMet === true
                        ? 'bg-emerald-500 text-white'
                        : 'bg-sky-500 text-white'
                    }`}
                  >
                    {String(ind.order).padStart(2, '0')}
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                      {ind.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600 mt-1">
                      <span>{ind.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-teal-700 font-mono tabular-nums">
                        เป้าหมาย: {ind.targetLabel}
                      </span>
                      {isSaved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-semibold">
                            บันทึกแล้ว
                          </span>
                        </>
                      )}
                      {d.dirty && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-bold">
                            มีการแก้ไข (ยังไม่บันทึก)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Status Indicator */}
                <div className="flex items-center gap-2 shrink-0">
                  {isMet === true && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ผ่านเกณฑ์เป้าหมาย
                    </span>
                  )}
                  {isOutOfTarget && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-600">
                      <AlertTriangle className="w-5 h-5 text-rose-500" />
                      ไม่ผ่านเกณฑ์เป้าหมาย
                    </span>
                  )}
                </div>
              </div>

              {/* Measurement Inputs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {ind.hasDenominator ? (
                  <>
                    <div className="md:col-span-4">
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        {ind.numeratorLabel} (ตัวตั้ง · ไม่บังคับ)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={d.numeratorStr}
                        onChange={(e) =>
                          handleNumeratorOrDenominatorChange(
                            ind.id,
                            'numeratorStr',
                            e.target.value
                          )
                        }
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-sky-50/40 border border-slate-200 rounded-xl text-base font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        {ind.denominatorLabel} (ตัวหาร · ไม่บังคับ)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={d.denominatorStr}
                        onChange={(e) =>
                          handleNumeratorOrDenominatorChange(
                            ind.id,
                            'denominatorStr',
                            e.target.value
                          )
                        }
                        placeholder="0"
                        className="w-full px-4 py-2.5 bg-sky-50/40 border border-slate-200 rounded-xl text-base font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                      />
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-8 flex items-center gap-2 text-sm text-slate-600 pb-2.5">
                    <Calculator className="w-4 h-4 text-sky-500 shrink-0" />
                    <span>
                      ตัวชี้วัดนี้นับจำนวนอุบัติการณ์จริงโดยตรง ({ind.numeratorLabel})
                    </span>
                  </div>
                )}

                {/* Final KPI Value Input */}
                <div className="md:col-span-4">
                  <label className="block text-sm font-bold text-slate-900 mb-1.5">
                    ผลลัพธ์ตัวชี้วัด ({ind.unit}) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={d.valueStr}
                    onChange={(e) =>
                      handleDirectValueChange(ind.id, e.target.value)
                    }
                    placeholder="กรอกค่า..."
                    className={`w-full px-4 py-2.5 rounded-xl text-base font-mono font-bold tabular-nums focus:outline-none focus:ring-2 ${
                      isOutOfTarget
                        ? 'bg-rose-50 border border-rose-300 text-rose-800 focus:ring-rose-500/30 focus:border-rose-500'
                        : isMet === true
                        ? 'bg-emerald-50/70 border border-emerald-300 text-emerald-900 focus:ring-emerald-500/30 focus:border-emerald-500'
                        : 'bg-white border border-slate-300 text-slate-900 focus:ring-sky-500/30 focus:border-sky-500'
                    }`}
                  />
                </div>
              </div>

              {/* Mandatory Detail & Corrective Action Plan when Out of Target */}
              {isOutOfTarget && (
                <div className="mt-5 pt-5 border-t border-rose-200 space-y-4">
                  <div className="flex items-start gap-2.5 text-rose-700">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                    <p className="text-sm font-bold leading-relaxed">
                      ตัวชี้วัดข้อนี้ไม่ได้ตามเป้าหมาย ({ind.targetLabel}) —
                      ระบบบังคับให้ระบุรายละเอียดตัวชี้วัดและแนวทางการแก้ไขก่อนบันทึก
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-bold text-slate-800">
                          รายละเอียดตัวชี้วัด / สาเหตุของอุบัติการณ์{' '}
                          <span className="text-rose-600">* (บังคับกรอก)</span>
                        </label>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {d.incidentDetail.length}/{BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX}
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX}
                        value={d.incidentDetail}
                        onChange={(e) =>
                          updateDraft(ind.id, (prev) => ({
                            ...prev,
                            incidentDetail: e.target.value,
                            dirty: true,
                          }))
                        }
                        placeholder="ระบุรายละเอียดเหตุการณ์ ปัจจัยสาเหตุ จำนวนเคส หรือช่วงเวรที่พบ..."
                        className={`w-full px-4 py-3 rounded-xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          isHighlightedInvalid && d.incidentDetail.trim().length === 0
                            ? 'bg-rose-50 border border-rose-400 focus:ring-rose-500/30'
                            : 'bg-white border border-slate-300 focus:ring-sky-500/30 focus:border-sky-500'
                        }`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-bold text-slate-800">
                          แนวทางการแก้ไขและป้องกัน{' '}
                          <span className="text-rose-600">* (บังคับกรอก)</span>
                        </label>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {d.correctiveAction.length}/
                          {BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX}
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX}
                        value={d.correctiveAction}
                        onChange={(e) =>
                          updateDraft(ind.id, (prev) => ({
                            ...prev,
                            correctiveAction: e.target.value,
                            dirty: true,
                          }))
                        }
                        placeholder="ระบุมาตรการแก้ไข การทบทวนแนวปฏิบัติ การนิเทศติดตาม และผู้รับผิดชอบ..."
                        className={`w-full px-4 py-3 rounded-xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                          isHighlightedInvalid && d.correctiveAction.trim().length === 0
                            ? 'bg-rose-50 border border-rose-400 focus:ring-rose-500/30'
                            : 'bg-white border border-slate-300 focus:ring-sky-500/30 focus:border-sky-500'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {isMet === true && (d.incidentDetail || d.correctiveAction) && (
                <div className="mt-4 pt-3 border-t border-slate-100 text-sm text-slate-600">
                  หมายเหตุเดิม: {d.incidentDetail || d.correctiveAction}
                </div>
              )}

              {/* Card Footer Actions */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  {d.existingId &&
                    (confirmDeleteId === ind.id ? (
                      <div className="inline-flex items-center gap-2 text-sm">
                        <span className="text-rose-700 font-bold">
                          ยืนยันลบข้อมูลข้อนี้?
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            if (d.existingId) {
                              await onDeleteEntry(d.existingId);
                              setConfirmDeleteId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
                        >
                          ยืนยันลบ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ind.id)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        ลบข้อมูลข้อนี้
                      </button>
                    ))}
                </div>

                <button
                  type="button"
                  disabled={!d.dirty || !hasValue || savingOneId === ind.id || saving}
                  onClick={() => handleSaveOne(ind.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    d.dirty && hasValue
                      ? 'bg-teal-500 hover:bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  {savingOneId === ind.id ? 'กำลังบันทึก...' : 'บันทึกข้อนี้'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sticky Bottom Action Bar */}
      {dirtyList.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-sky-900 text-white rounded-2xl px-5 py-4 shadow-xl flex items-center justify-between gap-4 no-print">
          <div className="text-sm sm:text-base font-medium">
            <span className="font-bold text-amber-300 font-mono tabular-nums">
              {dirtyList.length}
            </span>{' '}
            รายการที่มีการแก้ไขรอการบันทึก (สิทธิ์{activeSchemeDef.label})
          </div>
          <button
            type="button"
            onClick={handleSaveAllDirty}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'กำลังบันทึก...' : 'บันทึกทั้งหมด'}
          </button>
        </div>
      )}
    </div>
  );
}
