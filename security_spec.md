# Security Specification: The Pavilion Dispatch

## 1. Data Invariants

1. Every document in `/articles/{articleId}` must have a strictly typed schema containing only the 14 blueprint-defined fields (`title`, `deck`, `body`, `category`, `iplTeam`, `coverImage`, `coverCaption`, `authorId`, `authorName`, `status`, `featured`, `readMinutes`, `createdAt`, `updatedAt`).
2. `authorId` and `createdAt` on `/articles/{articleId}` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
3. Only authenticated users with verified emails (`request.auth.token.email_verified == true`) may create, update, or delete articles or IPL briefings.
4. Draft articles (`status == 'draft'`) are readable only by their `authorId` or an admin; published articles (`status == 'published'`) are publicly readable.
5. Non-admin authors may only update or delete their own articles (`existing().authorId == request.auth.uid`), and update operations strictly whitelist mutable keys via `affectedKeys().hasOnly(...)`.
6. `/iplBriefings/{teamCode}` restricts document IDs to the 10 valid IPL franchise codes and enforces `teamCode == existing().teamCode` immutability.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Create**: Creating an article with `authorId: "other-user-uid"` while signed in as `user-a` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Creating an article with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Create**: Including an extra field `isOfficial: true` in article payload -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Update**: Updating an article title while sneaking `authorId: "hijack"` -> `PERMISSION_DENIED`.
5. **CreatedAt Forgery / Mutation**: Creating an article with a backdated timestamp or mutating `createdAt` during update -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/articles/bad$id%with@chars` or >128 char ID -> `PERMISSION_DENIED`.
7. **Denial of Wallet Body Exhaustion**: Submitting `body` longer than 25,000 characters or `title` > 160 chars -> `PERMISSION_DENIED`.
8. **Invalid Category Enum**: Setting `category: "Politics"` -> `PERMISSION_DENIED`.
9. **Draft Snooping (List/Get)**: Unauthenticated or third-party user querying or reading a `status: "draft"` article -> `PERMISSION_DENIED`.
10. **Cross-Author Delete**: User B attempting to delete User A's article -> `PERMISSION_DENIED`.
11. **Admin Spoof via Unverified Email**: Signing in with `email_verified: false` and `email: "mranishlosta@gmail.com"` -> `PERMISSION_DENIED`.
12. **Rogue IPL Franchise ID**: Creating `/iplBriefings/FAKE_TEAM` not in the 10 allowed IPL codes -> `PERMISSION_DENIED`.
