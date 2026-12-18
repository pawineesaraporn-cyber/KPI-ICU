# Security Specification — ICU Quality Indicators (Rajthanee Nongkae Hospital)

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false;`).
2. **Verified Identity**: All writes require an authenticated user with a verified email (`request.auth.token.email_verified == true`).
3. **Owner & RBAC Isolation**:
   - `/users/{userId}` can only be read/written by `request.auth.uid == userId` or verified admin (`Pawinee.saraporn@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`).
   - `/icuEntries/{entryId}` can only be read/listed/updated/deleted when `resource.data.ownerId == request.auth.uid || isAdmin()`. No blanket `isSignedIn()` reads or list queries exist.
   - `/admins/{adminUid}` is strictly immutable from client SDKs (no self-assigned roles).
4. **Target-Compliance & Mandatory Action Plan Enforcement**:
   - Every `IcuIndicatorEntry` validates `isMet` mathematically against the exact threshold of `indicatorId` (IND_01 through IND_14).
   - Whenever `isMet == false`, both `incidentDetail` (`size() >= 1 && size() <= 2000`) and `correctiveAction` (`size() >= 1 && size() <= 2000`) are strictly mandatory.
5. **Immutability & Temporal Integrity**:
   - `ownerId`, `year`, `month`, `indicatorId`, `scheme`, and `createdAt` are immutable after creation.
   - `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Strict Keys & Size Bounds**:
   - Every collection enforces `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
   - Every string field has strict `.size()` bounds; all document IDs match `^[a-zA-Z0-9_\-]+$` with `size() <= 128`.

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Create an `icuEntries` doc without `request.auth`.
2. **Unverified Email Admin Spoof**: Attempt admin read/write with `email: "Pawinee.saraporn@gmail.com"` and `email_verified: false`.
3. **Identity Spoofing on Create**: User A creates `icuEntries` doc with `ownerId: "user-B"`.
4. **Shadow / Ghost Field Injection**: Create `icuEntries` doc with extra field `isAdminApproved: true`.
5. **Out-of-Target Missing Action Plan**: Create `IND_07` (Sepsis mortality, target 0%) with `value: 2.5, isMet: false, incidentDetail: "", correctiveAction: ""`.
6. **Tampered `isMet` Flag**: Create `IND_12` (Satisfaction, target >= 85%) with `value: 70, isMet: true, incidentDetail: "", correctiveAction: ""`.
7. **Invalid Scheme Injection**: Create `icuEntries` doc with `scheme: "gold_card"`.
8. **Immutable Field Mutation**: Update an existing `icuEntries` doc attempting to change `ownerId` or `createdAt` or `indicatorId`.
9. **Client Timestamp Forgery**: Create `icuEntries` doc with a backdated `createdAt` (`!= request.time`).
10. **ID Poisoning / Oversized Path**: Create `icuEntries/{200-char-invalid-id}` containing spaces or `../`.
11. **Oversized String DoS**: Update `incidentDetail` with a 5,000-character string (`> 2000`).
12. **Cross-User PII / Entry Scraping (`list` & `get`)**: User B attempts to `get` or `list` User A's `/users/{userA}` or `/icuEntries` without `ownerId == userB`.
