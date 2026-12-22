/**
 * Security Rules Specification Verification Suite for Naimal Enterprises
 * Covers all 12 "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Email Write',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { orderId: 'ord_1', status: 'pending' },
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Role on Registration',
    collection: 'users',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
  {
    id: 3,
    name: 'Role Escalation on Profile Update',
    collection: 'users',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
  {
    id: 4,
    name: 'Cross-User Order Spoofing',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { userId: 'victim_uid' },
  },
  {
    id: 5,
    name: 'Cross-User PII Read',
    collection: 'users',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unfiltered Collection List Scrape',
    collection: 'orders',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Ghost Field Injection',
    collection: 'bulkQuotes',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { approvedDiscount: 90 },
  },
  {
    id: 8,
    name: 'Order Status State Shortcutting',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { status: 'delivered' },
  },
  {
    id: 9,
    name: 'Terminal State Tampering',
    collection: 'orders',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { status: 'pending' },
  },
  {
    id: 10,
    name: 'Document ID Poisoning',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 12,
    name: 'Unbounded Array Resource Exhaustion',
    collection: 'orders',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { itemsCount: 30 },
  },
];
