# Security Specification — SIMAGANG Dishub Banten

## 1. Data Invariants
1. A participant profile (`/participants/{userId}`) can only be created by the authenticated, email-verified Google user whose `uid` equals `{userId}`, with `sertifikatDisahkan: false`, `tanggalPengesahan: null`, and `statusVerifikasi: 'menunggu'`.
2. Only an authenticated verified Admin (`buanaw01@gmail.com` or verified in `/admins/{uid}`) may approve/reject participant verification (`statusVerifikasi`), assign `penempatanBidang`, ratify certificates, or delete participant accounts.
3. New admin delegation (`/adminRequests/{userId}`) requires the candidate to sign in with verified Google Auth and submit a `'pending'` request matching their own `uid` and `email`; only an existing verified Admin can approve that request into `/admins/{userId}`.
4. Global certificate template settings (`/settings/certificate`) are readable by authenticated users for live certificate rendering and writable only by verified Admins.
5. Geotag attendance coordinates (`latMasuk`, `lngMasuk`, `jarakMasukMeter`, etc.) are bounded to valid geographic ranges (`[-90, 90]`, `[-180, 180]`, `[0, 20000000]`) and immutable once check-in/check-out completes.
6. All PII and private ID cards are restricted strictly to the owning user or a verified Admin.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promotion to Admin**: Non-admin user writes directly to `/admins/{myUid}`.
2. **Self-Approving Admin Request**: Candidate updates `/adminRequests/{myUid}` changing `status` from `'pending'` to `'approved'`.
3. **Participant Self-Verifies Data**: Participant updates `/participants/{myUid}` setting `statusVerifikasi: 'terverifikasi'` or `penempatanBidang`.
4. **Non-Admin Modifies Certificate Template**: Participant writes to `/settings/certificate`.
5. **Non-Admin Deletes Another Participant**: Participant attempts `delete` on `/participants/otherUser`.
6. **Unauthenticated Create**: Anonymous caller tries to create `/participants/attacker1`.
7. **Identity Spoofing on Create**: User A creates `/adminRequests/userB` or `/participants/userB`.
8. **Self-Ratification Privilege Escalation**: Participant creates/updates `/participants/userA` with `sertifikatDisahkan: true`.
9. **Cross-User PII Read**: User A attempts `get` on `/participants/userB`.
10. **Blanket List Query**: Non-admin attempts `list` on `/admins`, `/adminRequests`, or unfiltered `/participants`.
11. **Terminal Attendance Tampering**: Participant updates `jamMasuk`, `latMasuk`, or overwrites an already-completed `jamPulang`.
12. **Removing Primary Admin**: Admin attempts to delete primary super admin `buanaw01@gmail.com` or self from `/admins`.
