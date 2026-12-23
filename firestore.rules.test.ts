/**
 * Vivina Reflections — Live Firestore Emulator Security Rules Test Suite
 *
 * Run via:
 *   firebase emulators:exec --only firestore "npm run test:rules"
 *
 * Tests all 20 documented security invariants (#01–#20) plus:
 *   - Exhaustive `/studio_items/{itemId}/sections/{sectionId}` validation across
 *     ALL 30 supported positions (`order: 0..29`), atomic batch creation via
 *     `existsAfter()`, shadow-key rejection, size caps, and immutable `authorUid`
 *   - Approval audit trail (`approvedByUid` matches acting admin on approval,
 *     preserved immutable on subsequent scheduling, valid ISO `approvedAtDate`)
 *   - Full role matrix: unauthenticated, ordinary verified user, unverified owner
 *     email spoof, delegated verified admin, and verified owner admin
 *   - Alternative access paths: nested subcollections, unlisted root collections,
 *     collection group queries, `site_settings` delete protection, and enquiry overwrite
 */

import fs from 'fs';
import path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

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
    reason: 'Public get/list strictly requires resource.data.verified == true and publicationStatus == "published".',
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

export const CONTENT_STUDIO_RULE_CASES: DirtyDozenCase[] = [
  {
    id: 13,
    name: 'Non-admin read of Content Studio drafts',
    collection: 'studio_items/{id}',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'All /studio_items reads (get and list) strictly require isAdmin().',
  },
  {
    id: 14,
    name: 'Non-admin list of Content Studio items',
    collection: 'studio_items',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'Unpublished AI-assisted drafts must never be readable by public visitors.',
  },
  {
    id: 15,
    name: 'Shortcut create directly to approved/scheduled/published',
    collection: 'studio_items/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Create restricts status to planned, outline, draft, or editing; version must start at 1.',
  },
  {
    id: 16,
    name: 'Orphaned studio item without parent ContentHub',
    collection: 'studio_items/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'exists(/databases/$(database)/documents/content_hubs/$(incoming().hubId)) enforces parent integrity.',
  },
  {
    id: 17,
    name: 'Approve or publish without completing all 9 QC checklist items',
    collection: 'studio_items/{id}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Transitioning to approved, scheduled, or published requires isAllStudioQcChecked(), matching approvedByUid, and ISO approvedAtDate.',
  },
  {
    id: 18,
    name: 'Mutate hubId, authorUid, or createdAt on update',
    collection: 'studio_items/{id}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'hubId, authorUid, and createdAt are immutable after creation; version increments monotonically by at most 1.',
  },
  {
    id: 19,
    name: 'Shadow field injection on StudioItem create',
    collection: 'studio_items/{id}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'keys().hasAll(...) and keys().hasOnly(...) reject undeclared fields (including inline sections array).',
  },
  {
    id: 20,
    name: 'Oversized sectionsCount, bodyText, metadataJson, or invalid section subcollection doc',
    collection: 'studio_items/{id}/sections/{sectionId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'sectionsCount capped at 30, bodyText at 40,000 chars, metadataJson at 12,000 chars, and every section doc validated independently.',
  },
];

export const ALL_SECURITY_CASES: DirtyDozenCase[] = [
  ...DIRTY_DOZEN_CASES,
  ...CONTENT_STUDIO_RULE_CASES,
];

const OWNER_EMAIL = 'vmahumu77@gmail.com';
const OWNER_UID = 'owner-uid-1';
const DELEGATED_ADMIN_UID = 'admin-uid-2';
const DELEGATED_ADMIN_EMAIL = 'editor@vivina-reflections.test';
const READER_UID = 'reader-uid-3';
const READER_EMAIL = 'reader@example.com';

function emptyQc() {
  return {
    realHumanConcern: false,
    sufficientlyDeveloped: false,
    genuineUnderstanding: false,
    noGenericCliches: false,
    compassionateTone: false,
    practicalValue: false,
    vivinaVoice: false,
    accurateClaims: false,
    meaningfulNextStep: false,
  };
}

function allQcChecked() {
  return {
    realHumanConcern: true,
    sufficientlyDeveloped: true,
    genuineUnderstanding: true,
    noGenericCliches: true,
    compassionateTone: true,
    practicalValue: true,
    vivinaVoice: true,
    accurateClaims: true,
    meaningfulNextStep: true,
  };
}

function validSectionDoc(order: number, authorUid: string, overrides: Record<string, unknown> = {}) {
  return {
    order,
    heading: `Section Heading ${order + 1}`,
    body: `Thoughtful section body paragraph ${order + 1}.`,
    visualCue: 'Quiet natural light.',
    authorUid,
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validStudioPayload(hubId: string, authorUid: string, overrides: Record<string, unknown> = {}) {
  return {
    hubId,
    topicTitle: 'Rebuilding Self-Trust Gently',
    contentType: 'outline',
    category: 'Healing and Recovery',
    platform: 'Web',
    title: 'Rebuilding Self-Trust One Quiet Decision at a Time',
    summary: 'A grounded outline exploring small steps toward self-trust.',
    sectionsCount: 2,
    bodyText: '',
    metadataJson: '{}',
    sourceItemId: '',
    sourceVersionAtCreation: 0,
    status: 'outline',
    scheduledDate: '',
    publishedDate: '',
    version: 1,
    qcChecklist: emptyQc(),
    reviewerNote: '',
    approvedByUid: '',
    approvedAtDate: '',
    linkedCmsCollection: '',
    linkedCmsRecordId: '',
    aiGenerated: true,
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validArticlePayload(authorUid: string, status = 'draft') {
  return {
    slug: 'quiet-strength-in-transition',
    title: 'Quiet Strength in Transition',
    category: 'Starting Again',
    excerpt: 'Learning to steady yourself when life shifts unexpectedly.',
    body: ['First paragraph of reflection.'],
    pullQuote: 'You do not have to solve the whole year today.',
    readingTimeMinutes: 5,
    imageUrl: '',
    featured: false,
    pathwayIds: ['starting-again'],
    publishedLabel: 'December 2026',
    isSample: false,
    status,
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validHubPayload(authorUid: string) {
  return {
    title: 'Rebuilding Self-Trust Gently',
    pillar: 'Healing and Recovery',
    audienceProblem: 'Second-guessing small decisions after past disappointment.',
    centralMessage: 'Self-trust grows through small, honest promises kept.',
    series: 'Editorial Essay',
    targetPublishDate: '2027-01-15',
    sourceTopicId: '',
    status: 'active',
    notes: 'Central planning hub.',
    authorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validSupportPayload(updatedByUid: string, overrides: Record<string, unknown> = {}) {
  return {
    organisation: 'Kenya Community Support Line',
    country: 'Kenya',
    category: 'Crisis & Emotional Support',
    serviceDescription: 'Free confidential listening support for adults and families.',
    telephone: '+254700000000',
    whatsapp: '',
    email: 'support@example.org',
    website: 'https://example.org',
    operatingHours: 'Daily 08:00-20:00',
    eligibility: 'Adults in Kenya',
    languages: 'English, Kiswahili',
    cost: 'Free',
    tollFree: 'yes',
    verificationSource: 'Official website verification',
    lastVerifiedDate: '2026-12-01',
    nextReviewDate: '2027-06-01',
    publicationStatus: 'published',
    verified: true,
    notes: '',
    updatedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validEnquiryPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Amina Ochieng',
    email: 'amina@example.com',
    subject: 'Question about worksheets',
    message: 'Hello, thank you for sharing these quiet reflections.',
    consent: true,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validSubscriberPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Amina',
    email: 'amina@example.com',
    consent: true,
    source: 'footer',
    status: 'subscribed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function runEmulatorSuite() {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  const emulatorHostPort = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8088';
  const [host, portStr] = emulatorHostPort.split(':');
  const port = Number(portStr) || 8088;

  let testEnv: RulesTestEnvironment | null = null;
  let passed = 0;
  let failed = 0;

  async function runTest(label: string, fn: () => Promise<void>) {
    try {
      await fn();
      passed += 1;
      console.log(`[PASS] ${label}`);
    } catch (err) {
      failed += 1;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[FAIL] ${label} -> ${msg}`);
    }
  }

  try {
    testEnv = await initializeTestEnvironment({
      projectId: 'vivina-rules-test',
      firestore: { rules, host, port },
    });

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'admins', DELEGATED_ADMIN_UID), {
        email: DELEGATED_ADMIN_EMAIL,
        displayName: 'Delegated Editor',
        role: 'admin',
        notes: 'Test fixture',
        addedByUid: OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'content_hubs', 'hub-1'), validHubPayload(OWNER_UID));
      await setDoc(doc(db, 'articles', 'art-pub'), validArticlePayload(OWNER_UID, 'published'));
      await setDoc(doc(db, 'articles', 'art-draft'), validArticlePayload(OWNER_UID, 'draft'));
      await setDoc(
        doc(db, 'support_directory', 'sup-pub'),
        validSupportPayload(OWNER_UID, { verified: true, publicationStatus: 'published' })
      );
      await setDoc(
        doc(db, 'support_directory', 'sup-unverified'),
        validSupportPayload(OWNER_UID, { verified: false, publicationStatus: 'draft' })
      );
      await setDoc(doc(db, 'enquiries', 'enq-seed'), validEnquiryPayload());
      await setDoc(doc(db, 'newsletter_subscribers', 'sub-seed'), validSubscriberPayload());
      await setDoc(doc(db, 'editorial_calendar', 'cal-seed'), {
        title: 'Quiet Trust Essay',
        pillar: 'Healing and Recovery',
        publicationDate: '2027-01-15',
        deadlineDate: '2027-01-10',
        channels: ['Blog', 'Newsletter'],
        series: 'Editorial Essay',
        notes: '',
        status: 'drafting',
        authorUid: OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'topic_bank', 'topic-seed'), {
        title: 'Trusting Yourself Again',
        pillar: 'Healing and Recovery',
        audienceProblem: 'Hesitating on small choices.',
        centralMessage: 'Small promises rebuild trust.',
        articleAngle: 'Essay',
        audioAngle: 'Conversation',
        videoAngle: 'Illustrated story',
        reflectionExercise: 'One small promise today.',
        relatedTopics: ['Boundaries'],
        priority: 'high',
        developmentStatus: 'outlined',
        authorUid: OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'hub_deliverables', 'del-seed'), {
        hubId: 'hub-1',
        deliverableType: 'blog_article',
        title: 'Main Article',
        completionStatus: 'in_progress',
        dueDate: '2027-01-12',
        linkedCollection: 'articles',
        linkedRecordId: 'art-draft',
        externalUrl: '',
        notes: '',
        authorUid: OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'media_assets', 'med-seed'), {
        title: 'Warm Linen Banner',
        assetType: 'image',
        url: 'https://example.org/banner.jpg',
        storagePath: 'media/banner.jpg',
        altText: 'Soft linen background',
        caption: '',
        mimeType: 'image/jpeg',
        sizeBytes: 120000,
        status: 'published',
        authorUid: OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'site_settings', 'general'), {
        siteTitle: 'Vivina Reflections',
        tagline: 'A quiet place',
        centralMessage: 'Learn to understand yourself.',
        contactEmail: 'hello@vivina.example',
        announcementEnabled: false,
        announcementText: '',
        emergencyBannerHeading: 'Support notice',
        emergencyBannerNote: 'Non-clinical platform.',
        seoDescription: 'Quiet reflections.',
        instagramUrl: '',
        youtubeUrl: '',
        podcastUrl: '',
        updatedByUid: OWNER_UID,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'studio_items', 'stu-seed'), validStudioPayload('hub-1', OWNER_UID));
      await setDoc(doc(db, 'studio_items', 'stu-seed', 'sections', 'sec-1'), validSectionDoc(0, OWNER_UID));
      await setDoc(doc(db, 'studio_items', 'stu-seed', 'sections', 'sec-2'), validSectionDoc(1, OWNER_UID));
    });

    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const readerDb = testEnv
      .authenticatedContext(READER_UID, { email: READER_EMAIL, email_verified: true })
      .firestore();
    const spoofOwnerDb = testEnv
      .authenticatedContext('spoof-uid', { email: OWNER_EMAIL, email_verified: false })
      .firestore();
    const delegatedAdminDb = testEnv
      .authenticatedContext(DELEGATED_ADMIN_UID, {
        email: DELEGATED_ADMIN_EMAIL,
        email_verified: true,
      })
      .firestore();
    const ownerDb = testEnv
      .authenticatedContext(OWNER_UID, { email: OWNER_EMAIL, email_verified: true })
      .firestore();

    console.log('Vivina Reflections — Live Firestore Emulator Security Test Suite');
    console.log(`Emulator: ${host}:${port}`);
    console.log('------------------------------------------------------------------------');

    // === 20 Documented Security Invariants ===
    await runTest('#01 Self-assigned /admins/{uid} denied for ordinary & delegated admin', async () => {
      await assertFails(
        setDoc(doc(readerDb, 'admins', READER_UID), {
          email: READER_EMAIL,
          displayName: 'Fake Admin',
          role: 'admin',
          notes: '',
          addedByUid: READER_UID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(doc(delegatedAdminDb, 'admins', 'another-uid'), {
          email: 'x@example.com',
          displayName: 'Escalate',
          role: 'admin',
          notes: '',
          addedByUid: DELEGATED_ADMIN_UID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });

    await runTest('#02 Unverified owner email spoofing denied on admin ops', async () => {
      await assertFails(getDocs(collection(spoofOwnerDb, 'enquiries')));
      await assertFails(getDocs(collection(spoofOwnerDb, 'studio_items')));
      await assertFails(getDoc(doc(spoofOwnerDb, 'studio_items', 'stu-seed', 'sections', 'sec-1')));
      await assertFails(getDoc(doc(spoofOwnerDb, 'articles', 'art-draft')));
    });

    await runTest('#03 Draft article read denied to unauth & ordinary user; published allowed', async () => {
      await assertFails(getDoc(doc(unauthDb, 'articles', 'art-draft')));
      await assertFails(getDoc(doc(readerDb, 'articles', 'art-draft')));
      await assertSucceeds(getDoc(doc(unauthDb, 'articles', 'art-pub')));
      await assertSucceeds(
        getDocs(query(collection(unauthDb, 'articles'), where('status', '==', 'published')))
      );
    });

    await runTest('#04 Support entry verified==true without org/date/contact denied', async () => {
      await assertFails(
        setDoc(
          doc(ownerDb, 'support_directory', 'sup-bad'),
          validSupportPayload(OWNER_UID, {
            organisation: '',
            lastVerifiedDate: '',
            telephone: '',
            whatsapp: '',
            email: '',
            website: '',
            verified: true,
            publicationStatus: 'draft',
          })
        )
      );
    });

    await runTest('#05 Unverified support entry read denied to public; verified+published allowed', async () => {
      await assertFails(getDoc(doc(unauthDb, 'support_directory', 'sup-unverified')));
      await assertFails(getDocs(collection(unauthDb, 'support_directory')));
      await assertSucceeds(getDoc(doc(unauthDb, 'support_directory', 'sup-pub')));
      await assertSucceeds(
        getDocs(
          query(
            collection(unauthDb, 'support_directory'),
            where('verified', '==', true),
            where('publicationStatus', '==', 'published')
          )
        )
      );
    });

    await runTest('#06 Non-admin read of /enquiries denied; valid public create allowed', async () => {
      await assertFails(getDoc(doc(unauthDb, 'enquiries', 'enq-seed')));
      await assertFails(getDoc(doc(readerDb, 'enquiries', 'enq-seed')));
      await assertSucceeds(setDoc(doc(unauthDb, 'enquiries', 'enq-new'), validEnquiryPayload()));
    });

    await runTest('#07 Non-admin list of /newsletter_subscribers denied', async () => {
      await assertFails(getDocs(collection(unauthDb, 'newsletter_subscribers')));
      await assertFails(getDocs(collection(readerDb, 'newsletter_subscribers')));
      await assertSucceeds(getDocs(collection(ownerDb, 'newsletter_subscribers')));
    });

    await runTest('#08 Shadow field injection on /enquiries create denied', async () => {
      await assertFails(
        setDoc(doc(unauthDb, 'enquiries', 'enq-shadow'), validEnquiryPayload({ injected: true }))
      );
    });

    await runTest('#09 Newsletter create without consent or wrong initial status denied', async () => {
      await assertFails(
        setDoc(
          doc(unauthDb, 'newsletter_subscribers', 'sub-noconsent'),
          validSubscriberPayload({ consent: false })
        )
      );
      await assertFails(
        setDoc(
          doc(unauthDb, 'newsletter_subscribers', 'sub-shortcut'),
          validSubscriberPayload({ status: 'unsubscribed' })
        )
      );
      await assertSucceeds(
        setDoc(doc(unauthDb, 'newsletter_subscribers', 'sub-ok'), validSubscriberPayload())
      );
    });

    await runTest('#10 Oversized or malformed document ID denied', async () => {
      const tooLongId = 'a'.repeat(129);
      await assertFails(setDoc(doc(unauthDb, 'enquiries', tooLongId), validEnquiryPayload()));
      await assertFails(
        setDoc(doc(unauthDb, 'enquiries', 'bad id with spaces'), validEnquiryPayload())
      );
    });

    await runTest('#11 Unsafe javascript: URL on /audio_episodes denied', async () => {
      await assertFails(
        setDoc(doc(ownerDb, 'audio_episodes', 'aud-bad'), {
          title: 'Bad Episode',
          series: 'Conversations with Vivina',
          episodeNumber: '1',
          description: 'Test episode.',
          transcriptSummary: '',
          durationSeconds: 120,
          durationLabel: '2 min',
          audioUrl: 'javascript:alert(1)',
          featured: false,
          pathwayIds: [],
          isSample: false,
          status: 'draft',
          authorUid: OWNER_UID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    });

    await runTest('#12 Spoofed createdAt or mutated authorUid on /articles update denied', async () => {
      await assertFails(
        updateDoc(doc(ownerDb, 'articles', 'art-draft'), {
          authorUid: DELEGATED_ADMIN_UID,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'articles', 'art-draft'), {
          createdAt: new Date('2020-01-01T00:00:00Z'),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'articles', 'art-draft'), {
          title: 'No Server Timestamp',
          updatedAt: new Date('2026-12-23T00:00:00Z'),
        })
      );
    });

    await runTest('#13 Non-admin get of /studio_items denied', async () => {
      await assertFails(getDoc(doc(unauthDb, 'studio_items', 'stu-seed')));
      await assertFails(getDoc(doc(readerDb, 'studio_items', 'stu-seed')));
      await assertSucceeds(getDoc(doc(delegatedAdminDb, 'studio_items', 'stu-seed')));
      await assertSucceeds(getDoc(doc(ownerDb, 'studio_items', 'stu-seed')));
    });

    await runTest('#14 Non-admin list of /studio_items denied', async () => {
      await assertFails(getDocs(collection(unauthDb, 'studio_items')));
      await assertFails(getDocs(collection(readerDb, 'studio_items')));
      await assertSucceeds(getDocs(collection(ownerDb, 'studio_items')));
    });

    await runTest('#15 Shortcut create directly to approved/scheduled/published denied', async () => {
      for (const badStatus of ['approved', 'scheduled', 'published']) {
        await assertFails(
          setDoc(
            doc(ownerDb, 'studio_items', `stu-sc-${badStatus}`),
            validStudioPayload('hub-1', OWNER_UID, { status: badStatus })
          )
        );
      }
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-v2'),
          validStudioPayload('hub-1', OWNER_UID, { version: 2 })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-preapproved'),
          validStudioPayload('hub-1', OWNER_UID, { approvedByUid: OWNER_UID })
        )
      );
    });

    await runTest('#16 Orphaned /studio_items create without parent ContentHub denied; valid create allowed', async () => {
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-orphan'),
          validStudioPayload('hub-does-not-exist', OWNER_UID)
        )
      );
      await assertSucceeds(
        setDoc(
          doc(delegatedAdminDb, 'studio_items', 'stu-valid'),
          validStudioPayload('hub-1', DELEGATED_ADMIN_UID)
        )
      );
    });

    await runTest('#17 Approve/publish QC gate, approver UID match, ISO date & audit preservation', async () => {
      const partialQc = { ...allQcChecked(), meaningfulNextStep: false };
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          status: 'approved',
          qcChecklist: partialQc,
          approvedByUid: OWNER_UID,
          approvedAtDate: '2026-12-23',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          status: 'approved',
          qcChecklist: allQcChecked(),
          approvedByUid: DELEGATED_ADMIN_UID,
          approvedAtDate: '2026-12-23',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          status: 'approved',
          qcChecklist: allQcChecked(),
          approvedByUid: OWNER_UID,
          approvedAtDate: '',
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          status: 'approved',
          qcChecklist: allQcChecked(),
          approvedByUid: OWNER_UID,
          approvedAtDate: '2026-12-23',
          version: 2,
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(delegatedAdminDb, 'studio_items', 'stu-seed'), {
          status: 'scheduled',
          scheduledDate: '2027-01-20',
          updatedAt: serverTimestamp(),
        })
      );
      // Delegated admin cannot rewrite original approver UID once approved
      await assertFails(
        updateDoc(doc(delegatedAdminDb, 'studio_items', 'stu-seed'), {
          approvedByUid: DELEGATED_ADMIN_UID,
          updatedAt: serverTimestamp(),
        })
      );
    });

    await runTest('#18 Mutate hubId/authorUid/createdAt or jump version on /studio_items denied', async () => {
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          hubId: 'hub-other',
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          authorUid: DELEGATED_ADMIN_UID,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          version: 99,
          updatedAt: serverTimestamp(),
        })
      );
    });

    await runTest('#19 Shadow field injection (including inline sections array) on /studio_items denied', async () => {
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-shadow'),
          validStudioPayload('hub-1', OWNER_UID, { evilField: 'nope' })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-inline-sec'),
          validStudioPayload('hub-1', OWNER_UID, { sections: [] })
        )
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          evilField: 'nope',
          updatedAt: serverTimestamp(),
        })
      );
    });

    await runTest('#20 Oversized sectionsCount, bodyText & metadataJson denied', async () => {
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          sectionsCount: 31,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          sectionsCount: -1,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          bodyText: 'x'.repeat(40001),
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        updateDoc(doc(ownerDb, 'studio_items', 'stu-seed'), {
          metadataJson: 'x'.repeat(12001),
          updatedAt: serverTimestamp(),
        })
      );
    });

    // === Exhaustive Per-Section Subcollection Validation ===
    await runTest('#21 Atomic batch creates parent + ALL 30 validated section docs (order 0..29)', async () => {
      const batch = writeBatch(ownerDb);
      const itemRef = doc(ownerDb, 'studio_items', 'stu-batch-30');
      batch.set(itemRef, validStudioPayload('hub-1', OWNER_UID, { sectionsCount: 30 }));
      for (let i = 0; i < 30; i += 1) {
        batch.set(doc(ownerDb, 'studio_items', 'stu-batch-30', 'sections', `sec-${i + 1}`), validSectionDoc(i, OWNER_UID));
      }
      await assertSucceeds(batch.commit());
    });

    await runTest('#22 Invalid section docs denied at ANY position (order bounds, extra key, missing key, size caps, bad ID)', async () => {
      await assertFails(
        setDoc(doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-bad-30'), validSectionDoc(30, OWNER_UID))
      );
      await assertFails(
        setDoc(doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-bad-neg'), validSectionDoc(-1, OWNER_UID))
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-extra'),
          validSectionDoc(2, OWNER_UID, { injected: 'evil' })
        )
      );
      await assertFails(
        setDoc(doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-missing'), {
          order: 2,
          heading: 'Missing fields',
          authorUid: OWNER_UID,
          updatedAt: serverTimestamp(),
        })
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-bigbody'),
          validSectionDoc(15, OWNER_UID, { body: 'x'.repeat(8001) })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-bighead'),
          validSectionDoc(29, OWNER_UID, { heading: 'h'.repeat(201) })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'sec-bigcue'),
          validSectionDoc(5, OWNER_UID, { visualCue: 'v'.repeat(1001) })
        )
      );
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'stu-seed', 'sections', 'bad id!'),
          validSectionDoc(3, OWNER_UID)
        )
      );
    });

    await runTest('#23 Orphaned section doc denied; delegated admin update preserves original authorUid', async () => {
      await assertFails(
        setDoc(
          doc(ownerDb, 'studio_items', 'missing-parent', 'sections', 'sec-1'),
          validSectionDoc(0, OWNER_UID)
        )
      );
      await assertFails(
        updateDoc(doc(delegatedAdminDb, 'studio_items', 'stu-seed', 'sections', 'sec-1'), {
          authorUid: DELEGATED_ADMIN_UID,
          updatedAt: serverTimestamp(),
        })
      );
      await assertSucceeds(
        updateDoc(doc(delegatedAdminDb, 'studio_items', 'stu-seed', 'sections', 'sec-1'), {
          heading: 'Edited by delegated editor',
          updatedAt: serverTimestamp(),
        })
      );
    });

    // === Full Admin-Only Collection Isolation & Role Matrix ===
    await runTest('#24 All private collections & studio sections deny unauth and ordinary verified users', async () => {
      const adminOnly = [
        ['editorial_calendar', 'cal-seed'],
        ['topic_bank', 'topic-seed'],
        ['content_hubs', 'hub-1'],
        ['hub_deliverables', 'del-seed'],
        ['media_assets', 'med-seed'],
        ['studio_items', 'stu-seed'],
        ['enquiries', 'enq-seed'],
        ['newsletter_subscribers', 'sub-seed'],
      ] as const;

      for (const [col, id] of adminOnly) {
        await assertFails(getDoc(doc(unauthDb, col, id)));
        await assertFails(getDoc(doc(readerDb, col, id)));
        await assertFails(getDocs(collection(unauthDb, col)));
        await assertFails(getDocs(collection(readerDb, col)));
        await assertFails(deleteDoc(doc(readerDb, col, id)));
      }
      // Subcollection isolation
      await assertFails(getDoc(doc(unauthDb, 'studio_items', 'stu-seed', 'sections', 'sec-1')));
      await assertFails(getDoc(doc(readerDb, 'studio_items', 'stu-seed', 'sections', 'sec-1')));
      await assertFails(getDocs(collection(readerDb, 'studio_items', 'stu-seed', 'sections')));
      await assertFails(
        setDoc(doc(readerDb, 'studio_items', 'stu-seed', 'sections', 'sec-hack'), validSectionDoc(0, READER_UID))
      );
      // Admins collection isolation
      await assertFails(getDocs(collection(readerDb, 'admins')));
      await assertFails(getDoc(doc(readerDb, 'admins', DELEGATED_ADMIN_UID)));
    });

    await runTest('#25 Alternative bypass paths denied (unknown subcollections, unlisted collections, collectionGroup, site_settings delete, enquiry overwrite)', async () => {
      await assertFails(getDoc(doc(ownerDb, 'studio_items', 'stu-seed', 'history', 'v1')));
      await assertFails(
        setDoc(doc(ownerDb, 'studio_items', 'stu-seed', 'history', 'v1'), { x: 1 })
      );
      await assertFails(getDoc(doc(unauthDb, 'articles', 'art-pub', 'private', 'notes')));
      await assertFails(getDoc(doc(ownerDb, 'unlisted_collection', 'doc1')));
      await assertFails(setDoc(doc(ownerDb, 'unlisted_collection', 'doc1'), { x: 1 }));
      await assertFails(getDocs(collectionGroup(readerDb, 'sections')));
      await assertFails(getDocs(collectionGroup(ownerDb, 'sections')));
      await assertFails(getDocs(collectionGroup(readerDb, 'studio_items')));
      await assertFails(deleteDoc(doc(ownerDb, 'site_settings', 'general')));
      await assertSucceeds(getDoc(doc(unauthDb, 'site_settings', 'general')));
      await assertFails(setDoc(doc(unauthDb, 'enquiries', 'enq-seed'), validEnquiryPayload()));
    });

    console.log('------------------------------------------------------------------------');
    console.log(`Live Emulator Summary: ${passed} passed, ${failed} failed (total ${passed + failed}).`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (testEnv) {
      await testEnv.cleanup();
    }
  }
}

const invokedDirectly =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('firestore.rules.test.ts');

if (invokedDirectly) {
  runEmulatorSuite().catch((err) => {
    console.error('Fatal emulator test error:', err);
    process.exitCode = 1;
  });
}
