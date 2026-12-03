# Integrasi GitHub, Railway/Render dan Vercel

Status 3 Desember 2026: pengguna memilih Railway setelah Render meminta kartu.
`foundly-api` dan `foundly-db` ditampilkan Online; endpoint publik
`https://foundly-api-production-520149d3.up.railway.app/api/health` sudah diperiksa
dan menghasilkan HTTP 200/status UP. Frontend Vercel belum dipublikasikan.
Katalog publik juga menghasilkan HTTP 200 (0 laporan); endpoint CSRF HTTP 200
menyetel cookie session HttpOnly/Secure. Ini belum membuktikan alur login web cloud.
Frontend tetap React + CSS yang sudah ada; perbaikan tampilan ditunda.
Java 21, domain PBO, aturan klaim dan kontrak REST dipertahankan.

## Alur koneksi

Browser → HTTPS domain Vercel → `/api/*` → backend Java Railway → PostgreSQL Railway.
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
| Railway backend + PostgreSQL (aktif) | Service `foundly-api`, Root Directory `/backend`, dan database `foundly-db`; memakai kredit trial |
| Render (alternatif awal) | [render.yaml](../../render.yaml), kedua resource `plan: free`, Singapore; tidak dipakai pada akun pengguna |
| Java 21 di Docker | [Dockerfile](../../backend/Dockerfile), context hanya `backend/`, tanpa `.env`/cache/data |
| Parameter cloud Java | [application-render.properties](../../backend/src/main/resources/application-render.properties) |
| Proxy Vercel | [vercel.json](../../frontend/vercel.json), tujuan Railway tersedia langsung saat impor |
| Proxy lokal | [vite.config.js](../../frontend/vite.config.js) |
| Pemeriksaan GitHub | [verify.yml](../../.github/workflows/verify.yml): backend + Testcontainers, build Docker, pemeriksaan/build frontend |

## Jalur aktif: Railway ke Vercel

Build pertama Railway gagal karena membaca root repo. Root Directory `/backend`
membuat Railway memakai Dockerfile yang benar. Kegagalan berikutnya dibuktikan log
`Connection to localhost:5432 refused`; backend perlu merujuk service database
Railway. Konfigurasi yang diberikan pada Variables service **foundly-api**:

```dotenv
SPRING_DATASOURCE_URL=jdbc:postgresql://${{foundly-db.PGHOST}}:${{foundly-db.PGPORT}}/${{foundly-db.PGDATABASE}}?sslmode=require
SPRING_DATASOURCE_USERNAME=${{foundly-db.PGUSER}}
SPRING_DATASOURCE_PASSWORD=${{foundly-db.PGPASSWORD}}
FRONTEND_ORIGIN=https://${{RAILWAY_PUBLIC_DOMAIN}}
```

Gunakan format ENV, gabungkan dengan variabel yang sudah ada, atau ubah nilai key
yang sama. Jangan menghapus variabel lain tanpa memeriksa kebutuhannya. Pengguna
sempat mengganti seluruh RAW Editor dengan empat baris di atas; backend kemudian
Online dan health publik UP. Daftar variabel sebelumnya tidak tersedia. Profile
`render` tetap berasal dari Dockerfile; tiga `SPRING_DATASOURCE_*` menimpa datasource
profile melalui environment. Nama profile tidak menetapkan layanan hosting.
Healthcheck Path Railway adalah `/api/health`.

Untuk web Vercel (Hobby):

1. Login dengan GitHub, lalu impor `Fathir-Ahmad-Fabiansyah/projekpbo` pada branch
   `main`. Pilih Root Directory **frontend** dan Framework Preset **Vite**.
2. Gunakan Install Command `npm ci`, Build Command `npm run build` dan Output
   Directory `dist`. Node 24 sudah dipakai pada verifikasi GitHub sebelumnya.
3. Alamat Railway sudah tercantum pada `rewrites[0].destination` dalam
   `frontend/vercel.json`. Tidak perlu environment untuk alamat API. Variabel lama
   `FOUNDLY_BACKEND_ORIGIN` tidak lagi dibaca dan dapat dihapus. Hapus `VITE_API_URL`
   bila ada; build menolaknya agar browser tetap memakai proxy satu origin.
   Kredensial PostgreSQL hanya berada pada Railway; tidak dimasukkan ke Vercel/React.
4. Deploy. Setelah domain Production Vercel tersedia, ubah **hanya** nilai
   `FRONTEND_ORIGIN` di Variables **foundly-api** menjadi origin HTTPS web Vercel
   tersebut, tanpa path atau garis miring akhir. Deploy perubahan backend.
   Nilai domain API sebelumnya bersifat sementara untuk tahap backend.
5. Uji web dan jalankan `npm run test:cloud` menggunakan domain Vercel aktual.
   Login/CSRF belum boleh diklaim lulus sebelum langkah ini benar-benar diuji.

Pada impor Vercel, konfigurasi TypeScript sebelumnya mendapat error
`rewrites[0] missing required property destination`, walaupun ekspor Node lokal
berisi destination. Konfigurasi sekarang memakai JSON statis dengan tujuan HTTPS
Railway yang sudah diverifikasi, tanpa interpolasi environment. Jika URL backend
berubah, perbarui destination tersebut dan pertahankan akhiran `/api/:path*`.
Validasi `VITE_API_URL` produksi berada pada `vite.config.js`. Hanya satu file
konfigurasi Vercel dipakai; `vercel.ts` dihapus.

Railway trial memakai kredit US$5, maksimal 30 hari atau sampai kredit habis.
Ini bukan jaminan server aktif sebulan penuh. Tetap pada Trial/Free sesuai pilihan
pengguna; tidak mengaktifkan paket berbayar. Lihat [ketentuan Railway](https://docs.railway.com/pricing/free-plan).

## Alternatif awal: Render ke Vercel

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
   HTTPS backend yang benar dari Render. Ubah `rewrites[0].destination` pada
   `frontend/vercel.json` menjadi origin Render tersebut diikuti `/api/:path*`.
   Hapus **VITE_API_URL** bila ada, kemudian deploy web.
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

1. Di environment backend, ubah `SPRING_PROFILES_ACTIVE` sementara menjadi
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

## Batas layanan gratis Render (alternatif)

Render Free Postgres berlaku **30 hari sejak dibuat**. Backend Free dapat tidur
setelah 15 menit tanpa trafik dan membutuhkan waktu bangun; jangan menganggapnya
selalu aktif. Catat tanggal kedaluwarsa database dan siapkan ekspor data sebelum
masa itu habis. Tidak ada upgrade berbayar otomatis yang disiapkan proyek ini.
Lihat [ketentuan Render Free](https://render.com/docs/free).

Rujukan konfigurasi: [Blueprint Render](https://render.com/docs/blueprint-spec),
[Docker Render](https://render.com/docs/docker),
[koneksi/TLS PostgreSQL Render](https://render.com/docs/postgresql-creating-connecting),
[rewrite Vercel](https://vercel.com/docs/routing/rewrites) dan
[konfigurasi vercel.json](https://vercel.com/docs/project-configuration/vercel-json).
