import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  evaluateIndicatorTarget,
} from '../constants/indicators';
import { db, handleFirestoreError } from '../lib/firebase';
import {
  IcuIndicatorEntry,
  IndicatorId,
  OperationType,
  PaymentScheme,
} from '../types/icu';

const COLLECTION_NAME = 'icuEntries';

export function buildEntryId(
  ownerId: string,
  year: number,
  month: number,
  scheme: PaymentScheme,
  indicatorId: IndicatorId
): string {
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return `${safeOwner}_${year}_${month}_${scheme}_${indicatorId}`;
}

export function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val * 100) / 100));
}

export interface UpsertIcuEntryInput {
  ownerId: string;
  year: number;
  month: number;
  indicatorId: IndicatorId;
  scheme: PaymentScheme;
  value: number;
  numerator: number;
  denominator: number;
  incidentDetail: string;
  correctiveAction: string;
  recordedBy: string;
  existingDocId?: string;
  existingOwnerId?: string;
}

export async function fetchYearEntries(
  ownerId: string,
  year: number,
  includeAllDepartment: boolean
): Promise<IcuIndicatorEntry[]> {
  try {
    const constraints = includeAllDepartment
      ? [where('year', '==', year), limit(600)]
      : [where('ownerId', '==', ownerId), where('year', '==', year), limit(600)];

    const q = query(collection(db, COLLECTION_NAME), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<IcuIndicatorEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function saveIcuEntriesBatch(
  inputs: UpsertIcuEntryInput[]
): Promise<void> {
  if (inputs.length === 0) return;

  const batch = writeBatch(db);
  for (const input of inputs) {
    const cleanValue = clampNumber(
      input.value,
      BLUEPRINT_LIMITS.VALUE_MIN,
      BLUEPRINT_LIMITS.VALUE_MAX
    );
    const cleanNumerator = clampNumber(
      input.numerator,
      0,
      BLUEPRINT_LIMITS.NUMERATOR_MAX
    );
    const cleanDenominator = clampNumber(
      input.denominator,
      0,
      BLUEPRINT_LIMITS.DENOMINATOR_MAX
    );
    const isMet = evaluateIndicatorTarget(input.indicatorId, cleanValue);
    const cleanDetail = input.incidentDetail
      .trim()
      .slice(0, BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX);
    const cleanAction = input.correctiveAction
      .trim()
      .slice(0, BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX);
    const cleanRecordedBy =
      input.recordedBy.trim().slice(0, BLUEPRINT_LIMITS.RECORDED_BY_MAX) ||
      'พยาบาลแผนก ICU';

    if (!isMet && (cleanDetail.length === 0 || cleanAction.length === 0)) {
      throw new Error(
        `ตัวชี้วัด ${input.indicatorId} ไม่ผ่านเกณฑ์เป้าหมาย จำเป็นต้องระบุรายละเอียดและแนวทางการแก้ไข`
      );
    }

    if (input.existingDocId) {
      const ref = doc(db, COLLECTION_NAME, input.existingDocId);
      batch.update(ref, {
        value: cleanValue,
        numerator: cleanNumerator,
        denominator: cleanDenominator,
        isMet,
        incidentDetail: cleanDetail,
        correctiveAction: cleanAction,
        recordedBy: cleanRecordedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      const docId = buildEntryId(
        input.ownerId,
        input.year,
        input.month,
        input.scheme,
        input.indicatorId
      );
      const ref = doc(db, COLLECTION_NAME, docId);
      batch.set(ref, {
        ownerId: input.ownerId,
        year: Math.trunc(input.year),
        month: Math.trunc(input.month),
        indicatorId: input.indicatorId,
        scheme: input.scheme,
        value: cleanValue,
        numerator: cleanNumerator,
        denominator: cleanDenominator,
        isMet,
        incidentDetail: cleanDetail,
        correctiveAction: cleanAction,
        recordedBy: cleanRecordedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}

export async function updateSingleEntryActionPlan(
  entryId: string,
  incidentDetail: string,
  correctiveAction: string,
  recordedBy: string
): Promise<void> {
  const path = `${COLLECTION_NAME}/${entryId}`;
  const cleanDetail = incidentDetail
    .trim()
    .slice(0, BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX);
  const cleanAction = correctiveAction
    .trim()
    .slice(0, BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX);
  const cleanRecordedBy =
    recordedBy.trim().slice(0, BLUEPRINT_LIMITS.RECORDED_BY_MAX) ||
    'พยาบาลแผนก ICU';

  try {
    await updateDoc(doc(db, COLLECTION_NAME, entryId), {
      incidentDetail: cleanDetail,
      correctiveAction: cleanAction,
      recordedBy: cleanRecordedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIcuEntry(entryId: string): Promise<void> {
  const path = `${COLLECTION_NAME}/${entryId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * User-initiated sample data seeder (<= 10 realistic clinical entries for quick demonstration)
 */
export async function seedSampleEntries(
  ownerId: string,
  year: number,
  month: number,
  recordedBy: string,
  existingIds: Set<string> = new Set()
): Promise<number> {
  const samples: Array<{
    indicatorId: IndicatorId;
    scheme: PaymentScheme;
    value: number;
    numerator: number;
    denominator: number;
    incidentDetail: string;
    correctiveAction: string;
  }> = [
    {
      indicatorId: 'IND_01',
      scheme: 'sso',
      value: 0.15,
      numerator: 1,
      denominator: 650,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_02',
      scheme: 'sso',
      value: 2.1,
      numerator: 1,
      denominator: 476,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_03',
      scheme: 'ucep',
      value: 4.2,
      numerator: 2,
      denominator: 476,
      incidentDetail:
        'พบผู้ป่วยใช้เครื่องช่วยหายใจระยะยาวสิทธิ UCEP เกิด VAP จำนวน 2 ราย จากการดูดเสมหะและดูแลความสะอาดช่องปากไม่ครบทุก 4 ชม. ในเวรดึก',
      correctiveAction:
        'ทบทวนและเข้มงวดแนวทาง VAP Bundle 100% จัดทำแบบประเมิน Oral Care ด้วย Chlorhexidine 0.12% และหัวหน้าเวรสุ่มตรวจหัวเตียงสูง 30-45 องศาทุกเวร',
    },
    {
      indicatorId: 'IND_04',
      scheme: 'cash',
      value: 0,
      numerator: 0,
      denominator: 320,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_06',
      scheme: 'sso',
      value: 2.5,
      numerator: 1,
      denominator: 400,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_07',
      scheme: 'ucep',
      value: 0,
      numerator: 0,
      denominator: 18,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_08',
      scheme: 'sso',
      value: 3.8,
      numerator: 2,
      denominator: 526,
      incidentDetail:
        'พบแผลกดทับระดับ 2 บริเวณก้นกบในผู้ป่วยสูงอายุติดเตียงได้รับยากระตุ้นความดันโลหิตสูง ไม่สามารถพลิกตะแคงตัวได้เต็มที่',
      correctiveAction:
        'ประเมิน Braden Scale แรกรับทุกราย ใช้ที่นอนลมและแผ่นรองลดแรงกดทับ เปลี่ยนท่าทุก 2 ชั่วโมงร่วมกับการทาครีมบำรุงผิวและติดตามประเมินผิวหนังทุกเวร',
    },
    {
      indicatorId: 'IND_09',
      scheme: 'cash',
      value: 0,
      numerator: 0,
      denominator: 0,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_12',
      scheme: 'cash',
      value: 92.5,
      numerator: 37,
      denominator: 40,
      incidentDetail: '',
      correctiveAction: '',
    },
    {
      indicatorId: 'IND_13',
      scheme: 'ucep',
      value: 0,
      numerator: 0,
      denominator: 0,
      incidentDetail: '',
      correctiveAction: '',
    },
  ];

  const batch = writeBatch(db);
  let createdCount = 0;
  for (const s of samples) {
    const docId = buildEntryId(ownerId, year, month, s.scheme, s.indicatorId);
    if (existingIds.has(docId)) continue;
    const ref = doc(db, COLLECTION_NAME, docId);
    batch.set(ref, {
      ownerId,
      year,
      month,
      indicatorId: s.indicatorId,
      scheme: s.scheme,
      value: s.value,
      numerator: s.numerator,
      denominator: s.denominator,
      isMet: evaluateIndicatorTarget(s.indicatorId, s.value),
      incidentDetail: s.incidentDetail,
      correctiveAction: s.correctiveAction,
      recordedBy: recordedBy.slice(0, BLUEPRINT_LIMITS.RECORDED_BY_MAX) || 'หัวหน้าพยาบาล ICU',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createdCount += 1;
  }

  if (createdCount === 0) return 0;

  try {
    await batch.commit();
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}

export async function upsertSingleEntry(input: UpsertIcuEntryInput): Promise<void> {
  const cleanValue = clampNumber(
    input.value,
    BLUEPRINT_LIMITS.VALUE_MIN,
    BLUEPRINT_LIMITS.VALUE_MAX
  );
  const cleanNumerator = clampNumber(
    input.numerator,
    0,
    BLUEPRINT_LIMITS.NUMERATOR_MAX
  );
  const cleanDenominator = clampNumber(
    input.denominator,
    0,
    BLUEPRINT_LIMITS.DENOMINATOR_MAX
  );
  const isMet = evaluateIndicatorTarget(input.indicatorId, cleanValue);
  const cleanDetail = input.incidentDetail
    .trim()
    .slice(0, BLUEPRINT_LIMITS.INCIDENT_DETAIL_MAX);
  const cleanAction = input.correctiveAction
    .trim()
    .slice(0, BLUEPRINT_LIMITS.CORRECTIVE_ACTION_MAX);
  const cleanRecordedBy =
    input.recordedBy.trim().slice(0, BLUEPRINT_LIMITS.RECORDED_BY_MAX) ||
    'พยาบาลแผนก ICU';

  const docId =
    input.existingDocId ??
    buildEntryId(
      input.ownerId,
      input.year,
      input.month,
      input.scheme,
      input.indicatorId
    );
  const path = `${COLLECTION_NAME}/${docId}`;

  try {
    if (input.existingDocId) {
      await updateDoc(doc(db, COLLECTION_NAME, docId), {
        value: cleanValue,
        numerator: cleanNumerator,
        denominator: cleanDenominator,
        isMet,
        incidentDetail: cleanDetail,
        correctiveAction: cleanAction,
        recordedBy: cleanRecordedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, COLLECTION_NAME, docId), {
        ownerId: input.ownerId,
        year: Math.trunc(input.year),
        month: Math.trunc(input.month),
        indicatorId: input.indicatorId,
        scheme: input.scheme,
        value: cleanValue,
        numerator: cleanNumerator,
        denominator: cleanDenominator,
        isMet,
        incidentDetail: cleanDetail,
        correctiveAction: cleanAction,
        recordedBy: cleanRecordedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
