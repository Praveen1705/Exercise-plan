/**
 * Security Rules Verification Spec — Verve Daily
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when available.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user profile read',
    path: '/users/userA',
    operation: 'get',
    authUid: 'userB',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email profile create',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: false,
    payload: { ownerId: 'userA', calorieTarget: 2100 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow field injection (isAdmin)',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Owner ID spoofing on meal entry',
    path: '/users/userA/mealEntries/m1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', dateKey: '2026-12-23', name: 'Paneer Bowl' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned subcollection write without parent user doc',
    path: '/users/ghostUser/mealEntries/m1',
    operation: 'create',
    authUid: 'ghostUser',
    emailVerified: true,
    payload: { ownerId: 'ghostUser', dateKey: '2026-12-23', name: 'Dal' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client timestamp forgery',
    path: '/users/userA/mealEntries/m1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable field mutation (dateKey)',
    path: '/users/userA/mealEntries/m1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { dateKey: '2026-12-24' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value poisoning on protein macro',
    path: '/users/userA/mealEntries/m1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { protein: 99999 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Resource exhaustion (10KB meal name)',
    path: '/users/userA/mealEntries/m1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { name: 'A'.repeat(10240) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Document ID poisoning',
    path: '/users/userA/mealEntries/invalid$$id',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', name: 'Eggs' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unbounded array flood in dailyLogs',
    path: '/users/userA/dailyLogs/2026-12-23',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { completedExerciseIds: Array.from({ length: 100 }, (_, i) => `ex_${i}`) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket cross-user collection list scrape',
    path: '/users/userA/mealEntries',
    operation: 'list',
    authUid: 'userB',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
];
