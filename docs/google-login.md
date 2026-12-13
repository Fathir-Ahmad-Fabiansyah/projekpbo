# Login Google Foundly

Google Identity Services (GIS) menyediakan identitas pengguna. Backend Java memverifikasi ID token, kemudian memakai session Foundly yang sama seperti login password. Tidak meminta akses Gmail/Drive. Login email/password dipertahankan.

Pembaruan 13 Desember: foto profil dari claim `picture` yang telah diverifikasi disimpan pada akun melalui migrasi PostgreSQL V5 dan dipakai untuk avatar, dengan inisial jika foto tidak tersedia. Akun Google lama perlu masuk ulang lewat Google sekali untuk mengisi foto; nama, email dan role lama tetap dipertahankan. Rincian ada di [akun dan admin uji coba](admin-uji-coba.md).

## Setup Google Cloud

1. Buka [Google Auth Platform](https://console.cloud.google.com/auth/overview), lalu pilih/buat project **Foundly**.
2. Isi **Branding** dengan nama aplikasi, email dukungan, dan kontak pengembang yang benar. Jangan mengarang kebijakan privasi atau klaim layanan resmi kampus.
3. Pilih **Audience → External** jika dipakai akun pribadi dan kampus. Tambahkan akun penguji pada test users ketika Testing jika diminta. Pemilik project mengurus penerbitan/branding sesuai ketentuan Google.
4. Pada **Clients**, buat **Web application**, misalnya `Foundly Web`.
5. Tambahkan **Authorized JavaScript origins**, tanpa path atau `#/masuk`:

   ```text
   https://foundlyupnvj.vercel.app
   http://localhost
   http://localhost:5173
   ```

   Pakai domain production yang benar-benar digunakan. Daftarkan origin preview secara eksplisit bila diperlukan. Untuk Google lokal, buka `localhost:5173`.

6. Salin **Client ID** berformat `...apps.googleusercontent.com`. ID ini publik. Alur popup JavaScript ini **tidak membutuhkan Client Secret atau Authorized redirect URI**. Jangan menaruh JSON kredensial/Client Secret di frontend, repo, atau chat.

Referensi resmi: [Setup GIS](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [tombol Google](https://developers.google.com/identity/gsi/web/guides/display-button), [verifikasi backend](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## Aktivasi

Tambahkan pada environment **service backend Railway**, atau `.env` lokal:

```properties
GOOGLE_LOGIN_ENABLED=true
GOOGLE_CLIENT_ID=785050530290-uggqk5i3nfd83o5ggfdfhrrsn7doo12r.apps.googleusercontent.com
```

Pertahankan seluruh variabel datasource, `FRONTEND_ORIGIN`, PORT, dan konfigurasi lama. Jangan menimpa seluruh RAW Editor Railway. Tidak perlu variabel Google di Vercel; browser membaca Client ID publik dari backend.

Client ID publik di atas diberikan pemilik pada 9 Desember 2026 dan sudah dipasang
di `.env` lokal dengan Google Login aktif. Nilai `.env` lain dipertahankan dan file
tetap diabaikan Git. Variabel Railway dan daftar origin Google Cloud belum dapat
diverifikasi dari sesi ini; konfigurasi lokal tidak otomatis mengubah hosting.

Deploy backend dan frontend yang telah diuji. Flyway **V4** menambah `pengguna.google_subject` nullable, UNIQUE, dan CHECK non-kosong saat startup. ID/hash password/role/laporan/klaim lama dipertahankan; V1–V3 dan arsip MySQL tidak diedit. Backup production mengikuti prosedur pengelola sebelum migration. Pengujian lokal tidak membuktikan V4 sudah berjalan di Railway.

Proxy `/api` tetap ke Railway yang sama. Header `Cross-Origin-Opener-Policy: same-origin-allow-popups` mendukung popup Google; cookie cloud tetap HttpOnly/Secure/SameSite=Lax, CSRF tetap aktif. Jika memakai CSP khusus, ikuti allowlist GIS resmi.

Default `GOOGLE_LOGIN_ENABLED=false`: tombol/script Google tidak dimuat dan password tetap berfungsi. Flag tidak mencabut session yang sudah aktif. Tidak perlu menghapus kolom/akun untuk mematikan fitur.

## Perilaku akun

- Signup Google selalu **PENGGUNA**; role dari payload/profil Google tidak dipercaya. Identifier stabil adalah `sub`, dan email wajib verified.
- Akun Google baru memakai hash password acak yang tidak dibagikan. Tidak meminta atau menyimpan password Google.
- Login ulang mempertahankan ID, nama, email lokal, role dan histori berdasarkan subject. Perubahan profil/email Google tidak otomatis menimpa akun lokal.
- Email akun password lama **tidak digabung otomatis**. Pemilik masuk dengan password lalu membuka **Laporan Saya → Pengaturan akun dan hubungkan Google** dan memilih Google dengan email sama. Linking memerlukan sesi pemilik + CSRF; password/peran lama dipertahankan.
- Tautan ke akun lain/penggantian Google yang sudah terhubung ditolak; akun nonaktif tetap ditolak. Tidak menambah unlink, perubahan email, atau reset password.
- Google Login tidak menyediakan foto barang. Upload/storage foto laporan merupakan fitur terpisah.

## API dan perlindungan

| Method dan path | Akses | Hasil |
| --- | --- | --- |
| GET `/api/auth/google/config` | Publik | `enabled`, clientId publik, nonce; linked untuk sesi sendiri; no-store |
| POST `/api/auth/google/login` | Publik + CSRF + token/nonce valid | Signup/login; rotasi session ID dan CSRF; PenggunaResponse lama |
| POST `/api/auth/google/link` | Login + CSRF + token/nonce valid | 204; idempotent untuk subject sama |

Body POST: `{"credential":"ID_TOKEN_DARI_CALLBACK_GOOGLE"}`. Nama/email/role browser tidak dipercaya. Token tidak disimpan di database, URL, localStorage, atau sessionStorage. Token hanya berada sementara dalam callback dan POST HTTPS sebelum diganti session Foundly.

Nonce 256 bit terikat sesi, sekali pakai, lima menit, maksimal lima challenge aktif. Login berhasil membersihkan challenge. Library resmi Google memeriksa signature, issuer, audience dan waktu token; aplikasi memeriksa email verified, subject dan nonce. Invalid token 401; Google/config tidak tersedia 503; konflik akun 409; akun nonaktif 403. Transaksi/constraint melindungi concurrency.

## Hasil uji dan batasnya — 9 Desember 2026

- **81 tes Java lulus**, 0 gagal/error/skip, pada JDK 21/PostgreSQL nyata terisolasi port 15439. Setelah penyempurnaan linked, **22 tes Google** diulang dan lulus; JAR final terbentuk. Upgrade V1–V4 mempertahankan data lama dan menguji constraint baru.
- RSA lokal menguji signature palsu, issuer/audience salah, expired/future iat, email belum verified, nonce/subject hilang. Integrasi HTTP menguji CSRF, rotasi sesi, nonce sesi lain/replay, konflik/link akun, akun nonaktif, role dan login paralel. Verifier provider di-mock hanya pada suite HTTP; signature diuji terpisah.
- **5 tes API client**, build produksi, dan **12 skenario Chrome lulus**: tujuh alur lama memakai Java/PostgreSQL nyata; lima UI Google memakai mock script/provider/API secara eksplisit.
- Format `prettier --check --end-of-line auto` lulus. npm check default memberi warning pada 12 file baseline karena CRLF checkout Windows; tidak menormalisasi file lain di luar fitur.
- Belum memakai kredensial Google nyata, menguji popup/consent/origin Google Cloud, deploy source baru, atau menjalankan V4 di Railway. Tidak menjalankan smoke cloud yang membuat data produksi.

Setelah Client ID dan deployment siap, uji signup/login ulang/refresh/logout/linking serta akses role menggunakan akun Google penguji. `npm run test:cloud` membuat data di deployment; pahami efeknya sebelum dijalankan.

## Jika tombol tampil tetapi pengiriman login ditolak

Origin production pada variabel backend Railway harus tepat:

```properties
FRONTEND_ORIGIN=https://foundlyupnvj.vercel.app
```

Pertahankan variabel lain lalu deploy perubahan. Authorized JavaScript origins di Google Cloud dan FRONTEND_ORIGIN backend adalah dua konfigurasi berbeda; keduanya harus sesuai domain web yang dipakai.

Pada insiden 9 Desember, cookie browser tetap tersimpan tetapi backend membalas Invalid CORS request. API client semula salah mengubah 403 itu menjadi Sesi berakhir karena me untuk pengguna anonim mendapat 401. Setelah origin Railway diperbaiki pemilik, probe token palsu mencapai verifier Google dan mendapat 401 JSON yang benar. Pesan frontend kini membedakan penolakan origin/403 login dari sesi privat yang kedaluwarsa. Tidak ada retry mutasi otomatis atau pelemahan CORS/CSRF.
