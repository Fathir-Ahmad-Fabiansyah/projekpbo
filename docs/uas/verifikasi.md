# Verifikasi aktual Foundly

## Audit web dan foto temuan — 15 Desember 2026

- 112 tes backend penuh lulus pada Java 21/PostgreSQL 18, termasuk upgrade V1–V7;
  enam tes foto final lulus setelah penambahan orientasi EXIF, orphan removal dan
  pembacaan foto atomik. Total 113 skenario backend unik terverifikasi di kedua
  putaran, bukan klaim satu run 113 tes. Semua tanpa failure/error/skipped.
- Delapan tes API client, format frontend dengan end-of-line auto dan build Vite
  lulus. JAR final berhasil dikemas setelah server audit Windows dihentikan agar
  tidak mengunci file. Dua tes upload/pratinjau browser final lulus sesudah koreksi
  pembatalan file null; hash foto identik setelah restart backend.
- Seluruh 30 skenario browser terverifikasi: 29 lulus awal, satu tes lintas hostname
  lulus saat runner memakai localhost sebagai origin awal yang berbeda dari
  127.0.0.1. Ada 14 skenario backend/database nyata dan 16 API/provider mock.
  Tidak melonggarkan CORS/session/CSRF untuk memperbaiki konfigurasi runner.
- Audit publik live: 25 kombinasi halaman/lebar 320–1440 px tanpa page error atau
  overflow; iframe Google resmi tampil, Google enabled:true. API privat anonim
  401, preflight PUT www 200 dan origin luar 403. Tidak login pribadi/mutasi cloud.
- Source `29f82ba` dipush; [CI run 14](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49542868620), Vercel foundlyupnvj dan Railway sukses.
  Probe ulang membuktikan logo HTTP 200, aset JS sesuai build, fotoUrl tersedia
  di DTO publik dan health UP; 25 kombinasi layout tetap lulus. Tidak menganggap
  pemeriksaan baca saja ini sebagai uji unggah/login pribadi di produksi.

Perintah dan batas fitur ada di [foto temuan](../foto-temuan.md); cakupan audit,
temuan, kegagalan awal dan hasil pengiriman ada di
[laporan audit](../audit-15-desember-2026.md). Bukti lokal `.local/audit-*`
diabaikan Git; tidak mengirim fixture, kredensial, atau foto pengguna ke repo.

## Klaim langsung ke penemu dan kontak privat — 13 Desember 2026

**107 tes Java lulus, 0 failure/error/skipped**, JDK 21/PostgreSQL 18.7 pada loopback 15441 dan database baru
Mencakup upgrade V1–V6, kontak wajib/opsional dan normalisasi, tanpa kontak di DTO publik/Petugas, akses penemu terkait saja, CSRF/akun nonaktif, keputusan langsung tanpa penitipan, alasan penolakan, satu penerima bersamaan, arsip tanpa kehilangan bukti, pembatasan selesai kehilangan dan rollback penyerahan
Skenario Petugas yang pernah mengklaim barang yang sama membuktikan penutupan otomatis dibedakan dari keputusan manual atas klaim sendiri

**28 skenario browser lulus**: 12 dengan Java/PostgreSQL nyata (tujuh alur lama, dua direktori, tiga penemu) dan 16 memakai API/provider mock (sembilan Google, tujuh redesign)
27 lulus pada run penuh terakhir; satu navigasi terkena reload konteks Vite saat awal, lalu ditambah penantian navigasi siap dan lulus saat diulang
Log Vite menunjukkan HTML laporan Playwright ikut terpantau; watcher pengembangan kemudian mengecualikan direktori laporan/hasil browser agar penulisan artefak tidak memuat ulang halaman tes
Empat skenario navigasi/penemu diulang setelah dialog diperbaiki agar Escape mengembalikan fokus ke tombol pembuka; semua lulus
Penemu membaca bukti/kontak, menerima/menolak, menyelesaikan penyerahan, menghapus laporan, dan melihat hasil yang tersimpan setelah refresh
Form kehilangan dan klaim mewajibkan WhatsApp, Instagram opsional; akun lain ditolak oleh API dan halaman kelola
Lebar 320/390/768/1440 tidak overflow; screenshot desktop/mobile halaman klaim penemu ditinjau

**Tujuh tes API client, pemeriksaan format frontend dan build Vite lulus**
Log lokal: `.local/penemu-backend-final.log`, `.local/penemu-browser-final.log`; screenshot dan fixture fiktif tetap di `.local/`
Database uji, akun dan credential lokal terpisah dari produksi; tidak melakukan consent Google pribadi atau membuat laporan/klaim produksi
Source siap untuk deploy dengan Flyway V6, tanpa variabel hosting tambahan
Uji alur cloud dengan akun pemilik belum dinyatakan selesai
Rincian: [klaim penemu dan privasi](../klaim-penemu.md)

## Login sederhana, foto Google dan username Petugas — 13 Desember 2026

**98 tes Java lulus, 0 failure/error/skipped**, JDK 21 dan PostgreSQL 18.7
terisolasi pada loopback 15441, dengan database uji baru
Pemeriksaan meliputi username/bootstrap Petugas, login gagal dan session,
registrasi publik yang tidak dapat memilih role/username, claim foto dari
token bertanda tangan, penolakan URL foto tidak aman, persistensi foto serta
linking dan upgrade data V1–V5

**25 tes browser, 7 tes API client, format dan build Vite lulus**
Sembilan browser memakai Java/PostgreSQL nyata untuk alur inti dan direktori
Sembilan Google UI serta tujuh redesign memakai mock API/provider, termasuk
avatar setelah refresh dan kegagalan gambar, login username, serta form
tanpa navbar/footer/panel samping pada lebar 320–1440 px
Semua akun fixture dan database lokal terpisah dari produksi

Source tidak berisi password admin bawaan
Provisioning akun admin live masih memerlukan akses Railway pemilik
Hasil deployment aktual dicatat terpisah di `AGENTS.md`
Panduan ada di [admin uji coba](../admin-uji-coba.md)

## Daftar pengguna Petugas — 9 Desember 2026

**86 tes Java lulus, 0 failure/error/skipped**, Java 21 dan PostgreSQL uji terisolasi
port 15439. Lima tes baru memeriksa akses Petugas aktif, role yang dicabut,
registrasi nyata, response tanpa hash/subject Google, pencarian/filter/paginasi,
dan parameter tidak valid. Tidak ada migration baru.

**7 tes API client, format frontend (end-of-line auto), dan build Vite lulus.**
Tujuh alur browser lama dan enam UI Google lulus; dua skenario direktori lulus
setelah memperbaiki ekspektasi lowercase email pada tes dan diulang setelah CSS
final. Desktop/mobile diuji pada lebar 320/390/768/1440 tanpa overflow halaman.
Seluruh akun baru/database browser adalah fiktif dan lokal.

Belum membaca daftar memakai sesi Petugas produksi. Rincian penggunaan, kontrak,
serta batas verifikasi: [daftar pengguna Petugas](../pengguna-petugas.md).

## Google Login — 9 Desember 2026

**81 tes Java lulus, 0 gagal/error/skip**, pada Java 21 dan PostgreSQL uji baru port 15439. Setelah penyempurnaan status linked, **22 tes Google** diulang dan lulus; JAR final terbentuk. Mencakup upgrade V1–V4, signature/issuer/audience/waktu/email/nonce, CSRF, sesi, replay, linking, role, akun nonaktif dan request bersamaan.

**5 tes API client dan build frontend lulus. 12 skenario Chrome lulus**: tujuh alur lama memakai backend/database nyata dan lima UI Google memakai mock script/provider/API. Format dengan `--end-of-line auto` lulus; npm check default memberi warning EOL pada 12 file baseline Windows, tanpa menulis ulang file di luar fitur.

Belum memakai kredensial Google nyata, menguji popup/consent/origin Cloud Console, V4 Railway, atau deployment source baru. Google default nonaktif sampai dikonfigurasi. Rincian: [Login Google](../google-login.md).

## Integrasi proxy dan persiapan cloud — 3 Desember 2026

- Backend Java 21/PostgreSQL 18: `clean verify` offline, `user.timezone=UTC`, **58 tes lulus, 0 gagal/error/skip**, 49,974 detik. Log lokal: `.local/integrasi-backend-verify.log`.
- Frontend: pemeriksaan format, **4 tes API client** dan build produksi lulus. Browser kini meminta API melalui origin frontend; proxy Vite meneruskan request ke Java. Seluruh **7 skenario Chrome lulus (31,6 detik)**, termasuk alur laporan → penitipan → klaim → keputusan → penyerahan, bukti privat, validasi, pencarian, sesi/CSRF dan dua hostname. Screenshot baru: [bukti integrasi](bukti/integrasi/07-beranda-desktop.png). Log lokal: `.local/integrasi-browser.log`.
- Smoke profile `render` benar-benar memakai JDBC `sslmode=require`; `pg_stat_ssl` menunjukkan **5 koneksi TLS** dari backend ke database demo PostgreSQL. Build frontend dilayani preview HTTPS lokal dengan sertifikat mandiri loopback dan proxy ke Java. `npm run test:cloud` lulus: cookie domain frontend/Secure/HttpOnly/SameSite=Lax, registrasi/login, refresh session, CSRF 403, simpan/baca laporan, privasi dan logout. Konfigurasi TLS instance uji dikembalikan; proses profile/preview HTTPS dihentikan. Log lokal: `.local/render-profile-smoke.log`.
- Java memakai simulasi MaxRAM 512 MiB dengan heap maksimum 60%; working set setelah smoke 379 MiB pada Windows. Ini bukan benchmark atau bukti kapasitas container Render. Docker tidak tersedia lokal; build image kemudian berhasil pada workflow GitHub.
- Domain/model, service, DTO, aturan bisnis dan kontrak API Java tidak diubah pada pekerjaan integrasi ini. Java 21 dipertahankan. Tidak mengimpor data MySQL lama atau data demo ke cloud.
- Konfigurasi tersedia pada Dockerfile backend, profile `render`, `render.yaml`, proxy Vite dan `frontend/vercel.ts`. Akun Render/Vercel belum terhubung: **belum ada resource cloud, URL publik atau hasil uji cloud**. Smoke lokal tidak dianggap bukti rewrite Vercel atau deployment Render telah berjalan. Panduan: [integrasi Render/Vercel](deploy-render-vercel.md).
- Source implementasi `32043b4` berhasil dipush ke repository pengguna pada branch `main`, SHA remote sama. [GitHub Actions run 1](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/47129929464) selesai sukses: **58 tes PostgreSQL Testcontainers, 0 gagal/error/skip**, build image Docker, pemeriksaan format, **4 tes API client** dan build frontend. Ini menambah bukti Linux/Docker pada source yang sama. Commit penutup hanya mencatat hasil; source executable tidak diubah.
- Setelah verifikasi, proses uji milik pekerjaan ini dihentikan; port 8081/8082/5173/5443/15432 tidak mendengarkan. Data demo PostgreSQL dipertahankan dan layanan MySQL lama/proyek lain tidak dihentikan. Diff dan tautan Markdown lokal lulus pemeriksaan.

Catatan ini membedakan hasil eksekusi pada checkout lokal dari hasil CI historis. Nilai rubrik dan keterlibatan anggota tidak dapat disimpulkan dari build. Seluruh data uji baru bersifat fiktif dan memakai database terpisah.

## Peralihan PostgreSQL — 3 Desember 2026

Pengguna menyetujui PostgreSQL untuk arah Render dan meminta perubahan SQL terlebih
dahulu sambil mempertahankan materi Java/PBO. Tahap ini menyiapkan database baru;
data MySQL lama tidak dihapus dan **belum diimpor** ke PostgreSQL. Belum ada
deployment, aktivasi trial, commit, push atau perubahan akun cloud.

### Perubahan dan bukti materi PBO

| Bagian | Hasil |
| --- | --- |
| Java dan framework | Java tetap 21; Spring Boot 4.1.2. Tidak mengganti frontend React atau autentikasi session/CSRF. |
| Class domain, DTO, service, controller, exception | Hash source sama dengan sebelum peralihan. Sembilan class domain, constructor/this/super, inheritance, abstract class, override, interface, collection, exception dan SOLID tetap dipakai. |
| Perubahan produksi Java | Hanya query pada `LaporanRepository.cari()` dan teks nama database pada DemoPBO. Signature method dan parameter request/response tetap. |
| Driver dan migrasi | PostgreSQL JDBC 42.7.14, Flyway database-postgresql 12.4.0, PostgreSQL Testcontainers 2.0.5 melalui dependency management yang sama. |
| SQL aktif | `backend/src/main/resources/db/postgresql/` V1/V2/V3; Flyway hanya membaca lokasi ini. Identity menggantikan AUTO_INCREMENT, TIMESTAMP(6) WITHOUT TIME ZONE menggantikan DATETIME, index dan ALTER mengikuti PostgreSQL. |
| Constraint proses | Partial unique index membatasi satu DISETUJUI/SELESAI per temuan dan satu klaim aktif per pengaju/temuan. CHECK, FK RESTRICT, unique penyerahan, lock dan version tetap digunakan. |
| SQL/data lama | Hash tiga SQL MySQL `db/migration/` sama. MySQL, volume/datadir dan `.env` lama tidak dihapus atau ditulis ulang. Skrip PostgreSQL memakai data dan konfigurasi demo terpisah. |
| Eksekusi lokal | `test-postgres.ps1` mengelola server uji loopback 15432; `demo-lokal.ps1` memakai `.local/postgres-demo-config.json`. Compose memakai volume baru PostgreSQL 18.7. Helper backend memeriksa JDK 21. |

Perbandingan 62 file produksi/SQL lama: 60 sama; yang berubah hanya repository
query dan teks DemoPBO. Tes pertama menemukan pencarian dengan kategori kosong
gagal pada query COUNT PostgreSQL (SQLState 42P18). JPQL memakai COALESCE agar tipe
filter opsional dapat diinferensikan. Tes pencarian lama diperkuat dengan status
HTTP dan paginasi tanpa jenis/kategori; aturan filter dan privasi tetap sama.

### Pengujian yang benar-benar dijalankan

Lingkungan: Azul Java 21.0.13.1+2, PostgreSQL **18.7** Windows portabel resmi EDB,
UTF-8, instance terpisah `127.0.0.1:15432`, Node 26.13.1 dan Chrome lokal.
Komponen server diambil dari ZIP resmi melalui rentang HTTP untuk menghindari
unduhan pgAdmin; ukuran dan CRC 1.539 file runtime diperiksa. Tidak memasang
service Windows atau mengganti alat sistem.

Setelah PostgreSQL uji aktif, perintah dari root:

```powershell
$env:JAVA_HOME = (Get-ChildItem .local/jdk21 -Directory | Select-Object -First 1).FullName
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
$env:FOUNDLY_TEST_DB_URL = 'jdbc:postgresql://127.0.0.1:15432/foundly_uas_test_' + [Guid]::NewGuid().ToString('N')
$env:FOUNDLY_TEST_DB_USERNAME = 'postgres'
$env:FOUNDLY_TEST_DB_PASSWORD = ''
./backend/mvnw.cmd -o -B '-Dmaven.repo.local=C:/Users/ASUS/.m2/repository' '-Duser.timezone=UTC' '-Ddebug=false' -f backend/pom.xml clean verify
```

**BUILD SUCCESS: 58 tes, 0 failure/error/skip; 48,017 detik**, executable JAR
terbentuk. Rinciannya DomainFoundlyTests 16, FoundlyApplicationTests 26,
WorkflowIntegrationTests 15, MigrasiUpgradeTests 1. Seluruh 57 skenario lama
dipertahankan; satu tes tambahan membuktikan constraint PostgreSQL menolak klaim
aktif ganda dari INSERT langsung dan mengizinkan pengajuan baru setelah batal.
Trigger simulasi kegagalan memakai PL/pgSQL; assertion rollback tetap utuh.
Log source akhir: `.local/postgresql-verify-final.log`.

Tes meliputi tiga subclass setelah dimuat database, validasi/privasi dan waktu WIB
pada JVM UTC, upgrade **PostgreSQL V1→V2→V3** dengan data lama dalam PostgreSQL,
konflik persetujuan dan penyerahan bersamaan, unique constraint, optimistic version,
serta rollback seluruh status saat insert penyerahan gagal. Tes upgrade ini tidak
mengklaim data dari server MySQL telah dipindahkan.

| Pemeriksaan tambahan | Hasil |
| --- | --- |
| DemoPBO dari JAR | Exit 0, tanpa server/database; tiga panduan override, interface encoder, collection, penolakan bukti kosong dan penyerahan ulang tetap berjalan. |
| `npm run check`, `npm test`, `npm run build` | Lulus; 4 tes API client, 0 gagal/skip. Build frontend menghasilkan aset yang sama karena UI/API client tidak diubah. |
| `npm run test:e2e` | **7 lulus, 0 gagal/skip, 29,1 detik**, backend Java dan PostgreSQL nyata. |
| Database demo baru | Hook menyiapkan data fiktif melalui API bila katalog belum memiliki 7 laporan, sehingga paginasi juga diuji pada database baru. Tidak memock respons sukses. |
| Bukti visual | Disimpan di `docs/uas/bukti/postgresql/` lewat FOUNDLY_E2E_EVIDENCE_DIR; screenshot November dipertahankan. |
| Restart backend dan PostgreSQL | Snapshot identik sebelum/sesudah: 10 laporan, 4 klaim, 8 bukti, 1 penyerahan, seluruh status dan Flyway V1–V3 sama. Health UP; login petugas 200, akun PETUGAS dan katalog 10 laporan terbaca kembali. |
| Slide | HTML diperbarui menyebut PostgreSQL dan hasil terbaru; ekspor PDF 10 halaman serta navigasi tombol/keyboard lulus. Identitas/kontribusi tetap perlu diisi. |

Tujuh skenario browser mencakup alur laporan→penitipan→bukti→pemeriksaan→keputusan→
penyerahan, privasi/duplikasi, penolakan/pembatalan, pencarian/paginasi, keadaan
gagal/expired, cookie/CSRF/CORS dua hostname, serta ukuran layar kecil. Detail
skenario sama dengan bagian frontend berikut. Ini verifikasi **lokal**, belum
pengujian Vercel/Render/TLS atau cookie lintas domain cloud.

Docker tidak tersedia pada lingkungan ini. Jalur PostgreSQL Testcontainers sudah
dikompilasi, tetapi belum dieksekusi; yang lulus memakai opt-in PostgreSQL nyata
terisolasi dengan method/assertion yang sama. Data MySQL lama dan proyek lain
tetap di luar perubahan. Source ZIP lama belum dibuat ulang. Panduan aktif ada di
[menjalankan](menjalankan.md); hasil November di bawah dipertahankan sebagai riwayat.

Penutupan pekerjaan: pemeriksaan sintaks PowerShell, `git diff --check` dan tautan
Markdown lokal lulus. PDF slide berisi 10 halaman. Backend PostgreSQL, Vite dan
PostgreSQL uji yang dijalankan pekerjaan ini dihentikan; port 8081/5173/15432 tidak
mendengarkan. Data PostgreSQL tetap tersimpan. MySQL lama port 13317 sudah aktif
saat pekerjaan dimulai dan tetap dibiarkan aktif. Backend demo MySQL lama yang
mengunci JAR dihentikan dengan pemeriksaan identitas; mulai ulang sekarang memakai
skrip/panduan PostgreSQL, bukan konfigurasi demo MySQL lama.

## Frontend dari Figma — 27 November 2026

Referensi: [Figma Foundly pengguna](https://www.figma.com/design/rbIK49XQSjpxrnYq10XION/Untitled?node-id=9-176), dengan [anti-slop](https://github.com/miqdadbadjuber/anti-slop/blob/main/antislop.md) sebagai filter desain selama implementasi. Sepuluh layar utama dibaca melalui design context dan screenshot. Sebanyak 147 node interaktif dan tiga flow starting points diperiksa melalui data reactions. **Present/prototype di browser cloud belum dijalankan**, karena tool browser cloud tidak tersedia. Hasil klik di bawah berasal dari aplikasi React yang berjalan di Chrome lokal.

Implementasi berada di `frontend/src/App.jsx`, `ui.jsx`, `pages/Home.jsx`, `Reports.jsx`, `Dashboard.jsx`, `Workflow.jsx`, dan `styles.css`. React + CSS biasa dipertahankan; tidak menambahkan library UI, mengganti Java, mengubah kontrak backend atau migrasi.

### Hasil eksekusi frontend

Lingkungan sama dengan tabel di bagian historis: Node 26.13.1, React 19.3.1, Vite 8.3.8, Playwright 1.65.1, Chrome terpasang; backend JAR Java 21 dan MySQL 8.4.13 pada database demo terisolasi. Akun/data baru bersifat fiktif. Kredensial petugas dibaca melalui environment dari konfigurasi lokal, tidak dimasukkan source atau screenshot.

| Pemeriksaan | Hasil aktual |
| --- | --- |
| `npm run check` | Lulus; semua file yang diperiksa mengikuti format Prettier |
| `npm test` | 4 lulus, 0 gagal/skip; credentials, CSRF, session expired, pesan backend/jaringan |
| `npm run build` | Lulus; 23 module, CSS 42,59 kB dan JS 288,00 kB sebelum gzip; waktu build 367 ms pada komputer sesi ini |
| `npm run test:e2e` | **7 lulus, 0 gagal/skip, 29,4 detik** pada source akhir; format test dirapikan kembali sesudahnya tanpa perubahan perilaku |
| Audit render tambahan | Sembilan route publik/privat, tidak ada uncaught JavaScript error; aset gambar/font lokal berhasil dimuat |
| Responsivitas | Publik diuji pada 320, 390, 768 dan 1440px; form, klaim, riwayat dan petugas diuji tambahan pada 320px; tidak ada overflow dokumen |
| Kontras | Pemeriksaan warna teks DOM dan placeholder pada sembilan route; teks bantuan radio semula 4,26:1 diperbaiki menjadi **5,06:1** pada latar pasir. Label khusus screen reader tidak dihitung sebagai teks visual. Ini pemeriksaan lokal, bukan sertifikasi aksesibilitas menyeluruh. |

Tujuh skenario browser pada `frontend/e2e/foundly.spec.js`:

1. Navigasi header, salin tautan melalui clipboard, buka/tutup seluruh FAQ, laporan 404, route tidak dikenal dan pintasan login petugas menuju antrean.
2. Validasi kosong, registrasi, password salah/benar, larangan akses pengguna biasa ke petugas, dan logout.
3. Statistik beranda dibandingkan hasil API, pencarian beranda menjadi filter katalog, filter jenis/reset/paginasi, query pada route yang sama, font/gambar lokal, menu mobile dan Escape yang mengembalikan fokus, serta beberapa ukuran layar.
4. Bukti sampai lima entri, batas tambah, hapus dan renumber; pengaju menarik klaim, petugas menolak dengan alasan, lalu membatalkan persetujuan lain sehingga barang kembali TERSEDIA. Setup sebagian data memakai API nyata; aksi yang diuji dilakukan lewat UI.
5. Alur penuh melalui form: laporan temuan dan kehilangan pendukung, penerimaan penitipan, dua bukti privat, klaim duplikat ditolak, pembatasan pembaca bukti, pencarian publik, pemeriksaan, alasan penolakan wajib, persetujuan, penyerahan, kedua laporan SELESAI dan riwayat pemilik.
6. Cookie HttpOnly/SameSite=Lax, CORS credentials, POST tanpa CSRF mendapat 403, serta login pada localhost dan 127.0.0.1. XHR lintas hostname tidak membawa sesi SameSite.
7. Loading dengan respons nyata ditunda, hasil kosong dari backend, jaringan sengaja diputus untuk error, sesi diakhiri lalu submit meminta login ulang.

Tidak ada mock respons sukses atau bypass otorisasi. Semua mutasi nyata mengarah ke database demo; database pengembangan, MariaDB XAMPP, V1/V2 dan layanan proyek lain tidak diubah. Suite 57 tes backend di bagian berikut tidak dijalankan ulang pada pekerjaan frontend ini; JAR hasil verifikasi tersebut dipakai untuk pengujian browser.

Pengujian menemukan race saat tab petugas berubah setelah antrean lama selesai dimuat: data klaim sempat dibaca sebagai data penitipan dan halaman menjadi kosong. `useLoad()` sekarang hanya mengembalikan data yang cocok dengan path dan versi request saat ini; request lama dibatalkan. Skenario browser menunggu klaim dimuat lalu mengganti tab, dan lulus setelah koreksi. `useCollection()` memakai aturan yang sama. Router juga menyertakan query supaya filter pada halaman yang sama tidak memakai state lama.

### Adaptasi desain dan alasan visual

| Keputusan | Alasan / batas yang diterapkan |
| --- | --- |
| Krem, zaitun dan pasir | Mengikuti palet Figma; warna merah terbatas pada kegagalan/pembatalan, hijau pada hasil proses. Tema terang tetap sesuai referensi, tanpa tombol tema yang belum dibutuhkan. |
| Playfair Display + DM Sans | Mengikuti tipografi desain: judul memberi karakter, teks sans membantu membaca form dan antrean. Enam file font dilayani lokal beserta lisensi OFL. |
| Navigasi horizontal dan menu mobile | Mempertahankan susunan Figma; pada layar kecil menu dibuka native button dengan aria-expanded, Escape dan fokus yang kembali ke pemicu. |
| Ruang 24/32/48px dan susunan yang berbeda | Memisahkan pencarian publik, form panjang, serta keputusan privat; katalog berupa grid, laporan saya berupa tabel, klaim memakai timeline dan petugas memakai antrean/panel. |
| Kartu dan radius | Kartu membatasi laporan atau satu proses privat; input 8px, panel 12px, tombol pill mengikuti Figma. Ringkasan bukan kartu fitur dekoratif. |
| Kolase beranda | Menggunakan empat gambar asli dari file Figma dengan keterangan ilustrasi. File asli sudah memuat sebagian tulisan/gambar antarmuka; bukan tangkapan aplikasi yang sudah memiliki fitur foto. Tidak digunakan sebagai foto laporan atau avatar orang. |
| Ikon, badge, panah dan bayangan | SVG asli dipakai untuk layanan dan pencarian, ikon lama untuk tindakan/lokasi/kategori. Badge menunjukkan jenis/status nyata; panah menandai perpindahan pencarian/detail. Bayangan terbatas pada hero/menu agar lapisan jelas. Tidak ada gradient, glow atau animasi masuk massal. |
| Motion ringan | Hanya perubahan warna hover dan indikator loading; prefers-reduced-motion mematikan animasi. Tidak ada autoplay, parallax atau animasi scroll. |
| Data yang tidak tersedia | Statistik contoh diganti total API; avatar menjadi inisial akun. Foto laporan diberi penanda kategori dan teks foto belum tersedia. Tidak menampilkan NIM/NIP, filter waktu, unggah palsu, unit/jam layanan resmi, testimoni atau klaim sertifikasi. |
| Alur backend | Bukti teks 1–5 menggantikan upload pada Figma. Hanya dua role; penemu adalah posisi pengguna. Frame detail 6:487 kosong diisi dari Main 6:488. Tombol petugas memakai proses pemeriksaan nyata, bukan reaction ke status klaim pengguna. |

### Delivery Gate anti-slop

Design Read: layanan barang hilang/temuan kampus untuk pengguna dan petugas; visual Figma krem/zaitun dan judul editorial; **ENERGY 1 / RHYTHM 2 / MOTION 1**. Referensi pengguna menjadi arah desain; tidak memasang installer atau preferensi global anti-slop.

| Blok pemeriksaan | Status dan bukti |
| --- | --- |
| Hard Gate: R-02/03/17/18/23–28/32–40 | **PASS** dalam lingkup UI lokal: tanpa em dash pada teks source UI, statistik API, ilustrasi berlabel, tautan route nyata, tujuh skenario klik, seluruh FAQ produk, validasi/loading/kosong/error/expired, keyboard/fokus, ukuran layar dan koreksi kontras yang dirinci di atas. Media memiliki dimensi, hero berprioritas tinggi, font/aset lokal, lang/title/landmark tersedia. Tidak ada testimoni, klaim keamanan rekaan atau kontrol upload pajangan. |
| Purpose-Gate: R-01/04/06–10/12–14/19/22 | **PASS**: alasan palet, ikon, label konteks, panah, kartu, ruang, ilustrasi, bayangan dan motion tercatat pada tabel keputusan; dekorasi berasal dari Figma dan tidak menambah gradient/glow/glass atau animasi massal. |
| Liveliness | **PASS**: dial 1/2/1 sesuai implementasi; hero berkolase dan judul italic menjadi fokus, katalog grid berganti form/tabel/timeline/antrean, ruang memisahkan jenis pekerjaan, aksen zaitun berulang pada tindakan utama. |
| Craftsmanship C-1..C-5 dan R-05/11/15/16/20/21/29–31 | **PASS**: struktur dari desain pengguna dan alur produk, tombol menyebut tindakan Foundly, radius bervariasi, dua font dan palet konsisten; build/test/browser serta keadaan gagal diverifikasi. Bagian tiga langkah menggambarkan cari/lapor → bukti → pemeriksaan/penyerahan, bukan langkah pemasaran rekaan. |

Bukti baru: [beranda desktop](bukti/figma/07-beranda-desktop.png), [beranda mobile](bukti/figma/08-beranda-mobile.png), [form klaim](bukti/figma/09-form-klaim.png), [petugas desktop](bukti/figma/04-petugas-sebelum-penyerahan.png), [petugas mobile](bukti/figma/10-petugas-mobile.png), [pencarian publik](bukti/figma/03-pencarian-publik.png) dan [riwayat penyerahan](bukti/figma/05-riwayat-penyerahan.png). Screenshot memakai data uji fiktif; bukan bukti video kelompok atau prototype Figma telah dijalankan. ZIP dan PDF slide lama tidak dibuat ulang; finalisasi artefak pengumpulan tetap langkah kelompok.

Pemeriksaan penutup: `git diff --check` lulus dan tidak ada target tautan Markdown lokal yang rusak. Backend demo dan MySQL uji dihentikan melalui skrip dengan pemeriksaan identitas proses; Vite dihentikan lewat sesi terminal pekerjaan ini. Port 8081/5173/13317 tidak mendengarkan. Data dipertahankan; mulai ulang sesuai [panduan](menjalankan.md). Tidak ada commit, push, merge atau publikasi.

## Penyempurnaan backend — 27 November 2026

Sebelum perbaikan, tes terarah menjalankan 17 skenario dengan **5 kegagalan, 0 error/skip**: empat tes membuktikan constructor menerima data domain di luar batas, dan satu tes membuktikan GET `/api/auth/me` mengembalikan nama lama setelah database diperbarui. Log lokal: `.local/backend-perbaikan-regresi-sebelum.log`. Kegagalan ini adalah bukti regresi sebelum perbaikan, bukan hasil source akhir.

Perbaikan menjaga batas panjang pada constructor Barang/Laporan/Pengguna, menolak email null/kosong/terlalu panjang, memeriksa waktu kejadian dengan zona Asia/Jakarta pada domain, dan membaca akun aktif terkini dari database untuk `/api/auth/me`. Tidak mengubah endpoint, bentuk DTO respons, Java 21, migrasi, frontend, atau database pengembangan.

Perintah source akhir dari root proyek setelah `scripts/test-mysql.ps1 -Action Start`:

```powershell
$env:JAVA_HOME = (Get-ChildItem .local/jdk21 -Directory | Select-Object -First 1).FullName
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
$env:FOUNDLY_TEST_DB_URL = 'jdbc:mysql://127.0.0.1:13317/foundly_uas_test_' + [Guid]::NewGuid().ToString('N')
./backend/mvnw.cmd -o -B '-Dmaven.repo.local=C:/Users/ASUS/.m2/repository' '-Duser.timezone=UTC' -f backend/pom.xml clean verify
```

**BUILD SUCCESS, 57 tes, 0 failure/error/skip**, waktu build 59,021 detik. Rincian: DomainFoundlyTests 16; FoundlyApplicationTests 26; WorkflowIntegrationTests 14; MigrasiUpgradeTests 1. Seluruh 49 skenario lama dipertahankan dan ditambah 8 skenario. XML Surefire mencatat `user.timezone=UTC`; uji HTTP mengirim waktu satu menit sebelum waktu sekarang di WIB, mendapat 201, dan membuktikan waktu tersimpan tetap sama. Uji HTTP lama tetap membuktikan input masa depan mendapat 400 tanpa menyisakan barang. Log lokal: `.local/backend-perbaikan-verifikasi.log`.

Verifikasi memakai JDK 21 dan MySQL 8.4.13 portabel yang sudah ada, database baru setiap run. JAR executable berhasil dibentuk. Hasil tes frontend/browser di bagian selanjutnya berasal dari **21 November**, tidak diulang pada perubahan backend ini. Docker tetap tidak tersedia; yang lulus adalah suite dengan opt-in database MySQL nyata terisolasi.

DemoPBO dari JAR source akhir dijalankan kembali tanpa server/database dan **exit 0**: tiga panduan subclass berbeda, bukti kosong ditolak, klaim/laporan mencapai SELESAI, serta penyerahan ulang ditolak. Log lokal: `.local/backend-perbaikan-demo.log`. MySQL uji kemudian dihentikan melalui skrip pemeriksaan identitas proses; data dipertahankan. Port 8081/5173/13317 tidak mendengarkan pada akhir pekerjaan. Pemeriksaan diff dan tautan Markdown lokal lulus. Paket ZIP 21 November tidak dibuat ulang pada pekerjaan ini.

## Catatan verifikasi 21 November 2026

Bagian lingkungan, backend 49 tes, GUI/browser, restart, dan paket source di bawah mempertahankan bukti historis. Paket ZIP lama belum memuat penyempurnaan backend 27 November.

## Lingkungan yang benar-benar dipakai

| Komponen | Aktual |
| --- | --- |
| Checkout awal | main, HEAD `ea912bf`, dengan perubahan lokal filter/controller/repository/service/test, README/AGENTS dan skrip Windows/JDK yang dipertahankan |
| Java | Azul Zulu OpenJDK **21.0.13.1+2-LTS**, executable pada `.local/jdk21/`; compile release 21 |
| Backend | Spring Boot 4.1.2, Maven Wrapper; cache lokal Maven yang dilengkapi melalui Central |
| Database tes/demo | **MySQL 8.4.13** ZIP resmi, instance tersendiri `127.0.0.1:13317`, data `.local/mysql-uas-data` |
| Database suite | Nama baru `foundly_uas_test_<UUID>` setiap run; upgrade memakai database tambahan terpisah |
| Database browser | `foundly_uas_demo_<UUID>`; tidak memakai foundly pengembangan atau MariaDB XAMPP |
| Frontend | Node 26.13.1, npm 11.20.0, React/ReactDOM 19.3.1, Vite 8.3.8 |
| Alat browser | Playwright 1.65.1 (dikunci lockfile), Chrome channel terpasang, headless |
| Docker | Tidak tersedia. Jalur default Testcontainers dicoba dan gagal prasyarat; tidak diklaim lulus. |

JDK 27 lokal milik pengguna tidak dihapus atau dijadikan target proyek. `.env` tidak dicetak, tidak diubah untuk mengganti database pengembangan, dan tidak masuk source ZIP. Database/volume/proses Docker proyek lain tidak diubah.

## Hasil backend

Perintah dari root PowerShell, setelah MySQL uji aktif:

```powershell
$env:JAVA_HOME = (Get-ChildItem .local/jdk21 -Directory | Select-Object -First 1).FullName
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
$env:FOUNDLY_TEST_DB_URL = 'jdbc:mysql://127.0.0.1:13317/foundly_uas_test_' + [Guid]::NewGuid().ToString('N')
./backend/mvnw.cmd -U -B '-Dmaven.repo.local=C:/Users/ASUS/.m2/repository' -f backend/pom.xml clean verify
```

**Hasil: BUILD SUCCESS**, 49 tests, 0 failures, 0 errors, 0 skipped. JAR `backend/target/foundly-0.0.1-SNAPSHOT.jar` dihasilkan. Log lengkap lokal: `.local/maven-complete.log` (bukan source pengumpulan).

| Class pengujian | Jumlah | Bukti yang diperiksa |
| --- | ---: | --- |
| FoundlyApplicationTests | 24 | Seluruh skenario lama dipertahankan termasuk filter lokal: auth/BCrypt/CSRF/session, pelapor, tiga subclass setelah JPA load, pencarian/paginasi/privasi, input invalid/404 |
| DomainFoundlyTests | 10 | Transisi penitipan/klaim/penyerahan, bukti kosong, collection tidak bisa diubah dari luar, pemeriksa/privasi, pembatalan, petugas mengklaim sendiri |
| WorkflowIntegrationTests | 14 | Alur nyata dengan kehilangan opsional dan penutupan klaim lain; bukti/otorisasi/role aktif; keputusan/alasan; pembatalan; race persetujuan dan penyerahan; unique index; optimistic version; rollback insert; CORS |
| MigrasiUpgradeTests | 1 | Migrasi V1, insert laporan lama, V2 legacy nonaktif, upgrade V3, validasi checksum, data tetap ada, status baru valid/jenis-status salah ditolak dan foreign key aktif |

Race persetujuan menjalankan dua HTTP request dari petugas berbeda yang telah mengambil klaim berbeda untuk satu temuan. Hasil **200 dan 409**, satu klaim disetujui. Update SQL langsung yang mencoba melewati service juga ditolak unique index. Race penyerahan menghasilkan **201 dan 409**, satu row penyerahan.

Rollback memakai trigger gagal insert hanya pada database uji. Setelah request gagal, klaim pemenang tetap DISETUJUI, temuan tetap MENUNGGU_PENYERAHAN, kehilangan tetap AKTIF, klaim lain tetap DIAJUKAN, dan tidak ada penyerahan. Trigger dilepas pada finally. Ini menguji transaksi nyata, bukan mock repository.

Harness `DatabaseIntegrationTest` secara default tetap menyalakan MySQL Testcontainers. Opt-in eksternal menjalankan **method/assertion yang sama**, menolak MariaDB/URL non-loopback/nama non-test, dan membuat database baru tanpa membersihkan data yang ada. Tidak ada anotasi disabled/skipped untuk membuat hasil terlihat hijau. Bootstrap default harness yang baru belum dapat diuji di Docker pada komputer ini; butuh mesin dengan Docker untuk mengulangi jalur tersebut.

## Hasil frontend dan browser

Perintah dari `frontend/`:

```powershell
npm run check
npm test
npm run build
# backend, MySQL, Vite aktif; dua environment akun petugas diisi dari bootstrap lokal:
npm run test:e2e
```

- `npm run check`: **lulus**, source diformat Prettier.
- `npm test`: **4 lulus**, 0 gagal/skip; CSRF + credentials, pembaruan token setelah logout, 403 sesi kedaluwarsa, error backend/jaringan, dan mutasi tidak diulang otomatis.
- `npm run build`: **lulus**, output `frontend/dist` terbentuk.
- `npm run test:e2e`: **4 lulus**, 0 gagal/skip, putaran 13,9 detik sebelum restart dan **15,8 detik setelah restart**. Jalur berhasil memakai Java/MySQL nyata. Pemeriksaan format, 4 tes unit, dan build juga diulang setelah perubahan label final dan seluruhnya lulus.

| Skenario browser | Hasil |
| --- | --- |
| Akun | Validasi kosong, registrasi, password salah/benar, logout dan pembatasan area petugas |
| Alur GUI penuh | Laporan temuan/kehilangan, penitipan, dua bukti, klaim duplikat ditolak, pemeriksaan dengan perbandingan privat, alasan penolakan wajib, persetujuan, penyerahan, laporan terkait selesai dan riwayat pemilik |
| Browser security | Cookie HttpOnly/SameSite=Lax; credentials/CORS berhasil; POST tanpa CSRF 403; login localhost/localhost dan 127.0.0.1/127.0.0.1 berhasil; XHR lintas kedua hostname tidak membawa sesi SameSite dan mendapat 401 |
| Keadaan UI | Loading dengan request nyata ditunda, pencarian kosong dari backend, transport sengaja diputus untuk error, session dihapus lalu submit meminta login kembali |

Gangguan jaringan pada skenario terakhir memang diinjeksikan oleh Playwright; ini bukan klaim MySQL gagal pada demo sukses. Tidak ada mock respons sukses atau penggantian autentikasi. Screenshot responsif diperiksa secara visual; mobile 390px tidak menimbulkan overflow dokumen, menu dapat digulir mendatar.

## Persistensi setelah restart nyata

Sesudah alur browser sukses, snapshot SQL dibaca dari database demo:

```text
laporan       2
klaim         1
bukti         2
penyerahan    1
klaim 1       SELESAI
laporan 1     SELESAI
laporan 2     SELESAI
Flyway        V1/V2/V3 seluruhnya success=1
```

Backend demo dihentikan melalui skrip yang memeriksa identitas proses; MySQL uji dihentikan dengan mysqladmin. Keduanya dinyalakan kembali memakai datadir/database yang sama. Perbandingan `.local/persistensi-sebelum.txt` dan `.local/persistensi-sesudah.txt` **identik**. GET health mengembalikan UP; detail laporan ID 1 kembali SELESAI dan tidak memuat ciriPrivat. Tidak menghapus database/volume. Run browser berikutnya menambah data fiktif baru, sehingga angka snapshot di atas adalah bukti saat restart tersebut, bukan batas jumlah data selamanya.

Session server memang tidak persisten lintas restart; login ulang diperlukan. Data bisnis tetap tersimpan. Kebutuhan session persisten belum menjadi target MVP.

## Demo terminal dan bukti visual

```powershell
& "$env:JAVA_HOME/bin/java.exe" '-Dloader.main=id.ac.upnvj.foundly.demo.DemoPBO' -cp backend/target/foundly-0.0.1-SNAPSHOT.jar org.springframework.boot.loader.launch.PropertiesLauncher
```

**Exit 0**. Interface PasswordEncoder menghasilkan matches=true, tiga panduan subclass berbeda dicetak, bukti kosong ditolak custom exception, alur domain mencapai SELESAI, dan penyerahan ulang ditolak. Tidak menjalankan server atau database.

Screenshot menggunakan data fiktif: [login salah](bukti/01-login-validasi.png), [detail menunggu penitipan](bukti/02-detail-menunggu-penitipan.png), [pencarian publik](bukti/03-pencarian-publik.png), [petugas sebelum penyerahan](bukti/04-petugas-sebelum-penyerahan.png), [riwayat](bukti/05-riwayat-penyerahan.png), [mobile](bukti/06-pencarian-mobile.png). Screenshot bukan bukti wireframe Sofia atau rekaman presentasi kelompok.

## Bahan slide

`npm run slides:pdf` berhasil menjalankan navigasi tombol dan keyboard pada sepuluh slide HTML, lalu menghasilkan [PDF slide](slides-foundly.pdf). Jumlah halaman PDF diperiksa: **10**. Bahan presentasi tetap perlu identitas kelompok dan rekaman manusia. Tidak ada publikasi atau upload otomatis.

## Kegagalan yang ditemukan dan ditangani

1. Cache Maven salah lokasi/tidak lengkap: path cache diperjelas dan dependensi resmi diunduh. Awal `clean verify` offline gagal, bukan lulus.
2. Docker tidak ditemukan: default Testcontainers gagal prasyarat. Alternatif memakai MySQL 8.4 portabel terpisah, tanpa melemahkan skenario/assertion.
3. Pengujian alur lengkap menemukan perbandingan akun JPA proxy melalui field private salah menolak pendukung milik pengaju. `samaDengan()` memakai getter ID; alur lengkap kemudian lulus.
4. Sesudah 49 tes lulus, packaging offline masih kekurangan dependensi plugin JAR. Build online mengisi cache; `clean verify` lengkap akhirnya BUILD SUCCESS.
5. Uji browser pertama menemukan label input berisi nama sekaligus teks bantuan. Field diperbaiki dengan htmlFor dan aria-describedby; suite kemudian lulus.
6. Argumen hostname native MySQL pada PowerShell diperjelas sebagai string `--host=127.0.0.1`. Start/stop/restart skrip kemudian berhasil.

## Batas hasil dan pekerjaan manusia

Pemeriksaan akhir `git diff --check` lulus dan tautan Markdown lokal tidak rusak. POM Java 21 dan dua migrasi V1/V2 tidak berubah dari HEAD. Setelah verifikasi, backend demo, MySQL uji, dan Vite dihentikan; port 8081/5173/13317 tidak lagi mendengarkan dan semua data dipertahankan. Mulai ulang sesuai [panduan](menjalankan.md) saat akan mencoba demo.

`scripts/paket-uas.ps1` berhasil membuat ZIP lokal berisi **122 berkas**, termasuk Maven Wrapper, source/test Java dan React, lockfile, laporan/diagram, slide HTML/PDF dan screenshot. Isi ZIP diperiksa: tidak ada .env asli, .local, JDK, target, node_modules atau dist. Template .env.example tetap disertakan. ZIP tersimpan pada `.local/`, tidak diunggah/di-commit. Kelompok tetap harus menambahkan video dan menyelesaikan dokumen identitas sebelum pengumpulan.

Pengujian di atas bukan bukti seluruh UAS sudah dikumpulkan. Kelompok harus mengisi nama/NIM/kontribusi, memahami diagram/source/SOLID, memfinalisasi slide/laporan, merekam seluruh anggota dan mengunggah ke LeADS. Docker lintas platform dan deployment belum terverifikasi pada sesi ini. Upload file, saran komunitas, filter lanjutan serta update umum laporan tetap roadmap.
