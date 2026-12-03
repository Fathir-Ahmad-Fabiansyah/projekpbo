# Integrasi GitHub, Render dan Vercel

Status 3 Desember 2026: integrasi lokal sudah diuji. Konfigurasi cloud tersedia;
resource Render/Vercel dan URL publik belum dibuat karena akun hosting belum
terhubung. Frontend tetap React + CSS yang sudah ada; perbaikan tampilan ditunda.
Java 21, domain PBO, aturan klaim dan kontrak REST dipertahankan.

## Alur koneksi

Browser → HTTPS domain Vercel → `/api/*` → backend Java Render → PostgreSQL Render.
Browser meminta API pada domain web yang sama. Vercel meneruskan request melalui
rewrite, sehingga cookie `FOUNDLY_SESSION` tetap terkait domain frontend.
Cookie tetap HttpOnly, Secure dan SameSite=Lax; CSRF tetap aktif. Bukti/ciri privat
tetap disaring oleh DTO Java. Tidak ada kredensial database pada React.

Pada pengembangan lokal, proxy Vite menjalankan alur yang sama melalui port 5173
ke Java port 8081. `npm run preview` juga memakai proxy tersebut. `VITE_API_URL`
hanya override pengembangan; hapus variabel itu pada Vercel.

| Bagian | Konfigurasi |
| --- | --- |
| Source bersama | [GitHub projekpbo](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo) |
| Render backend + PostgreSQL | [render.yaml](../../render.yaml), kedua resource `plan: free`, Singapore |
| Java 21 di Docker | [Dockerfile](../../backend/Dockerfile), context hanya `backend/`, tanpa `.env`/cache/data |
| Parameter cloud Java | [application-render.properties](../../backend/src/main/resources/application-render.properties) |
| Proxy Vercel | [vercel.ts](../../frontend/vercel.ts), dibaca saat konfigurasi deployment |
| Proxy lokal | [vite.config.js](../../frontend/vite.config.js) |
| Pemeriksaan GitHub | [verify.yml](../../.github/workflows/verify.yml): backend + Testcontainers, build Docker, pemeriksaan/build frontend |

## Urutan penyambungan akun

1. Hubungkan akun Render dan Vercel (Hobby) ke repository GitHub di atas. Pilih project
   Vercel dengan Root Directory **frontend** dan catat domain Production yang
   diberikan Vercel. Domain itu digunakan sebagai `FRONTEND_ORIGIN` di Render.
   Build web baru siap sesudah URL backend tersedia pada langkah 3.
2. Buat Blueprint Render dari `render.yaml`. Pastikan resource baru **foundly-api**
   dan **foundly-db** menggunakan **Free**, PostgreSQL **18**, region **Singapore**.
   Jika nama sudah dipakai resource lain, ubah nama dan seluruh referensinya lebih
   dahulu. Isi `FRONTEND_ORIGIN` dengan origin HTTPS Vercel yang tepat, tanpa path
   atau garis miring di akhir. Jangan memakai wildcard atau URL contoh.
3. Tunggu backend berhasil build dan Flyway menerapkan PostgreSQL V1–V3. Catat URL
   HTTPS backend yang benar dari Render. Di Vercel, isi environment Production
   **FOUNDLY_BACKEND_ORIGIN** dengan URL tersebut, tanpa `/api`, path, kredensial,
   atau query. Hapus **VITE_API_URL** bila ada, kemudian deploy web.
4. Pastikan domain web akhir sama dengan `FRONTEND_ORIGIN`. Jika berubah, perbarui
   di Render dan deploy backend kembali. Preview Vercel memiliki domain berbeda;
   pengujian login dilakukan pada domain Production yang sudah diizinkan.
5. Jalankan pengujian deployment di bawah. Status cloud baru dinyatakan lulus
   setelah request benar-benar mencapai layanan dan database cloud.

Blueprint menghubungkan `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
langsung dari database Render. Profile `render` menyusun JDBC URL dengan
`sslmode=require`; URL mentah `postgresql://user:password@...` tidak ditempel ke
`JDBC_DATABASE_URL`. Koneksi database eksternal ditutup (`ipAllowList: []`).
Data MySQL maupun data uji laptop tidak ikut dikirim. Cloud mulai dengan database
baru. Flyway membuat skema; tidak perlu mengimpor SQL secara manual.

## Membuat petugas pertama

Registrasi publik selalu membuat `PENGGUNA`. Untuk petugas, jalankan sekali:

1. Di environment backend Render, ubah `SPRING_PROFILES_ACTIVE` sementara menjadi
   `render,bootstrap-petugas`. Tambahkan `FOUNDLY_BOOTSTRAP_EMAIL`,
   `FOUNDLY_BOOTSTRAP_NAMA`, dan `FOUNDLY_BOOTSTRAP_PASSWORD` (12–64 karakter).
   Masukkan nilainya di dashboard, bukan source atau chat.
2. Deploy dan pastikan bootstrap berhasil. Segera kembalikan profile ke `render`,
   hapus tiga environment bootstrap tersebut, dan deploy kembali sebelum
   penggunaan normal. Bootstrap memang menolak email yang sudah ada; membiarkan
   profile aktif akan membuat startup berikutnya gagal.
3. Login sebagai petugas dan uji penitipan → pemeriksaan → keputusan → penyerahan.

## Menguji deployment

Pada laptop yang memiliki Chrome, dari folder `frontend`:

```powershell
$env:FOUNDLY_SMOKE_WEB_URL = 'https://<domain-production-vercel-aktual>'
npm run test:cloud
```

Ganti placeholder dengan domain nyata. Skrip membuat satu akun dan satu laporan
kehilangan **fiktif**. Ia memeriksa health, login, cookie Secure/HttpOnly/Lax,
session setelah refresh, penolakan tanpa CSRF, penyimpanan laporan, privasi dan
logout melalui origin frontend. Sertifikat tidak valid hanya diperbolehkan untuk
loopback pada tes lokal; domain cloud harus memiliki HTTPS valid.

Setelah smoke lulus, uji alur petugas secara manual dan restart backend. Data
harus tetap ada; session boleh meminta login ulang. `/api/health` hanya memastikan
server menerima HTTP, sehingga hasil health saja belum membuktikan seluruh
integrasi database dan login.

Verifikasi lokal terbaru: **58 tes backend, 4 tes API client, 7 skenario browser**
lulus; smoke HTTPS memakai profile `render` dan koneksi JDBC TLS juga lulus.
Detail bukti ada di [verifikasi](verifikasi.md). [GitHub Actions run 1](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/47129929464)
pada commit `32043b4` juga lulus: 58 tes backend dengan PostgreSQL Testcontainers,
build image Docker, pemeriksaan format, 4 tes API client dan build frontend.
Jalur rewrite Vercel dan layanan Render sebenarnya tetap perlu diuji setelah
akun hosting terhubung.

## Batas layanan gratis

Render Free Postgres berlaku **30 hari sejak dibuat**. Backend Free dapat tidur
setelah 15 menit tanpa trafik dan membutuhkan waktu bangun; jangan menganggapnya
selalu aktif. Catat tanggal kedaluwarsa database dan siapkan ekspor data sebelum
masa itu habis. Tidak ada upgrade berbayar otomatis yang disiapkan proyek ini.
Lihat [ketentuan Render Free](https://render.com/docs/free).

Rujukan konfigurasi: [Blueprint Render](https://render.com/docs/blueprint-spec),
[Docker Render](https://render.com/docs/docker),
[koneksi/TLS PostgreSQL Render](https://render.com/docs/postgresql-creating-connecting),
[rewrite Vercel](https://vercel.com/docs/routing/rewrites) dan
[konfigurasi vercel.ts](https://vercel.com/docs/project-configuration/vercel-ts).
