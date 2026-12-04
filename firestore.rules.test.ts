/**
 * Security validation test cases matching security_spec.md ("Dirty Dozen").
 * Verifies blueprint constraints & client sanitization invariants against firebase-blueprint.json.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  { id: 1, name: 'Identity Spoofing on Create', targetPath: '/articles/test-1', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified Email Write', targetPath: '/articles/test-2', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow Field Injection on Create', targetPath: '/articles/test-3', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection on Update', targetPath: '/articles/test-4', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 5, name: 'CreatedAt Forgery or Mutation', targetPath: '/articles/test-5', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 6, name: 'ID Poisoning', targetPath: '/articles/bad$id', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 7, name: 'Denial of Wallet Body Exhaustion', targetPath: '/articles/test-7', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 8, name: 'Invalid Category Enum', targetPath: '/articles/test-8', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 9, name: 'Draft Snooping by Third Party', targetPath: '/articles/draft-9', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 10, name: 'Cross-Author Delete', targetPath: '/articles/test-10', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 11, name: 'Admin Spoof via Unverified Email', targetPath: '/articles/test-11', expectedOutcome: 'PERMISSION_DENIED' },
  { id: 12, name: 'Rogue IPL Franchise ID', targetPath: '/iplBriefings/FAKE', expectedOutcome: 'PERMISSION_DENIED' },
];
