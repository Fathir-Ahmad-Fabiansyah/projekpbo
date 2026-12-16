# Foundly

Proyek UAS PBO semester 3: web barang hilang dan temuan di lingkungan UPN “Veteran”
Jakarta dengan verifikasi kepemilikan. Backend Java 21 + Spring Boot 4.1.2,
database PostgreSQL 18, dan frontend React + CSS yang terhubung ke API Java.

## Tahap saat ini

Temuan dan kehilangan punya beranda terpisah. Laporan baru wajib memuat foto.
Temuan menyimpan ciri privat terenkripsi. Kehilangan menampilkan detail publik
dan menerima tanggapan berisi foto privat. Lihat [alur dan konfigurasi](docs/alur-temuan-kehilangan.md)
serta [panduan foto](docs/foto-temuan.md).

Alur penemu tersedia pada perubahan 13 Desember 2026: klaim dengan ciri spesifik,
WhatsApp wajib/Instagram opsional, pemeriksaan dan keputusan oleh penemu, serta
konfirmasi pengembalian dan hapus laporan dari daftar publik tanpa menghapus riwayat
Penitipan Petugas tidak lagi menjadi syarat pengajuan klaim
Kontak klaim hanya dibuka kepada penemu laporan terkait melalui DTO privat
Lihat [panduan klaim penemu dan privasi](docs/klaim-penemu.md) serta
[hasil verifikasi aktual](docs/uas/verifikasi.md)

Portal Petugas memiliki tab **Pengguna** untuk melihat akun terdaftar, mencari
nama/email, memfilter status aktif dan Google terhubung, serta berpindah halaman.
Akses diperiksa oleh backend; fitur hanya membaca data. Lihat
[panduan daftar pengguna Petugas](docs/pengguna-petugas.md).

Google Login tersedia di source sejak 9 Desember 2026, dengan migration PostgreSQL V4
dan tombol GIS React. Default belum aktif sampai OAuth Client ID Web dikonfigurasi.
Lihat [panduan Google dan hasil uji](docs/google-login.md). Login password dipertahankan;
konfigurasi aktif di Railway dan tombol Google telah dimuat di Vercel. Login
menggunakan akun Google pribadi belum diamati langsung oleh agen.

Peralihan PostgreSQL diizinkan pengguna pada 3 Desember 2026. Java 21 dan materi
PBO tetap dipertahankan; hasil pengujian terbaru dicatat di dokumen verifikasi.


Alur inti UAS sudah tersedia: registrasi/login/logout session cookie, laporan dan
pencarian, penerimaan penitipan oleh petugas, klaim berbukti teks, pemeriksaan,
persetujuan/penolakan, serta penyerahan dan riwayat. React memanggil backend Java;
data disimpan pada PostgreSQL melalui JPA dan Flyway V1–V8. Ciri privat, bukti klaim,
dan identitas pelapor tidak masuk response publik. Backend dan PostgreSQL kini
Online di Railway; health API publik sudah menghasilkan UP. Web Vercel dan
alur privat cloud dengan akun pengguna masih memerlukan konfirmasi pemilik.

`TARGET_GUI = WEB_FINAL`: pengguna menyampaikan dosen mengizinkan web sebagai
penyesuaian naskah desktop. Tidak ada bukti izin tertulis yang dibuat-buat. Java 21
dipertahankan. Lampiran bukti klaim, saran kecocokan, filter waktu dan update umum
laporan tetap rencana produk. Frontend disesuaikan dengan [desain Figma pengguna](https://www.figma.com/design/rbIK49XQSjpxrnYq10XION/Untitled?node-id=9-176)
pada 27 November 2026: beranda, katalog, formulir laporan/klaim, ruang pengguna,
dan portal petugas. Statistik dan foto barang berasal dari API, tanpa data contoh produksi.
Lihat [bukti desktop](docs/uas/bukti/figma/07-beranda-desktop.png),
[bukti mobile](docs/uas/bukti/figma/08-beranda-mobile.png), dan
[verifikasi frontend](docs/uas/verifikasi.md).

**Mulai dari [panduan menjalankan UAS](docs/uas/menjalankan.md)** untuk PostgreSQL Docker
atau demo Windows terisolasi tanpa Docker. `.env` lama tidak diubah; MariaDB XAMPP
bukan database verifikasi V3. Materi UAS:

- [Integrasi GitHub → Railway/Render + Vercel](docs/uas/deploy-render-vercel.md): situs aktif di https://www.foundlyupnvj.site/ dengan backend Railway. Tampilan memakai React yang sudah ada.

- [Matriks rubrik dan bukti](docs/uas/matriks-kepatuhan.md)
- [Laporan UAS](docs/uas/laporan-uas.md) dan [class diagram implementasi](docs/uas/class-diagram.md)
- [API alur inti](docs/uas/api-alur-inti.md) dan [penjelasan kode untuk mahasiswa](docs/uas/penjelasan-kode.md)
- [Hasil verifikasi aktual](docs/uas/verifikasi.md)
- [Slide](docs/uas/slides.html) dan [panduan video/presentasi](docs/uas/presentasi-dan-video.md)

Nama/NIM/kontribusi anggota dan rekaman video masih perlu diselesaikan kelompok.
Rancangan database target ada di [docs/erd.md](docs/erd.md). Implementasi V1, alur kode,
batas tahap, dan pemetaan PBO ada di [docs/tahap-1.md](docs/tahap-1.md).
Implementasi V2 dan cara memakai session/CSRF ada di
[docs/tahap-2-autentikasi.md](docs/tahap-2-autentikasi.md).
Konsep pengguna, petugas, anonimitas, dan bantuan komunitas dibahas di
[docs/konsep-peran-dan-interaksi.md](docs/konsep-peran-dan-interaksi.md).
Riwayat pekerjaan ada di [AGENTS.md](AGENTS.md).

## 1. Jalankan PostgreSQL

Sejak 3 Desember 2026 database aktif adalah PostgreSQL 18. SQL baru berada di
`backend/src/main/resources/db/postgresql/`. SQL MySQL lama di `db/migration/`
disimpan sebagai arsip dan tidak dijalankan. Database/volume MySQL tidak dihapus
atau otomatis diimpor ke PostgreSQL.

Untuk Docker, tambahkan ke `.env` yang sudah ada (jangan menimpa isinya):

```properties
POSTGRES_USER=foundly
POSTGRES_PASSWORD=<password-lokal-anda>
POSTGRES_PORT=5433
PORT=8081
```

```powershell
docker compose up -d --wait postgres
docker compose stop postgres
```

PostgreSQL berada di 127.0.0.1:5433, database foundly. Compose memakai volume baru
`foundly_postgres_data`. Jangan menjalankan `down -v`. Untuk Windows tanpa Docker,
gunakan `scripts/test-postgres.ps1 Start` dan ikuti [panduan demo](docs/uas/menjalankan.md).

Render dipilih sebagai arah hosting; tahap ini belum mengaktifkan trial atau deploy.
URL cloud perlu bentuk JDBC PostgreSQL, TLS, dan environment server. Data MySQL lama
memerlukan ekspor/impor terpisah jika nanti ingin dipindahkan.

## 2. Jalankan backend

```sh
cd backend
./mvnw spring-boot:run
```

Maven Wrapper mengunduh Maven/dependensi saat pertama dipakai. Tidak perlu Maven global.
Windows: gunakan mvnw.cmd. Spring membaca .env root saat dijalankan dari root/backend.
PORT=8081 di .env memilih port lokal; tanpa konfigurasi PORT default-nya 8080.
Jika port 8081 sedang digunakan, pilih PORT lain di .env.

Jika macOS gagal menemukan JDK meskipun java -version berhasil, atur sesuai lokasi JDK.
Untuk Homebrew di komputer pengembangan ini:

```sh
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
```

Buka http://127.0.0.1:8081/api/health. Response: application Foundly, status UP,
message Backend Foundly berjalan. Endpoint ini memeriksa HTTP server saja.
Backend memeriksa koneksi, migrasi, dan kesesuaian skema database saat startup.
Hentikan backend dengan Ctrl+C. Database berjalan terpisah di Docker.

## 3. Coba akun dan laporan

Request `GET` laporan dapat dibaca tanpa login. Untuk registrasi, login, logout, atau
membuat laporan, ambil token melalui `GET /api/auth/csrf`, pertahankan cookie, dan kirim
nilai token pada header `X-CSRF-TOKEN`. Postman biasanya menyimpan cookie secara
otomatis. Urutan request dan contoh body akun dijelaskan lengkap di
[dokumentasi tahap 2](docs/tahap-2-autentikasi.md).

Setelah login, kirim `POST http://127.0.0.1:8081/api/laporan` sebagai
`multipart/form-data`. Isi part `laporan` dengan [contoh JSON](docs/laporan-contoh.json)
bertipe `application/json` dan part `foto` dengan JPEG atau PNG. Kirim header CSRF
dari sesi yang sama. Siapkan `FOUNDLY_CIRI_KEY` untuk publikasi temuan sesuai
[panduan konfigurasi](docs/alur-temuan-kehilangan.md).
Daftar publik dapat dicoba langsung dari root proyek:

```sh
curl 'http://127.0.0.1:8081/api/laporan?jenis=PENEMUAN&kataKunci=headphone&page=0&size=20'
```

Untuk mencari barang elektronik yang ditemukan di kantin Pondok Labu, kirim request
berikut di Postman atau terminal:

```sh
curl 'http://127.0.0.1:8081/api/laporan?jenis=PENEMUAN&kategori=ELEKTRONIK&kampus=Pondok%20Labu&area=kantin'
```

`kategori`, `kampus`, dan `area` opsional dan bisa dipakai bersama filter lama.
Kategori yang tersedia adalah `ELEKTRONIK`, `KARTU_IDENTITAS`, dan `UMUM`.
Kampus dan area mencocokkan sebagian teks tanpa membedakan huruf besar dan kecil.

POST laporan menghasilkan HTTP 201. Gunakan id pada response untuk
`GET /api/laporan/{id}`. Ciri privat dan identitas pelapor tidak dikirim dalam response
publik. Jangan memasukkan bukti sensitif ke nama atau deskripsi publik. Semua endpoint
masih untuk pengembangan lokal.

## Pengujian dan build

Jalur default membutuhkan Docker aktif. Dari backend:

```sh
./mvnw clean verify
```

Testcontainers membuat PostgreSQL sementara pada port acak, terpisah dari volume Foundly,
lalu menghapusnya setelah tes. Suite mencakup migrasi,
registrasi dan BCrypt, CSRF, session login/logout, otorisasi, kepemilikan laporan,
polymorphism setelah dimuat dari PostgreSQL, privasi response/pencarian, filter/paginasi,
input tidak valid, HTTP 404, klaim/bukti, privasi/otorisasi petugas, rollback,
konflik persetujuan/penyerahan, serta upgrade data V1/V2 ke V3. Jangan mengatur tes agar menghapus database
pengembangan. Build menghasilkan backend/target/foundly-0.0.1-SNAPSHOT.jar.

Tanpa Docker, jalankan suite yang sama dengan PostgreSQL uji baru melalui
`FOUNDLY_TEST_DB_URL` sesuai [panduan](docs/uas/menjalankan.md). Database tes
harus terpisah dan belum ada; harness menolak database non-test. Tes tidak di-skip
untuk menyamarkan Docker yang tidak tersedia.

Frontend dari direktori `frontend`: `npm ci`, `npm run dev`. Buka
`http://localhost:5173`, dengan backend `http://localhost:8081` dan origin yang
diizinkan. Pemeriksaan: `npm run check`, `npm test`, `npm run build`, dan
`npm run test:e2e` (Chrome + server nyata + kredensial petugas dari environment).

Jika Testcontainers di macOS tidak menemukan Docker Desktop:

```sh
export DOCKER_HOST="unix://$HOME/.docker/run/docker.sock"
```

## Struktur

```text
compose.yaml                  PostgreSQL lokal dan volume baru
.env.example                  Contoh konfigurasi tanpa password asli
docs/                         Rancangan tahap dan contoh request
  uas/                        Rubrik, laporan, class diagram, slide, verifikasi, screenshot
frontend/                     React + CSS, API client cookie/CSRF, tes Node/Playwright
scripts/                      Pengoperasian PostgreSQL/demo Windows terpisah
backend/
  pom.xml                     Dependensi/build
  mvnw / mvnw.cmd             Maven Wrapper
  src/main/java/id/ac/upnvj/foundly/
    FoundlyApplication.java   Titik masuk
    controller/               Request HTTP
    config/                   Spring Security, session, CSRF, dan CORS
    service/                  Proses aplikasi dan transaksi
    model/                    Object, pewarisan, aturan domain
    repository/               Akses database
    dto/                      Data request/response
    exception/                Kesalahan dan response API
    security/                 Principal dan penghubung akun ke Spring Security
    demo/                     DemoPBO memakai class domain produksi
  src/main/resources/
    application.properties    Konfigurasi
    db/migration/             Riwayat skema SQL
  src/test/java/              Tes integrasi PostgreSQL
```
