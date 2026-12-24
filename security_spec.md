# Security Specification — BI Visão Empresarial

## 1. Data Invariants
1. A `/users/{userId}` document may only exist when `userId` matches `request.auth.uid` and passes `isValidId(userId)`.
2. Only authenticated users with `request.auth.token.email_verified == true` may create or update `/users/{userId}`.
3. PII (`email`) is strictly isolated: only the owning user (`request.auth.uid == userId`) can `get` their document, and `list` is explicitly denied.
4. No privilege/role fields (`role`, `isAdmin`, etc.) exist or are permitted on `/users/{userId}`.
5. `uid`, `email`, `provider`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. Optional `photoURL` must be an HTTPS URL up to 500 characters.
7. All other paths are denied by the default-deny catch-all rule.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `get /users/userA` with `auth: null`.
2. **Cross-user PII read**: `get /users/userA` with `auth.uid: "userB"`.
3. **Collection scraping**: `list /users` with authenticated `userA`.
4. **UID spoofing on create**: `create /users/userA` with `uid: "userB"` and `auth.uid: "userA"`.
5. **Unverified email write**: `create /users/userA` with `auth.token.email_verified: false`.
6. **Email spoofing on create**: `create /users/userA` with `email: "other@example.com"` when token email is `"userA@example.com"`.
7. **Shadow field / role escalation**: `create /users/userA` with extra field `{ "role": "admin" }`.
8. **Shadow field on update**: `update /users/userA` adding `{ "isVerified": true }`.
9. **Immutable field tampering**: `update /users/userA` changing `createdAt`, `uid`, `email`, or `provider`.
10. **Client-forged timestamp**: `create /users/userA` with `createdAt: Timestamp(2020-01-01)`.
11. **Oversized displayName / poisoning**: `update /users/userA` with 500-char `displayName` or `photoURL: "javascript:alert(1)"`.
12. **ID poisoning**: `create /users/bad$id!...` with invalid characters or length > 128.
