# Spesifikasi Keamanan Firestore — GURU SMART

## 1. Invarian Data Utama
1. Seluruh dokumen guru dan subkoleksinya (`students`, `attendance`, `grades`, `schedule`, `events`, `activities`, `cps`, `atps`, `rpms`) berada di bawah `/users/{userId}` dan **hanya dapat dibaca, dibuat, diperbarui, atau dihapus oleh pemilik terverifikasi** (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Setiap dokumen wajib memuat `ownerId == request.auth.uid` (tidak dapat diubah setelah pembuatan).
3. Dokumen turunan (`attendance`, `grades`) wajib merujuk ke `studentId` yang benar-benar ada di `/users/{userId}/students/{studentId}`; dokumen `atps` wajib merujuk ke `cpId` yang benar-benar ada di `/users/{userId}/cps/{cpId}`.
4. Seluruh timestamp audit (`createdAt`, `updatedAt`) wajib sama dengan `request.time` saat create dan `updatedAt == request.time` saat update (`createdAt` abadi/immutable).
5. Field `avatarUrl` menolak data URL base64 dan hanya menerima string kosong atau URL `https://` hingga 500 karakter.

## 2. Daftar 12 Payload Adversarial ("Dirty Dozen")
1. **Cross-user read** — User B memanggil `get /users/userA/students/s-01` → `PERMISSION_DENIED`.
2. **Cross-user list** — User B memanggil `list /users/userA/grades` → `PERMISSION_DENIED`.
3. **Spoofed ownerId on create** — User A menulis `/users/userA/students/s-99` dengan `ownerId: "userB"` → `PERMISSION_DENIED`.
4. **Immutable ownerId hijack** — User A mengubah `ownerId` pada dokumen miliknya → `PERMISSION_DENIED`.
5. **Shadow/ghost field injection** — User A menambahkan `isAdmin: true` pada `/users/userA` → `PERMISSION_DENIED`.
6. **Unverified email write** — Token `email_verified: false` mencoba menulis `/users/userA/students/s-01` → `PERMISSION_DENIED`.
7. **ID poisoning** — Membuat dokumen dengan ID 150 karakter atau berisi karakter terlarang (`bad/id`) → `PERMISSION_DENIED`.
8. **Score out of range / wrong type** — Menulis `score: 150` atau `score: "95"` pada `/users/userA/grades/g-1` → `PERMISSION_DENIED`.
9. **Base64 blob in avatarUrl** — Mengirim `avatarUrl: "data:image/jpeg;base64,..."` pada profil → `PERMISSION_DENIED`.
10. **Client-forged timestamp** — Mengirim `createdAt: "2020-01-01"` atau selain `request.time` → `PERMISSION_DENIED`.
11. **Orphaned ATP / Grade** — Membuat `atps` dengan `cpId: "nonexistent"` atau `grades` dengan `studentId: "nonexistent"` → `PERMISSION_DENIED`.
12. **Unbounded RPM revisions** — Mengirim array `revisions` dengan 11 elemen pada `/users/userA/rpms/rpm-1` → `PERMISSION_DENIED`.
