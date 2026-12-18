# proyekOOPSMT3 — Foundly

Catatan keputusan proyek, diperbarui 18 Desember 2026. Dokumen ini menjadi konteks aktif untuk melanjutkan pekerjaan di Codex. Hasil implementasi dan verifikasi dicatat pada riwayat perubahan; rencana bukan bukti fitur sudah selesai.

## Konteks dan tujuan

Proyek akhir UAS Pemrograman Berorientasi Objek menggunakan Java. Aplikasi harus berfungsi dan menunjukkan penerapan materi PBO secara eksplisit, mudah dibaca, serta mudah dijelaskan seperti tugas praktikum. Pengguna belum pernah menggunakan Spring Boot, sehingga implementasi dan penjelasan perlu bertahap.

Instruksi konteks awal pengguna: pekerjaan berada dalam proyek yang lebih luas bernama proyekOOPSMT3.

## Keputusan yang telah disepakati

- Nama aplikasi: Foundly.
- Produk: aplikasi web barang hilang dan barang temuan dengan verifikasi kepemilikan.
- Lingkup awal: lingkungan UPN “Veteran” Jakarta.
- Frontend: React dan CSS.
- `TARGET_GUI = WEB_FINAL`. Pengguna mengonfirmasi dosen mengizinkan web untuk UAS FIK UPNVJ semester ganjil 2026/2027. Penyesuaian dari naskah desktop ke web final; tidak ada bukti izin tertulis yang diberikan dan tidak dibuat-buat.
- Backend: Java dengan Spring Boot, menyediakan REST API.
- Java 21 dikonfirmasi dan disetujui langsung oleh pengguna pada 6 November 2026.
- Database aktif: PostgreSQL 18, disetujui pengguna pada 3 Desember 2026 untuk arah hosting Render. MySQL merupakan implementasi sebelumnya; data dan SQL historisnya dipertahankan. Perpindahan data MySQL lama merupakan pekerjaan terpisah dari penyiapan skema PostgreSQL baru.
- Pengguna menyetujui MySQL lokal lewat Docker dan mengizinkan menjalankan Docker serta membangun backend/database bertahap. Gunakan container/volume khusus Foundly; proyek Docker lain tidak diubah.
- Akses database: Spring Data JPA (sudah digunakan sejak V1).
- API dapat diuji dengan Postman sebelum dihubungkan ke frontend.
- Autentikasi menggunakan Spring Security session cookie, BCrypt, CSRF protection, dan CORS ber-credential untuk React. Implementasi V2 beserta panduan uji ada di `docs/tahap-2-autentikasi.md`.
- Permintaan lama hanya menyimpan konteks telah diperluas oleh instruksi implementasi UAS pada 21 November 2026. Pada 3 Desember pengguna mengizinkan integrasi hosting dan secara eksplisit meminta seluruh source dimasukkan ke `Fathir-Ahmad-Fabiansyah/projekpbo` di GitHub. Commit/push ke repository tersebut kini diizinkan; source/perubahan lokal tetap dipertahankan. Pengguna kemudian menjalankan backend dan PostgreSQL di Railway setelah Render meminta verifikasi kartu. Setting akun hosting dikerjakan pengguna melalui dashboard; akses langsung Railway/Vercel dari Codex belum terhubung.

## Lokasi dan radius

- Versi awal menggunakan lokasi bertingkat: kampus, area/gedung, lalu detail lokasi.
- GPS, peta, dan pencarian berbasis radius belum termasuk fitur inti; dapat dipertimbangkan setelah fitur utama selesai.
- Lingkup kampus membatasi lokasi barang yang dilaporkan, bukan lokasi fisik pengguna saat mengakses aplikasi. Pengguna tetap dapat mengakses dari rumah.
- Jika radius ditambahkan, gunakan titik perkiraan kehilangan/penemuan sebagai pusat pencarian yang dapat dipilih pengguna, bukan selalu posisi perangkat saat ini.
- Lokasi membantu pencarian, tetapi tidak membuktikan kepemilikan. Pencarian yang lebih luas tetap perlu dimungkinkan karena barang dapat berpindah.

## Alur produk awal

1. Pengguna membuat laporan kehilangan atau penemuan.
2. Pengguna mencari laporan berdasarkan kategori, lokasi, waktu, dan ciri barang.
3. Aplikasi dapat menyarankan kecocokan berbasis aturan sederhana; AI tidak diperlukan untuk versi awal.
4. Calon pemilik mengajukan klaim dan bukti pendukung.
5. Petugas memeriksa bukti dan memutuskan klaim.
6. Penyerahan barang dicatat, lalu status dan riwayat diperbarui.

Peran target: `PENGGUNA` dan `PETUGAS`; petugas menangani fungsi administrasi versi awal. ERD target, relasi, privasi, dan aturan status difinalisasi di `docs/erd.md`. Mekanisme autentikasi sudah diputuskan dan diterapkan. Penyimpanan file fisik, daftar lokasi terkontrol, serta unit penitipan belum diputuskan.

Pisahkan informasi publik dari ciri/bukti privat untuk verifikasi. Jangan menampilkan bukti sensitif pada API daftar laporan publik. Saran kecocokan atau kecocokan satu ciri tidak boleh otomatis menetapkan kepemilikan. Sejak perubahan 18 Desember 2026, foto temuan (termasuk foto lama) menjadi privat. Foto tetap disimpan di PostgreSQL; V12 menambah satu foto bukti wajib pada klaim baru. Foto publik laporan kehilangan tetap berlaku. Lampiran bukti selain satu foto klaim belum dibuat.

## Kebutuhan PBO

Empat pilar wajib tampak jelas dan benar-benar digunakan dalam alur aplikasi:

| Materi | Contoh rancangan awal |
| --- | --- |
| Class dan object | Pengguna, LaporanKehilangan, BarangTemuan, Klaim |
| Encapsulation | Atribut private; perubahan status dan data penting melalui method yang memvalidasi aturan |
| Inheritance | BarangElektronik dan KartuIdentitas mewarisi BarangTemuan |
| Abstraction | Abstract class BarangTemuan dengan kontrak perilaku yang relevan |
| Polymorphism dan overriding | getPanduanBuktiKlaim() menghasilkan panduan berbeda sesuai subclass |
| Interface dan implements | StrategiPencocokan diterapkan oleh strategi pencocokan elektronik dan kartu |
| Overloading | Pencarian berdasarkan kata kunci, atau kata kunci sekaligus lokasi |
| Constructor, this, super | Inisialisasi object dan pemanggilan constructor induk |
| Collection dan generics | List<BarangTemuan> dan koleksi laporan/klaim |
| Exception handling | try-catch, throw, throws; finally digunakan pada kebutuhan yang relevan |
| Custom exception | BuktiKlaimTidakLengkapException dan BarangSudahDiserahkanException |

Nama class di atas merupakan contoh desain, bukan skema final yang wajib dipaksakan. Gunakan pewarisan ketika ada hubungan dan perilaku yang masuk akal; jangan membuat subclass yang hanya berbeda nama untuk memenuhi checklist.

`demo/DemoPBO.java` kini tersedia dan dapat dijalankan dari executable JAR tanpa server/database. Ia memakai domain produksi dan menunjukkan constructor, inheritance, polymorphism, interface PasswordEncoder, collection, encapsulation dan exception. Perintah ada di `docs/uas/menjalankan.md`.

Setiap konsep perlu dapat dipetakan ke file, method, dan skenario demonstrasi. Hindari class contoh yang tidak pernah dipakai pada aplikasi. Pemakaian framework saja tidak cukup sebagai bukti penguasaan seluruh materi PBO.

## Materi yang sudah diketahui

- Empat pilar OOP disebutkan langsung oleh pengguna.
- Pengguna menyebut materi sebelumnya sebagai implement/implements; interface perlu tercakup.
- MODUL PRAKTIKUM 11.pdf telah dibaca: Exception Handling dan Custom Exception, termasuk try-catch-finally, beberapa catch, checked/unchecked exception, throw dan throws.
- Rubrik UAS lengkap diberikan pengguna pada 21 November 2026 dan dipetakan pada `docs/uas/matriks-kepatuhan.md`. Modul praktikum lain/silabus lengkap belum tersedia; cakupan materi di luar butir rubrik tidak dijamin.
- Contoh materi tambahan dalam tabel merupakan rancangan cakupan, bukan klaim bahwa semua topik tersebut sudah diajarkan.

## Arah implementasi saat pengguna meminta lanjut

- Pisahkan controller, service, model/domain, repository, DTO, dan exception sesuai kebutuhan.
- Controller menangani request/response; service menjalankan proses aplikasi; domain menyimpan perilaku dan aturan; repository mengakses data.
- Mulai dari API GET sederhana, koneksi MySQL dan CRUD, lalu alur klaim, pengujian API, dan integrasi React.
- Pastikan frontend benar-benar memanggil backend Java dan data tersimpan di PostgreSQL (database aktif sejak 3 Desember 2026).
- Fondasi menggunakan JDK 21, Spring Boot 4.1.2, dan Maven Wrapper. Dependensi awal: Spring Web MVC, Validation, dan starter pengujian terkait.
- Hindari penambahan AI, integrasi peta, aplikasi mobile, atau fitur besar lain tanpa kebutuhan yang disepakati.
- Jelaskan kode dengan bahasa Indonesia yang sederhana dan konkret agar pengguna mampu mendemokan dan mempertanggungjawabkannya saat UAS.

## Langkah berikutnya yang belum dikerjakan

SQL/data MySQL lama dipertahankan. Database aktif sejak 3 Desember adalah PostgreSQL 18 dengan migrasi V1/V2/V3 terpisah; data MySQL belum diimpor. Alur inti UAS tetap mencakup penitipan, klaim berbukti teks, pemeriksaan/keputusan, pembatalan, penyerahan atomik dan riwayat. Java 21, domain PBO, kontrak API serta React + CSS dipertahankan. Pengujian PostgreSQL lulus 58 backend, 4 API client dan 7 browser. Panduan aktif ada di `docs/uas/` dan README; dokumen tahap 1/2 adalah sejarah tahapan.

Berikutnya yang belum selesai: nama/NIM dan kontribusi aktual anggota, finalisasi laporan/slide kelompok, rekaman presentasi seluruh anggota dan pengumpulan LeADS. Lampiran bukti selain satu foto klaim, saran komunitas/strategi pencocokan, filter waktu, update umum laporan, daftar lokasi resmi, dan unit penitipan resmi tetap belum diimplementasikan. Foto temuan ditambahkan pada V7 (15 Desember), kemudian diprivatkan pada perubahan 18 Desember. Backend/database Railway dan web Vercel aktif; domain kanonis https://www.foundlyupnvj.site/ diperiksa read-only, sedangkan alur dengan akun produksi pengguna belum diuji agen. Nomor migrasi lanjutan mengikuti nomor terakhir yang tersedia saat pekerjaan dimulai, bukan memaksakan urutan V4–V6 rencana lama.

## Cara kerja yang diminta pengguna

- Setiap membuat atau mengubah sesuatu dalam proyek, perbarui `AGENTS.md` ini pada pekerjaan yang sama.
- Catat apa yang berubah, alasan keputusan, hasil verifikasi, keterbatasan, dan langkah berikutnya. Jangan menulis rencana seolah sudah selesai.
- Gunakan `AGENTS.md` di root proyek ini sebagai catatan aktif. Dokumen awal di Downloads merupakan sumber konteks historis, bukan lokasi kerja proyek.
- Implementasi dilakukan bertahap dan dijelaskan dalam bahasa Indonesia agar pengguna memahami kode.

## Rancangan hasil pembahasan 6 November 2026

Pengguna menilai rancangan sudah cukup bagus dan meminta mulai fondasi Spring Boot. Rancangan ini menjadi arah kerja; detail berikut masih dapat disempurnakan sebelum fitur bisnis dibuat.

- Fitur utama: registrasi/login, laporan kehilangan, laporan penemuan, pencarian/filter, pengajuan klaim, pemeriksaan klaim, pencatatan penyerahan, dashboard dan riwayat.
- Dua peran akun: pengguna dan petugas/admin. Penemu, pelapor, dan calon pemilik merupakan posisi dalam proses, bukan peran akun terpisah.
- Usulan operasional: barang dititipkan kepada petugas sebelum klaim dapat disetujui. Unit/tempat penitipan belum ditetapkan.
- Alur klaim: laporan temuan → penitipan → pengajuan bukti → pemeriksaan petugas → persetujuan/penolakan → penyerahan dan penutupan laporan.
- Calon pemilik tidak harus mempunyai laporan kehilangan untuk mengklaim barang temuan.
- Satu barang hanya boleh mempunyai satu klaim yang disetujui; persetujuan belum berarti barang sudah diserahkan.
- Usulan status temuan: menunggu penitipan, tersedia, menunggu penyerahan, selesai. Status klaim: diajukan, dalam pemeriksaan, disetujui, ditolak. Status kehilangan: aktif, selesai, dibatalkan.
- Rancangan class inti: `Pengguna`, abstract `Barang`, `BarangElektronik`, `KartuIdentitas`, `BarangUmum`, `Laporan`, `Klaim`, `Penyerahan`, dan `KlaimService`.
- `Barang` menyediakan kontrak `getPanduanBuktiKlaim()` yang di-override subclass. Nama ini memperbarui contoh awal `BarangTemuan`; belum ada implementasi domain.
- `Laporan` memiliki jenis kehilangan/penemuan dan merujuk deskripsi barang milik laporan tersebut. Deskripsi dari dua laporan tidak otomatis dianggap benda fisik yang sama.
- Status dienkapsulasi melalui method yang memvalidasi aturan; service mengatur proses lintas objek. Strategi pencocokan berbasis interface ditambahkan saat fitur kecocokan dikerjakan.
- ERD target sudah dibuat di `docs/erd.md`. Diagram class konseptual masih berada di percakapan dan belum memiliki file final tersendiri.

## Riwayat perubahan

### 18 Desember 2026 — Push demo Java biasa dan laporan UAS

- Pengguna meminta langsung push ke `Fathir-Ahmad-Fabiansyah/projekpbo`. Memastikan remote `origin` sesuai dan fetch `main` menunjukkan HEAD lokal/remote sama di `3f867ca` (ahead/behind 0/0).
- Mengirim `docs/uas/java-biasa/FoundlyJava21.java`, salinan laporan Markdown/JSON, dua diagram PNG/SVG, prompt lanjutan dan catatan aktif ini. Eksekusi ulang demo dengan JDK 21.0.13.1 exit 0; seluruh pemeriksaan main lolos dan `git diff --check` lulus.
- Commit `6eb49d1` berhasil dipush ke `origin/main`. Identitas commit menggunakan identitas pemilik dari commit repository yang sudah ada melalui opsi per perintah; tidak mengubah konfigurasi Git global atau author riwayat lama. Prompt lanjutan diperbarui agar tidak lagi menyebut demo belum dipush. Catatan penutup dikirim sebagai commit dokumentasi berikutnya; tidak mengubah aplikasi/deployment atau isi Google Docs pada pekerjaan push ini.

### 18 Desember 2026 — Jawaban UAS nomor 1–4 langsung di Google Docs

- Pengguna meminta seluruh jawaban nomor 1–4 dari PDF soal dosen berdasarkan implementasi di IDE, dengan lokasi file/cuplikannya, diagram class, dan adaptasi Java biasa; tanpa cover, pembuatan slide, atau video. PDF asli di Downloads dibaca langsung. Dokumen tujuan yang semula kosong ditulis di tempat melalui skill Google Docs: https://docs.google.com/document/d/17uCIskeqdz6TFlkSUhLCGCxC2pYAm8I1TCaSYuvDYOA/edit, tab `t.0`.
- Isi mencakup 10 class domain beserta state/perilaku/tanggung jawab, association/composition/kardinalitas, SRP/LSP/DIP, empat pilar OOP, interface produksi, exception/try-catch-finally, collection/generics, form React dan event menuju Java, struktur source, cara menjalankan dan batas bukti verifikasi. Lokasi source dan tautan permanen memakai commit `3f867ca`. Persetujuan GUI web dibedakan dari permintaan desktop di naskah soal; tidak membuat bukti izin tertulis. Tidak mengklaim implementasi OCP sempurna atau seluruh alur produksi bebas error.
- Pengguna memberikan tiga nama/NIM dan meminta kontribusi tidak ditulis apa pun. Identitas dimasukkan sesuai pesan pengguna, tanpa kolom/placeholder kontribusi atau pembagian tugas rekaan. Narasi/tabel biasa Times New Roman 12 pt, justified dan spasi 1,5; heading 12 pt bold. Ada 22 tabel kode native berwarna sintaks dengan latar gelap/Consolas 9 pt, enam tabel data dengan header berulang/baris tidak terpecah, serta dua gambar class diagram. Hasil akhir diekspor menjadi 16 halaman A4; seluruh halaman ditinjau lewat pratinjau, kemudian heading final diperiksa ulang. Pembacaan native membuktikan isi 28 tabel sesuai rencana, dua inline image terpasang dan font tabel/kode benar.
- Menambahkan `docs/uas/java-biasa/FoundlyJava21.java`: adaptasi belajar tanpa Spring/JPA/database/GUI, terpisah dari source aplikasi. Interface penyimpanan memori hanya untuk demo, tidak diklaim dipakai produksi. Eksekusi OpenJDK 21.0.13.1 exit 0 membuktikan perbedaan panduan melalui polymorphism, penolakan bukti kosong, perlindungan collection, aktor salah, status persetujuan/penyerahan, serta penolakan penyerahan kedua. Java/API/database/env dan deployment aplikasi tidak diubah.
- Salinan isi Markdown/JSON dan sumber/gambar diagram disimpan di `docs/uas/laporan-google-docs/`. Prompt serah lanjut mandiri ada di `docs/uas/LANJUTKAN-LAPORAN-FOUNDLY.md`; sisa kuota mingguan tidak tersedia melalui alat sesi ini. Skrip sementara/PDF review ada di `.local/laporan-uas/` yang ignored. Tidak mengulang suite backend/database untuk pekerjaan dokumentasi/demo terpisah ini; angka tes lama dalam laporan jelas diberi status historis. `git diff --check` lulus. Perubahan lokal belum di-commit/push dan tidak ada pengumpulan LeADS. Berikutnya review pengguna terhadap isi laporan; kontribusi tetap tidak diisi tanpa instruksi baru.

### 18 Desember 2026 — Pull kode terbaru ke workspace lokal

- Atas permintaan pengguna, branch `main` ditarik dari `origin/main` dengan `git pull --ff-only origin main`, dari `f90b281` ke `3f867ca` (`feat: allow photo uploads up to 10 MB across all forms`). Workspace bersih sebelum pull; pembaruan selesai fast-forward tanpa konflik.
- Verifikasi Git menunjukkan HEAD sama dengan `origin/main` (ahead/behind 0/0). Tidak menjalankan aplikasi, migrasi database, build atau tes pada pekerjaan sinkronisasi ini. Catatan ini menjadi satu perubahan dokumentasi lokal setelah pull; tidak melakukan commit/push. Pengujian runtime dapat dilakukan saat pengguna meminta menjalankan aplikasi.
- Pemeriksaan lanjutan atas pertanyaan pengguna: build Vite lokal lulus. `https://foundlyupnvj.site/` mengarah ke domain www dan memberi HTTP 200; isi JS `index-G_qnxXoB.js` serta CSS `index-OM9P8A5O.css` live identik byte demi byte dengan hasil build commit lokal `3f867ca`. GitHub melaporkan deployment Vercel foundlyupnvj dan Railway foundly-api untuk commit tersebut sukses; health API live HTTP 200/UP. Pemeriksaan hanya baca tanpa login/mutasi data cloud; tidak menjalankan ulang tes alur bisnis atau migrasi lokal.

### 18 Desember 2026 — Batas unggah semua foto menjadi 10 MB

- Pengguna meminta batas 5 atau 10 MB untuk seluruh input foto; dipilih 10 MB per foto (10 × 1024 × 1024 byte). Form laporan kehilangan/temuan, penggantian foto, tanggapan kehilangan, dan foto bukti klaim memakai batas frontend/backend yang sama. Multipart menyediakan ruang 11 MB untuk foto beserta isian formulir.
- Batas ini adalah ukuran file unggahan. Kompresi JPEG saat disimpan tetap maksimal 1280 piksel/sisi dan 1 MiB, serta batas decode 6000 piksel/sisi dan 12 MP tetap berlaku. Tidak memerlukan migrasi database atau perubahan privasi foto.
- Verifikasi lokal lulus 23 tes Java/PostgreSQL, 8 tes klien API, format/build Vite dan 2 skenario Chrome. Tes HTTP mengirim PNG sintetis tepat 10 MB pada seluruh jalur unggah serta memastikan 10 MB + 1 byte ditolak dengan 413. Browser menerima pilihan tepat 10 MB dan menolak file berlebih. Tes privasi katalog dibatasi ke jenis PENEMUAN agar foto kehilangan publik dari skenario lain tidak dianggap kebocoran foto temuan.
- Perubahan diselaraskan melalui rebase ke commit remote `4e50a12` tentang privasi identitas pemeriksa dan dokumentasi terbaru. Konflik hanya pada catatan AGENTS.md; kedua catatan dipertahankan. Verifikasi hasil gabungan kembali lulus 23 tes Java/PostgreSQL, termasuk regresi identitas pemeriksa dari remote. Frontend tidak berubah akibat penggabungan. Berikutnya merilis dan memeriksa deployment batas baru; hasil deployment belum dinyatakan selesai.

### 18 Desember 2026 — Sinkronisasi alur foto privat dan materi UAS

- `git pull origin main` dari branch `feat/dua-alur-barang` mengambil commit remote, lalu berhenti karena riwayat bercabang. Perubahan dua workspace disimpan dalam stash bernama. Acuannya ada di `.local/temuan-sinkronisasi-backup.json`. Workspace utama dipindah ke `main` dan disinkronkan dengan fast-forward ke `4286696`. Hanya migrasi V12 dari main yang dipakai.
- Commit `4286696` membawa foto temuan privat, klaim berfoto, akses foto dan kontak setelah diterima, pop-up klaim, dan pembersihan foto bukti. Deployment Vercel dan Railway sukses. Bundel publik sama dengan build lokal. API katalog temuan memberi HTTP 200 dan sedang kosong saat dicek. API notifikasi anonim meminta login.
- Memulihkan dan menyelaraskan pedoman, laporan rubrik, dan bahan PPT dengan source main. Respons klaim dan riwayat penyerahan sekarang membatasi identitas pemeriksa/pencatat agar email dan foto profilnya tidak ikut terbawa melalui data keputusan atau serah terima. Verifikasi ulang main lulus 126 tes Java/PostgreSQL, termasuk regresi kerahasiaan email penemu setelah penolakan. Delapan tes klien API, pemeriksaan format, dan build Vite lulus.

### 18 Desember 2026 — Alur temuan dengan foto privat dan bukti foto klaim

- Pengguna mengganti permintaan pedoman Markdown menjadi implementasi langsung: foto temuan privat, klaim dengan deskripsi dan foto wajib, keputusan oleh penemu, akses foto/kontak penemu hanya untuk pengaju diterima, pop-up penerimaan, dan riwayat penolakan dengan retensi 7 hari. Satu persetujuan per temuan dan penyerahan fisik sebelum penutupan tetap berlaku.
- Backend dan React menerapkan foto temuan privat termasuk pada data lama: daftar/detail publik tidak memuat URL foto temuan dan endpoint gambar publik menolak foto temuan. Pelapor memakai endpoint foto privat. Foto laporan kehilangan tetap publik. Klaim baru dikirim melalui multipart dengan satu foto JPEG/PNG wajib dan 1–5 deskripsi bukti; JSON tanpa foto ditolak. Kompresi, batas ukuran/dimensi, serta pembuangan metadata mengikuti pengolah foto yang sudah ada.
- Penemu membaca deskripsi dan foto bukti dari Klaim masuk pada Kelola laporan, lalu menerima atau menolak. Pengaju yang diterima bisa membuka kontak WhatsApp/Instagram dan foto temuan hanya selama menunggu penyerahan. Akses ditolak sebelum persetujuan, setelah penolakan, pembatalan, dan sesudah penyerahan. Pengguna lain tidak bisa membuka URL foto bukti, kontak, atau foto temuan privat. Petugas tetap memiliki akses pemeriksaan bukti sesuai alur administrasi yang sudah ada.
- Form temuan baru mewajibkan WhatsApp penemu, Instagram opsional; foto temuan tetap opsional seperti sebelumnya. Penemu dapat melengkapi/mengubah kontak pada Kelola laporan, termasuk laporan lama yang kontaknya kosong. Tidak mengisi kontak/foto historis dengan data rekaan. Pengaju tetap dapat mengirim klaim tanpa laporan kehilangan pendukung.
- V12 menyimpan referensi foto bukti dan tanda notifikasi pada klaim, tanpa mewajibkan foto untuk klaim historis. Pop-up penerimaan diambil setelah sesi/navigasi, saat kembali ke tab, dan setiap 20 detik ketika tab terlihat. Tutup maupun Lihat klaim menandai pemberitahuan milik pengaju sebagai dibaca. Persetujuan yang baru dibaca sesudah serah terima mengarah ke Riwayat klaim. Pembaruan notifikasi tidak mengosongkan formulir klaim yang sedang diisi.
- Klaim ditolak masuk Riwayat klaim seperti sebelumnya. Pembersihan setelah 7 hari kini turut menghapus foto bukti yang tidak lagi dirujuk; foto temuan dan klaim aktif dipertahankan. Pembersihan batch tetap berjalan setiap 10 menit. Persetujuan belum menutup laporan; penyerahan fisik tetap dicatat sebelum temuan disembunyikan dari publik.
- Java 21/PostgreSQL 18.7 lulus `clean verify`: 126 tes, tanpa gagal/error/skipped. Termasuk upgrade V1–V12 dan V11–V12 dengan foto temuan/klaim historis tetap tersimpan, validasi upload atomik, otorisasi/CSRF, akses kontak dan foto sesuai status, privasi notifikasi, serta penghapusan bukti kedaluwarsa. Delapan tes klien API, format frontend dan build Vite lulus. Seluruh 19 skenario Chrome relevan terverifikasi: 13 dengan fixture, 6 dengan backend asli melalui rangkaian dan uji ulang. Uji inti terakhir lulus tanpa trace setelah runner gagal menulis rekaman; seluruh pemeriksaan fungsi tetap dijalankan. Foto bukti digulir ke area layar sebelum diperiksa karena lazy loading. Pop-up diuji lewat polling pada halaman yang sama, tanda baca bertahan setelah reload, dan alur berlanjut sampai penyerahan. Tampilan penerimaan lulus pada 320/390/768/1440 px; screenshot pop-up serta kontak/foto 390 px ditinjau langsung di `.local/flow-evidence/`. Pengujian memakai akun fiktif lokal; berikutnya pengiriman source dan verifikasi deployment read-only.
- Source `42866969100be34bcb14670d2f9d6779cf59bef3` sudah dipush ke origin/main. Vercel foundlyupnvj dan Railway foundly-api melaporkan sukses; [GitHub Actions run 30](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/50124734312) selesai sukses. Domain www merespons 200 dengan bundel `index-BT5x--wE.js` yang cocok dengan build lokal, health API 200/UP, serta endpoint notifikasi/foto bukti menolak sesi anonim dengan 401. Katalog temuan merespons 200 tetapi sedang kosong, sehingga probe ini tidak membuktikan alur foto pada data produksi. Tidak login ke akun nyata atau membuat data cloud. Backend/Vite, container PostgreSQL khusus uji, dan Docker Desktop yang dinyalakan sesi ini sudah dihentikan; data uji dipertahankan. Bukti read-only disimpan di `.local/live-flow-verification.json` dan `.local/github-release-status.json`. Catatan penutup ini disimpan lokal tanpa mengubah source rilis yang sudah teruji.

### 18 Desember 2026 — Sinkronisasi lengkap repository GitHub

- Atas permintaan pengguna, menjalankan `git fetch --all --tags` dan `git pull --ff-only --all --tags` dari `Fathir-Ahmad-Fabiansyah/projekpbo`. Hasilnya Already up to date; main lokal dan remote sama di `4fb517a99b364f6145f81af333f01ca5332d274a`, tanpa commit tertinggal atau mendahului.
- Kedua branch GitHub tersedia sebagai origin/main dan origin/feat/dua-alur-barang; tidak ada tag remote. Riwayat bukan shallow, pemeriksaan `git fsck --full` lulus, seluruh 261 berkas terlacak tersedia, serta tidak ada submodule atau atribut Git LFS. Working tree bersih sebelum catatan ini ditambahkan; berkas lokal yang diabaikan tetap dipertahankan.
- Probe HTTP read-only membuktikan https://foundlyupnvj.site/ mengarah ke https://www.foundlyupnvj.site/ dengan respons akhir 200. Tidak menguji login, alur aplikasi atau kesamaan bundle deployment dengan commit. Tidak menjalankan ulang build/tes karena source tidak berubah. File environment lokal dan data PostgreSQL hosting tidak termasuk isi GitHub; sinkronisasi ini tidak mengunduhnya. Catatan sesi ini disimpan lokal tanpa commit/push; source siap dilanjutkan dari main terbaru.

### 17 Desember 2026 — Tutup laporan kehilangan dan beri tahu penemu

- Tombol Barang sudah ditemukan langsung menutup laporan kehilangan milik pelapor. Semua daftar, hasil pencarian, detail, dan foto publik mengecualikan laporan yang selesai atau dibatalkan. Catatan pelapor dan fotonya masih bisa diakses secara privat sampai pembersihan riwayat setelah 7 hari.
- Setelah sesi penemu dikenali, Foundly mengambil persetujuan yang belum dibaca dan menampilkan pop-up dengan nama barang serta tautan ke Tanggapan saya atau Riwayat laporan. Tombol Tutup maupun tautan menandai pemberitahuan yang tampil sebagai dibaca. V11 menyimpan tanda itu pada tanggapan yang sudah ada.
- Java 21/PostgreSQL lulus 121 tes termasuk V11, privasi pemberitahuan, penutupan dan pembersihan riwayat. Format frontend, 8 tes klien API, dan build Vite lulus. Seluruh 19 skenario Chrome lulus melalui rangkaian dan uji ulang. Skenario inti lulus pada bundel rilis dengan PostgreSQL dan dua akun fiktif.

### 17 Desember 2026 — Kirim foto langsung ke laporan kehilangan

- Beranda penemu membuka daftar Barang hilang. Tombol pada kartu membuka form foto wajib dan deskripsi di laporan yang sama. Laporan kehilangan baru punya satu deskripsi publik dan foto publik opsional. Ciri lama yang disimpan privat tetap privat.
- Pelapor membuka Kelola tanggapan untuk melihat identitas, foto privat, dan penjelasan penemu. Hanya penemu yang diterima memperoleh kontak pribadi selama laporan masih aktif. Tanggapan saya menampilkan pemberitahuan diterima dan menu menampilkan jumlah tanggapan diterima yang masih aktif. Tanggapan ditolak atau dibatalkan pindah ke Riwayat laporan.
- V9 menyiapkan tabel tanggapan. V10 mencatat waktu keputusan agar tanggapan ditolak atau dibatalkan beserta foto kedaluwarsa setelah 7 hari. Jika keputusan lama tidak memiliki tanggal, masa simpan dihitung sejak migrasi.
- Rilis main memakai pengaturan laporan temuan yang sudah berlaku di Railway sehingga V9 dan V10 dapat dipakai dengan konfigurasi saat ini. Java 21/PostgreSQL lulus 121 tes. Format, 8 tes klien API, build Vite, dan 13 skenario browser dengan fixture lulus. Alur dengan dua akun fiktif dan PostgreSQL juga lulus pada 320, 390, 768, dan 1440 px, dari foto publik serta kiriman privat sampai pemberitahuan, WhatsApp, dan penutupan. Enam skenario laporan dan foto terverifikasi. Commit 172ca30 sukses di Vercel dan Railway. Domain www memuat bundel rilis dan API pencarian kedua jenis merespons 200. Pengujian dengan akun fiktif hanya dilakukan di lokal.

### 17 Desember 2026 — Dua riwayat dan retensi 7 hari

- Menghapus halaman dan tautan Cara kerja. Klaim saya menampilkan pengajuan aktif dengan tahap Diajukan, Sedang diperiksa, atau Menunggu penyerahan. Laporan saya menampilkan laporan yang masih berjalan.
- Riwayat punya dua halaman pribadi. Riwayat klaim menampilkan hasil Diterima, Ditolak, dan Dibatalkan. Klaim ditolak otomatis masuk riwayat dan klaim diterima masuk setelah serah terima. Riwayat laporan memuat laporan kehilangan dan temuan milik akun yang sudah ditutup. Catatan penyerahan petugas berada di portal petugas.
- Pengguna mengonfirmasi penghapusan permanen untuk data lama dan baru. Batas 7 hari dihitung sejak keputusan penolakan atau pembatalan, serah terima barang, atau penutupan laporan. PostgreSQL membersihkan batch setiap 10 menit dan mempertahankan laporan yang masih dirujuk klaim. Waktu penutupan lama diisi dari penyerahan, waktu arsip, atau perubahan terakhir berdasarkan data yang tersedia.
- Uji migrasi laporan lama lulus. Sembilan skenario browser dengan backend asli lulus, termasuk penolakan, serah terima, dan riwayat laporan. Skenario penemu diulang setelah sumber daya uji lokal dibebaskan.
- Verifikasi lokal mencakup 120 tes Java/PostgreSQL, 8 tes klien API, 13 skenario browser dengan fixture, format dan build React. Tes PostgreSQL memakai data fiktif dan membuktikan penghapusan klaim, bukti, foto, barang dan penyerahan kedaluwarsa serta mempertahankan klaim aktif dan yang baru ditolak.

### 17 Desember 2026 — Akhiri klaim yang ditolak

- Pengaju bisa menekan Akhiri klaim pada klaim berstatus DITOLAK lalu mengonfirmasi. Klaim pindah ke tab Diarsipkan dan menyimpan waktu pengarsipan. Status, pemeriksa, alasan, bukti dan laporan terkait dipertahankan.
- API memeriksa akun aktif, pemilik klaim, status DITOLAK dan CSRF. Pengulangan mempertahankan waktu pertama. Migrasi repeatable tersendiri menambah kolom nullable setelah skema yang sudah ada, sehingga produksi V8 dan branch dua alur V9 dapat memakainya tanpa mengubah urutan migrasi lama.
- Verifikasi lulus 119 tes Java/PostgreSQL, 8 tes klien API, 13 skenario browser dengan fixture, format dan build React. Skenario dengan backend lokal juga lulus: penemu menolak, pengaju mengarsipkan, alasan tetap terbaca setelah reload, dan penemu melanjutkan klaim lain sampai penyerahan.

### 17 Desember 2026 — Perjelas form klaim barang

- Form klaim membuka bagian ciri barang lebih dahulu dan memberi contoh bukti. Pilihan menautkan laporan kehilangan tampil di bawah bukti hanya jika akun mempunyai laporan kehilangan aktif. Pengguna tetap dapat mengirim klaim jika pilihan dilewati atau daftar laporan gagal dimuat.
- Build Vite, format, delapan tes klien API, dan dua belas skenario Chrome lulus di versi produksi dan branch dua alur. Form diuji pada layar 390 px dengan akun dan respons API fiktif untuk kasus tanpa laporan aktif, dengan satu pilihan aktif, dan saat daftar gagal dimuat.

### 17 Desember 2026 — Temuan selesai otomatis disembunyikan

- Setelah konfirmasi penyerahan oleh penemu atau petugas, status SELESAI menyembunyikan laporan temuan dari beranda, pencarian, tautan detail dan foto publik. Berlaku pada temuan yang sudah selesai sebelumnya. Persetujuan klaim saja tetap memakai status MENUNGGU_PENYERAHAN.
- Laporan, klaim dan bukti serah terima tetap tersimpan. Riwayat dapat dibaca, dan foto laporan selesai memakai endpoint privat untuk pelapor. Halaman kelola menjelaskan bahwa laporan selesai sudah disembunyikan dan tidak menampilkan tautan publik.
- Verifikasi lokal lulus 118 tes Java/PostgreSQL V8, 8 tes klien API, format dan build React. Uji browser penyerahan penemu dan petugas serta pembatalan persetujuan lulus setelah pengulangan terisolasi. Tes lintas hostname memakai port tetap dan tidak lulus saat checkout ini berjalan pada port uji terpisah. Patch memakai status yang sudah ada tanpa migrasi.

### 15 Desember 2026 — Rapikan form pencarian beranda

- Memberi kotak tersendiri untuk kata kunci dan pilihan kampus, memberi jarak 8 px dari label, serta menyamakan tinggi kedua kolom dan tombol Cari barang menjadi 50 px. Garis fokus berada di dalam kolom sehingga label tetap terbaca.
- Form menampilkan tiga kontrol sejajar di desktop, dua kolom dan tombol di bawahnya pada layar menengah, serta satu kolom di HP. Contoh kata kunci dipersingkat agar mudah dibaca.
- Build, format, dan dua tes browser frontend lulus. Pemeriksaan pada 320, 390, 540, 541, 760, 761, dan 1440 piksel membuktikan tiga kontrol setinggi 50 px, fokus tidak menyentuh label, dan pencarian dengan Enter membawa kata kunci serta kampus ke katalog. Screenshot HP dan desktop ditinjau langsung.
- Commit `d7c1a28` berhasil diterapkan Vercel. Pengecekan ulang form publik lulus pada tujuh lebar yang sama. Screenshot fokus kata kunci dan kampus pada HP dan desktop tersimpan di `.local/form-cari-live-*.png`. Preview lokal dihentikan.

### 15 Desember 2026 — Hapus ringkasan Cara kerja di beranda

- Menghapus blok Cara kerja Foundly yang ditunjuk pengguna serta CSS khusus blok tersebut. Beranda menghubungkan daftar laporan langsung ke bagian Belum ketemu barangmu dengan jarak yang lebih pendek dan garis pemisah.
- Format, build Vite, dan dua tes browser beranda dan navigasi lulus, termasuk pemeriksaan pada 320 sampai 1440 piksel.
- Commit `b0a6348` berhasil diterapkan Vercel. Beranda publik pada 320, 390, 768, dan 1440 px langsung menampilkan bagian Belum ketemu barangmu setelah daftar laporan. Garis pemisah dan tujuan tautan Laporkan kehilangan diperiksa. Preview lokal dihentikan.

### 15 Desember 2026 — Tata letak detail barang yang responsif

- Menyatukan judul, foto, informasi barang, dan tombol dalam satu panel dengan jarak dalam yang konsisten dan garis pemisah. Waktu serta lokasi tampil sejajar di layar lebar dan bertumpuk di HP. Tombol utama dan Bagikan memenuhi lebar panel pada layar kecil.
- Memakai Arial dengan judul yang menyesuaikan lebar layar, isi 16 px, label yang jelas, dan tombol setinggi minimal 48 px. Foto serta teks panjang mengikuti lebar panel.
- Build Vite, format, dan sembilan tes browser frontend lulus. Detail dengan foto dan tanpa foto juga lulus di 320, 390, 600, 601, 768, 1024, dan 1440 px. Pemeriksaan mencakup garis pemisah di kedua sisi breakpoint, tinggi tombol, dan tidak adanya overflow. Screenshot HP dan desktop ditinjau langsung.
- Commit `e5d02e5` berhasil diterapkan Vercel. Laporan Jam Digital di produksi lulus pemeriksaan pada tujuh lebar yang sama. Screenshot produksi disimpan di `.local/detail-panel-live-390.png` dan `.local/detail-panel-live-1440.png`. Preview lokal dihentikan.

### 15 Desember 2026 — Detail barang dan permintaan barang yang lebih ringkas

- Menghapus tautan Baca cara klaim barang, penjelasan berulang, dan blok panduan dari detail. Nama barang dan status tampil lebih dulu. Foto kosong ditampilkan dengan teks singkat. Bagian Barang serupa tampil saat ada hasil.
- Memakai Arial, judul dengan huruf biasa, dan label singkat pada detail dan halaman permintaan. Mengganti Ajukan Klaim Kepemilikan dengan Ini barang saya serta tombol Kirim ke penemu pada formulir. Panduan umum Cara kerja tetap tersedia dari navigasi, dan permintaan tetap memakai alur verifikasi penemu.
- Build, format, 8 tes klien API, dan 7 skenario browser lulus. Skenario mencakup pengiriman permintaan, keputusan dan penyerahan, berbagi tautan, dan foto barang pada backend lokal. Detail tanpa foto ditinjau pada 320, 390, 768, dan 1440 px. Nama barang tampil di atas foto dan tautan panduan di detail sudah hilang.
- Commit `af43714` berhasil diterapkan Vercel. Pemeriksaan pada halaman publik lulus di empat lebar. Nama barang tampil lebih dahulu dengan Arial, tautan panduan sudah hilang, dan tombol Ini barang saya tersedia pada temuan yang terbuka. Screenshot HP tersimpan di `.local/detail-ringkas-live.png`. Layanan pengujian lokal sudah dihentikan.

### 15 Desember 2026 — Aksi beranda langsung ke Login

- Menegaskan dua aksi beranda dengan kartu terpisah, label aksi, panah yang terlihat di HP, serta umpan balik hover, fokus keyboard, dan tekan. Seluruh kartu menjadi tautan navigasi.
- Klik dari sesi anonim membuka Login Foundly dengan tujuan yang dipilih. Setelah login, aksi kehilangan membuka katalog temuan dan aksi menemukan membuka formulir penemuan. Pengguna dengan sesi aktif langsung menuju tujuan kartu.
- Jika sesi selesai dibaca setelah pengguna membuka Login dari kartu, halaman meneruskan sesi aktif ke tujuan yang tersimpan. Halaman akun tetap tersedia melalui tautan profil.
- Build Vite, format, 8 tes klien API, dan 18 skenario browser dengan fixture lulus. Chrome lokal memeriksa tap pada 320/390 px dan hover serta klik pada 1440 px. Screenshot kartu di HP ditinjau langsung.
- Commit `3e81e4f` berhasil diterapkan oleh Vercel. Chrome tanpa sesi di domain produksi memverifikasi kedua kartu langsung membuka form Login pada 320, 390, dan 1440 px. Screenshot HP tersedia di `.local/aksi-beranda-live.png`. Preview lokal sudah dihentikan.

### 15 Desember 2026 — Pilihan kategori barang kampus

- Menambah Tas & dompet, Kunci, Pakaian & aksesori, Buku & alat tulis, dan Botol minum sebagai kategori yang bisa dicari dan dipilih saat membuat laporan. Migrasi V8 menyimpan kategori rinci pada BarangUmum. Laporan lama tetap memuat klasifikasi yang sudah dicatat.
- Beranda, filter katalog, dan formulir laporan memakai daftar kategori yang sama. Kartu laporan menampilkan label dan ikon dari daftar tersebut.
- Build, format, 8 tes klien API, dan 7 skenario browser frontend lulus. Pemeriksaan tambahan memverifikasi tautan katalog dan radio formulir pada 320, 390, 768, dan 1440 px dengan data fiktif. Screenshot pilihan kategori di HP ditinjau langsung.
- Java 21 dan PostgreSQL lokal menjalankan `clean verify` dengan 118 tes lulus. Tes mencakup simpan, baca, dan filter setiap kategori, pemisahan Barang umum dari kategori rinci, serta upgrade V1–V8. Tes awal menemukan parameter SQL tanpa tipe saat filter kategori kosong. Query yang memakai perbandingan dengan discriminator bertipe lulus saat seluruh suite diulang.
- Commit `6600305` berhasil diterapkan oleh Vercel dan Railway. Chrome memeriksa delapan tautan kategori pada domain produksi dan setiap API filter merespons HTTP 200 dengan kategori yang sesuai. Form pada empat lebar diperiksa menggunakan fixture sesi browser tanpa menerbitkan laporan. Bukti lokal di `.local/kategori-live.json`. Server Vite dan PostgreSQL pengujian dihentikan.

### 15 Desember 2026 — Perapian pencarian dan pilihan jenis laporan

- Pengguna meminta tata letak pada dua screenshot dirapikan, terutama pencarian barang. Reproduksi lokal membuktikan ring fokus input pencarian menempel ke ikon/tombol dan legend Jenis laporan masuk ke grid sehingga dua pilihan terletak diagonal pada 768/1024/1440 px.
- Memisahkan kotak input/ikon dan tombol pencarian, menyamakan tinggi kontrol/filter dan menata ulang jarak/filter aktif. Fokus keyboard tetap terlihat pada kotak input melalui focus-within; tombol turun ke baris sendiri di ponsel. Pilihan penemuan/kehilangan kini memakai grid tersendiri di bawah legend, dua kolom desktop dan satu kolom ponsel.
- Menggunakan data fiktif dan interceptor API lokal untuk review visual; tidak membaca file setup admin privat atau membuat data cloud. Kontrak pencarian, jenis laporan, Java/database dan autentikasi dipertahankan. Berikutnya verifikasi fungsi filter/reset/Enter, pilihan radio, tata letak responsif, build dan deployment.
- Format ketiga file frontend, build Vite dan tujuh skenario `redesign.spec.js` lulus. Pemeriksaan tambahan lima ukuran 320/390/768/1024/1440 px membuktikan filter kata kunci/kategori/kampus/area/jenis terkirim melalui Enter, reset membersihkan input, kedua radio berfungsi, pilihan sejajar pada desktop dan menumpuk pada ponsel, tanpa page error/overflow. Screenshot pencarian desktop/ponsel dan formulir desktop ditinjau langsung; bukti sebelum/sesudah disimpan ignored di `.local/search-*` dan `.local/report-intent-*`. Tes backend tidak diulang untuk perubahan tata letak ini. Berikutnya kirim source dan verifikasi live.
- Source `59fc212d4393028bb025a84aac177f38290944ab` dipush ke origin/main; Vercel foundlyupnvj dan Railway sukses. Verifikasi Chrome atas bundle live di www lulus pada lima lebar: ring fokus tidak menyentuh tombol, dua pilihan jenis laporan sejajar/menumpuk sesuai lebar, tanpa overflow/page error. Form privat ditampilkan dengan fixture sesi di browser saja; tidak login ke akun nyata atau mengirim formulir/mutasi cloud. Screenshot panel pencarian dan jenis laporan desktop live ditinjau langsung; hasil ignored di `.local/search-layout-live.json`. Server Vite lokal dihentikan. GitHub Actions run 17 masih berjalan saat catatan dibuat; source yang diuji tidak diubah oleh catatan penutup ini.

### 15 Desember 2026 — Logo sebagai huruf F pada wordmark

- Pengguna mengoreksi maksud permintaan sebelumnya: logo menggantikan huruf F dan disambung teks “oundly”, bukan meniadakan seluruh tulisan. Navbar, footer dan halaman akun kini memakai susunan logo + oundly; label UPNVJ tetap tidak ditambahkan.
- Jarak logo/teks dirapatkan menjadi 3 px pada desktop dan mobile agar terbaca sebagai satu nama Foundly. Nama aksesibel tautan tetap menyebut Foundly secara utuh.
- Format tiga file frontend dan build Vite lulus. Dua tes browser yang sudah tersedia lulus, mencakup tujuh halaman × lima lebar 320–1440 px, menu/keyboard dan sepuluh kombinasi form akun anonim. Screenshot mobile ditinjau langsung: logo diikuti oundly. Berikutnya pengiriman source dan verifikasi live; tes backend tidak diulang untuk koreksi tampilan ini.
- Source `bb0fef0576a35000acfd42d7474d4234ce5a93be` dipush ke origin/main; status Vercel foundlyupnvj dan Railway sukses. Verifikasi Chrome read-only di www lulus enam kombinasi beranda/login/daftar × 320/1440 px: setiap tautan merek memuat logo + teks tepat “oundly”, jarak 3 px, nama aksesibel Foundly utuh dan gambar termuat, tanpa overflow/page error. Screenshot header desktop live ditinjau langsung; bukti ignored di `.local/wordmark-live.json`. Preview lokal dihentikan. Catatan penutup tidak mengubah source yang diuji.

### 15 Desember 2026 — Identitas merek hanya logo

- Pengguna meminta tulisan foundly di samping logo dihilangkan agar hanya tersisa logo. Menghapus wordmark Foundly dan label UPNVJ pada identitas navbar, footer dan halaman akun; gambar F yang sudah disetujui tetap digunakan.
- Tautan logo mempertahankan nama aksesibel untuk pembaca layar, termasuk penambahan aria-label pada footer setelah teks visual dihapus. Perubahan terbatas pada tampilan merek.
- Pemeriksaan format dua file React dan build Vite lulus. Dua tes browser responsif yang sudah tersedia lulus: tujuh halaman × lima lebar (320–1440 px), menu/keyboard dan sepuluh kombinasi form akun anonim. Tidak mengulang tes backend karena perubahan hanya menghapus teks merek. Berikutnya kirim source dan verifikasi hasil live.
- Source `901a2bacbbc547b78945b7af6de017f38050c0d0` dipush ke origin/main dan Vercel foundlyupnvj melaporkan sukses. Chrome read-only di www memverifikasi enam kombinasi beranda/login/daftar × 320/1440 px: semua tautan brand hanya berisi satu logo termuat, teks visual kosong, nama aksesibel tersedia, tanpa overflow/page error. Screenshot header desktop ditinjau langsung; bukti lokal `.local/logo-only-live.json`. Preview lokal dihentikan. GitHub Actions run 15 masih berjalan ketika pemeriksaan ini dicatat; tidak mengklaim hasilnya sudah selesai. Catatan penutup ini tidak mengubah source yang diuji.

### 15 Desember 2026 — Audit web, logo dan foto temuan

- Permintaan pengguna mencakup audit foundlyupnvj.site, penggantian logo sesuai gambar kiriman, perbaikan bug dan pengecekan upload foto. Pembacaan source membuktikan foto barang belum ada; foto profil Google merupakan fitur berbeda.
- Audit publik Chrome awal: 16 kombinasi delapan route pada 390/1440 px tanpa overflow atau page error, health dan daftar laporan HTTP 200, domain tanpa www mengarah ke www. Route privat hanya diperiksa gerbang anonim; belum membuktikan alur setelah login. Bukti lokal `.local/audit-live.json` tidak berisi kontak privat.
- Menambahkan satu foto opsional pada laporan PENEMUAN melalui multipart, penyimpanan JPEG terkompresi di PostgreSQL V7, penggantian/penghapusan khusus pemilik aktif dan pembacaan publik yang menolak laporan diarsipkan. JSON tanpa foto dipertahankan. Java 21, autentikasi/CSRF/CORS dan migrasi V1–V6 tidak diubah. Daftar hanya memuat URL/referensi lazy; GET foto menggunakan satu SELECT agar penggantian/arsip bersamaan tidak membaca referensi lama yang sudah dihapus.
- Logo geometris F dari referensi pengguna digambar ulang sebagai SVG kecil untuk navbar, halaman akun, footer dan favicon; bukan salinan raster asli. Label KEHILANGAN diperbaiki dari “Dicari pemilik” menjadi “Hilang”, keterangan form/metadata disesuaikan dengan pemeriksaan bukti oleh penemu. Pencarian kata kunci diubah menjadi substring literal agar `%`/`_` tidak berarti wildcard.
- Batas input JPEG/PNG 2 MiB, 6000 piksel/sisi dan 12 MP; output JPEG maksimal 1280 piksel/sisi dan 1 MiB. Metadata/nama file dibuang, orientasi EXIF JPEG diterapkan terlebih dahulu. Tidak memakai bucket/API key baru atau penyimpanan filesystem hosting. Bukti klaim tetap teks privat. Foto publik perlu disensor pemilik sebelum dikirim; tidak membuat sensor otomatis.
- Verifikasi: 112 tes backend penuh lulus, lalu enam tes foto final lulus termasuk EXIF, orphan removal dan SELECT publik (113 skenario unik terverifikasi); migrasi V1–V7 lulus. Delapan tes API client, format frontend end-of-line auto dan build Vite lulus. Seluruh 30 skenario browser terverifikasi (14 backend/DB nyata, 16 API/provider mock): 29 lulus putaran awal dan tes hostname lulus setelah runner memakai localhost sebagai origin awal yang berbeda dari 127.0.0.1. Tidak melonggarkan CORS/cookie. Dua tes foto diulang sesudah koreksi pratinjau dan lulus.
- Uji ulang menemukan bug form kosong saat pilihan foto dibatalkan karena render membaca value.name sesudah file menjadi null; pratinjau kini memeriksa file dan URL bersama, regresi memastikan form tetap terlihat tanpa page error. Pengemasan JAR Windows sempat gagal akibat masih dibuka server audit; berhasil sesudah server audit dihentikan. Percobaan restart awal juga menghentikan aplikasi karena bootstrap akun diaktifkan lagi; helper uji kini mengaktifkan bootstrap hanya saat database belum memiliki tabel, tanpa mengubah bootstrap produksi. Hash SHA-256/byte foto fiktif identik sesudah restart backend final.
- Audit live diperluas menjadi 25 kombinasi lima halaman publik × 320/390/768/1024/1440 px tanpa overflow/page error; iframe Google resmi tampil tanpa error GSI, enabled:true. API privat anonim 401, preflight PUT origin www 200 dan origin luar 403. Tidak melakukan consent pribadi/mutasi cloud. Log, fixture privat dan screenshot lokal tetap ignored di `.local/`. Panduan di `docs/foto-temuan.md`, laporan audit di `docs/audit-15-desember-2026.md`. Berikutnya pengemasan/kirim source, cek deployment dan UI live; belum dinyatakan fitur baru sudah live pada catatan ini.
- Source final dipush ke origin/main sebagai `29f82ba5457f3d67b73c9d1dfc1401647bd2971a`; SHA remote cocok. [GitHub Actions run 14](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49542868620) sukses, mencakup tes backend/Testcontainers, image Docker dan pemeriksaan frontend. Status Vercel foundlyupnvj dan Railway foundly-api sukses. Probe setelah deploy di www menghasilkan aset JS `index-BqePESSJ.js` sesuai build lokal, logo SVG HTTP 200, DTO publik fotoUrl tersedia dan health UP. Seluruh 25 kombinasi publik diulang tanpa overflow/page error; Google tetap enabled dengan iframe resmi tanpa error GSI, pembatasan API/CORS tetap benar. Screenshot logo mobile diperiksa langsung. Tidak mengunggah foto/akun fiktif ke cloud; upload produksi memakai akun pemilik belum dilakukan agen. Server Java/Vite/PostgreSQL uji milik sesi ini sudah dihentikan dan data lokal dipertahankan. Catatan hasil ini dikirim terpisah tanpa mengubah source yang sudah diuji.

### 15 Desember 2026 — Pull perubahan terbaru dari GitHub

- Atas permintaan pengguna, menjalankan `git pull --ff-only origin main` pada workspace asli setelah memastikan branch `main`, remote repository pengguna dan working tree bersih. Berhasil fast-forward dari `f184666` ke `f90b2814aa52230309e57f18bac105d731806b1b`, dua commit baru dan 39 file berubah, tanpa konflik atau merge commit.
- Perubahan yang masuk mencakup pemeriksaan klaim oleh penemu, kontak privat, pengelolaan/arsip laporan, migrasi PostgreSQL V6 serta source tes dan dokumentasi terkait. Rincian implementasi/verifikasi pembuat perubahan dipertahankan pada catatan 13 Desember di bawah; tidak dinyatakan sebagai pengujian ulang pada pekerjaan pull ini.
- Verifikasi sinkronisasi: HEAD sama dengan `origin/main` dan working tree bersih sebelum pencatatan ini. Tidak menjalankan aplikasi, suite tes, migrasi database atau deployment. Catatan sinkronisasi ini merupakan perubahan dokumentasi lokal; tidak membuat commit atau push tambahan.

### 13 Desember 2026 — Klaim diperiksa penemu dan kontak privat

- Pemilik meminta penemu melihat bukti pengaju, menerima/menolak klaim, menghapus laporan sendiri dan menandai pengembalian selesai. Penemu kini boleh memproses klaim atas laporannya sendiri; penitipan Petugas tidak menjadi syarat pembukaan klaim. Ini memperbarui alur awal yang selalu dimediasi Petugas, tanpa menghapus peran Petugas yang sudah ada.
- Pemilik mengonfirmasi WhatsApp wajib, Instagram opsional. Kontak laporan kehilangan/klaim tidak boleh masuk daftar/detail publik; kontak klaim hanya dibuka kepada penemu laporan terkait. Hapus laporan dirancang sebagai pengarsipan agar relasi dan riwayat klaim tetap utuh.
- Backend menambah namespace privat `/api/penemu`, pengecekan pemilik laporan/akun aktif, DTO kontak khusus penemu, keputusan dengan alasan wajib saat menolak, dan penyerahan atomik bersama alur Petugas. Laporan kehilangan/klaim baru wajib WhatsApp dan Instagram opsional. Bukti klaim minimal 10 karakter per entri setelah trim, tetapi keputusan tetap manusia, bukan verifikasi otomatis berdasarkan panjang teks.
- PostgreSQL V6 menambah kontak pada laporan/klaim, waktu arsip laporan, serta flag penutupan otomatis klaim. Temuan lama yang menunggu penitipan menjadi TERSEDIA; metadata penitipan, relasi dan kontak NULL lama dipertahankan. Penutupan otomatis dibedakan dari keputusan manual sehingga Petugas yang juga mempunyai klaim lain tidak menghambat serah terima; keputusan manual atas klaim sendiri tetap ditolak. V1–V5 dan SQL MySQL tidak diedit.
- React menambah Laporan saya → Lihat klaim masuk/Kelola laporan: bukti spesifik, kontak WhatsApp/Instagram privat, ✓ Terima/✕ Tolak, konfirmasi pengembalian dan hapus laporan. Dialog mendukung Escape dan mengembalikan fokus ke tombol pembuka. Hapus menyembunyikan laporan dari publik tanpa hard delete dan membatalkan klaim tertunda; laporan yang menunggu penyerahan tidak bisa dihapus. Pelapor kehilangan dapat menandai ditemukan bila tidak terikat klaim aktif.
- Verifikasi final: 107 tes Java 21/PostgreSQL 18.7 lulus, 0 failure/error/skipped, termasuk migrasi V1–V6, kontak, IDOR/CSRF/akun nonaktif, satu persetujuan bersamaan, rollback penyerahan dan arsip. Tujuh tes API client serta format/build Vite lulus. Seluruh 28 skenario browser lulus (12 memakai backend/database nyata, 16 API/provider mock); tes navigasi diulang setelah menunggu navigasi siap saat reload Vite lokal, dan empat tes terakhir memverifikasi fokus dialog final. Lebar 320/390/768/1440 tanpa overflow, screenshot penemu desktop/mobile ditinjau.
- Semua data/akun/screenshot uji fiktif di database lokal baru, log/credential fixture tetap ignored di `.local/`. Tidak mengubah variabel hosting, membuat admin, atau membuat data pengujian produksi. Panduan aktif `docs/klaim-penemu.md`, API/class diagram/laporan/rubrik dan verifikasi diperbarui. Pengiriman source dan hasil deployment dicatat setelah tersedia; uji alur dengan akun pengguna produksi belum dilakukan.
- Source fitur berhasil dipush ke `origin/main` sebagai `f01c8eb8fa78ba08f606b5d7df508f8294e79f39`. Integrasi GitHub menolak tulis Git tree dengan HTTP 403; pengiriman diselesaikan melalui Git/akun CLI pengguna yang sudah login dan memiliki izin push, tanpa mengubah konfigurasi Git global atau author riwayat lama. GitHub melaporkan deployment Vercel foundlyupnvj dan Railway foundly-api sukses; [Actions run 12](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49099549056) juga selesai sukses. Tidak menganggap keberhasilan deployment sebagai bukti alur klaim memakai akun produksi.
- Log Vite menunjukkan HTML laporan Playwright memicu reload saat tes berjalan. Watcher pengembangan kini mengabaikan `playwright-report/` dan `test-results/`; ini tidak mengubah routing/API produksi. Seluruh server Java/Vite/PostgreSQL uji milik pekerjaan ini dihentikan, data lokal dipertahankan.
- Probe read-only `https://www.foundlyupnvj.site/` menghasilkan HTTP 200 dengan aset final `index-BWu8o22k.js`/`index-CmiqvSkB.css`, `/api/health` HTTP 200/UP, serta preflight DELETE namespace penemu HTTP 200 dengan allow-origin domain www yang benar. Tidak login/membuat data cloud. Pemeriksaan format dan build setelah pengecualian watcher lulus dengan hash aset produksi identik.

### 13 Desember 2026 — Login sederhana, foto Google dan username admin

- Pengguna meminta satu tombol Login, form tanpa navbar/panel samping, avatar sesuai foto Google serta akun admin untuk uji coba. Kredensial yang diberikan hanya untuk provisioning privat, tidak ditulis ke source, migration, dokumentasi, fixture atau log.
- Navbar anonim cukup Login dan halaman autentikasi hanya satu form di tengah tanpa header/footer/panel samping atau tombol login Petugas tambahan. Foto berasal dari claim `picture` token Google yang diverifikasi, disimpan nullable melalui migrasi PostgreSQL V5 dan dikirim pada response akun; URL dibatasi ke HTTPS host avatar Google dan kegagalan gambar memakai inisial. Linking memuat ulang profil agar foto langsung terlihat; akun Google lama perlu login Google ulang sekali untuk mengisi foto.
- Username admin ditambahkan nullable/unik dan hanya ditetapkan lewat bootstrap Petugas opt-in. Registrasi publik tetap tidak dapat memilih role atau username. Login email yang lama dipertahankan; form login menerima email atau username pada field API yang sama. Akun admin baru di production belum dibuat; plugin Railway ditemukan tetapi belum terpasang/terhubung, pengguna telah diberi opsi menghubungkannya.
- Verifikasi lokal: 98 tes Java 21/PostgreSQL 18.7 lulus (0 failure/error/skipped), mencakup username/bootstrap, kegagalan login, penolakan role/username pada registrasi publik, foto dari token bertanda tangan dan URL tidak aman, persistensi/login ulang/linking, serta upgrade V1–V5. Runtime resmi diunduh dengan pemeriksaan SHA-256 dan disiapkan terpisah di `.local/`; database uji loopback 15441 baru, tanpa menyentuh database lain.
- Format frontend, tujuh tes API client dan build Vite lulus. Seluruh 25 tes browser lulus: tujuh alur inti dan dua direktori dengan Java/PostgreSQL nyata, sembilan Google UI dan tujuh redesign dengan fixture/provider mock; termasuk avatar sesudah refresh/foto gagal, username, satu form tanpa navbar/panel samping dan ukuran 320–1440 px. Dua kegagalan awal pada suite nyata diperbaiki dengan memperbarui label Login pada tes dan mengaktifkan dua origin lokal yang memang dibutuhkan skenario CORS pada server demo; allowlist produksi tidak berubah. Log dan data fixture tetap ignored.
- Panduan provisioning privat di `docs/admin-uji-coba.md` memakai placeholder dan bootstrap opt-in, tanpa password bawaan atau endpoint promosi akun publik. Berikutnya push/deploy source, cek UI live dan provisioning admin melalui Railway setelah akses tersedia. Akun admin produksi dengan kredensial permintaan belum dinyatakan dibuat.

### 13 Desember 2026 — Tipografi tegak dan mudah dibaca

- Pengguna menolak tulisan miring pada judul beranda dan meminta tulisan yang jelas tanpa gaya dekoratif. Mengganti seluruh pemakaian Playfair dengan DM Sans lokal pada aplikasi React dan preview, mengganti markup dekoratif `em` menjadi `span`, serta menghapus deklarasi font Playfair yang tidak lagi dipakai. Font aset historis tetap disimpan; warna olive/cream dan alur aplikasi dipertahankan.
- Perubahan mencakup judul beranda, panel akun, judul halaman/section, serta angka ringkasan agar tipografi konsisten. Tidak mengubah login Google, API, data, Java atau database. Pemeriksaan font pada tes browser lama diperbarui ke DM Sans.
- Format frontend, build Vite dan dua skenario browser tata letak lulus (35 kombinasi halaman/sesi aktif dan 10 form anonim pada 320/390/768/1024/1440 px). Pemeriksaan preview 35 kombinasi dan seluruh interaksinya juga lulus; lima screenshot preview diperbarui. Screenshot React desktop/ponsel diperiksa langsung. Tidak menambah tes atau mengulang suite backend/autentikasi lokal untuk perubahan presentasi ini.
- Commit `b5d8c8be6d12407fb2ef463f8dbc2d1ea8d43eef` berhasil dipush ke main dan Vercel `foundlyupnvj` melaporkan sukses. Chrome live memverifikasi judul beranda, Masuk, Daftar, katalog dan panduan seluruhnya DM Sans dengan font-style normal; 20 kombinasi halaman/lebar 320/390/768/1440 lulus tanpa overflow atau page error. Aset live `index-D_fIZ7-0.css` sesuai build. Bukti read-only di `.local/redesign-react/upright-live-verification.json`; tidak login pribadi atau mengubah data cloud. GitHub Actions run 9 masih berjalan saat catatan ini dibuat. Langkah berikutnya review pengguna terhadap tipografi baru yang sudah live.

### 13 Desember 2026 — Integrasi desain ke React dan pengiriman ke Vercel

- Pengguna secara eksplisit meminta push ke `Fathir-Ahmad-Fabiansyah/projekpbo` agar Vercel ikut berubah. Mengintegrasikan preview ke source `frontend/` yang dibangun Vercel, bukan hanya mengirim folder preview. Remote `main` diperiksa sama dengan base lokal `6bab3a4` sebelum perubahan.
- Mengganti beranda dan kartu laporan dengan desain olive/cream tanpa ilustrasi generatif, menghapus strip di atas navbar dan memisahkan tombol Masuk/Daftar. Navigasi akun dan Petugas muncul sesuai sesi/peran; tautan laporan, klaim dan portal tetap tersedia.
- Masuk dan Daftar kini satu form per halaman dengan pilihan resmi Google, pengaturan akun/linking tetap tersedia bagi sesi aktif. Tujuan `next` internal dipertahankan saat berpindah form dan sesudah registrasi; tombol tampilkan password dan dukungan ukuran tombol GIS mengikuti container ditambahkan tanpa mengubah verifier, endpoint, nonce, cookie atau CSRF.
- Verifikasi lokal: tujuh tes API client, build Vite dan format frontend lulus. Delapan tes Google UI (API/provider mock) dan enam tes integrasi tampilan React lulus, termasuk payload/CSRF login dan registrasi, tujuan lanjut, empty/error, filter ke API, 35 kombinasi ukuran/halaman pada sesi aktif serta 10 kombinasi form anonim. Lebar 320/390/768/1024/1440 tidak overflow; screenshot React dengan data fiktif diperiksa di `.local/redesign-react/`. Fixture browser diperbaiki agar interceptor hanya menangkap `/api/`, bukan module `/src/api/`.
- Tes alur backend lama disesuaikan dengan judul, navigasi, pencarian lokasi beranda dan label kartu baru; tujuh alur tersebut belum dijalankan ulang pada backend nyata dalam sesi ini. Java/database, migrasi, env dan rewrite hosting tidak diubah.
- Commit implementasi `9e3da2661bd6bfba1655929a7e6b74b0a7f32c09` berhasil dipush ke `origin/main`, dan SHA remote diverifikasi sama. [GitHub Actions run 7](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49082327575) selesai sukses; mencakup tes backend/PostgreSQL, build image Docker dan pemeriksaan frontend sesuai workflow. Seluruh status Vercel dan Railway pada commit tersebut sukses.
- Probe Chrome read-only di https://foundlyupnvj.vercel.app/ membuktikan tampilan baru live: beranda dan tombol akun baru, satu form per halaman Masuk/Daftar, iframe Google resmi dan enabled:true, health API melalui proxy HTTP 200. Sepuluh kombinasi form akun × lebar 320/390/768/1024/1440 lulus tanpa overflow dan tanpa page error. Aset live cocok dengan build lokal (`index-CfOPw0EA.js`, `index-DyguRR1F.css`). Tidak melakukan consent/login pribadi atau POST/mutasi data cloud; bukti di `.local/redesign-react/live-verification.json`. Catatan penutup dikirim sebagai commit dokumentasi, tanpa mengubah source yang sudah diuji.

### 13 Desember 2026 — Preview desain Foundly dengan acuan Nemu

- Pengguna meminta tampilan diperjelas sebelum integrasi, memakai referensi tautan Google yang berhasil ditelusuri ke https://nemu.id/. Mempertahankan olive/cream serta font lokal Foundly; navbar tanpa strip di atasnya, tanpa titik dekoratif, dengan tombol Masuk dan Daftar yang terpisah. Tidak memakai ilustrasi barang atau foto generatif.
- Membuat `design-preview/` mandiri di workspace ini: beranda dengan dua tujuan pengguna, pencarian/kategori/lokasi, katalog berfilter, detail barang, form laporan, panduan, serta halaman masuk/daftar terpisah. Data contoh diberi label; semua form simulasi, tidak memanggil API, menyimpan password, menerbitkan laporan, atau melakukan autentikasi Google.
- Tombol contoh Masuk/Daftar dengan Google memperjelas posisi autentikasi pada desain. Jika desain disetujui untuk diintegrasikan, tombol resmi GIS dan mekanisme login/linking/session/CSRF produksi tetap dipakai. Source aplikasi produksi, Java/database, variabel hosting dan deployment belum diubah.
- Verifikasi preview: 35 pemeriksaan responsif Chrome lulus (tujuh halaman × lebar 320/390/768/1024/1440), tanpa overflow horizontal. Sepuluh kelompok pemeriksaan interaksi lulus, mencakup pencarian/lokasi, filter gabungan/reset/keadaan kosong, detail dan tujuan klaim, satu form per halaman/tujuan lanjut, dialog Google simulasi/fokus/Escape, validasi dan tampilkan password, simulasi login/daftar/laporan, menu ponsel serta reduced motion. Tidak ada page error, HTTP error, request API/eksternal atau penyimpanan browser. Perbaikan termasuk wrapping panel akun di 320 px, nama aksesibel pilihan form, dan skip link yang tidak mengganggu hash router. Penantian render navigasi di skrip pemeriksaan juga diperbaiki agar hasil tidak tergantung timing event hash.
- Lima screenshot final dan hasil mesin tersedia di `design-preview/bukti/`; JavaScript dan pemeriksaan format berkas preview lulus. Tidak menjalankan ulang suite backend/alur produksi karena source produksi tidak berubah. Preview dilayani lokal di loopback port 5174 untuk review, tanpa commit/push/deploy pada pekerjaan ini.
- Plugin Management dipakai untuk mencari Google Stitch; tidak ditemukan alat Stitch pada hasil katalog yang tersedia. Pengerjaan preview memakai HTML/CSS/JavaScript lokal tanpa menambahkan dependency; dependensi pengujian frontend dipasang sesuai lockfile yang ada. Langkah berikutnya: review visual pengguna sebelum integrasi React, lalu verifikasi ulang tombol resmi Google dan alur aplikasi yang sebenarnya.

### 9 Desember 2026 — Daftar akun terdaftar khusus Petugas

- Pemilik meminta fitur admin untuk melihat siapa yang sudah registrasi dan menyetujui penambahan; backend tetap Java 21/Spring Boot, frontend React/CSS, database PostgreSQL. Admin Foundly memakai peran PETUGAS yang sudah ada.
- Menambahkan GET /api/petugas/pengguna dengan DTO proyeksi nama/email/peran/waktu registrasi/status aktif/Google terhubung, pencarian literal tanpa membedakan kapital, filter gabungan, paginasi tervalidasi dan no-store. Hash password dan subject Google tidak diambil/dikirim. Security filter serta service memeriksa Petugas aktif, termasuk pencabutan role pada sesi lama.
- Portal Petugas mendapat tab Pengguna, pencarian, filter, reset, muat ulang, keadaan kosong/error, dan 10 akun per halaman. Tabel menjadi kartu pada mobile; tidak menambahkan kontrol perubahan/penghapusan akun. Tidak ada perubahan skema/migration atau konfigurasi cloud.
- Verifikasi: 86 tes Java/PostgreSQL terisolasi lulus tanpa failure/error/skipped; 7 tes API client, build Vite dan format frontend end-of-line auto lulus. Tujuh browser alur lama dan enam Google UI lulus; dua skenario direktori lulus setelah memperbaiki ekspektasi email lowercase dalam tes dan diulang sesudah CSS final. Lebar 320/390/768/1440 tidak overflow horizontal.
- Semua fixture/screenshot memakai akun fiktif dan database lokal terpisah. Pembacaan daftar dengan akun Petugas produksi belum diuji. Dokumentasi: docs/pengguna-petugas.md dan docs/uas/api-alur-inti.md; tidak membuat akun/mengubah role produksi.

### 9 Desember 2026 — Penolakan origin Google Login dan pesan sesi yang keliru

- Pengguna melaporkan Google Login menampilkan Sesi berakhir pada ponsel. Probe browser live dengan token palsu (tidak membuat akun/data) menunjukkan cookie Secure/HttpOnly/Lax tetap sama, GET CSRF 200, POST Google 403 dengan body Invalid CORS request, dan GET me 401. Jadi request ditolak origin sebelum verifikasi Google, bukan bukti cookie sesi hilang.
- Pemilik mengubah FRONTEND_ORIGIN Railway menjadi origin kanonis https://foundlyupnvj.vercel.app dan deploy. Probe identik sesudahnya lolos CORS/CSRF dan mendapat 401 JSON Login Google tidak valid dari verifier, sebagaimana diharapkan untuk token palsu. Tidak mematikan CORS, CSRF, atau melemahkan allowlist.
- API client kini mengenali body penolakan CORS dan menampilkan pesan alamat web belum diizinkan tanpa memicu session-expired. Respons 403 pada login Google/password/registrasi mempertahankan alasan backend tanpa menganggap pengguna anonim kehilangan sesi. Respons 403 pada operasi privat tetap memeriksa me untuk sesi kedaluwarsa; token CSRF dibersihkan tanpa retry otomatis.
- Tujuh tes API client, enam browser UI Google (provider/API mock), pemeriksaan format file berubah, dan build frontend lulus. Regresi mencakup CORS tanpa banner sesi berakhir, alasan akun nonaktif, CSRF baru pada percobaan berikutnya, serta perilaku expiry operasi privat yang dipertahankan. Backend/SQL tidak berubah dan suite Java tidak diulang pada perbaikan frontend ini.
- Pemilik diminta refresh dan mencoba akun Google sendiri. Consent/login dengan akun pribadinya belum diamati oleh agen. Foto/screenshot pribadi tidak disalin ke repo.


### 9 Desember 2026 — Google Login aktif di deployment

- Sesudah pemilik menambahkan dua variabel pada Railway dan melaporkan selesai, probe read-only web live menghasilkan health HTTP 200/status UP dan Google config HTTP 200 dengan enabled:true, Client ID sesuai milik pemilik, nonce terisi, serta Cache-Control private/no-store.
- Chrome membuka halaman Masuk dan memuat iframe tombol resmi Google. Form password tetap terlihat, tanpa page error atau error GSI/origin pada pemeriksaan ini. Tidak melakukan autentikasi/consent menggunakan akun Google pribadi, membuat akun/laporan, atau mengubah data cloud. Berikutnya pemilik mencoba masuk menggunakan akun Google sendiri; linking akun password lama tetap melalui sesi pemilik.


### 9 Desember 2026 — Konfigurasi OAuth Client Web milik pengguna

- Pemilik sudah memberikan Client ID OAuth Web publik untuk Foundly. Memasang `GOOGLE_CLIENT_ID` dan `GOOGLE_LOGIN_ENABLED=true` pada `.env` lokal di folder IDE asli. Semua variabel lain dipertahankan melalui pemeriksaan sebelum/sesudah, dan `.env` tetap ignored. Tidak memakai atau meminta Client Secret.
- Panduan `docs/google-login.md` memakai Client ID publik yang benar agar dua nilai environment Railway dapat disalin langsung. Daftar Authorized JavaScript origins Google Cloud belum dapat diperiksa. Integrasi Railway/Vercel tersedia dalam katalog plugin tetapi belum terhubung; variabel hosting belum diubah.
- Test class yang memeriksa Google default-nonaktif diberi override eksplisit `app.google.enabled=false` agar tes tidak dipengaruhi konfigurasi `.env` lokal yang sekarang aktif. Kontrak dan implementasi autentikasi tidak berubah.

- Verifikasi ulang di folder IDE asli dengan konfigurasi Google lokal aktif: 81 tes Java lulus, 0 gagal/error/skip, JAR final terbentuk (69 detik) pada PostgreSQL uji terisolasi; instance uji kembali dihentikan tanpa menghapus data. Source fitur berhasil dipush ke origin/main sebagai 7071b7780b1763ba7934e502bcf7b24fc3fabb8a; SHA remote cocok. GitHub melaporkan deployment Vercel dan Railway sukses.
- Pemeriksaan read-only live: halaman masuk HTTP 200, COOP same-origin-allow-popups, endpoint Google config HTTP 200/no-store dengan enabled:false, login password tetap terlihat dan tidak ada page error. Artinya source terbaru tersedia tetapi flag/Client ID Railway belum aktif; login/consent Google asli masih menunggu konfigurasi hosting pemilik. Hasil privat di .local/google-cloud-readonly.json; tidak membuat data cloud.

### 9 Desember 2026 — Google Identity Services dan penghubungan akun

- Pengguna memprioritaskan Google Login sebelum integrasi redesign. OAuth Client belum dibuat; Google default nonaktif melalui `GOOGLE_LOGIN_ENABLED=false`, dengan Client ID Web publik dari `GOOGLE_CLIENT_ID`. Alur GIS popup tidak memakai client secret, access token Google, atau callback redirect server. Panduan konkret ada di `docs/google-login.md`.
- Menambahkan verifier resmi Google (signature/issuer/audience/waktu/email verified), nonce 256 bit terikat sesi sekali pakai lima menit, config publik no-store, POST login/link + CSRF, rotasi sesi/CSRF setelah Google login, dan pembersihan challenge. Token tidak disimpan di URL/database/browser storage. Identitas berdasarkan subject stabil; payload role dan perubahan profil Google tidak menimpa akun lokal.
- PostgreSQL V4 menambah `pengguna.google_subject` nullable, UNIQUE dan CHECK non-kosong. Transaksi/constraint mencegah duplikasi login/link bersamaan; akun baru selalu PENGGUNA dengan hash password acak yang tidak dibagikan. Email akun lama tidak digabung otomatis: login password dahulu lalu hubungkan Google dengan email sama. Linking mempertahankan ID/hash/role; akun nonaktif ditolak. SQL V1–V3 dan arsip MySQL tidak diedit.
- React memuat tombol resmi GIS hanya saat diaktifkan, menyediakan loading/error/retry, mempertahankan form password, memperbarui CSRF setelah Google login, meneruskan next internal, dan menampilkan status linked. Tautan pengaturan akun tersedia dari Laporan Saya. Proxy Vercel tetap ke Railway semula; header COOP mendukung popup. Redesign tetap terpisah dan foto/upload belum dibuat.
- Seluruh 81 tes Java lulus, 0 gagal/error/skip, dengan JDK 21/PostgreSQL uji baru loopback port 15439. Setelah status linked disempurnakan, 22 tes Google diulang dan lulus; JAR final terbentuk. RSA lokal menguji token/claims; HTTP nyata memakai mock verifier Google. Upgrade V1–V4 mempertahankan data lama dan memeriksa constraint baru.
- Lima tes API client, build frontend, serta 12 skenario Chrome lulus: tujuh alur lama dengan backend/DB nyata dan lima UI Google memakai mock script/provider/API. Format dengan `--end-of-line auto` lulus; npm check default memperingatkan 12 file baseline CRLF Windows, tanpa menormalisasi file yang tidak terkait. Rincian dan keterbatasan ada di `docs/uas/verifikasi.md`.
- Perubahan dikerjakan/diuji pada salinan kerja dari repo e86ce14, kemudian disinkronkan ke folder IDE asli `C:/Users/ASUS/PROJEKUASOOPSMT3` setelah memeriksa base/status bersih. `.env`, kredensial produksi, database cloud, dan variabel hosting tidak disentuh. Belum commit/push/deploy fitur ini atau menguji consent/popup Google nyata; berikutnya pemilik membuat OAuth Client, mengisi env Railway, lalu penerapan dan uji Google live.

### 9 Desember 2026 — Preview desain terpisah berdasarkan video pengguna

- Pengguna meminta desain ditinjau terlebih dahulu dan menjadikan video WhatsApp sebagai referensi. Source yang benar diambil dari `Fathir-Ahmad-Fabiansyah/projekpbo` ke salinan kerja terpisah karena workspace sesi sebelumnya masih Organization Inventory. Tidak mengubah deployment live atau source aplikasi produksi.
- Menambahkan `design-preview/` berupa HTML/CSS/JavaScript mandiri: beranda, katalog, detail, form laporan, masuk/daftar, dan panduan. Warna olive/cream serta font lokal dipertahankan; hero berlapis dan perpindahan komposisi/warna mengikuti karakter video. Pencarian, filter, empty state, dialog klaim, menu seluler, dan form dapat dicoba sebagai simulasi.
- Pengguna kemudian meminta area gambar dikosongkan dan akan memakai foto barang asli. Semua slot foto memakai placeholder, tanpa ilustrasi atau gambar generatif. Katalog berisi data contoh berlabel untuk review, bukan response API atau laporan produksi. Google Login serta upload/storage foto dicatat sebagai tahap lanjutan; tidak diterapkan pada pekerjaan desain ini.
- Artefak `design-preview/` tetap berada di salinan kerja terpisah yang disebut di atas, bukan bagian source frontend produksi.
- Chrome lokal: 19 pemeriksaan lulus, termasuk tujuh route pada 320/390/768/1024/1440 px tanpa overflow horizontal, menu/filter, dialog Escape dan fokus, simulasi form, FAQ, dan reduced motion. Tidak ada page error atau request API/eksternal. Screenshot serta rincian hasil ada di `design-preview/`; verifikasi ini bukan uji backend atau validasi usability pengguna nyata.
- `backend/`, `frontend/`, SecurityConfig, kontrak API, cookie/session/CSRF, `frontend/vercel.json`, Railway/database tidak diubah. Tidak menjalankan smoke cloud yang membuat data, commit, push, atau deployment. Berikutnya: review desain oleh pengguna sebelum integrasi ke React.

### 3 Desember 2026 — Perbaikan validasi rewrite pada impor Vercel

- Screenshot pengguna menunjukkan impor `main`/`frontend` ditolak dengan `Invalid request: rewrites[0] missing required property destination`. Ekspor `vercel.ts` sebelumnya sudah dievaluasi Node lokal, tetapi pemeriksaan lokal itu tidak membuktikan proses impor Vercel menerima konfigurasi dinamis tersebut. Penyebab internal parser/importer tidak diklaim sudah terbukti.
- Mengganti `frontend/vercel.ts` dengan satu `frontend/vercel.json` statis. Destination ditulis lengkap ke origin HTTPS Railway yang sudah berhasil diperiksa, dengan suffix `/api/:path*`; header API `private, no-store`, preset Vite, perintah build/install dan folder dist dipertahankan. `FOUNDLY_BACKEND_ORIGIN` tidak lagi diperlukan; jika origin backend berganti, destination JSON perlu diperbarui.
- Pengecekan `VITE_API_URL` saat build dipindahkan ke `vite.config.js` menggunakan loadEnv agar browser produksi tetap menggunakan `/api` satu origin. Override URL untuk pengembangan lokal tetap tersedia. Memperbarui perintah pemeriksaan format dan panduan aktif. Tidak mengubah source Java, migrasi, database, tampilan, cookie atau CSRF.
- Pemeriksaan format, 4 tes API client dan build frontend normal lulus. Build dengan `VITE_API_URL` lintas origin sengaja diuji dan ditolak oleh guard baru. Seluruh properti yang dipakai dalam JSON lulus terhadap definisi field pada schema resmi Vercel, dan salinan config tanpa destination ditolak (mereproduksi bentuk error pengguna). Schema resmi lengkap tidak lolos meta-validasi draft-04 karena exclusiveMinimum numerik pada field fungsi eksperimental yang tidak dipakai; pemeriksaan memakai definisi asli untuk seluruh field konfigurasi kita, tanpa mengubah constraint-nya. Ini bukan klaim bahwa proses impor Vercel sudah diuji langsung.
- Perbaikan source dan panduan dikirim ke GitHub sesuai izin sebelumnya. Java/backend/database tidak berubah; tidak mengulang suite backend untuk perubahan konfigurasi frontend ini. Impor/deployment Vercel serta uji login web cloud belum dinyatakan berhasil; langkah berikutnya adalah membuka ulang impor dengan source terbaru, lalu menetapkan FRONTEND_ORIGIN Railway ke domain web yang benar.

### 3 Desember 2026 — Backend Railway Online dan penyesuaian Vercel

- Pengguna beralih dari Render karena alur akunnya meminta kartu; memilih trial Railway dengan kredit US$5/maksimal 30 hari. Neon sempat direkomendasikan sebagai opsi, tetapi screenshot aktual menunjukkan PostgreSQL `foundly-db` dan `foundly-api` berada pada project Railway yang sama. Database tersebut dipertahankan, tidak membuat database pengganti. Batas kredit/trial bukan jaminan layanan gratis selalu aktif.
- Build pertama memakai Railpack pada root repository. Setelah pengguna mengatur Root Directory `/backend`, build Docker Java 21 lulus. Log startup kemudian membuktikan kegagalan `Connection to localhost:5432 refused` pada profile `render`; instruksi perbaikan memakai `SPRING_DATASOURCE_URL`, username dan password yang merujuk `foundly-db.PG*`, ditambah `FRONTEND_ORIGIN` sementara ke domain API. Nama profile lama dipertahankan karena konfigurasi datasource dapat ditimpa environment.
- Pengguna melaporkan menimpa seluruh RAW Editor dengan empat variabel tersebut. Screenshot sesudahnya menunjukkan backend dan database Online. Daftar variabel lama tidak tersedia; tidak mengarang pemulihannya atau menimpa ulang konfigurasi yang sudah bekerja. Tidak menghapus data, mengubah Java, domain, migrasi atau role akun. Google Login masih pembahasan, belum diterapkan.
- Untuk permintaan melanjutkan ke Vercel, `frontend/vercel.ts` kini menerima origin HTTPS `*.up.railway.app` selain Render, tetap menolak kredensial, port, path, query dan fragment. Proxy `/api` satu origin, cookie/session/CSRF, dan tampilan React dipertahankan. Pemeriksaan format, 4 tes API client dan build frontend lulus. Evaluasi konfigurasi Node menerima origin Railway/Render serta menolak tujuh contoh URL tidak valid. Backend/Java tidak diubah dan suite backend tidak diulang untuk perubahan routing frontend ini.
- GET publik `https://foundly-api-production-520149d3.up.railway.app/api/health` berhasil diverifikasi HTTP 200/status UP dari lingkungan lokal dengan akses jaringan. Katalog `/api/laporan?size=1` menghasilkan HTTP 200 dengan 0 laporan, dan `/api/auth/csrf` menghasilkan HTTP 200 serta cookie FOUNDLY_SESSION HttpOnly/Secure. Nilai cookie/token tidak dicetak; tidak membuat akun/laporan atau mengubah data cloud pada probe ini.
- Panduan deploy dan README diperbarui untuk jalur Railway yang benar, variable reference PostgreSQL, import Vercel folder `frontend`, environment `FOUNDLY_BACKEND_ORIGIN` dan penggantian `FRONTEND_ORIGIN` setelah domain web tersedia. Penyesuaian source dikirim ke repository GitHub pengguna dalam pekerjaan ini. Belum ada URL Vercel atau klaim integrasi browser cloud lulus. Langkah berikutnya adalah deploy web dan uji login/CSRF melalui domain Vercel aktual.

### 3 Desember 2026 — Integrasi lokal dan persiapan Render/Vercel, pengiriman GitHub

- Pengguna meminta integrasi lebih dahulu, penyempurnaan tampilan belakangan. Target memakai React yang sudah ada di Vercel dan backend Java 21/PostgreSQL di Render Free. Pengguna kemudian secara eksplisit mengizinkan commit/push ke `Fathir-Ahmad-Fabiansyah/projekpbo`. Repository tujuan diperiksa masih kosong, dan akses pemilik terverifikasi. Remote lama akan dipertahankan sebagai referensi; tidak melakukan merge/force push.
- Menambahkan Dockerfile multi-stage JDK/JRE 21, build context allowlist, profile `render` dengan bind `0.0.0.0`, port environment, TLS PostgreSQL dan cookie Secure, serta Blueprint dengan backend/database `plan: free` dalam region yang sama. Database tidak membuka koneksi eksternal; kredensial dirujuk dari Render, tidak ditanam pada frontend.
- Browser kini memakai `/api` pada origin web. Proxy Vite meneruskan request lokal ke Java; `frontend/vercel.ts` menyiapkan rewrite ke origin HTTPS Render dari `FOUNDLY_BACKEND_ORIGIN`, tanpa cache API. Konfigurasi Vercel menolak URL berkredensial/path serta `VITE_API_URL` yang dapat memisahkan origin cookie. CSRF, SameSite=Lax, domain PBO, API dan tampilan dipertahankan.
- Verifikasi source ini pada Java 21/PostgreSQL 18: `clean verify` offline dengan server UTC lulus 58 tes (0 gagal/error/skip), 4 tes API client dan build/check frontend lulus. Tujuh skenario Chrome lulus melalui proxy satu origin (31,6 detik), termasuk alur penyerahan dan pemeriksaan CORS/CSRF/hostname. Bukti tersimpan di `docs/uas/bukti/integrasi/`.
- Profile `render` dijalankan dari JAR dengan JDBC `sslmode=require` menuju instance PostgreSQL uji yang diberi TLS sementara. Lima koneksi JDBC teramati memakai TLS; smoke Chrome HTTPS pada build frontend lulus (cookie Secure/HttpOnly/Lax, CSRF, refresh, simpan laporan, privasi dan logout). Konfigurasi TLS uji dipulihkan, proses profile dan preview HTTPS dihentikan. Simulasi Java MaxRAM 512 MiB memiliki working set 379 MiB setelah smoke; ini bukan jaminan kapasitas/beban Render.
- Menambahkan panduan `docs/uas/deploy-render-vercel.md`, smoke `npm run test:cloud`, serta workflow GitHub untuk backend/Testcontainers, build Docker dan frontend. Docker tidak tersedia lokal; build image kemudian berhasil pada GitHub Actions. Alat/data `.local/`, `.env`, JDK portabel dan cache tidak dipublikasikan. Password contoh arsip setup MySQL diganti placeholder; data MySQL tetap dipertahankan. Paket source kini mengikutkan konfigurasi deploy dan skrip menjalankan. `demo-lokal.ps1` memakai `.Kill()` sesudah pemeriksaan identitas proses karena `Stop-Process` menghasilkan error pada environment ini.
- `render.yaml` lulus validasi JSON Schema resmi Render (draft 2020-12); konfigurasi `vercel.ts` berhasil dievaluasi Node dengan origin uji. Akses akun Render/Vercel belum terhubung, sehingga resource cloud belum dibuat dan URL publik belum tersedia. Bootstrap petugas cloud perlu dijalankan sekali lalu profil/kredensial bootstrap dinonaktifkan sebelum penggunaan normal. Render Free Postgres berakhir 30 hari setelah dibuat.
- Commit implementasi `32043b4` berhasil dipush ke `origin/main` repository `Fathir-Ahmad-Fabiansyah/projekpbo`; SHA remote diverifikasi sama. Remote lama disimpan sebagai `upstream`. Sebanyak 188 berkas source/dokumentasi/aset (~10,63 MiB) tersedia, tanpa file environment rahasia, data, cache atau JDK. Riwayat lama dipertahankan, termasuk author `adrianfirmansyah24` pada `ea912bf` dan dua commit `openhands`; pengguna kemudian menanyakan nama Adrian pada kontributor. Tidak mengubah author atau menghapus riwayat tersebut. Commit baru memakai identitas Git pengguna yang sudah dikonfigurasi lokal.
- [GitHub Actions run 1](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/47129929464) pada `32043b4` selesai sukses: 58 tes PostgreSQL Testcontainers (0 gagal/error/skip), build image Docker Java 21, pemeriksaan format, 4 tes API client dan build frontend. Source executable tidak berubah setelah verifikasi ini; commit penutup hanya mencatat hasil. Tidak mengklaim Render/Vercel telah live.
- Semua proses uji milik pekerjaan ini sudah dihentikan; port 8081/8082/5173/5443/15432 tidak mendengarkan, data dipertahankan. Instance MySQL lama/proyek lain tidak dihentikan. Diff dan tautan Markdown lokal diperiksa. Langkah berikutnya: hubungkan akun Render/Vercel, tetapkan domain frontend/backend aktual, deploy resource Free, bootstrap petugas sekali, lalu uji pada URL cloud.

### 3 Desember 2026 — Peralihan database ke PostgreSQL

- Pengguna menyetujui PostgreSQL untuk rencana Render dan meminta perubahan SQL terlebih dahulu, sambil mempertahankan Java 21, konsep PBO/rubrik, aturan bisnis serta kontrak API/frontend. Tidak mengubah layanan cloud atau melakukan commit/push/publikasi.
- Menambahkan SQL PostgreSQL V1/V2/V3 di db/postgresql dan mengarahkan Flyway hanya ke lokasi tersebut. Mengganti dependency JDBC/Flyway/Testcontainers ke PostgreSQL, identity/timestamp/index/ALTER serta trigger simulasi rollback. Partial unique index mempertahankan satu persetujuan per temuan dan satu klaim aktif per pengaju. Compose memakai volume PostgreSQL baru. SQL MySQL lama tidak diedit; ini database PostgreSQL baru, bukan klaim data MySQL sudah dipindahkan.
- Semua class domain, DTO, service, controller, exception, serta signature method/parameter API tetap sama. Dari 62 hash file produksi/SQL lama, 60 sama; hanya query LaporanRepository dan teks nama database pada DemoPBO berubah. Query lama sempat gagal pada COUNT dengan filter null PostgreSQL (42P18); COALESCE membetulkan inferensi tipe tanpa mengubah filter. Tes HTTP diperkuat agar kegagalan query terdeteksi langsung.
- PostgreSQL 18.7 portabel resmi disiapkan di .local melalui ZIP EDB (komponen runtime saja, ukuran/CRC 1.539 file diperiksa), server loopback 15432 dan datadir terpisah. Skrip test-postgres.ps1 memeriksa identitas proses; demo-lokal.ps1 memakai postgres-demo-config.json baru. Helper backend memilih/memeriksa JDK 21, bukan JDK 27 historis. .env/MySQL lama dipertahankan. Backend MySQL lama sempat mengunci JAR; hanya proses demo Foundly dengan executable dan waktu mulai yang cocok dihentikan agar JAR baru bisa dibentuk.
- Clean verify pada Java 21/PostgreSQL 18.7/JVM UTC berhasil: 58 tes, 0 gagal/error/skip, 48,017 detik; JAR terbentuk. Rincian 16 domain, 26 HTTP, 15 alur, 1 upgrade PostgreSQL. Seluruh 57 skenario sebelumnya tetap ada dan satu tes baru memeriksa constraint klaim aktif langsung di DB dan pengajuan setelah batal. Konflik bersamaan, version dan rollback tetap diuji. Default Testcontainers PostgreSQL sudah dikompilasi, belum dieksekusi karena Docker tidak tersedia.
- DemoPBO exit 0. Check/build frontend dan 4 tes API client lulus; 7 skenario Chrome dengan Java/PostgreSQL nyata lulus (29,1 detik). Data awal uji disiapkan lewat API pada DB demo baru agar katalog/paginasi independen dari data MySQL historis. Bukti baru disimpan di docs/uas/bukti/postgresql; screenshot November dipertahankan.
- Restart backend dan PostgreSQL memakai data yang sama menghasilkan snapshot identik: 10 laporan, 4 klaim, 8 bukti, 1 penyerahan beserta seluruh status/Flyway V1–V3. Health UP, login petugas 200 dan katalog terbaca kembali. README, ERD, panduan, laporan, matriks, penjelasan kode dan verifikasi diperbarui. HTML/PDF slide menyebut PostgreSQL; 10 slide dan navigasinya diverifikasi. ZIP source lama belum dibuat ulang.
- Render belum dibuat/diaktifkan; TLS dan integrasi cookie/CSRF lintas Vercel/Render masih memerlukan verifikasi cloud. Langkah berikutnya: review frontend oleh pengguna, lalu persiapan dan uji deploy Render/Vercel. Nama/NIM/kontribusi/video/pengumpulan tetap tindakan kelompok.
- Pemeriksaan akhir: sintaks PowerShell, git diff --check, tautan Markdown lokal dan jumlah 10 halaman PDF valid. Backend/Vite/PostgreSQL uji milik pekerjaan ini dihentikan, port 8081/5173/15432 tidak mendengarkan; data dipertahankan. MySQL lama port 13317 sudah aktif saat awal pekerjaan dan tetap dibiarkan aktif. Backend MySQL lama yang dihentikan untuk membangun JAR tidak dinyalakan kembali dengan driver baru; panduan aktif sekarang memakai skrip PostgreSQL. Tidak commit/push/merge/publikasi atau mengubah database/proses proyek lain.

### 27 November 2026 — Frontend React berdasarkan desain Figma

- Pengguna meminta melanjutkan implementasi frontend sesudah akses Figma berhasil. File rbIK49XQSjpxrnYq10XION dapat dibaca melalui koneksi Figma; seluruh layar utama dan screenshot diambil dengan design-to-code. Memeriksa 147 node interaktif serta tiga titik awal alur melalui data reactions; ini pemeriksaan koneksi prototype, bukan klaim telah menjalankan Present di browser cloud. Browser cloud tetap tidak tersedia pada sesi ini.
- Arah visual mengikuti Figma: zaitun/krem, judul Playfair Display, teks DM Sans, navigasi horizontal, katalog dan panel petugas. Panduan anti-slop digunakan sebagai filter selama implementasi. Statistik dan status memakai data API; foto ilustrasi beranda dibedakan dari data barang. Tidak mengarang unit penitipan resmi, identitas petugas, atau statistik.
- Implementasi tetap React + CSS pada frontend yang sudah ada, dengan API Java/session/CSRF yang sama. Menambahkan beranda dan alur sistem, menyusun ulang akun/katalog/form/detail/klaim/laporan saya/petugas/riwayat sesuai Figma. Bukti teks 1–5, pemisahan data privat dan proses Java dipertahankan. Foto laporan/upload, NIM/NIP, filter waktu, dan role penemu terpisah belum didukung backend; tidak membuat kontrol palsu atau role tambahan. Tidak commit/push/publikasi dan tidak mengganti Java.
- Empat gambar ilustrasi dan enam SVG asli Figma serta enam file font dilayani lokal; lisensi font ikut disimpan. Tidak memakai URL aset Figma sementara pada runtime. Foto laporan diberi penanda kategori, avatar memakai inisial akun dan angka ringkasan memakai total API. Frame detail kosong memakai isi Main terpisah; aksi petugas menjalankan pemeriksaan backend, bukan reaction Figma yang menuju status pengguna.
- Tes menemukan race perpindahan tab petugas yang membaca data klaim lama sebagai penitipan dan merusak render. useLoad/useCollection kini mengikat data dengan path/versi request dan membatalkan request lama. Router menangani query pada route yang sama; menu mobile mengembalikan fokus ketika Escape. Kontras bantuan radio diperbaiki dari 4,26:1 ke 5,06:1.
- Verifikasi frontend akhir pada Chrome lokal/Java 21/MySQL 8.4.13: check format dan build lulus, 4 tes API client serta 7 skenario browser lulus (29,4 detik, 0 gagal/skip). Cakupan: full flow hingga penyerahan, klaim duplikat/privasi, penolakan/pembatalan, bukti tambah/hapus, pencarian/reset/paginasi, clipboard/FAQ/navigasi, dua hostname/CSRF/cookie, keadaan gagal/expired serta desktop/mobile. Publik diperiksa pada 320/390/768/1440px, proses privat tambahan pada 320px. Audit render sembilan route tanpa uncaught JavaScript error. Suite backend 57 tes tidak diulang pada pekerjaan frontend; memakai JAR hasil verifikasi backend sebelumnya.
- Bukti baru ada di docs/uas/bukti/figma; screenshot lama dipertahankan. README, panduan, laporan, matriks dan verifikasi diperbarui, termasuk penyesuaian terhadap Figma dan Delivery Gate anti-slop. Present browser cloud belum diuji. Nama/NIM/kontribusi, finalisasi slide/laporan, rekaman semua anggota dan pengumpulan tetap pekerjaan manusia. ZIP/PDF slide lama belum dibuat ulang.
- Pemeriksaan akhir: git diff --check dan tautan Markdown lokal lulus. Backend demo/MySQL uji dihentikan melalui skrip pemeriksaan identitas proses; Vite dihentikan melalui sesi terminal milik pekerjaan ini. Port 8081/5173/13317 tidak mendengarkan, data dipertahankan. Tidak mengubah versi Java, commit, push, merge atau publikasi. Langkah berikutnya adalah peninjauan kelompok dan finalisasi artefak UAS.

### 27 November 2026 — Penyempurnaan backend berdasarkan PDF UAS

- Pengguna meminta melengkapi backend terlebih dahulu. Instruksi ini mengizinkan perubahan source backend; frontend yang sudah ada dipertahankan. Tidak mengganti Java 21, commit, push, merge, atau publikasi.
- PDF UAS dua halaman dibaca langsung pada audit sebelumnya. Fokus rubrik backend: class domain/relasi, minimal tiga SOLID, encapsulation/inheritance/polymorphism, abstract class/interface, exception handling dan collection. Kebutuhan GUI, kontribusi kelompok, dan video tetap pekerjaan terpisah; izin web tetap berdasarkan konfirmasi pengguna.
- Pemeriksaan lanjutan menemukan batas panjang serta waktu kejadian belum dijaga seluruhnya oleh constructor domain; GET /api/auth/me masih mengembalikan snapshot akun saat login. Tes regresi sebelum perbaikan membuktikan lima kegagalan (empat validasi domain dan satu identitas akun lama), bukan tes yang dilewati.
- Constructor Barang, Laporan, dan Pengguna kini memeriksa batas panjang sebelum object dapat dipakai. Laporan memeriksa waktu masa depan dalam Asia/Jakarta; pemeriksaan waktu dipindahkan dari annotation DTO yang mengikuti zona server. Normalisasi email menolak null/kosong dan hasil lebih dari 255 karakter. PenggunaService.akunAktif membaca akun aktif dari database untuk GET /api/auth/me; akun nonaktif mendapat 403. Authority session tetap membutuhkan login ulang untuk hak baru.
- Source akhir pada JDK 21/MySQL 8.4.13: clean verify offline dengan user.timezone=UTC berhasil, 57 tes lulus, 0 gagal/error/skip (16 domain, 26 HTTP, 14 alur, 1 upgrade). Seluruh 49 skenario lama dipertahankan; 8 skenario baru mencakup batas domain, akun terkini/nonaktif dan waktu WIB saat server UTC. JAR berhasil dibentuk. Tidak mengubah migrasi atau database pengembangan.
- Memperbarui matriks kepatuhan, laporan, penjelasan constructor, kontrak API dan catatan verifikasi. Hasil frontend/browser tetap historis 21 November; pekerjaan GUI final, identitas/kontribusi anggota dan video belum diselesaikan oleh pekerjaan backend ini. Paket ZIP lama belum memuat perubahan 27 November.
- DemoPBO dari JAR akhir berhasil (exit 0), termasuk tiga override, penolakan bukti kosong, status selesai dan penolakan penyerahan ulang. MySQL uji dihentikan kembali melalui skrip pemeriksaan identitas proses; data dipertahankan. Port 8081/5173/13317 tidak mendengarkan pada akhir pekerjaan. Diff dan tautan Markdown lokal diperiksa; Java 21 dan migrasi V1/V2 dipertahankan. Langkah berikutnya adalah penyusunan/review frontend; source ZIP perlu dibuat ulang saat artefak pengumpulan difinalisasi.

### 21 November 2026 — Implementasi UAS web dan verifikasi alur inti

- Audit lokal: branch `main`, HEAD `ea912bf`, bukan commit review `92deb0f`. Perubahan filter laporan pada controller/repository/service/test, README, AGENTS, serta skrip Windows/JDK lokal sudah ada sebelum pekerjaan ini dan dipertahankan.
- Enam class domain, interface keamanan/repository, collection, dan pemanggilan polymorphic pada `LaporanResponse.dari()` sudah tersedia. Frontend, klaim/bukti, penerimaan penitipan, dan penyerahan belum ada saat audit.
- Rubrik lengkap kini diberikan pengguna. Minimal tiga layar web, tiga prinsip SOLID, class diagram, dokumentasi dan demo perlu dipetakan ke bukti aktual. Tenggat dari naskah pengguna: 18 Desember 2026 pukul 23.59 WIB; video/pembagian anggota memerlukan tindakan manusia.
- Menambahkan matriks audit awal `docs/uas/matriks-kepatuhan.md`. Mengabaikan dependensi frontend dan direktori `.local/` untuk alat/data uji terisolasi. Tidak mengubah V1/V2 atau database pengembangan.
- Verifikasi awal belum lulus: Maven sandbox mengarah ke cache yang tidak dapat ditulis; setelah lokasi cache diperjelas, `clean verify` offline menemukan POM/dependensi plugin cache tidak lengkap. Docker belum ditemukan. Ini kendala lingkungan, bukan hasil tes lulus.
- Prioritas berdasarkan prompt baru: alur penitipan → klaim berbukti teks → pemeriksaan → keputusan → penyerahan dan GUI. Upload/lampiran, saran komunitas, serta filter lanjutan tetap rencana produk dan bukan syarat eksplisit rubrik.
- Implementasi awal alur inti ditulis: entity `Klaim`, `BuktiKlaim`, `Penyerahan`, method transisi laporan/klaim, DTO privat petugas, service/controller/repository, dan migrasi baru V3. V1/V2 tidak diedit. Bukti saat ini teks 1–5 entri; metadata penitipan privat tersimpan pada laporan.
- Semua penulis klaim mengunci laporan temuan terlebih dahulu (`PESSIMISTIC_WRITE`), disertai version dan generated unique index untuk satu persetujuan/temuan serta satu klaim aktif/pengaju. Penyerahan dan penutupan klaim lain berada dalam satu transaksi. Status tes/migrasi masih menunggu eksekusi, belum dinyatakan lulus.
- Bootstrap petugas memakai profile opt-in `bootstrap-petugas` dan kredensial environment, tanpa password bawaan atau endpoint promosi publik. Role/keaktifan untuk proses privat dibaca kembali dari database.
- JDK 21 Azul dan MySQL 8.4.13 portabel disiapkan pada `.local/` yang diabaikan Git. Instance uji terpisah di loopback port 13317; MariaDB/proses lain yang sudah berjalan tidak diubah. Jalur Testcontainers `clean verify` memang gagal karena Docker tidak ada, tanpa skip tes.
- Tes database kini mendukung opt-in `FOUNDLY_TEST_DB_URL` dengan nama baru `foundly_uas_test_<unik>`. Default tetap MySQL Testcontainers. Isi skenario lama dipertahankan; 24 tes HTTP lama (termasuk perubahan filter lokal) + 10 tes domain baru telah lulus pada JDK 21/MySQL 8.4.13 (34, nol gagal/error/skip). Ini verifikasi antara, bukan hasil suite final.
- Frontend React + CSS ditambahkan pada `frontend/`, dengan Vite sebagai pilihan implementasi (bukan aturan dosen), API client cookie/CSRF, layar akun, daftar/filter, formulir laporan, detail/klaim, aktivitas, petugas dan riwayat. Build frontend awal sudah lulus setelah koreksi sintaks; uji browser nyata masih menunggu.
- Demo terminal `DemoPBO` memakai domain produksi dan interface `PasswordEncoder` yang memang dipakai aplikasi. Tidak menambahkan interface bisnis pajangan atau strategi pencocokan tanpa fitur nyata.
- Verifikasi lengkap backend dengan Java 21: `mvnw.cmd -U -B ... clean verify` berhasil, 49 tes lulus, 0 gagal/error/skip, executable JAR terbentuk. Tes mencakup upgrade V1→V2→V3 dengan data lama, konflik persetujuan/penyerahan bersamaan, unique constraint, optimistic version, dan rollback insert penyerahan melalui trigger gagal pada database uji.
- Tes menemukan perbandingan identitas akun melalui field pada lazy proxy JPA yang keliru menolak kehilangan pendukung. `Pengguna.samaDengan()` diperbaiki memakai getter ID; alur HTTP lengkap kemudian lulus. Record login/registrasi menyembunyikan kredensial pada toString.
- Frontend memiliki 4 tes API client lulus dan 4 skenario Chrome headless lulus dengan backend/MySQL nyata, termasuk laporan→penitipan→klaim→keputusan→penyerahan, validasi, privasi, sesi berakhir, CORS credentials, cookie HttpOnly/SameSite, CSRF, dan kedua hostname. Label form diperbaiki untuk memisahkan nama dari bantuan dengan htmlFor/aria-describedby. Screenshot data fiktif disimpan pada `docs/uas/bukti/`.
- Menambahkan laporan UAS, class diagram implementasi, panduan menjalankan, kontrak API inti, dan bahan belajar sintaks Java di `docs/uas/`. Nama/NIM/kontribusi aktual anggota belum tersedia; bagian tersebut tetap berlabel perlu diisi, bukan data rekaan. README/ERD/dokumen tahap lama diselaraskan dengan V3 tanpa menghapus riwayat atau roadmap lampiran/saran.
- Menghentikan dan menyalakan ulang backend demo serta MySQL uji dengan data yang sama. Snapshot SQL identik (2 laporan, 1 klaim, 2 bukti, 1 penyerahan, status akhir dan Flyway V1–V3); GET setelah restart menghasilkan UP/SELESAI tanpa ciri privat. Tidak menghapus database/volume. Sesi server tetap memerlukan login ulang sesuai rancangan MVP.
- Setelah restart, 4 tes browser diulang: seluruhnya lulus (15,8 detik). Pemeriksaan format, 4 tes API client, dan build frontend juga lulus pada source final. Slide HTML dan PDF disiapkan; navigasi tombol/keyboard dieksekusi melalui Chrome. Slide dan skenario video adalah bahan kelompok, bukan rekaman seluruh anggota yang sudah selesai.
- Menambahkan skrip paket source dengan allowlist folder/file agar cache/JDK, target, dependensi, .env dan data demo tidak ikut. Nilai password pengembangan lama pada riwayat Markdown disembunyikan; catatan keputusan historis tetap dipertahankan. Tidak melakukan commit/push/merge/publikasi.
- Verifikasi dokumen: tautan Markdown lokal tidak rusak; PDF sepuluh halaman tersedia; `git diff --check` lulus. POM Java 21 serta isi V1/V2 tetap sama dengan HEAD. Nama/NIM/kontribusi dan video tetap tindakan manusia.
- Status layanan akhir: backend demo dan MySQL uji dihentikan melalui skrip dengan pemeriksaan identitas proses; Vite dihentikan melalui sesi terminal milik pekerjaan ini. Data uji/demo tetap tersimpan, tidak ada database atau volume yang dihapus. Layanan lama/proyek lain tidak dihentikan.
- `scripts/paket-uas.ps1` berhasil membuat ZIP lokal berisi 122 berkas source/dokumen. Pemeriksaan isi membuktikan Maven Wrapper/lockfile/slide ikut dan tidak ada .env asli, .local, JDK, target, node_modules, atau dist. Port 8081/5173/13317 sudah tidak mendengarkan pada akhir pekerjaan. ZIP tetap lokal di `.local/`; bukan pengumpulan LeADS atau publikasi.

### 19 November 2026 — Filter daftar laporan publik

- Menambahkan parameter opsional `kategori`, `kampus`, dan `area` pada `GET /api/laporan` agar pengguna bisa mempersempit pencarian barang. Kampus dan area mencocokkan sebagian teks tanpa membedakan huruf besar dan kecil. Filter dapat digabung dengan jenis, kata kunci, dan paginasi.
- Filter kategori memakai tipe subclass `Barang` yang sudah dipetakan JPA. Filter lokasi memakai kolom publik yang sudah ada. Migrasi database tidak diperlukan dan kontrak respons publik tetap melindungi ciri privat serta identitas pelapor.
- Memperluas tes integrasi untuk tiga kategori, kombinasi filter, paginasi, dan input kategori tidak valid. Kompilasi backend dan tes berhasil secara offline. Uji HTTP pada MariaDB XAMPP sementara yang terpisah memverifikasi tiga kategori, dua halaman hasil gabungan, pencarian lama, privasi respons, dan penolakan input tidak valid. Suite MySQL Testcontainers belum dijalankan karena Docker tidak tersedia di Windows ini.
- Menambahkan contoh request di `readme.md`. Filter waktu kejadian dan lampiran masih menjadi bagian pekerjaan V3 berikutnya.

### 12 November 2026 — Penyiapan environment lokal Windows (offline)

- Menyiapkan environment lokal di Windows untuk menjalankan backend Spring Boot Foundly sesuai permintaan pengguna, tanpa commit maupun push.
- Memeriksa ketersediaan tool di sistem pengguna: JDK 27 lokal berada di `oracleJdk-27/` dalam repositori, IntelliJ IDEA 2026.2.1 tersedia dengan JBR 25 dan Maven 3.9.16 terbundel, XAMPP tersedia di `C:\xampp` dengan MariaDB/MySQL 10.4.32, sedangkan Docker Desktop tidak terpasang di sistem Windows ini.
- Mengatasi kendala Maven Wrapper (`mvnw.cmd`) yang sebelumnya gagal akibat isolasi jaringan (mencoba mengunduh distribusi Maven): menyalin distribusi Maven terbundel dari IntelliJ IDEA ke cache Maven Wrapper (`~/.m2/wrapper/dists/apache-maven-3.10.0/...`). Hasilnya `mvnw.cmd` kini dapat berjalan sepenuhnya offline dengan JDK 27 lokal.
- Menyiapkan konfigurasi file `.env` di root proyek dari template `.env.example`: mengatur `PORT=8081`, `DB_PORT=3306` (port bawaan XAMPP MySQL), password lokal (nilainya disembunyikan dari catatan), `FRONTEND_ORIGIN=http://localhost:5173`, dan `SESSION_COOKIE_SECURE=false`. File `.env` berada dalam `.gitignore` dan tidak terlacak Git.
- Menyediakan file pembantu eksekusi lokal di Windows tanpa di-commit:
  - `run-backend.bat`: batch script praktis yang otomatis mendeteksi `oracleJdk-27`, menetapkan `JAVA_HOME`, dan menjalankan `mvnw.cmd spring-boot:run`.
  - `run-backend.ps1`: script PowerShell setara untuk pengguna terminal PowerShell.
  - `setup-mysql.sql`: script DDL/DCL untuk membuat database `foundly` dan user `foundly` dengan hak akses penuh bila pengguna menggunakan MySQL XAMPP.
- Verifikasi: kompilasi kode utama (`mvn compile`) dan kompilasi pengujian (`mvn test-compile`) berhasil 100% offline dengan status BUILD SUCCESS (0 failure, 0 error). Status Git dipastikan bersih dari commit maupun push.
- Keterbatasan: MySQL service belum aktif secara otomatis karena batasan akses sandbox; pengguna perlu menyalakan MySQL lewat XAMPP Control Panel dan mengeksekusi `setup-mysql.sql` satu kali sebelum menjalankan backend.

### 6 November 2026 — V2 autentikasi session dan kepemilikan laporan

- Pengguna menyetujui konsep peran/interaksi dan meminta melanjutkan database serta backend. Implementasi dibatasi pada tahap V2 agar perubahan dapat dipahami dan diuji sebelum fitur bisnis berikutnya.
- Menambahkan Spring Security dan dukungan tes keamanan. Autentikasi memakai session server, cookie `FOUNDLY_SESSION` HttpOnly/SameSite=Lax, timeout 30 menit, session ID rotation ketika login, CSRF aktif, dan CORS ber-credential untuk origin React yang dikonfigurasi. Cookie `Secure` dapat diaktifkan lewat environment saat HTTPS.
- Menambahkan entity/repository/service akun: `Pengguna`, `PeranPengguna`, `PenggunaRepository`, `PenggunaService`, principal dan `UserDetailsService`. Registrasi publik selalu membuat `PENGGUNA`, email dinormalisasi/unique, dan password di-hash BCrypt. Password/hash tidak masuk DTO response.
- Menambahkan endpoint `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, dan `POST /api/auth/logout`. Response 401/403 berbentuk JSON problem dan pesan login salah dibuat generik. Registrasi mengembalikan 201 tanpa header `Location` palsu karena belum ada endpoint publik untuk membaca pengguna berdasarkan ID.
- Menambahkan migrasi Flyway V2 untuk tabel `pengguna`, kepemilikan laporan melalui `pelapor_id`, timestamp, optimistic `version`, index, dan foreign key `RESTRICT`. Laporan V1 lama tidak dihapus; migrasi membuat akun `legacy@foundly.local` nonaktif hanya jika diperlukan lalu menghubungkan data lama kepadanya.
- Pembuatan `POST /api/laporan` sekarang wajib login dan mengambil ID pelapor dari session, bukan body request. GET daftar/detail tetap publik dan tidak membocorkan identitas pelapor maupun ciri privat.
- Memperluas tes integrasi menjadi 22 skenario: registrasi, normalisasi/duplikasi email, BCrypt/tidak bocornya hash, CSRF, login/session/logout, kredensial salah, otorisasi pembuatan laporan, kepemilikan, seluruh subclass barang, privasi, pencarian, validasi, dan 404. Hasil clean build: 22 lulus, 0 failure, 0 error, 0 skipped.
- Menerapkan V2 pada volume MySQL pengembangan yang sebelumnya berada di V1. Flyway berhasil mencapai versi 2; akun legacy nonaktif terbentuk; laporan contoh ID 1 berjenis `PENEMUAN` tetap ada dan terhubung ke akun tersebut. Backend Java 21 berhasil startup dan `GET /api/health` menghasilkan HTTP 200.
- Pengguna mengonfirmasi bantuan komunitas sebagai bagian arah produk. ERD target diperluas dari tujuh menjadi delapan tabel dengan `saran_kecocokan`; saran menghubungkan laporan kehilangan/temuan dan bersumber dari pengguna atau sistem, tetapi bukan klaim atau bukti kepemilikan. Tabel/API saran belum diimplementasikan dan direncanakan pada V4.
- Menambahkan `docs/tahap-2-autentikasi.md`, memperbarui ERD, konsep interaksi, README, dokumentasi V1, contoh environment, dan catatan aktif ini. Langkah berikutnya adalah V3 penyempurnaan laporan/lampiran, bukan langsung mengerjakan seluruh fitur sekaligus.
- Docker Desktop dan MySQL hanya dinyalakan selama verifikasi. Setelah dokumentasi dan pemeriksaan akhir selesai, keduanya dihentikan kembali agar tidak membebani laptop.
- Atas permintaan pengguna, seluruh perubahan V2 dipaketkan dan didorong ke `origin/main` pada repository `adrianfirmansyah24/PROJEKUASOOPSMT3`. Identitas commit repository-local menggunakan `adrianfirmansyah24` dan email no-reply GitHub; `.env` lokal tetap diabaikan dan tidak masuk commit.

### 6 November 2026 — Keputusan session cookie dan konsep interaksi komunitas

- Pengguna menyetujui autentikasi session cookie dan meminta penjelasan ulang mengenai peran petugas, pengguna, interaksi antarpengguna, dan anonimitas sebelum implementasi.
- Menambahkan `docs/konsep-peran-dan-interaksi.md`. Perubahan sesi ini hanya dokumentasi; tidak mengubah Java, migrasi database, Docker, atau data.
- Menetapkan konsep yang direkomendasikan: Foundly adalah pencarian berbasis komunitas dengan verifikasi dimediasi petugas. Satu role `PENGGUNA` dapat menjadi pelapor kehilangan, penemu, pemberi saran, atau pengaju klaim sesuai kasus.
- Menetapkan model privasi yang direkomendasikan: identitas pelapor anonim bagi pengguna lain, tetapi akun diketahui sistem dan dapat diakses petugas sesuai kebutuhan. Membaca laporan publik dapat tanpa login; membuat laporan, memberi saran, dan mengajukan klaim wajib login.
- Menetapkan petugas sebagai akun resmi unit kampus yang menerima barang, melihat data privat, memeriksa klaim, dan mencatat penyerahan. Petugas juga menangani administrasi operasional versi awal; belum ada role admin terpisah.
- Merekomendasikan interaksi tidak langsung melalui laporan dan `saran kecocokan`, tanpa chat atau pertukaran kontak pada MVP. Saran tidak sama dengan klaim dan tidak membuktikan kepemilikan.
- Saat sesi ini berakhir, `saran kecocokan` masih proposal. Pengguna kemudian mengonfirmasinya dan ERD direvisi dengan tabel kedelapan `saran_kecocokan`; tabel/API tersebut tetap belum diimplementasikan.
- Keputusan autentikasi: Spring Security session cookie, password BCrypt, cookie HttpOnly/SameSite, CSRF aktif, dan CORS credential untuk React. Penyimpanan session awal menggunakan mekanisme server Spring; sesi persisten lintas restart bukan kebutuhan MVP.
- README diperbarui agar menunjuk dokumentasi konsep ini. Verifikasi dokumentasi menggunakan `git diff --check`; Docker dan backend tetap mati.

### 6 November 2026 — Finalisasi ERD target

- Pengguna meminta memfinalisasi ERD sebelum implementasi berikutnya dan mewajibkan setiap perubahan dicatat dalam Markdown.
- Menambahkan `docs/erd.md` sebagai sumber rancangan database target. Tidak mengubah kode Java, migrasi V1, database lokal, container, atau data.
- Menetapkan tujuh tabel inti awal: `pengguna`, `barang`, `laporan`, `lampiran_laporan`, `klaim`, `bukti_klaim`, dan `penyerahan`, lengkap dengan key, cardinality, kamus data, aturan privasi, index, optimistic locking, dan kebijakan tanpa hard delete untuk data transaksi. Rancangan kemudian menjadi delapan tabel setelah `saran_kecocokan` dikonfirmasi.
- Menetapkan bahwa klaim wajib merujuk laporan penemuan dan opsional merujuk laporan kehilangan milik pengaju. Laporan kehilangan tidak menjadi syarat mengajukan klaim.
- Menetapkan alur status laporan kehilangan/penemuan dan klaim, termasuk pembatalan klaim disetujui sebelum penyerahan serta perubahan atomik saat penyerahan dicatat.
- Menetapkan dua peran akun: `PENGGUNA` dan `PETUGAS`; petugas menjalankan fungsi administrasi versi awal. Pendaftaran publik tidak dapat menentukan peran petugas.
- Menetapkan lampiran/bukti sebagai metadata file di MySQL; file fisik tidak disimpan sebagai BLOB. Penyedia storage diputuskan saat implementasi upload.
- Menetapkan rencana migrasi awal tanpa mengubah V1. Urutan terbaru setelah fitur saran dikonfirmasi adalah V2 pengguna/kepemilikan (selesai), V3 penyempurnaan laporan/lampiran, V4 saran kecocokan, V5 klaim/bukti, dan V6 penyerahan.
- Memperbarui README dan `docs/tahap-1.md` agar membedakan implementasi V1 dari ERD target.
- Hal yang tetap terbuka: session/token untuk login, storage file, daftar lokasi resmi, unit penitipan, serta pencocokan dengan rubrik lengkap dosen.
- Verifikasi dokumentasi dilakukan tanpa menyalakan Docker atau backend: memeriksa referensi file, sintaks dasar Mermaid ERD, dan `git diff --check`.

### 6 November 2026 — Persiapan dan push kode ke GitHub

- Pengguna meminta melakukan push ke remote GitHub `https://github.com/adrianfirmansyah24/PROJEKUASOOPSMT3`.
- Memeriksa keamanan dan privasi: file `.env` yang memuat password lokal dipastikan diabaikan oleh `.gitignore` dan tidak masuk ke index Git. Hanya `.env.example` yang berisi placeholder yang diunggah.
- Memperkuat `.gitignore` di root dengan menambahkan `target/` dan `*.log` agar artefak kompilasi dan log lokal tidak terbawa.
- Menyiapkan commit seluruh fondasi backend Java/Spring Boot, skrip migrasi Flyway V1, konfigurasi Docker Compose, dokumentasi tahap 1, dan `AGENTS.md`.
- Melakukan push commit ke branch `main` pada remote GitHub.

### 6 November 2026 — Menghentikan layanan lokal dan memperjelas cakupan

- Pengguna melaporkan laptop terasa berat dan meminta mematikan Docker serta penjelasan letak ERD/PBO.
- Menghentikan backend JAR yang dijalankan sesi sebelumnya dan MySQL Foundly melalui `docker compose stop mysql`. Volume dan laporan contoh dipertahankan.
- Memeriksa `docker ps`: tidak ada container aktif lain setelah Foundly dihentikan. `docker desktop stop --timeout 45` berhasil (exit 0) untuk membebaskan sumber daya mesin virtual. Status aktif pada catatan pengujian sebelumnya adalah historis; backend, MySQL Foundly, dan Docker Desktop sekarang dihentikan.
- Memperjelas status: implementasi masih tahap awal laporan, belum seluruh Foundly atau seluruh materi PBO. Empat pilar sudah dipakai pada class Barang/subclass dan pemetaan response API. Interface strategi buatan sendiri, overloading, DemoPBO, klaim, dan penyerahan masih menyusul.
- Skema dua tabel saat ini ditulis di `docs/tahap-1.md` dan SQL V1. Belum ada berkas gambar/diagram ERD visual lengkap. Relasi laporan.barang_id ke barang.id bersifat unik; setiap laporan wajib punya satu deskripsi barang, constraint database membatasi satu barang paling banyak dirujuk satu laporan.
- Selama belajar/membaca kode, Docker dan backend tidak perlu dinyalakan. Aktifkan kembali hanya saat pengujian API/database. Tidak menjalankan ulang build atau tes untuk penghentian layanan/dokumentasi ini.

### 6 November 2026 — MySQL Docker dan tahap awal laporan

- Menyalakan Docker Desktop sesuai izin pengguna. Menemukan proyek lain memakai port 3306/8080; Foundly memakai MySQL 3307 dan backend 8081 lewat .env. Tidak mengubah container proyek lain.
- Menambahkan compose.yaml: MySQL 8.4.13, database/user foundly, binding localhost, healthcheck SQL, restart policy, dan volume foundly_mysql_data. Password aplikasi/root acak dibuat di .env lokal (diabaikan Git), dengan .env.example sebagai template.
- Menambahkan Spring Data JPA, driver MySQL, Flyway, dan Testcontainers. Spring membaca .env root/backend; koneksi memakai user aplikasi. Skema dikelola migrasi SQL, Hibernate hanya validate, open-in-view dimatikan.
- Membuat migrasi V1 untuk barang dan laporan, relasi satu-ke-satu, foreign key, unique constraint, discriminator kategori, dan aturan konsistensi status awal. Perubahan status lanjutan harus disertai migrasi baru.
- Membuat abstract Barang dan subclass BarangElektronik/KartuIdentitas/BarangUmum dengan SINGLE_TABLE; constructor memakai super, atribut private, dan panduan klaim di-override. Laporan menentukan status awal tanpa setter umum.
- Menambahkan POST /api/laporan, GET /api/laporan, dan GET /api/laporan/{id}, lapisan controller/service/repository/DTO, transaksi, validasi, paginasi, filter jenis/kata kunci, serta custom exception HTTP 404 dan input error HTTP 400.
- Response publik tidak memuat ciri privat. Pencarian hanya pada nama/deskripsi publik. Panduan bukti dipanggil secara polymorphic dan bukan penentuan kepemilikan otomatis.
- Batas tahap: belum ada login/otorisasi, relasi pelapor, upload foto, update/delete, filter kategori/lokasi/waktu, daftar lokasi terkontrol, klaim, penyerahan, atau frontend. API diikat ke localhost; belum siap dipublikasikan. DemoPBO dan interface strategi pencocokan buatan sendiri menyusul.
- Menambahkan pengujian HTTP dengan container MySQL sementara terpisah, termasuk migrasi, penyimpanan/pembacaan semua subclass, privasi, filter/paginasi, validasi, dan 404. Data pengembangan tidak dibersihkan oleh tes.
- Memperbarui README, docs/tahap-1.md, dan contoh body JSON Postman/curl. Dokumen tahap mencatat skema awal, tanggung jawab class, dan pemetaan materi PBO yang sudah dipakai.
- Verifikasi: build bersih offline `./mvnw -o -B -Dmaven.repo.local=/tmp/foundly-maven/repository clean verify` berhasil (BUILD SUCCESS), 16 tes lulus, tanpa failure/error/skipped. Menggunakan JAVA_HOME Homebrew, MAVEN_USER_HOME=/tmp/foundly-maven, dan DOCKER_HOST socket Docker Desktop.
- Kendala verifikasi yang sudah ditangani: unduhan/ekstraksi pertama melewati timeout Testcontainers; menambahkan konfigurasi timeout pull serta startup untuk Docker Desktop lambat. Percobaan berikutnya menemukan class sintetis pengujian tidak lengkap; clean build menghasilkan ulang class tersebut dan seluruh tes kemudian lulus.
- MySQL pengembangan berstatus healthy; login user foundly dan SELECT DATABASE()/VERSION() berhasil. Backend JAR dijalankan pada 127.0.0.1:8081, log sementara di /tmp/foundly-backend.log. Migrasi V1 berhasil diterapkan ke database foundly.
- Percobaan API nyata: GET /api/health menghasilkan HTTP 200; POST menggunakan docs/laporan-contoh.json menghasilkan HTTP 201 dan laporan contoh ID 1 (headphone hitam). Response tidak memuat ciri privat. Satu data contoh ini sengaja dipertahankan agar pengguna bisa mencoba GET detail.
- Pemeriksaan persistensi: MySQL Foundly direstart, kembali healthy, dan query SQL membuktikan laporan ID 1 serta riwayat migrasi V1 tetap ada. GET detail ID 1 dan pencarian headphone setelah restart menghasilkan HTTP 200 dengan satu laporan dan tanpa ciri privat. Perintah Compose tidak menyentuh volume/container proyek lain. Validasi Compose dan git diff --check lulus.

### 6 November 2026 — Penegasan tujuan dan hubungan PBO dengan backend

- Pengguna menyetujui Java 21 dan meminta penjelasan lengkap serta penegasan arah proyek.
- PBO adalah pendekatan menyusun kode Java, bukan teknologi terpisah dari backend. Class domain PBO Foundly menjadi bagian backend Spring Boot dan dipakai oleh endpoint aplikasi.
- Tujuan produk: web barang hilang/temuan dengan verifikasi klaim oleh petugas dan pencatatan penyerahan di lingkungan UPN “Veteran” Jakarta.
- Tujuan akademik: empat pilar dan materi pendukung tampak pada class, method, aturan, dan skenario aplikasi yang benar-benar berjalan serta dapat dijelaskan pengguna.
- Alur teknis yang menjadi pedoman: React/Postman → controller → service → objek domain dan repository → MySQL, lalu response DTO kembali ke pemanggil. Domain menerapkan aturan objek; service mengatur otorisasi dan aturan lintas objek dalam transaksi yang sesuai.
- Spring Boot menyediakan infrastruktur web dan pengelolaan komponen; penggunaan annotation/framework saja tidak dianggap bukti lengkap penguasaan PBO.
- Rencana contoh yang dipakai aplikasi: panduan bukti klaim dipanggil melalui `Barang` dan di-override menurut subclass; perubahan status `Klaim` divalidasi melalui method; service memeriksa peran, ketersediaan barang, dan klaim yang sudah disetujui. Bukti tetap diperiksa petugas, bukan otomatis diputuskan dari panduan/kecocokan.
- `DemoPBO.java` kelak memakai class domain yang sama dengan backend, tanpa menyalin logika ke aplikasi contoh terpisah.
- Ruang lingkup tetap mengikuti fitur utama dan dua peran yang dibahas; detail formulir, status, ERD, serta lokasi penitipan masih perlu dimatangkan. Tidak menjamin seluruh rubrik semester tercakup sebelum modul lengkap tersedia.
- Urutan kerja: pahami fondasi yang sudah ada → matangkan model/aturan dan ERD → koneksi MySQL/JPA serta CRUD laporan → klaim/pemeriksaan/penyerahan dan otorisasi → integrasi React → demo serta pemetaan materi PBO. Login harus tersedia sebelum fitur berotorisasi dinyatakan selesai.
- Perubahan sesi ini hanya dokumentasi; belum menambahkan fitur bisnis. Verifikasi dokumentasi: `git diff --check`.

### 6 November 2026 — Fondasi backend Spring Boot

- Membuat `backend/` dari Spring Initializr resmi, Java 21 dan Spring Boot 4.1.2, dengan Maven Wrapper untuk macOS/Linux dan Windows.
- Menambahkan `HealthController` dan DTO `HealthResponse`: `GET /api/health` mengembalikan identitas aplikasi, status `UP`, dan pesan dalam JSON.
- Menambahkan konfigurasi port melalui `PORT` dengan default 8080; backend belum memerlukan MySQL agar tahap awal mudah dijalankan.
- Menambahkan uji integrasi yang menjalankan server pada port acak dan memeriksa HTTP 200, content type JSON, dan isi response health.
- Mengisi `readme.md` dengan prasyarat, cara menjalankan, contoh response, pengujian, struktur, serta penjelasan alur request.
- Menambahkan ignore file lokal/rahasia dan mengaktifkan dokumen ini sebagai catatan proyek.
- Java 21 tersedia di komputer pengembangan; Maven global tidak tersedia. macOS belum mendeteksi JDK lewat `java_home`, sehingga README mencantumkan cara mengatur `JAVA_HOME` untuk Homebrew.
- Memperbaiki versi parent POM hasil generator dari `4.1.2.RELEASE` menjadi `4.1.2`, sesuai artefak yang tersedia di Maven Central.
- Verifikasi: `./mvnw -B -Dmaven.repo.local=/tmp/foundly-maven/repository clean verify` dengan `JAVA_HOME` Homebrew dan `MAVEN_USER_HOME=/tmp/foundly-maven` berhasil (`BUILD SUCCESS`). Satu uji integrasi lulus tanpa failure/error; server nyata mengembalikan HTTP 200 dan JSON health yang diharapkan. JAR executable dihasilkan di `backend/target/foundly-0.0.1-SNAPSHOT.jar`.
- Cache Maven verifikasi disimpan di `/tmp` karena batas tulis lingkungan. Pemakaian normal di luar sandbox dapat menggunakan cache default. `git diff --check` juga lulus.
- Langkah berikutnya: jelaskan file fondasi kepada pengguna, lalu rancang skema data dan konfigurasi MySQL/JPA sebelum CRUD laporan.
