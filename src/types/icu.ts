export type PaymentScheme = 'sso' | 'cash' | 'ucep';

export type IndicatorId =
  | 'IND_01'
  | 'IND_02'
  | 'IND_03'
  | 'IND_04'
  | 'IND_05'
  | 'IND_06'
  | 'IND_07'
  | 'IND_08'
  | 'IND_09'
  | 'IND_10'
  | 'IND_11'
  | 'IND_12'
  | 'IND_13'
  | 'IND_14';

export type TargetOperator = 'lte' | 'gte' | 'eq_zero';

export type IndicatorCategory =
  | 'patient_safety'
  | 'infection_control'
  | 'clinical_outcome'
  | 'service_readiness';

export interface IndicatorDefinition {
  id: IndicatorId;
  order: number;
  name: string;
  shortName: string;
  category: IndicatorCategory;
  categoryLabel: string;
  targetLabel: string;
  operator: TargetOperator;
  targetValue: number;
  unit: string;
  multiplier: 1 | 100 | 1000;
  hasDenominator: boolean;
  numeratorLabel: string;
  denominatorLabel: string;
}

export interface SchemeDefinition {
  id: PaymentScheme;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
  activeTabClass: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  position: string;
  department: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IcuIndicatorEntry {
  id: string;
  ownerId: string;
  year: number;
  month: number;
  indicatorId: IndicatorId;
  scheme: PaymentScheme;
  value: number;
  numerator: number;
  denominator: number;
  isMet: boolean;
  incidentDetail: string;
  correctiveAction: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IndicatorDraft {
  indicatorId: IndicatorId;
  valueStr: string;
  numeratorStr: string;
  denominatorStr: string;
  incidentDetail: string;
  correctiveAction: string;
  dirty: boolean;
  existingId?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export type AppTab = 'dashboard' | 'entry' | 'action_plans' | 'indicators';
export type PeriodMode = 'monthly' | 'yearly';
export type SchemeFilter = 'all' | PaymentScheme;
