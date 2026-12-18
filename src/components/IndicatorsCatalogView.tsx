import { useState } from 'react';
import { BookOpen, Search, Target } from 'lucide-react';
import { ICU_INDICATORS } from '../constants/indicators';
import { IndicatorCategory } from '../types/icu';

const CATEGORY_TABS: { id: 'all' | IndicatorCategory; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด (14)' },
  { id: 'patient_safety', label: 'ความปลอดภัยผู้ป่วย' },
  { id: 'infection_control', label: 'การควบคุมการติดเชื้อ' },
  { id: 'clinical_outcome', label: 'ผลลัพธ์ทางคลินิก' },
  { id: 'service_readiness', label: 'คุณภาพบริการและความพร้อม' },
];

export function IndicatorsCatalogView() {
  const [category, setCategory] = useState<'all' | IndicatorCategory>('all');
  const [queryText, setQueryText] = useState('');

  const filtered = ICU_INDICATORS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (queryText.trim()) {
      const q = queryText.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.targetLabel.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Vibrant Header Banner */}
      <div className="bg-gradient-to-r from-indigo-500 via-sky-500 to-teal-500 rounded-2xl p-6 sm:p-7 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-white/90 mb-1">
            คู่มือเกณฑ์เป้าหมายและสูตรคำนวณ
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            รายการตัวชี้วัดแผนกผู้ป่วยวิกฤต (14 ตัวชี้วัด)
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-1">
            เกณฑ์เป้าหมายมาตรฐานสำหรับการประเมินคุณภาพประจำเดือน แยกตามสิทธิ์ ประกันสังคม · เงินสด · UCEP
          </p>
        </div>
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="ค้นหาชื่อตัวชี้วัดหรือเกณฑ์..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-white/30 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/60 shadow-sm"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-sky-100 rounded-2xl w-fit shadow-xs">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`px-4 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === tab.id
                ? 'bg-sky-500 text-white shadow-sm'
                : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-sky-50/80 border-b border-sky-100 text-sm font-bold text-slate-700">
                <th className="py-4 px-5 w-16 text-center">ลำดับ</th>
                <th className="py-4 px-5">ชื่อตัวชี้วัดและหมวดหมู่</th>
                <th className="py-4 px-5 whitespace-nowrap">เกณฑ์เป้าหมาย</th>
                <th className="py-4 px-5">สูตรการคำนวณ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm sm:text-[15px]">
              {filtered.map((ind) => (
                <tr key={ind.id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="py-4 px-5 text-center font-mono font-bold text-sky-600 tabular-nums text-base">
                    {String(ind.order).padStart(2, '0')}
                  </td>
                  <td className="py-4 px-5">
                    <p className="font-bold text-slate-900 leading-snug">{ind.name}</p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {ind.categoryLabel} · หน่วยวัด: {ind.unit}
                    </p>
                  </td>
                  <td className="py-4 px-5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-teal-700 tabular-nums text-sm sm:text-base">
                      <Target className="w-4 h-4 text-teal-500 shrink-0" />
                      {ind.targetLabel}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-sm text-slate-700 leading-relaxed">
                    {ind.hasDenominator ? (
                      <span>
                        ({ind.numeratorLabel} ÷ {ind.denominatorLabel}) ×{' '}
                        <span className="font-mono font-bold text-sky-700 tabular-nums">
                          {ind.multiplier.toLocaleString()}
                        </span>
                      </span>
                    ) : (
                      <span>นับจำนวนจริง ({ind.numeratorLabel})</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500 text-base">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    ไม่พบตัวชี้วัดที่ตรงกับคำค้นหา
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
