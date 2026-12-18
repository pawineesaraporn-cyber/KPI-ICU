/**
 * Security Rules Specification Verification Suite (Dirty Dozen Payloads)
 * Verifies that all 12 adversarial payloads violate the invariants in DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on icuEntries',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isVerifiedUser() gate.',
  },
  {
    id: 2,
    name: 'Unverified email admin spoof',
    collection: 'icuEntries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isVerifiedUser() check inside isAdmin() requiring email_verified == true.',
  },
  {
    id: 3,
    name: 'Identity spoofing ownerId on create',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'victim_uid' },
    reason: 'Blocked by incoming().ownerId == request.auth.uid.',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { isAdminApproved: true },
    reason: 'Blocked by data.keys().hasOnly([...]) in isValidIcuEntry().',
  },
  {
    id: 5,
    name: 'Out-of-target indicator missing mandatory detail and correctiveAction',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { indicatorId: 'IND_07', value: 2.5, isMet: false, incidentDetail: '', correctiveAction: '' },
    reason: 'Blocked by (data.isMet == true || (data.incidentDetail.size() >= 1 && data.correctiveAction.size() >= 1)).',
  },
  {
    id: 6,
    name: 'Tampered isMet boolean flag',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { indicatorId: 'IND_12', value: 70, isMet: true, incidentDetail: '', correctiveAction: '' },
    reason: 'Blocked by data.isMet == expectedIsMet(data.indicatorId, data.value).',
  },
  {
    id: 7,
    name: 'Invalid payment scheme injection',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { scheme: 'invalid_scheme' },
    reason: 'Blocked by data.scheme.matches("^(sso|cash|ucep)$").',
  },
  {
    id: 8,
    name: 'Immutable field mutation on update',
    collection: 'icuEntries',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { indicatorId: 'IND_02', createdAt: 'forged' },
    reason: 'Blocked by immutable checks and affectedKeys().hasOnly([...]).',
  },
  {
    id: 9,
    name: 'Client timestamp forgery on create',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    reason: 'Blocked by incoming().createdAt == request.time.',
  },
  {
    id: 10,
    name: 'ID poisoning with invalid characters or length > 128',
    collection: 'icuEntries',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by isValidId(entryId) regex and size <= 128.',
  },
  {
    id: 11,
    name: 'Oversized string Denial-of-Wallet attack (> 2000 chars)',
    collection: 'icuEntries',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { incidentDetail: 'A'.repeat(2500) },
    reason: 'Blocked by data.incidentDetail.size() <= 2000.',
  },
  {
    id: 12,
    name: 'Cross-user scraping via list or get',
    collection: 'icuEntries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'Blocked by allow list: resource.data.ownerId == request.auth.uid || isAdmin().',
  },
];
