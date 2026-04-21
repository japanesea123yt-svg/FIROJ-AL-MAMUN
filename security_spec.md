# Security Specification: AI Voice Generator

## Data Invariants
1. A user's `freeWordsUsed` can never be negative.
2. Usage logs can only be created by the authenticated owner.
3. Users cannot modify their own `isAdmin` flag.
4. Total words generated is the sum of all usage logs.

## The Dirty Dozen Payloads (Targeting Firestore)
1. **Identity Spoofing**: Attempt to create a usage log for another `userId`.
2. **Privilege Escalation**: User tries to update their own document to set `isAdmin: true`.
3. **Word Count Bypass**: User tries to update `freeWordsUsed` to `0` manually.
4. **Time Spoofing**: User tries to set `createdAt` to a future/past date instead of `request.time`.
5. **ID Poisoning**: Attempt to create a document with a 1MB junk ID.
6. **Shadow Fields**: Adding `isPro: true` to a usage log document.
7. **Type Poisoning**: Sending `wordCount: "none"` (string instead of integer).
8. **Resource Exhaustion**: Sending a 10MB string as the `text` field in usage log.
9. **Orphaned Writes**: Creating a usage log without a corresponding parent user document.
10. **Terminal State Break**: (Not applicable yet, but could be for payments).
11. **Relational Sync Bypass**: Updating `totalWordsGenerated` without incrementing a log.
12. **Public PII Read**: Attempting to read another user's document which contains their email.

## Test Runner (Draft)
A `firestore.rules.test.ts` will verify these rejections.
