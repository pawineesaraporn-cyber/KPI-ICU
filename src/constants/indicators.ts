import { IndicatorDefinition, IndicatorId, PaymentScheme, SchemeDefinition } from '../types/icu';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
 */
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX_LENGTH: 128,
  DISPLAY_NAME_MAX: 120,
  POSITION_MAX: 120,
  DEPARTMENT_MAX: 120,
  RECORDED_BY_MAX: 120,
  INCIDENT_DETAIL_MAX: 2000,
  CORRECTIVE_ACTION_MAX: 2000,
  VALUE_MIN: 0,
  VALUE_MAX: 100000,
  NUMERATOR_MAX: 1000000,
  DENOMINATOR_MAX: 1000000,
  YEAR_MIN: 2020,
  YEAR_MAX: 2040,
} as const;

export const HEAD_NURSE_ADMIN_EMAIL = 'pawinee.saraporn@gmail.com';

export const PAYMENT_SCHEMES: SchemeDefinition[] = [
  {
    id: 'sso',
    label: 'ประกันสังคม',
    shortLabel: 'ประกันสังคม',
    description: 'ผู้ป่วยสิทธิประกันสังคม (SSO)',
    accentHex: '#0EA5E9',
    softBgClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    borderClass: 'border-sky-300',
    activeTabClass: 'bg-sky-500 text-white shadow-sm',
  },
  {
    id: 'cash',
    label: 'เงินสด',
    shortLabel: 'เงินสด',
    description: 'ผู้ป่วยชำระเงินเอง / ประกันเอกชน',
    accentHex: '#10B981',
    softBgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-300',
    activeTabClass: 'bg-emerald-500 text-white shadow-sm',
  },
  {
    id: 'ucep',
    label: 'UCEP',
    shortLabel: 'UCEP',
    description: 'ผู้ป่วยฉุกเฉินวิกฤต มีสิทธิทุกที่',
    accentHex: '#F97316',
    softBgClass: 'bg-orange-50',
    textClass: 'text-orange-700',
    borderClass: 'border-orange-300',
    activeTabClass: 'bg-orange-500 text-white shadow-sm',
  },
];

export const SCHEME_MAP: Record<PaymentScheme, SchemeDefinition> = {
  sso: PAYMENT_SCHEMES[0],
  cash: PAYMENT_SCHEMES[1],
  ucep: PAYMENT_SCHEMES[2],
};

export const ICU_INDICATORS: IndicatorDefinition[] = [
  {
    id: 'IND_01',
    order: 1,
    name: 'อัตราการ Identification ผิดพลาด',
    shortName: 'Identification ผิดพลาด',
    category: 'patient_safety',
    categoryLabel: 'ความปลอดภัยผู้ป่วย',
    targetLabel: '≤ 0.3%',
    operator: 'lte',
    targetValue: 0.3,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งระบุตัวตนผิดพลาด',
    denominatorLabel: 'จำนวนครั้งการให้บริการทั้งหมด',
  },
  {
    id: 'IND_02',
    order: 2,
    name: 'อัตราการบริหารยาผู้ป่วยในระดับ C ขึ้นไป ผิดพลาด',
    shortName: 'บริหารยาระดับ C ขึ้นไปผิดพลาด',
    category: 'patient_safety',
    categoryLabel: 'ความปลอดภัยผู้ป่วย',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    operator: 'lte',
    targetValue: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    multiplier: 1000,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งบริหารยาผิดพลาด (≥ C)',
    denominatorLabel: 'จำนวนวันนอนรวม (วันนอน)',
  },
  {
    id: 'IND_03',
    order: 3,
    name: 'อัตราการเกิด VAP',
    shortName: 'อัตราการเกิด VAP',
    category: 'infection_control',
    categoryLabel: 'การควบคุมการติดเชื้อ',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    operator: 'lte',
    targetValue: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    multiplier: 1000,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งการเกิด VAP',
    denominatorLabel: 'จำนวนวันนอน/วันใช้เครื่องช่วยหายใจ',
  },
  {
    id: 'IND_04',
    order: 4,
    name: 'อัตราการติดเชื้อในกระแสเลือด (CLABSI)',
    shortName: 'ติดเชื้อในกระแสเลือด (CLABSI)',
    category: 'infection_control',
    categoryLabel: 'การควบคุมการติดเชื้อ',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    operator: 'lte',
    targetValue: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    multiplier: 1000,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งการเกิด CLABSI',
    denominatorLabel: 'จำนวนวันนอน/วันคาสายสวนกลาง',
  },
  {
    id: 'IND_05',
    order: 5,
    name: 'อัตราการเกิด Phlebitis',
    shortName: 'อัตราการเกิด Phlebitis',
    category: 'infection_control',
    categoryLabel: 'การควบคุมการติดเชื้อ',
    targetLabel: '≤ 0.3%',
    operator: 'lte',
    targetValue: 0.3,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งการเกิด Phlebitis',
    denominatorLabel: 'จำนวนครั้ง/วันให้สารน้ำทางหลอดเลือดดำ',
  },
  {
    id: 'IND_06',
    order: 6,
    name: 'อัตราการติดเชื้อทางเดินปัสสาวะที่สัมพันธ์กับการคาสายสวนปัสสาวะ',
    shortName: 'ติดเชื้อทางเดินปัสสาวะ (CAUTI)',
    category: 'infection_control',
    categoryLabel: 'การควบคุมการติดเชื้อ',
    targetLabel: '≤ 3 ครั้ง/1,000 Catheter Days',
    operator: 'lte',
    targetValue: 3,
    unit: 'ครั้ง/1,000 Catheter Days',
    multiplier: 1000,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งการติดเชื้อ CAUTI',
    denominatorLabel: 'จำนวน Catheter Days',
  },
  {
    id: 'IND_07',
    order: 7,
    name: 'อัตราการเสียชีวิตของผู้ป่วย Sepsis',
    shortName: 'เสียชีวิตผู้ป่วย Sepsis',
    category: 'clinical_outcome',
    categoryLabel: 'ผลลัพธ์ทางคลินิก',
    targetLabel: '0%',
    operator: 'eq_zero',
    targetValue: 0,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนผู้ป่วย Sepsis เสียชีวิต',
    denominatorLabel: 'จำนวนผู้ป่วย Sepsis ทั้งหมด',
  },
  {
    id: 'IND_08',
    order: 8,
    name: 'อัตราการเกิดแผลกดทับทุกระดับ',
    shortName: 'แผลกดทับทุกระดับ',
    category: 'patient_safety',
    categoryLabel: 'ความปลอดภัยผู้ป่วย',
    targetLabel: '≤ 3 ครั้ง/1,000 วันนอน',
    operator: 'lte',
    targetValue: 3,
    unit: 'ครั้ง/1,000 วันนอน',
    multiplier: 1000,
    hasDenominator: true,
    numeratorLabel: 'จำนวนครั้งการเกิดแผลกดทับ',
    denominatorLabel: 'จำนวนวันนอนรวม (วันนอน)',
  },
  {
    id: 'IND_09',
    order: 9,
    name: 'อุบัติการณ์ผู้ป่วยดึงท่อช่วยหายใจ',
    shortName: 'ผู้ป่วยดึงท่อช่วยหายใจ',
    category: 'patient_safety',
    categoryLabel: 'ความปลอดภัยผู้ป่วย',
    targetLabel: '0 ราย',
    operator: 'eq_zero',
    targetValue: 0,
    unit: 'ราย',
    multiplier: 1,
    hasDenominator: false,
    numeratorLabel: 'จำนวนผู้ป่วยดึงท่อช่วยหายใจ (ราย)',
    denominatorLabel: '',
  },
  {
    id: 'IND_10',
    order: 10,
    name: 'อัตราการย้ายลง ICU ภายใน 24 ชม. หลังย้ายขึ้น',
    shortName: 'ย้ายกลับ ICU ภายใน 24 ชม.',
    category: 'clinical_outcome',
    categoryLabel: 'ผลลัพธ์ทางคลินิก',
    targetLabel: '0%',
    operator: 'eq_zero',
    targetValue: 0,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนผู้ป่วยย้ายกลับ ICU ≤ 24 ชม.',
    denominatorLabel: 'จำนวนผู้ป่วยที่ย้ายออกจาก ICU ทั้งหมด',
  },
  {
    id: 'IND_11',
    order: 11,
    name: 'อัตราการ Refer ผู้ป่วยที่เกินศักยภาพ',
    shortName: 'Refer ผู้ป่วยเกินศักยภาพ',
    category: 'clinical_outcome',
    categoryLabel: 'ผลลัพธ์ทางคลินิก',
    targetLabel: '≤ 0.5%',
    operator: 'lte',
    targetValue: 0.5,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนผู้ป่วย Refer เกินศักยภาพ',
    denominatorLabel: 'จำนวนผู้ป่วยรับไว้ใน ICU ทั้งหมด',
  },
  {
    id: 'IND_12',
    order: 12,
    name: 'อัตราความพึงพอใจในการให้บริการเกณฑ์ดี',
    shortName: 'ความพึงพอใจเกณฑ์ดี',
    category: 'service_readiness',
    categoryLabel: 'คุณภาพบริการและความพร้อม',
    targetLabel: '≥ 85%',
    operator: 'gte',
    targetValue: 85,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนผู้พึงพอใจระดับดีขึ้นไป',
    denominatorLabel: 'จำนวนผู้ตอบแบบสอบถามทั้งหมด',
  },
  {
    id: 'IND_13',
    order: 13,
    name: 'อุบัติการณ์ความไม่พร้อมของ (อุปกรณ์ เครื่องมือ ยา) ส่งผลให้การทำ CPR ไม่มีประสิทธิผล',
    shortName: 'ความไม่พร้อมอุปกรณ์/ยา CPR',
    category: 'service_readiness',
    categoryLabel: 'คุณภาพบริการและความพร้อม',
    targetLabel: '0 ครั้ง',
    operator: 'eq_zero',
    targetValue: 0,
    unit: 'ครั้ง',
    multiplier: 1,
    hasDenominator: false,
    numeratorLabel: 'จำนวนอุบัติการณ์ความไม่พร้อม (ครั้ง)',
    denominatorLabel: '',
  },
  {
    id: 'IND_14',
    order: 14,
    name: 'อัตราผู้ป่วย Readmission ที่สัมพันธ์กับโรคเดิมโดยไม่ได้วางแผน ภายใน 28 วัน',
    shortName: 'Readmission โรคเดิมใน 28 วัน',
    category: 'clinical_outcome',
    categoryLabel: 'ผลลัพธ์ทางคลินิก',
    targetLabel: '≤ 0.3%',
    operator: 'lte',
    targetValue: 0.3,
    unit: '%',
    multiplier: 100,
    hasDenominator: true,
    numeratorLabel: 'จำนวนผู้ป่วย Readmission ≤ 28 วัน',
    denominatorLabel: 'จำนวนผู้ป่วยจำหน่ายทั้งหมด',
  },
];

export const INDICATOR_MAP: Record<IndicatorId, IndicatorDefinition> = ICU_INDICATORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<IndicatorId, IndicatorDefinition>
);

export const THAI_MONTHS = [
  { value: 1, label: 'มกราคม', short: 'ม.ค.' },
  { value: 2, label: 'กุมภาพันธ์', short: 'ก.พ.' },
  { value: 3, label: 'มีนาคม', short: 'มี.ค.' },
  { value: 4, label: 'เมษายน', short: 'เม.ย.' },
  { value: 5, label: 'พฤษภาคม', short: 'พ.ค.' },
  { value: 6, label: 'มิถุนายน', short: 'มิ.ย.' },
  { value: 7, label: 'กรกฎาคม', short: 'ก.ค.' },
  { value: 8, label: 'สิงหาคม', short: 'ส.ค.' },
  { value: 9, label: 'กันยายน', short: 'ก.ย.' },
  { value: 10, label: 'ตุลาคม', short: 'ต.ค.' },
  { value: 11, label: 'พฤศจิกายน', short: 'พ.ย.' },
  { value: 12, label: 'ธันวาคม', short: 'ธ.ค.' },
] as const;

export function toBuddhistYear(ceYear: number): number {
  return ceYear + 543;
}

export function getThaiMonthLabel(month: number): string {
  return THAI_MONTHS.find((m) => m.value === month)?.label ?? `เดือน ${month}`;
}

export function getThaiMonthShort(month: number): string {
  return THAI_MONTHS.find((m) => m.value === month)?.short ?? `${month}`;
}

/**
 * Exact target evaluation matching expectedIsMet() in firestore.rules
 */
export function evaluateIndicatorTarget(indicatorId: IndicatorId, value: number): boolean {
  const def = INDICATOR_MAP[indicatorId];
  if (!def || Number.isNaN(value)) return false;
  switch (def.operator) {
    case 'lte':
      return value <= def.targetValue;
    case 'gte':
      return value >= def.targetValue;
    case 'eq_zero':
      return value === 0;
  }
}

export function formatIndicatorValue(value: number, indicator: IndicatorDefinition): string {
  if (!Number.isFinite(value)) return '-';
  if (indicator.unit === 'ราย' || indicator.unit === 'ครั้ง') {
    return `${Number.isInteger(value) ? value : value.toFixed(1)} ${indicator.unit}`;
  }
  const formatted = Number.isInteger(value) ? value.toString() : value.toFixed(2);
  if (indicator.unit === '%') {
    return `${formatted}%`;
  }
  return `${formatted} ${indicator.unit}`;
}

export function calculateRateFromCounts(
  numerator: number,
  denominator: number,
  indicator: IndicatorDefinition
): number | null {
  if (!indicator.hasDenominator) {
    return Number.isFinite(numerator) && numerator >= 0 ? Number(numerator.toFixed(2)) : null;
  }
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0 || numerator < 0) {
    return null;
  }
  const raw = (numerator / denominator) * indicator.multiplier;
  return Math.round(raw * 100) / 100;
}
