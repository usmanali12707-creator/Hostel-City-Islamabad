# Firestore Security Specification (Payload-First TDD)

## 1. Data Invariants

1. **Event Approval Gate**: Non-admin users may create events **only** with `approvalStatus: "pending"`, `isPublished: false`, and empty moderation audit fields (`reviewedBy`, `reviewedAt`, `adminNote`). Public reads strictly require `approvalStatus == "approved" && isPublished == true`.
2. **Privilege Isolation**: Users cannot self-assign `role: "admin"`, write to `/admins`, or escalate their own listing's `status` from `pending` to `approved`.
3. **PII Isolation**: User profile emails and private data in `/users/{userId}` are readable strictly by the owner or verified admin. No blanket signed-in list queries.
4. **Immutable Ownership & Timestamps**: `ownerId`, `authorId`, and `createdAt` cannot be modified after creation. Server timestamps (`request.time`) are required on writes.
5. **Bounded Payloads**: Every string enforces `.size() <= MAX`; every array enforces `.size() <= MAX` with element type checks; document IDs match `^[a-zA-Z0-9_-]+$`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. Regular user creates `/events/ev1` with `{ approvalStatus: "approved", isPublished: true }`.
2. Regular user updates their own `/events/ev1` changing `isPublished` from `false` to `true`.
3. Regular user updates `/events/ev1` setting `reviewedBy: "spoof-admin"`.
4. Unauthenticated visitor executes `get` or `list` on `/events` where `approvalStatus == "pending"`.
5. Regular user creates `/users/{uid}` with `{ role: "admin" }`.
6. Regular user updates `/users/{uid}` adding ghost field `{ isVerified: true }`.
7. Regular user executes `get` on another user's `/users/{otherUid}` (PII leak attempt).
8. Regular user creates `/admins/{uid}` to escalate privileges.
9. Regular user creates `/hostels/h1` with `{ status: "approved", ownerId: "someone-else" }`.
10. Regular user injects 2KB invalid characters into document ID `/hostels/<invalid!@#$>`.
11. Unverified email account (`email_verified: false`) matching admin email attempts admin write.
12. Regular user queries `/conversations` belonging to another user.
