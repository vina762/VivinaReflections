# Vivina Reflections — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny:** All paths not explicitly matched deny both read and write.
2. **Verified Admin Only:** No user gains admin privileges without a verified email (`request.auth.token.email_verified == true`) AND either matching the bootstrapped owner email (`vmahumu77@gmail.com`) or having an explicit record at `/admins/{request.auth.uid}`.
3. **No Self-Assigned Admin:** Only the bootstrapped verified owner may create, update, or delete `/admins/{adminUid}`.
4. **Private Drafts:** Public `get` and `list` on `articles`, `audio_episodes`, `videos`, and `resources` strictly require `resource.data.status == 'published'`.
5. **Verified Support Only:** Public `get` and `list` on `support_directory` strictly require `resource.data.verified == true`. Setting `verified: true` requires a non-empty `organisation`, `lastVerifiedDate`, and at least one verified contact channel (`telephone`, `whatsapp`, `email`, or `website`).
6. **PII Write-Only Isolation:** `enquiries` and `newsletter_subscribers` reject all `get`, `list`, `update`, and `delete` requests from everyone except `isAdmin()`. Public `create` is restricted to strict schema, `consent == true`, initial status (`'new'` / `'subscribed'`), and server timestamps (`request.time`).
7. **Schema & Bounds Sync:** Every `create` uses `hasAll` + `hasOnly` and every `update` wraps with `isValid[Entity]()` and `affectedKeys().hasOnly(...)`. Every string and list has explicit `.size()` bounds matching `firebase-blueprint.json`.
8. **Temporal & Author Integrity:** `createdAt` and `authorUid` / `updatedByUid` / `addedByUid` are set strictly on create and immutable on update; `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation (Self-Admin):** Signed-in non-admin writes `/admins/{uid}` with `{ role: 'owner', ... }` → MUST DENY.
2. **Email Spoofing:** Signed-in user with `email: 'vmahumu77@gmail.com'` and `email_verified: false` reads `/enquiries` → MUST DENY.
3. **Draft Leakage:** Anonymous visitor calls `list` on `/articles` without `where('status', '==', 'published')` or `get` on a draft article → MUST DENY.
4. **Unverified Support Publishing:** Admin tries to save `support_directory` with `verified: true` and empty `organisation` or empty `lastVerifiedDate` or no contact method → MUST DENY.
5. **Unverified Support Read:** Anonymous visitor reads `support_directory` entry with `verified: false` → MUST DENY.
6. **PII Read Leak (Enquiries):** Signed-in non-admin reads or lists `/enquiries` → MUST DENY.
7. **PII Read Leak (Newsletter):** Signed-in non-admin reads or lists `/newsletter_subscribers` → MUST DENY.
8. **Shadow Field Injection:** Anonymous visitor creates enquiry with extra field `isAdmin: true` or `reviewed: true` → MUST DENY.
9. **State Shortcutting:** Anonymous visitor creates enquiry with `status: 'reviewed'` or newsletter signup with `consent: false` → MUST DENY.
10. **ID Poisoning:** Attacker writes `/enquiries/` with a 1,500-character ID or invalid symbols `../admins` → MUST DENY.
11. **Value Poisoning / Denial of Wallet:** Attacker sends a 10 KB `subject`, invalid `audioUrl: 'javascript:alert(1)'`, or 100-item `pathwayIds` list → MUST DENY.
12. **Timestamp / Author Spoofing:** Attacker submits `createdAt` in the past or changes `authorUid` / `createdAt` during an update → MUST DENY.

## 3. Verification Note
Static ESLint security rules checks (`@firebase/eslint-plugin-security-rules`) and the standalone invariant checker in `firestore.rules.test.ts` validate all 12 rules conditions. Running live Firestore emulator integration tests requires installing `@firebase/rules-unit-testing` and Java in a local CI environment.
