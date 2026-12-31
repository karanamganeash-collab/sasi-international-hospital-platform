# Sasi International Hospital — Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths deny read and write access.
2. **PII Isolation (Split Collection)**:
   - Public visitors can only read non-PII hospital data (`/departments`, `/doctors`, `/facilities`, `/hospitalConfig`), admin-approved `/testimonials`, and PII-free `/appointmentLocks`.
   - `/appointments`, `/users`, and `/inquiries` contain PII and are strictly readable only by the owning authenticated UID (`ownerUid == request.auth.uid`) or a verified admin (`isAdmin()`).
3. **Atomic Double-Booking Prevention**:
   - Every appointment write creates both `/appointments/{appointmentId}` and `/appointmentLocks/{lockId}` atomically in a transaction/batch.
   - `existsAfter(/databases/$(database)/documents/appointmentLocks/$(incoming().lockId))` is checked on appointment creation, and `lockId` documents cannot be overwritten while `status == 'active'`.
4. **Immutable Ownership & Timestamps**:
   - `ownerUid`, `bookingId`, `lockId`, and `createdAt` cannot be modified after creation.
   - `createdAt == request.time` on creation and `updatedAt == request.time` on updates.
5. **Verified Identity**:
   - All authenticated writes enforce `request.auth.token.email_verified == true`.
   - Admin access requires either `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified bootstrapped email `karanamganeash@gmail.com` with `email_verified == true`.
6. **Terminal State Locking**:
   - Once an appointment reaches `Completed` or `Cancelled`, non-admin users cannot update it.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: `{ email: "karanamganeash@gmail.com", email_verified: false }` reading `/appointments`.
2. **Cross-Patient PII Read**: Authenticated Patient A (`uid-a`) issuing `get` or `list` on Patient B's `/appointments` document (`ownerUid: "uid-b"`).
3. **Shadow Ghost Field on Appointment Create**: Valid appointment payload plus extra field `{ isAdminApproved: true }`.
4. **Fake Ownership on Create**: Patient A creating `/appointments/apt-1` with `{ ownerUid: "uid-b" }`.
5. **Self-Assigned Status Shortcut**: Patient creating an appointment with `{ status: "Confirmed" }` instead of `"Pending"`.
6. **Client Timestamp Forgery**: Creating an appointment with `{ createdAt: "2020-01-01T00:00:00Z" }` instead of `request.time`.
7. **ID Poisoning Attack**: Writing `/appointments/` with a 1,500-character document ID containing invalid characters (`../hack`).
8. **Double-Booking Overwrite**: Second patient attempting to overwrite an existing active `/appointmentLocks/{lockId}` document.
9. **Value Poisoning on Update**: Patient updating `rescheduleNote` with a 10,000-character string or non-string boolean.
10. **Terminal State Reopen**: Patient changing an appointment from `Cancelled` back to `Pending`.
11. **Non-Admin Audit Log Forgery**: Regular user attempting to create or delete `/auditLogs/log-1`.
12. **Unapproved Testimonial Read**: Unauthenticated visitor listing `/testimonials` where `approved == false`.
