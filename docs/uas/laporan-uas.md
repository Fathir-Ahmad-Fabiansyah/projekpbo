# Foundly — Laporan proyek UAS Pemrograman Berorientasi Objek

FIK UPN “Veteran” Jakarta · semester ganjil 2026/2027 · draf diperbarui untuk peralihan PostgreSQL, 3 Desember 2026; hasil pengujian dibedakan menurut tanggal.

**Status dokumen:** narasi teknis sudah disusun berdasarkan kode dan hasil pengujian yang dicatat di [verifikasi](verifikasi.md). Identitas kelompok, pembagian kontribusi aktual, pengesahan izin jika diminta dosen, serta finalisasi format pengumpulan perlu dilengkapi manusia. Ini bukan klaim laporan kelompok sudah disahkan.

## Identitas dan pembagian tugas

Kelompok berisi 3–4 mahasiswa. Belum ada nama/NIM atau pembagian aktual yang diberikan. Isi tabel berdasarkan pekerjaan yang benar-benar dilakukan, termasuk pemahaman/pengujian terhadap kode berbantuan Codex; jangan menganggap usulan pembagian sebagai riwayat kontribusi.

| Anggota | Nama / NIM | Kontribusi aktual dan file yang dipahami | Bagian presentasi |
| --- | --- | --- | --- |
| 1 | Perlu diisi kelompok | Perlu diisi kelompok | Perlu diisi kelompok |
| 2 | Perlu diisi kelompok | Perlu diisi kelompok | Perlu diisi kelompok |
| 3 | Perlu diisi kelompok | Perlu diisi kelompok | Perlu diisi kelompok |
| 4 (jika ada) | Perlu diisi kelompok | Perlu diisi kelompok | Perlu diisi kelompok |

Semua anggota wajib memahami seluruh bagian, bukan hanya file yang ditulis sendiri. Gunakan [panduan presentasi](presentasi-dan-video.md) untuk latihan silang dan demonstrasi.

## Masalah dan tujuan

Informasi barang hilang/temuan di kampus mudah tercecer. Mengumumkan seluruh ciri rahasia juga membuat orang lain lebih mudah mengaku pemilik. Foundly menyediakan laporan publik untuk pencarian dan bukti privat untuk pemeriksaan petugas. Barang baru diserahkan setelah keputusan klaim dan pemeriksaan langsung.

Produk berfokus pada kampus UPNVJ. Lokasi menggunakan kampus, area/gedung, dan detail lokasi kejadian; pengguna tetap dapat membuka aplikasi dari rumah. GPS/radius dan AI bukan kebutuhan inti UAS.

`TARGET_GUI = WEB_FINAL`: naskah meminta desktop, tetapi **pengguna menyampaikan dosen memperbolehkan web**. Implementasi memakai React + CSS. Tidak tersedia dokumen/kutipan izin tertulis untuk dilampirkan. Penyesuaian ini mempertahankan syarat minimal tiga layar, validasi input, event handling, dan pemisahan logika bisnis. Java 21 dipertahankan sebagai keputusan proyek; naskah tidak menetapkan versi JDK.

## Arsitektur dan teknologi

Pada 3 Desember 2026 pengguna menyetujui PostgreSQL untuk arah Render. Perubahan
mencakup SQL, driver JDBC/Flyway, pengujian database, dan konfigurasi eksekusi.
Class domain, constructor, inheritance, interface, override, exception, collection,
service/controller dan kontrak API tetap dipertahankan. Data MySQL lama tidak
dihapus dan belum diimpor; yang disiapkan adalah database PostgreSQL baru.


```mermaid
flowchart LR
    A[Event React] --> B[API client: cookie dan CSRF]
    B --> C[Controller Spring MVC]
    C --> D[Service: otorisasi dan transaksi]
    D --> E[Domain: aturan object]
    D --> F[Interface repository JPA]
    F --> G[(PostgreSQL 18)]
    G --> F
    F --> D
    D --> H[DTO publik atau privat]
    H --> B
    B --> A
```

Backend memakai Java 21, Spring Boot 4.1.2, JPA/Hibernate, Flyway, Spring Security session cookie, dan BCrypt. Frontend memakai React 19.3.1 dan Vite 8.3.8. Bundler/dependency merupakan pilihan implementasi dan dikunci di `frontend/package-lock.json`, bukan ketentuan dosen. CSS dan source React diformat agar dapat dibaca.

Cookie `FOUNDLY_SESSION` bersifat HttpOnly, SameSite=Lax, dan Secure dapat diaktifkan melalui konfigurasi HTTPS. Request perubahan data mengirim token CSRF. Origin frontend harus diizinkan secara eksplisit bersama credentials; hostname frontend/backend harus sama. Aplikasi lokal tetap terikat loopback. Tidak ada deployment/publikasi pada pekerjaan ini.

## Sepuluh class domain dan tanggung jawab

File berada pada `backend/src/main/java/id/ac/upnvj/foundly/model/`.

| Class | State | Behavior nyata | Responsibility |
| --- | --- | --- | --- |
| abstract `Barang` | id, nama, deskripsiPublik, ciriPrivat | Constructor menjaga kelengkapan; kontrak kategori dan panduan | Menyimpan deskripsi barang dan membatasi kontrak subclass |
| `BarangElektronik` | State diwarisi dari Barang; discriminator ELEKTRONIK | Override panduan nomor seri/bukti pembelian | Panduan verifikasi perangkat elektronik |
| `KartuIdentitas` | State diwarisi; discriminator KARTU_IDENTITAS | Override panduan identitas pendukung | Panduan yang menghindari nomor identitas di ruang publik |
| `BarangUmum` | State diwarisi; discriminator UMUM | Override panduan ciri tersembunyi/isi/foto lama | Panduan barang yang tidak selalu bernomor seri |
| `Pengguna` | nama, email, passwordHash, peran, aktif | normalisasiEmail, pastikanPetugas, samaDengan, petugasResmi | Identitas akun dan pemeriksaan hak domain; registrasi default PENGGUNA |
| `Laporan` | jenis, status, lokasi, waktu, barang, pelapor, metadata penitipan, version | terimaPenitipan, pastikanDapatDiklaim, tungguPenyerahan, selesaikanPenemuan/Kehilangan | Lifecycle laporan, akses pemilik, dan arsip dari publik |
| `Klaim` | status, temuan/kehilangan, pengaju/petugas, alasan, waktu, version, List bukti | mulaiPemeriksaan, setujui, tolak, batalkan, selesaikan, pastikanDapatDibaca | Bukti dan transisi klaim yang sah |
| `BuktiKlaim` | keterangan privat, waktu, relasi klaim | Constructor memvalidasi isi/panjang | Satu bukti teks milik klaim, immutable dari API domain publik |
| `KontakPemilik` | nomorWhatsapp, instagram privat | Constructor memvalidasi dan menormalisasi kontak | Class nilai tertanam pada laporan kehilangan dan klaim |
| `Penyerahan` | klaim, pencatat penemu/Petugas, waktu, catatan | Constructor memeriksa prasyarat klaim disetujui | Mencatat kejadian pengembalian barang satu kali |

Subclass menggunakan state warisan yang memang relevan, bukan menduplikasi field. Panduan berbeda benar-benar dipanggil ketika controller mengembalikan laporan. Diagram relasi dan multiplicity tersedia di [class diagram](class-diagram.md).

## Narasi source code dan PBO

1. Pengguna menekan **Terbitkan laporan**. Handler di `frontend/src/pages/Reports.jsx` membaca input, lalu memanggil API client. Handler tidak menetapkan pemilik maupun status awal.
2. `LaporanController.buat()` memvalidasi DTO dan mengambil identitas dari principal session. `LaporanService.buat()` memilih subclass sesuai kategori dan membuat `Laporan`. Constructor menggunakan `this`; subclass menggunakan `super` untuk membangun bagian Barang.
3. `Laporan` menentukan status awal melalui constructor. Field status private dan tidak memiliki setter bebas. Penerimaan penitipan dan perubahan berikutnya memakai method yang menolak transisi salah.
4. Pada GET, JPA membaca discriminator dari tabel `barang`, lalu menghasilkan object subclass. `LaporanResponse.dari()` menyimpannya pada referensi `Barang` dan memanggil `getPanduanBuktiKlaim()`. Override subclass berjalan setelah pemuatan database. Ini bukti polymorphism pada jalur aplikasi nyata, bukan hanya contoh `main`.
5. `Klaim` menyimpan bukti pada `ArrayList<BuktiKlaim>` dan mengembalikan `List.copyOf`. Pemanggil tidak dapat mengosongkan bukti dari luar. Daftar laporan/riwayat juga memakai Page dan List untuk data dinamis.
6. `PenggunaDetailsService implements UserDetailsService`, `FoundlyUserPrincipal implements UserDetails`, serta repository Spring Data merupakan interface yang benar-benar dipakai. `PenggunaService` bergantung pada interface `PasswordEncoder`; konfigurasi memasok BCrypt. Tidak ada interface bisnis pajangan.
7. DTO memvalidasi format, ukuran, dan kelengkapan. Domain tetap menolak bukti kosong, klaim pada kehilangan, status yang salah, dan penyerahan ulang. Service memeriksa akun terkini dan kepemilikan. `ApiExceptionHandler` menerjemahkan masalah menjadi HTTP 400/401/403/404/409 yang dibaca UI.
8. `PenggunaService.registrasi()` memakai try-catch untuk konflik email yang bisa terjadi setelah pengecekan awal. `DemoPBO` menangkap custom exception input/konflik yang dilempar domain. Tidak perlu menambahkan finally atau checked exception tanpa fungsi nyata; tes rollback menggunakan finally untuk membersihkan trigger simulasi kegagalan di database uji.

Demo terminal berada di `backend/src/main/java/id/ac/upnvj/foundly/demo/DemoPBO.java`. Demo memakai domain produksi dan interface PasswordEncoder yang sama, tanpa server/database. Ia bukan bukti transaksi JPA; bagian tersebut dibuktikan tes HTTP/PostgreSQL. Cara menjalankan ada di [panduan menjalankan](menjalankan.md). Penjelasan sintaks modern dan padanan sederhana tersedia di [materi belajar](penjelasan-kode.md).

Penyempurnaan 27 November memperkuat encapsulation dan exception handling pada input/proses (butir 2a/2b), serta keandalan fungsi dasar (4a). Constructor `Barang`, `Laporan`, dan `Pengguna` menolak data yang melebihi panjang penyimpanan sebelum object dapat dipakai. `Laporan` memeriksa waktu masa depan dengan WIB sehingga hasilnya tidak mengikuti zona komputer server. DTO tetap memvalidasi request HTTP; aturan domain tersebut juga berlaku pada pemanggilan Java langsung. Tidak ada migrasi atau perubahan batas kolom.

`AuthController.akunAktif()` kini mengambil ID dari principal dan memanggil `PenggunaService.akunAktif()`. Service membaca database kembali dan mengembalikan DTO tanpa hash. Nama/peran lama di session tidak dijadikan respons akun terkini; akun yang dinonaktifkan mendapat 403. Perubahan authority session tetap membutuhkan login ulang. Tes baru memakai pemanggilan constructor langsung, perubahan data akun setelah login, serta HTTP pada server berzona UTC. Jumlah tes backend kini 57, semuanya lulus. Sesudahnya frontend disesuaikan dengan Figma dan diuji melalui tujuh skenario browser dengan backend tersebut.

## Tiga prinsip SOLID

Peralihan PostgreSQL diverifikasi pada 3 Desember 2026: 58 tes backend (16 domain,
26 HTTP, 15 alur, 1 upgrade), 4 tes API client dan 7 skenario browser lulus.
Perbandingan hash source memastikan sembilan class domain, seluruh DTO/controller/
service/exception serta tiga SQL MySQL lama tetap sama dengan sebelum peralihan.
Query pencarian repository memakai COALESCE untuk mempertahankan filter opsional
dan paginasi pada PostgreSQL. Tidak mengubah signature method atau parameter API.
DemoPBO berhasil dijalankan kembali tanpa server/database.

| Prinsip | Bukti kode | Alasan dan manfaat |
| --- | --- | --- |
| SRP | `KlaimController`, `KlaimService`, `Klaim`, `KlaimRepository`, `KlaimResponse` | Controller mengurus HTTP; service mengatur proses lintas object; domain menjaga aturan; repository menyimpan; DTO memilih data respons. Perubahan tampilan/error HTTP tidak harus mengubah transisi domain. |
| LSP | `Barang` dan tiga subclass; `LaporanResponse.dari()`; tes parameter kategori existing | Semua subclass memenuhi constructor/invariant dan mengembalikan kategori serta panduan yang valid. Pemanggil melalui Barang tetap bekerja untuk seluruh kategori, termasuk setelah JPA memuatnya. Tidak ada subclass yang melempar “tidak didukung” untuk kontrak induk. |
| DIP | Constructor `PenggunaService(PenggunaRepository, PasswordEncoder)` dan constructor service klaim terhadap interface repository | Logika registrasi tidak membuat BCrypt sendiri atau menulis SQL penyimpanan. Implementasi dipasok dari luar. Algoritma encoder dapat diganti melalui konfigurasi dengan tetap memenuhi kontrak. Ini bukti pada ketergantungan tertentu, bukan klaim seluruh proyek otomatis DIP karena memakai Spring. |

Switch kategori di `LaporanService` masih memerlukan perubahan saat kategori baru ditambah. Karena itu laporan ini **tidak mengklaim factory tersebut sudah memenuhi OCP**. Rubrik meminta sekurang-kurangnya tiga prinsip, bukan memaksakan kelimanya.

## Aturan bisnis, privasi, dan transaksi

- Sejak 13 Desember, laporan penemuan langsung `TERSEDIA` dan dapat diklaim tanpa penitipan; Petugas tetap dapat menerima penitipan opsional
- Pengaju harus akun aktif dan bukan pelapor temuan yang sama. Laporan kehilangan pendukung opsional; jika dipilih wajib kehilangan aktif milik pengaju.
- Klaim memerlukan 1–5 bukti teks 10–2000 karakter, WhatsApp wajib dan Instagram opsional — bukti dibaca pengaju/penemu terkait/Petugas, kontak hanya dibuka kepada penemu terkait
- Penemu pemilik laporan dapat langsung menerima/menolak klaim tertunda — alur Petugas tetap melalui `DALAM_PEMERIKSAAN` dan hanya petugas pemeriksa dapat membuat keputusan di endpoint Petugas; penolakan wajib alasan
- Persetujuan membuat klaim `DISETUJUI` dan temuan `MENUNGGU_PENYERAHAN`. Persetujuan belum berarti barang sudah dikembalikan.
- Pengaju dapat menarik klaim sebelum keputusan — persetujuan dapat dibatalkan penemu terkait/Petugas dengan alasan; temuan kembali `TERSEDIA`
- Penyerahan dicatat setelah persetujuan. Dalam satu transaksi: insert penyerahan, klaim selesai, temuan selesai, kehilangan pendukung selesai jika ada, dan klaim lain yang belum diputuskan ditolak dengan alasan barang sudah diserahkan.

`KlaimService` mengunci baris laporan temuan dengan PESSIMISTIC_WRITE sebelum membaca state klaim untuk mutasi. Jika perlu, laporan kehilangan dikunci setelah temuan. `@Version` menolak penimpaan state lama. Partial unique index PostgreSQL membatasi satu klaim DISETUJUI/SELESAI per temuan dan satu klaim aktif per pengaju/temuan; `penyerahan.klaim_id` juga unique. Konflik dikembalikan sebagai 409. Tidak ada setter status umum atau hard delete transaksi.

DTO publik tidak memuat identitas pelapor, ciri privat, bukti, kontak, atau lokasi lemari penitipan. Kontak hanya dibuka oleh DTO khusus penemu setelah kepemilikan laporan diperiksa. DTO petugas terpisah. Pendaftaran publik selalu membuat PENGGUNA; bootstrap petugas hanya melalui profile lokal dengan kredensial environment tanpa password bawaan.

## GUI dan event handling

| Layar/route | Input/event | Proses backend |
| --- | --- | --- |
| `#/` | Pencarian beranda, laporan terbaru, jumlah kehilangan/temuan | GET laporan publik; tidak memakai statistik rekaan |
| `#/masuk`, `#/daftar` | Submit login/registrasi, validasi HTML, tampilkan kesalahan | AuthController, PenggunaService, PasswordEncoder |
| `#/laporan`, `#/temuan` | Cari, filter jenis/kategori/lokasi, reset, paginasi, buka detail | LaporanController → LaporanService → repository |
| `#/laporan/baru` | Submit data publik/privat dan lokasi/waktu | Constructor Barang/subclass/Laporan dan persist JPA |
| `#/laporan/{id}` | Baca panduan/status publik dan salin tautan | DTO publik tanpa ciri privat, identitas pelapor atau lokasi penyimpanan |
| `#/laporan/{id}/klaim` | Pilih kehilangan opsional, tambah/hapus 1–5 bukti, ajukan klaim | KlaimService → domain Klaim/BuktiKlaim |
| `#/laporan/{id}/kelola` | Lihat ciri/kontak pengaju, terima/tolak, serah terima, hapus laporan | PenemuService dan KlaimService, validasi kepemilikan dan transaksi |
| `#/laporan-saya` | Tabel, ringkasan dan filter laporan milik akun | GET /api/akun/laporan, seluruh halaman dimuat |
| `#/klaim-saya` | Timeline, status, keputusan dan tarik klaim dengan alasan | Pemeriksaan pemilik dan transisi domain; /aktivitas menjadi alias |
| `#/petugas` | Terima, periksa, keputusan, pembatalan persetujuan, catat penyerahan | Role backend, lock, transaksi dan domain |
| `#/riwayat` | Baca hasil penyerahan dan paginasi | Riwayat privat pengguna atau seluruh riwayat petugas |
| `#/alur` | Navigasi tiga alur proses dan FAQ Foundly | Dua role tetap PENGGUNA/PETUGAS; penemu merupakan posisi dalam proses |

Naskah hanya menetapkan minimal tiga layar. Loading, data kosong, sukses, validasi salah, kegagalan proses/jaringan, dan sesi berakhir ditangani oleh komponen UI. API client memisahkan URL, credentials, CSRF, dan error dari handler. Checkbox pemeriksaan fisik membantu petugas; backend tetap memvalidasi role dan status, dan tidak menjadikannya bukti kepemilikan otomatis.

### Penyesuaian desain Figma

Referensi adalah [file Figma pengguna](https://www.figma.com/design/rbIK49XQSjpxrnYq10XION/Untitled?node-id=9-176), dibaca melalui koneksi Figma beserta screenshot sepuluh layar utama. React tetap memakai CSS biasa tanpa Tailwind atau dependensi UI baru. Warna krem/zaitun, judul Playfair Display, teks DM Sans, navigasi horizontal, kolase beranda, kartu katalog, dan susunan antrean/panel petugas mengikuti referensi. Font dan aset asli disimpan lokal; lisensi font berada di `frontend/public/assets/fonts/`.

Statistik contoh Figma diganti total API yang nyata. Avatar diganti inisial akun aktif. Kartu barang memakai penanda kategori dengan keterangan foto belum tersedia, karena API belum menyimpan foto. Form klaim memakai 1–5 bukti teks sesuai Java, bukan kontrol unggah yang belum bekerja. NIM/NIP, filter waktu, nama pos dan jam layanan resmi tidak ditampilkan karena belum ada kontrak/data yang mendukungnya. Penemu tidak dijadikan role baru.

Frame detail `6:487` hanya berisi kerangka; isi detail diambil dari frame terpisah `6:488`. Aksi petugas diarahkan ke pemeriksaan backend, karena reaction Figma mengarah ke layar status klaim pengguna. Total 147 node interaktif dan tiga titik awal alur diperiksa melalui data reactions. Present di browser cloud belum dijalankan; aplikasi React diuji klik nyata di Chrome lokal. Rincian adaptasi, Delivery Gate anti-slop, dan bukti pengujian tersedia di [verifikasi](verifikasi.md).

## Implementasi database dan batas produk

SQL MySQL V1/V2/V3 di `db/migration/` dipertahankan sebagai arsip. Migrasi PostgreSQL V1/V2/V3 berada di `db/postgresql/`; Flyway hanya membaca lokasi baru. V3 membuat `klaim`, `bukti_klaim`, `penyerahan`, metadata penitipan, index, dan perluasan CHECK status. V6 menambah kontak pada laporan/klaim dan waktu arsip pada laporan serta membuka klaim langsung ke penemu. Laporan lama yang menunggu penitipan menjadi TERSEDIA, tanpa mengarang kontak atau menghapus metadata. Total tabel bisnis terimplementasi enam: pengguna, barang, laporan, klaim, bukti_klaim, penyerahan; tabel Flyway bukan class/tabel bisnis tambahan. Upgrade data lama dibuktikan tes terpisah. Lihat [ERD](../erd.md) untuk perbedaan skema nyata dan target.

Upload foto/lampiran, metadata file bukti, saran komunitas/strategi pencocokan, filter waktu, update umum laporan, daftar lokasi resmi, dan unit penitipan resmi tetap pengembangan lanjutan. Form memakai teks lokasi karena daftar resmi belum tersedia. UI kini mengikuti file Figma yang diberikan pengguna, dengan penyesuaian kontrak backend yang dijelaskan di atas; finalisasi kelompok tetap diperlukan. Batas ini tidak menghilangkan rencana produk lama.

Hasil pengujian, keterbatasan lingkungan, dan bukti browser ada di [verifikasi](verifikasi.md). Source dan bahan slide disediakan; rekaman video dan kontribusi manusia belum dapat dinyatakan selesai oleh tes otomatis.

## Pengumpulan

Source, laporan, slide, dan video dikumpulkan melalui LeADS paling lambat **18 Desember 2026 pukul 23.59 WIB**. Menurut naskah yang diberikan pengguna, keterlambatan dikurangi 5 poin/hari maksimal 20, program gagal berjalan membatasi komponen GUI/fungsionalitas/presentasi pada level terendah, dan plagiasi bernilai 0. Naskah tidak menetapkan jumlah halaman, slide, durasi video, versi JDK, maupun kewajiban fitur AI. Kelompok harus menguasai dan mempertanggungjawabkan source serta mengikuti aturan bantuan alat yang berlaku di kelas.
