# ChaTLDigital Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every user-created channel (`ownerId`), message (`authorId`), public profile (`uid`), private account (`uid`), and node (`ownerId`) MUST match `request.auth.uid`, and `request.auth.token.email_verified == true` is required for writes.
2. **PII Isolation**: User email is strictly isolated inside `/users/{userId}/private/account` and readable/writable only when `request.auth.uid == userId`.
3. **Master Gate & Parent Existence**: Every message inside `/channels/{channelId}/messages/{messageId}` requires the parent `/channels/{channelId}` to exist and satisfy `visibility == 'public' || ownerId == request.auth.uid`.
4. **Immutable Provenance & Server Timestamps**: `ownerId`, `authorId`, `channelId`, and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Strict Key & Size Enforcement**: All writes use `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update, with explicit string `.size()` bounds and regex ID validation `^[a-zA-Z0-9_\\-]+$`.
6. **Secure List Queries**: Every `allow list` rule evaluates `resource.data.visibility == 'public' || (isSignedIn() && resource.data.ownerId/authorId == request.auth.uid)`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/channels/chan1` -> `PERMISSION_DENIED`.
2. Write with `email_verified: false` -> `PERMISSION_DENIED`.
3. Shadow field injection (`{ ..., isAdmin: true }`) on `/channels/chan1` -> `PERMISSION_DENIED`.
4. Identity spoofing (`ownerId: 'victim_uid'`) on `/channels/chan1` -> `PERMISSION_DENIED`.
5. Oversized ID (`id.size() > 128`) or invalid characters (`../evil`) -> `PERMISSION_DENIED`.
6. Client-forged `createdAt` timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`.
7. Cross-user PII read on `/users/victim_uid/private/account` -> `PERMISSION_DENIED`.
8. Blanket list query on `/users/victim_uid/private` -> `PERMISSION_DENIED`.
9. Message creation with inflated `starCount: 999` -> `PERMISSION_DENIED`.
10. Message star update jumping by `+10` instead of `+/-1` -> `PERMISSION_DENIED`.
11. Message update mutating `authorId` or `text` during a star reaction -> `PERMISSION_DENIED`.
12. Orphaned message creation on non-existent `/channels/missing_id/messages/m1` -> `PERMISSION_DENIED`.
