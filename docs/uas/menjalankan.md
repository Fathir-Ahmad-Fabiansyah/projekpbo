# Menjalankan Foundly dan demo UAS

Gunakan dua terminal: backend Java dan frontend React. PostgreSQL harus aktif terlebih dahulu. Tidak ada perubahan/push/deployment otomatis ke GitHub. Skrip demo Windows membuat instance dan database sendiri, tidak memakai database pengembangan dari `.env`.

Sejak 3 Desember 2026, PostgreSQL menjadi database aktif. Skema Flyway baru berada di `backend/src/main/resources/db/postgresql/`; SQL MySQL di `db/migration/` adalah arsip yang tidak lagi dijalankan. MySQL, data dan `.env` lama dipertahankan; data MySQL **belum disalin** ke PostgreSQL. Skrip demo memakai konfigurasi PostgreSQL baru yang terpisah.

## Prasyarat

- JDK **21**. `java -version` harus menunjukkan versi 21 untuk mereproduksi verifikasi sesi ini. POM tetap menargetkan Java 21.
- Node.js >=22.12 (lingkungan verifikasi memakai 26.13.1) dan npm.
- PostgreSQL 18.7 atau Docker untuk image `postgres:18.7`.
- Untuk tes browser: Chrome terpasang. Konfigurasi Playwright memakai channel `chrome`, tidak mengunduh browser lagi.

V3 memakai SQL CHECK dan partial unique index PostgreSQL. MariaDB XAMPP 10.4 yang terdeteksi di komputer ini **bukan database yang dipakai untuk hasil tes V3**. Gunakan PostgreSQL yang sesuai. Alat JDK/PostgreSQL portabel yang diunduh berada di `.local/`, diabaikan Git, dan tidak menjadi source pengumpulan.

## Pilihan cepat Windows: demo terisolasi yang digunakan saat verifikasi

Pada komputer sesi ini, JDK 21 tersedia pada `.local/jdk21/` dan binary PostgreSQL resmi pada `.local/postgresql/pgsql/bin/`. Di komputer lain, ekstrak JDK 21 ke folder anak `.local/jdk21/` dan ZIP PostgreSQL 18.7 ke `.local/postgresql/` sehingga muncul `pgsql/bin/`, atau gunakan petunjuk Docker di bawah. Skrip tidak mengunduh atau memasang service sistem.

Jalankan dari root proyek, dengan PowerShell:

```powershell
./scripts/test-postgres.ps1 -Action Start
$env:JAVA_HOME = (Get-ChildItem .local/jdk21 -Directory | Select-Object -First 1).FullName
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
```

Skrip PostgreSQL membuat `.local/postgres-uas-data` jika belum ada, mengikat `127.0.0.1:15432`, dan mempertahankan datanya. Akun postgres tanpa password hanya dipakai instance uji loopback ini; jangan memakai konfigurasi ini sebagai server publik. Jika port terpakai, skrip berhenti tanpa mematikan layanan lain.

Untuk menjalankan **semua tes backend yang sama** tanpa Docker, pilih nama database baru setiap run:

```powershell
$env:FOUNDLY_TEST_DB_URL = 'jdbc:postgresql://127.0.0.1:15432/foundly_uas_test_' + [Guid]::NewGuid().ToString('N')
$env:FOUNDLY_TEST_DB_USERNAME = 'postgres'
$env:FOUNDLY_TEST_DB_PASSWORD = ''
cd backend
./mvnw.cmd -B clean verify
cd ..
```

Jika Maven Windows salah mendeteksi direktori pengguna/cache, tambahkan `'-Dmaven.repo.local=C:/Users/ASUS/.m2/repository'` pada komputer sesi ini; sesuaikan path pada komputer lain. Download awal membutuhkan jaringan. Mode `-o` baru dapat dipakai setelah dependensi tersedia.

Harness tes menolak URL selain PostgreSQL loopback bernama `foundly_uas_test_<unik>`, menolak MariaDB, dan tidak menghapus database yang sudah ada. Database baru dibuat memakai kredensial test (`FOUNDLY_TEST_DB_USERNAME`, default postgres; `FOUNDLY_TEST_DB_PASSWORD`, default kosong). Jika database tersebut sudah ada, pilih nama baru. Default tanpa `FOUNDLY_TEST_DB_URL` tetap menjalankan PostgreSQL Testcontainers dan membutuhkan Docker; tes tidak di-skip otomatis.

Setelah JAR terbentuk:

```powershell
./scripts/demo-lokal.ps1 -Action Start
cd frontend
npm ci
npm run dev
```

Buka **http://localhost:5173**. Backend berada di http://localhost:8081. Skrip membuat database `foundly_uas_demo_<unik>` dan akun petugas resmi memakai profile bootstrap. Email/password acak disimpan hanya pada `.local/postgres-demo-config.json`; baca file tersebut secara lokal untuk login petugas. **Jangan masukkan `.local` ke source ZIP atau video.** Akun pengguna biasa dibuat lewat layar Daftar. Skrip tidak memberikan password bawaan dalam source.

Untuk tes browser dari root proyek di terminal lain:

```powershell
$demoAccount = Get-Content .local/postgres-demo-config.json -Raw | ConvertFrom-Json
$env:FOUNDLY_E2E_PETUGAS_EMAIL = $demoAccount.petugasEmail
$env:FOUNDLY_E2E_PETUGAS_PASSWORD = $demoAccount.petugasPassword
cd frontend
npm run check
npm test
npm run build
npm run test:e2e
```

Tes browser membuat akun/data **fiktif** pada database demo nyata. Screenshot frontend Figma disimpan di `docs/uas/bukti/figma/`; bukti lama 21 November tetap berada di folder induknya. Laporan/trace uji berada di folder frontend yang diabaikan Git. Skenario gangguan jaringan sengaja memutus request untuk memeriksa UI gagal; alur berhasil tetap memakai respons backend/PostgreSQL nyata.

Beranda ada di `#/`; katalog umum di `#/laporan` dan temuan di `#/temuan`.
Buat laporan melalui `#/laporan/baru`, lalu pantau di `#/laporan-saya`.
Untuk klaim, buka detail temuan yang tersedia lalu tekan **Ajukan Klaim Kepemilikan**;
form terpisah ada di `#/laporan/{id}/klaim` dan hasilnya di `#/klaim-saya`.
Route lama `#/aktivitas` tetap menjadi alias klaim saya. Petugas membuka `#/petugas`,
memilih **Penitipan barang** untuk menerima barang atau **Pemeriksaan klaim**
untuk mengambil antrean dan memutuskan klaim. Riwayat ada di `#/riwayat`.

Restart dan penghentian hanya untuk layanan milik skrip:

```powershell
./scripts/demo-lokal.ps1 -Action Restart
./scripts/demo-lokal.ps1 -Action Stop
./scripts/test-postgres.ps1 -Action Stop
```

Hentikan frontend dengan Ctrl+C pada terminal `npm run dev`. Skrip memeriksa identitas proses sebelum berhenti, dan tidak menghapus data/volume. Restart memakai database demo yang sama dan tidak mengulang bootstrap.

## Pilihan standar: PostgreSQL Docker Foundly dan konfigurasi sendiri

Gunakan `.env.example` untuk konfigurasi lokal. Jangan menimpa `.env` MySQL lama; tambahkan `POSTGRES_USER=foundly`, `POSTGRES_PASSWORD=<password-lokal-anda>`, `POSTGRES_PORT=5433`, dan `PORT=8081`. Compose membuat volume baru `foundly_postgres_data` dan tidak memakai/menghapus volume MySQL. Jangan gunakan `docker compose down -v` karena menghapus data.

```powershell
docker compose up -d postgres
cd backend
./mvnw.cmd clean verify
./mvnw.cmd spring-boot:run
```

`clean verify` tanpa opt-in database eksternal menyalakan container PostgreSQL sementara untuk tes dan tidak membersihkan volume pengembangan. Jika Docker tidak tersedia, command tersebut gagal; kegagalan bukan tes lulus.

Untuk membuat **akun petugas baru** secara eksplisit, jalankan backend sekali dengan profile berikut dari terminal admin lokal (nilai contoh wajib diganti, tidak ada endpoint promosi akun):

```powershell
$env:FOUNDLY_BOOTSTRAP_EMAIL = '<email-petugas>'
$env:FOUNDLY_BOOTSTRAP_PASSWORD = '<password-kuat-12-sampai-64-karakter>'
$env:FOUNDLY_BOOTSTRAP_NAMA = '<nama-petugas>'
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=bootstrap-petugas'
```

Profile hanya membuat akun baru; jika email sudah ada, startup menolak agar tidak mempromosikan akun publik diam-diam. Setelah akun tersimpan, hentikan, hapus tiga environment bootstrap tersebut dari terminal, dan jalankan backend tanpa profile. Keberhasilan bootstrap diverifikasi lewat login petugas pada uji browser demo.

Frontend tetap dijalankan dengan `npm ci` dan `npm run dev`. Jangan menaruh aturan keputusan klaim pada handler React atau mengganti session dengan token untuk melewati CORS/CSRF.

## Hostname, CORS, dan waktu

Gunakan `localhost` atau `127.0.0.1` secara konsisten karena keduanya hostname berbeda untuk cookie/SameSite. API client secara default meminta `/api` pada origin frontend; proxy Vite meneruskannya ke Java di `127.0.0.1:8081`. Jika port backend berubah, sesuaikan target proxy di `frontend/vite.config.js`, atau gunakan `VITE_API_URL` hanya untuk pengembangan lokal lalu restart Vite. Pada Vercel, hapus `VITE_API_URL` dan gunakan rewrite satu origin dari [panduan integrasi](deploy-render-vercel.md).

`FRONTEND_ORIGIN` mengizinkan origin lengkap. Jika kedua hostname ingin dipakai, isi **daftar eksplisit dipisahkan koma**:

```properties
FRONTEND_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

Jangan gunakan wildcard origin dengan credentials. Backend demo mengizinkan dua origin ini secara eksplisit; konfigurasi `.env` pengguna lama tidak diedit oleh sesi ini. Cookie Secure=false sesuai HTTP lokal; HTTPS produksi dan deployment di luar verifikasi ini.

Semua LocalDateTime API berarti jam **Asia/Jakarta/WIB**, tanpa offset di string JSON. React menginterpretasikannya dengan `+07:00` dan memformat dalam WIB. Contoh waktu kejadian: `2026-11-01T09:00:00`.

## Demo PBO tanpa server/database

Setelah `clean verify` menghasilkan executable JAR, dari root proyek:

```powershell
& "$env:JAVA_HOME/bin/java.exe" '-Dloader.main=id.ac.upnvj.foundly.demo.DemoPBO' -cp backend/target/foundly-0.0.1-SNAPSHOT.jar org.springframework.boot.loader.launch.PropertiesLauncher
```

Linux/macOS memakai executable Java yang sama tanpa `&` PowerShell. Main ini memakai class produksi dari JAR, menunjukkan constructor/this/super, polymorphism, interface PasswordEncoder, collection bukti, encapsulation dan penolakan exception. Ia tidak menjalankan context Spring, membuka server, atau menghubungi database.

## Referensi teknis

Bundler dipilih menurut [panduan resmi Vite](https://vite.dev/guide/). PostgreSQL portabel mengikuti [paket Windows resmi](https://www.postgresql.org/download/windows/) dan [inisialisasi PostgreSQL](https://www.postgresql.org/docs/18/app-initdb.html). Referensi ini menjelaskan pilihan implementasi, bukan bukti rubrik atau izin GUI dari dosen.

## Persiapan koneksi Render, belum deployment

Konfigurasi Render tersedia pada `render.yaml` dan profile `render`: PostgreSQL 18, JDBC TLS, kredensial dari environment database, bind `0.0.0.0`, port runtime, origin frontend eksplisit, dan cookie Secure. Vercel memakai rewrite satu origin; ikuti [panduan integrasi GitHub/Render/Vercel](deploy-render-vercel.md). Tes HTTPS dan JDBC TLS lokal sudah lulus, tetapi akun hosting belum terhubung dan deployment cloud belum berjalan.

Timestamp PostgreSQL memakai `TIMESTAMP(6) WITHOUT TIME ZONE` untuk mempertahankan LocalDateTime WIB. Pool koneksi memakai zona sesi Asia/Jakarta. Class Java, request/response dan aturan domain tidak diganti.
