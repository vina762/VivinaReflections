/**
 * Standalone specification verifier for Vivina Reflections Firestore security invariants.
 * Mirrors the exact constraints in firestore.rules and firebase-blueprint.json.
 * For full emulator-backed verification in local CI, pair with @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-assigned admin document',
    collection: 'admins/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Only bootstrapped verified owner may mutate /admins.',
  },
  {
    id: 2,
    name: 'Unverified owner email spoofing',
    collection: 'enquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'isAdmin() and isOwnerAdmin() require request.auth.token.email_verified == true.',
  },
  {
    id: 3,
    name: 'Draft article read by public',
    collection: 'articles/{id}',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Public get/list requires resource.data.status == "published".',
  },
  {
    id: 4,
    name: 'Verify support entry without organisation/date/contact',
    collection: 'support_directory/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'verified == true requires non-empty organisation, lastVerifiedDate, and a contact field.',
  },
  {
    id: 5,
    name: 'Unverified support entry read by public',
    collection: 'support_directory/{id}',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'Public get/list strictly requires resource.data.verified == true.',
  },
  {
    id: 6,
    name: 'Non-admin read of contact enquiries',
    collection: 'enquiries/{id}',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'enquiries are write-only publicly; get/list restricted to isAdmin().',
  },
  {
    id: 7,
    name: 'Non-admin list of newsletter subscribers',
    collection: 'newsletter_subscribers',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'newsletter_subscribers are write-only publicly; list restricted to isAdmin().',
  },
  {
    id: 8,
    name: 'Shadow field injection on enquiry create',
    collection: 'enquiries/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'data.keys().hasOnly(...) rejects unexpected fields.',
  },
  {
    id: 9,
    name: 'State shortcutting or missing consent',
    collection: 'newsletter_subscribers/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Create requires consent == true and status == "subscribed".',
  },
  {
    id: 10,
    name: 'Oversized or malformed document ID',
    collection: 'enquiries/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId(id) enforces <= 128 chars matching ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 11,
    name: 'Unsafe javascript: URL or oversized string/array',
    collection: 'audio_episodes/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'audioUrl pattern requires empty or https://, and size limits guard all fields.',
  },
  {
    id: 12,
    name: 'Client-spoofed createdAt or mutated authorUid',
    collection: 'articles/{id}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'createdAt and authorUid are immutable; updatedAt must equal request.time.',
  },
];
