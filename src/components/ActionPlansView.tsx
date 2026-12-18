import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Edit3,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  formatIndicatorValue,
  getThaiMonthLabel,
  INDICATOR_MAP,
  PAYMENT_SCHEMES,
  SCHEME_MAP,
  THAI_MONTHS,
  toBuddhistYear,
} from '../constants/indicators';
import {
  IcuIndicatorEntry,
  PeriodMode,
  SchemeFilter,
} from '../types/icu';

interface ActionPlansViewProps {
  entries: IcuIndicatorEntry[];
  year: number;
  month: number;
  periodMode: PeriodMode;
  schemeFilter: SchemeFilter;
  recordedBy: string;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
  onPeriodModeChange: (mode: PeriodMode) => void;
  onSchemeFilterChange: (scheme: SchemeFilter) => void;
  onUpdateActionPlan: (
    entryId: string,
    incidentDetail: string,
    correctiveAction: string
  ) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

export function ActionPlansView({
  entries,
  year,
  month,
  periodMode,
  schemeFilter,
  onYearChange,
  onMonthChange,
  onPeriodModeChange,
  onSchemeFilterChange,
  onUpdateActionPlan,
  onDeleteEntry,
}: ActionPlansViewProps) {
  const [searchText, setSearchText] = useState('');
  const [editingEntry, setEditingEntry] = useState<IcuIndicatorEntry | null>(null);
  const [editDetail, setEditDetail] = useState('');
  const [editAction, setEditAction] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const missedEntries = useMemo(() => {
    return entries
      .filter((e) => {
        if (e.isMet) return false;
        if (periodMode === 'monthly' && e.month !== month) return false;
        if (schemeFilter !== 'all' && e.scheme !== schemeFilter) return false;
        if (searchText.trim()) {
          const q = searchText.trim().toLowerCase();
          const ind = INDICATOR_MAP[e.indicatorId];
          return (
            ind.name.toLowerCase().includes(q) ||
            e.incidentDetail.toLowerCase().includes(q) ||
            e.correctiveAction.toLowerCase().includes(q) ||
            e.recordedBy.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          b.month - a.month ||
          INDICATOR_MAP[a.indicatorId].order - INDICATOR_MAP[b.indicatorId].order
      );
  }, [entries, periodMode, month, schemeFilter, searchText]);

  const openEditor = (entry: IcuIndicatorEntry) => {
    setEditingEntry(entry);
    setEditDetail(entry.incidentDetail);
    setEditAction(entry.correctiveAction);
    setEditError(null);
  };

  const handleSaveEdit = async () => {
    if (!editingEntry) return;
    if (editDetail.trim().length === 0 || editAction.trim().length === 0) {
      setEditError('กรุณากรอกทั้งรายละเอียดตัวชี้วัดและแนวทางการแก้ไขให้ครบถ้วน');
      return;
    }
    setSavingEdit(true);
    setEditError(null);
    try {
      await onUpdateActionPlan(
        editingEntry.id,
        editDetail.trim(),
        editAction.trim()
      );
      setEditingEntry(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Vibrant Coral-Orange Banner */}
      <div className="bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 rounded-2xl p-6 sm:p-7 text-white shadow-sm">
        <p className="text-sm font-semibold text-white/90 mb-1">
          ทะเบียนติดตามคุณภาพและความปลอดภัย (CQI / RCA)
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          รายละเอียดและแนวทางการแก้ไขตัวชี้วัดที่ไม่ผ่านเกณฑ์
        </h1>
        <p className="text-sm sm:text-base text-white/95 font-medium mt-1">
          รวบรวมทุกตัวชี้วัดที่ไม่ได้ตามเป้าหมาย พร้อมสาเหตุและมาตรการป้องกันการเกิดซ้ำ
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-sky-100 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-sky-50 border border-sky-100 rounded-xl">
            <button
              type="button"
              onClick={() => onPeriodModeChange('monthly')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodMode === 'monthly'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-700 hover:text-sky-700'
              }`}
            >
              รายเดือน
            </button>
            <button
              type="button"
              onClick={() => onPeriodModeChange('yearly')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                periodMode === 'yearly'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-700 hover:text-sky-700'
              }`}
            >
              ทั้งปี พ.ศ. {toBuddhistYear(year)}
            </button>
          </div>

          <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200 rounded-xl px-3.5 py-2">
            <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
            <select
              aria-label="เลือกปี พ.ศ."
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="text-sm font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer tabular-nums"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  พ.ศ. {toBuddhistYear(y)}
                </option>
              ))}
            </select>
          </div>

          {periodMode === 'monthly' && (
            <div className="inline-flex items-center gap-2 bg-sky-50/70 border border-sky-200 rounded-xl px-3.5 py-2">
              <select
                aria-label="เลือกเดือน"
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

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onSchemeFilterChange('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                schemeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              ทุกสิทธิ์
            </button>
            {PAYMENT_SCHEMES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSchemeFilterChange(s.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer ${
                  schemeFilter === s.id ? s.activeTabClass : 'text-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="ค้นหารายละเอียด/แนวทาง..."
            className="w-full pl-10 pr-4 py-2.5 bg-sky-50/50 border border-sky-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
          />
        </div>
      </div>

      {/* Action Plan Cards */}
      {missedEntries.length === 0 ? (
        <div className="bg-white border border-emerald-100 rounded-2xl p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1.5">
            ไม่พบตัวชี้วัดที่ไม่ผ่านเกณฑ์ในช่วงเวลาที่เลือก
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto">
            ตัวชี้วัดที่บันทึกทั้งหมดอยู่ในเกณฑ์มาตรฐาน หรือยังไม่มีการบันทึกตัวชี้วัดที่เกินเป้าหมายในรอบเวลานี้
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {missedEntries.map((entry) => {
            const ind = INDICATOR_MAP[entry.indicatorId];
            const scheme = SCHEME_MAP[entry.scheme];
            return (
              <article
                key={entry.id}
                className="bg-white border border-rose-200/80 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 mb-1">
                      <span className="font-bold text-slate-800">
                        {getThaiMonthLabel(entry.month)} {toBuddhistYear(entry.year)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className="font-bold"
                        style={{ color: scheme.accentHex }}
                      >
                        สิทธิ์{scheme.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>ผู้บันทึก: {entry.recordedBy}</span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {String(ind.order).padStart(2, '0')}. {ind.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-slate-500">
                        ผลลัพธ์ / เป้าหมาย
                      </p>
                      <p className="text-base font-mono font-bold tabular-nums mt-0.5">
                        <span className="text-rose-600 inline-flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4 text-rose-500" />
                          {formatIndicatorValue(entry.value, ind)}
                        </span>
                        <span className="text-slate-400 mx-1.5">/</span>
                        <span className="text-teal-700">{ind.targetLabel}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-sm font-bold text-rose-700 mb-1.5">
                      รายละเอียดตัวชี้วัด / สาเหตุ
                    </p>
                    <p className="text-sm sm:text-base text-slate-800 bg-rose-50/60 border border-rose-200/70 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                      {entry.incidentDetail}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-sky-800 mb-1.5">
                      แนวทางการแก้ไขและป้องกัน
                    </p>
                    <p className="text-sm sm:text-base text-slate-800 bg-sky-50/70 border border-sky-200/70 rounded-xl p-4 leading-relaxed whitespace-pre-wrap">
                      {entry.correctiveAction}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  {confirmDeleteId === entry.id ? (
                    <div className="inline-flex items-center gap-2 text-sm mr-auto">
                      <span className="text-rose-700 font-bold">
                        ยืนยันลบรายการนี้?
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteEntry(entry.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
                      >
                        ยืนยันลบ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors mr-auto cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      ลบรายการ
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditor(entry)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    แก้ไขรายละเอียด / แนวทาง
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Action Plan Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditingEntry(null)}
        >
          <div
            className="bg-white border border-sky-100 rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-sky-600">
                  ปรับปรุงรายละเอียดและแนวทางการแก้ไข
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {INDICATOR_MAP[editingEntry.indicatorId].order}.{' '}
                  {INDICATOR_MAP[editingEntry.indicatorId].name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
                {editError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  รายละเอียดตัวชี้วัด / สาเหตุ *
                </label>
                <textarea
                  rows={4}
                  maxLength={BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX}
                  value={editDetail}
                  onChange={(e) => setEditDetail(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  แนวทางการแก้ไขและป้องกัน *
                </label>
                <textarea
                  rows={4}
                  maxLength={BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX}
                  value={editAction}
                  onChange={(e) => setEditAction(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingEdit ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
