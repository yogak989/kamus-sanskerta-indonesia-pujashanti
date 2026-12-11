# Firestore Security Specification — Kamus Sanskerta PujaShanti

## 1. Data Invariants
1. **Authenticated & Verified Writes**: Every suggestion write requires an authenticated user with `request.auth.token.email_verified == true`.
2. **Author Ownership**: A suggestion's `authorId` must strictly equal `request.auth.uid` on create and remain immutable on update.
3. **Strict Schema & Bounds**: Every document in `/suggestions/{suggestionId}` must contain exactly the 12 allowed keys with bounded string lengths to prevent storage exhaustion or shadow field injection.
4. **Server Timestamps**: `createdAt` and `updatedAt` must equal `request.time`. `createdAt` is immutable after creation.
5. **No PII Leakage**: Email addresses, phone numbers, or private user fields are never stored in `/suggestions`.
6. **Scoped Reads**: Regular users can `get` or `list` only their own suggestions (`resource.data.authorId == request.auth.uid`). Admins (`isAdmin()`) can read and review all suggestions.
7. **Status Transitions & Terminal Locking**: Regular users can only create with `status == 'pending'`, edit content while still `'pending'`, or delete their own `'pending'` suggestion. Only admins can transition `status` to `'reviewed'`, `'accepted'`, or `'rejected'` and set `adminNote`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/suggestions/s1` with `request.auth == null`.
2. **Unverified Email Create**: Create `/suggestions/s1` with `email_verified: false`.
3. **Identity Spoofing**: Create `/suggestions/s1` with `authorId: "other-user-uid"`.
4. **Shadow Field Injection**: Create `/suggestions/s1` with extra field `isApproved: true`.
5. **Pre-Approved Status Spoofing**: Create `/suggestions/s1` with `status: "accepted"` as a non-admin user.
6. **Client Timestamp Tampering**: Create `/suggestions/s1` with `createdAt` set to a past or future client timestamp (`!= request.time`).
7. **Resource Poisoning (Oversized Term)**: Create `/suggestions/s1` with `term` length > 120 characters or `definition` > 1000 characters.
8. **ID Poisoning**: Create `/suggestions/invalid$id!` with non-alphanumeric characters or ID > 128 characters.
9. **Blanket List Scraping**: Non-admin user attempts `list` on `/suggestions` without `where('authorId', '==', uid)`.
10. **Non-Owner Status Escalation**: Regular user attempts `update` on `/suggestions/s1` changing `status` to `'accepted'` or modifying `adminNote`.
11. **Terminal State Bypass**: Regular user attempts `update` or `delete` on their own suggestion after `status` has transitioned to `'accepted'` or `'rejected'`.
12. **Admin Registry Tampering**: Non-admin or even admin client attempts `create`/`update`/`delete` on `/admins/{uid}`.
