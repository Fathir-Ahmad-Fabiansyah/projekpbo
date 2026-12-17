# Pedoman alur Foundly

Pedoman ini menjelaskan apa yang dilihat dan dilakukan pengguna saat melaporkan barang hilang atau barang temuan. **Alur Barang temuan dengan foto privat di bawah ini diimplementasikan pada pembaruan 18 Desember 2026.** Bagian versi mencatat status penerapannya. Alur Barang hilang memakai tanggapan berfoto dan pemberitahuan tersendiri.

**Foundly UPNVJ** adalah aplikasi web untuk mencatat, mencari, memverifikasi, dan mengembalikan barang di lingkungan kampus. Barang dicari berdasarkan informasi yang diterbitkan pelapor. Keputusan kepemilikan dibuat oleh orang yang memeriksa bukti. Aplikasi menyimpan laporan, keputusan, dan hasil serah terima agar prosesnya bisa ditelusuri. [Situs Foundly UPNVJ](https://www.foundlyupnvj.site/)

Untuk menjawab soal UAS, gunakan [Laporan jawaban UAS](uas/jawaban-rubrik-foundly.md). Untuk merakit presentasi, gunakan [Bahan PPT siap ditempel ke Claude](uas/bahan-ppt-claude-foundly.md).

## 1. Halaman dan peran pengguna

| Halaman | Kegunaan |
| --- | --- |
| Beranda dan Cari barang | Menelusuri laporan publik berdasarkan kata kunci, kategori, dan lokasi |
| Barang temuan | Mencari barang yang sudah ditemukan seseorang |
| Barang hilang | Mencari laporan orang yang sedang kehilangan barang |
| Laporan saya | Membuka laporan milik sendiri dan meninjau kiriman yang masuk pada setiap laporan |
| Klaim saya | Meninjau klaim kepemilikan yang masih berjalan atas barang temuan |
| Tanggapan saya | Meninjau tanggapan yang dikirim sebagai penemu ke laporan kehilangan |
| Riwayat klaim | Membaca hasil klaim yang sudah berakhir selama masa simpan |
| Riwayat laporan | Membaca laporan yang ditutup dan tanggapan penemuan yang sudah berakhir selama masa simpan |

Satu akun bisa menjadi pelapor kehilangan, penemu, atau pengaju klaim pada barang yang berbeda. Pengunjung dapat membaca informasi publik. Login diperlukan untuk membuat laporan, mengirim bukti, mengelola kiriman, dan membuka informasi privat yang menjadi hak akun tersebut. Petugas tetap memiliki alur administrasi tersendiri sesuai hak akses yang berlaku.

## 2. Barang temuan dengan foto privat

### Penemu membuat laporan

1. Penemu login dan memilih **Buat laporan → Saya menemukan barang**.
2. Penemu mengisi nama barang, kategori, waktu ditemukan, kampus, area atau gedung, dan keterangan umum yang cukup untuk membantu pencarian.
3. Penemu mengunggah foto barang melalui kolom **Foto barang privat**. Jika perlu, penemu mengisi ciri pembanding privat seperti tanda khusus, isi barang, atau sebagian nomor seri.
4. Foundly menerbitkan kartu dan detail publik berisi informasi umum. Kolom foto privat diberi penjelasan bahwa foto hanya dibuka kepada calon pemilik yang disetujui. Kartu publik bisa menggunakan ikon kategori sebagai pengganti pratinjau foto.

Contoh informasi publik adalah “Botol minum hitam ditemukan di FIK, Pondok Labu, pukul 14.30”. Foto barang, nomor WhatsApp, akun Instagram, dan ciri yang dipakai untuk membuktikan kepemilikan tetap berada di bagian privat.

### Orang yang kehilangan mengirim klaim

1. Calon pemilik membuka laporan dari **Barang temuan** dan menekan **Ini barang saya**.
2. Pada laporan tersebut, calon pemilik mengisi deskripsi rinci dari ingatannya dan mengunggah foto bukti barang yang ia yakini hilang. Bukti bisa berupa foto lama yang memperlihatkan warna, stiker, goresan, atau ciri lain yang dapat diperiksa.
3. Calon pemilik mengirim klaim langsung dari laporan temuan. Akun ini dapat mengajukan klaim tanpa membuat laporan kehilangan terpisah.
4. Setelah terkirim, klaim tampil di **Klaim saya** dengan status **Diajukan**. Penemu mendapat satu kiriman baru pada daftar klaim laporan yang bersangkutan. Pengaju lain tidak dapat membuka bukti atau foto satu sama lain.

### Penemu memeriksa klaim masuk

Di **Laporan saya → Lihat klaim masuk**, penemu melihat daftar pengaju pada kartu laporan temuan miliknya. Setiap kiriman memuat nama pengaju, waktu pengajuan, deskripsi bukti, foto bukti, dan status. Penemu membandingkan bukti dengan barang dan foto temuan yang disimpannya.

| Aksi | Dampak |
| --- | --- |
| **Terima** | Satu klaim mendapat status **Disetujui** dan laporan masuk tahap **Menunggu penyerahan**. Pengaju yang dipilih mendapat akses ke foto laporan temuan dan kontak penemu yang diisi, seperti WhatsApp atau Instagram |
| **Tolak** | Penemu mengisi alasan penolakan. Klaim berpindah ke **Riwayat klaim** pengaju dengan status **Ditolak**. Foto temuan dan kontak penemu tetap tertutup bagi pengaju itu |
| **Catat penyerahan** | Setelah barang benar-benar dikembalikan, penemu mencatat serah terima. Klaim dan laporan selesai. Laporan beserta tautan detailnya keluar dari akses publik sesuai aturan laporan selesai |

Satu laporan hanya boleh mempunyai satu klaim yang disetujui pada satu waktu. Klaim lain tidak ikut memperoleh akses. Klaim yang masih menunggu diselesaikan sesuai aturan serah terima yang berlaku saat barang diserahkan melalui klaim yang diterima. Persetujuan berarti penemu sudah memilih calon pemilik. Serah terima dicatat setelah barang benar-benar berpindah tangan.

### Pop-up untuk pemilik yang disetujui

Saat pengaju yang disetujui membuka Foundly dengan akun yang sudah login, ia melihat pop-up **Klaimmu diterima** berisi nama barang dan tombol **Lihat klaim**. Tujuannya adalah detail klaim miliknya. Di sana pengaju dapat membuka foto privat temuan dan menghubungi penemu untuk mengatur serah terima selama klaim masih berlaku.

Mengikuti pola tanggapan kehilangan, membuka klaim lewat pop-up atau menekan **Tutup** menandai pemberitahuan itu sebagai dibaca untuk akun tersebut. Jika pengaju baru membuka situs setelah penyerahan selesai, pemberitahuan yang masih tersedia mengarah ke riwayat. Klaim yang ditolak dapat dibaca di **Riwayat klaim**.

## 3. Barang hilang yang sudah berjalan

1. Pemilik login, membuat laporan kehilangan, dan menulis satu deskripsi publik yang menjelaskan ciri barang. Ia dapat menambahkan foto publik. WhatsApp dan Instagram diisi di bagian kontak privat.
2. Penemu membuka kartu yang cocok di **Barang hilang**, menekan **Saya menemukan barang ini**, lalu mengirim foto wajib dan deskripsi dari formulir pada laporan itu. Kiriman terkait langsung dengan laporan kehilangan yang dipilih.
3. Pemilik membuka **Laporan saya → Kelola tanggapan**. Ia dapat melihat siapa yang mengirim, membaca deskripsi, dan memeriksa foto privat setiap kiriman. Hanya pelapor kehilangan yang dapat membuka foto tanggapan yang sudah dikirim.
4. Pemilik menerima satu tanggapan yang sesuai. Penemu yang diterima bisa melihat kontak pemilik di **Tanggapan saya** selama laporan aktif. Tanggapan yang ditolak atau dibatalkan masuk ke **Riwayat laporan**.
5. Saat penemu yang diterima membuka Foundly dalam kondisi login, pop-up **Tanggapanmu diterima** menampilkan nama barang. Tombol **Lihat tanggapan** mengarah ke tanggapan yang aktif. Untuk pemberitahuan yang masih tersedia setelah laporan selesai, tujuan tombolnya adalah riwayat. Membuka tujuan atau menutup pop-up menandai pemberitahuan sebagai dibaca.
6. Setelah barang kembali, pemilik menekan **Barang sudah ditemukan**. Laporan langsung hilang dari beranda, hasil pencarian, detail, dan foto publik. Catatan tetap tersedia secara privat selama masa simpan riwayat.

## 4. Siapa yang boleh melihat data

| Data | Barang temuan | Barang hilang |
| --- | --- | --- |
| Nama barang, kategori, waktu, lokasi umum, dan deskripsi publik | Semua pengunjung | Semua pengunjung |
| Foto pada laporan | Penemu yang melapor dan pengaju yang klaimnya disetujui selama akses klaim masih berlaku | Semua pengunjung jika pelapor mengunggah foto publik |
| Deskripsi bukti kiriman | Pengaju untuk kirimannya sendiri dan penemu yang menerima klaim untuk diperiksa | Pengirim untuk kirimannya sendiri dan pelapor kehilangan |
| Foto bukti kiriman | Pengaju untuk foto buktinya sendiri dan penemu yang memeriksa laporan terkait | Pelapor kehilangan |
| Kontak pribadi milik pelapor | Pengaju yang klaimnya disetujui selama akses klaim masih berlaku | Penemu yang tanggapannya disetujui selama laporan aktif |

Backend melindungi foto privat dan kontak penemu, termasuk saat seseorang membuka URL gambar secara langsung. Daftar publik, respons pencarian, dan pratinjau tautan hanya boleh memuat informasi publik. Aturan ini juga berlaku pada foto laporan temuan lama yang masih tersedia di Foundly saat perubahan diterapkan. Salinan foto yang sudah diunduh di luar Foundly berada di luar kendali aplikasi.

## 5. Riwayat dan aturan 7 hari

- **Klaim temuan yang ditolak** masuk ke **Riwayat klaim**. Masa simpan dihitung 7 hari sejak penolakan. Foto bukti yang terkait ikut dibersihkan ketika klaim kedaluwarsa.
- **Tanggapan kehilangan yang ditolak atau dibatalkan** masuk ke **Riwayat laporan**. Masa simpan dihitung 7 hari sejak keputusan.
- **Klaim temuan yang diterima** aktif selama menunggu penyerahan. Setelah serah terima, catatan masuk riwayat dengan masa simpan 7 hari sejak penyerahan.
- **Laporan selesai atau ditutup** keluar dari akses publik saat penutupan. Data riwayat mengikuti masa simpan 7 hari sejak ditutup. Pembersihan dijalankan berkala dan mempertahankan laporan yang masih dirujuk klaim yang sah.

## 6. Skenario demo dan kriteria penerapan

Gunakan akun fiktif terpisah untuk penemu, dua calon pemilik, dan seorang pengunjung untuk menguji alur Barang temuan.

1. Penemu membuat laporan dengan foto. Di beranda, pencarian, dan detail publik, pengunjung hanya melihat informasi umum. Membuka URL foto langsung tanpa izin juga gagal.
2. Dua calon pemilik membuka laporan yang sama lalu mengirim deskripsi dan foto bukti masing-masing. Penemu melihat dua kiriman di laporan itu. Masing-masing pengaju hanya dapat membuka buktinya sendiri.
3. Penemu menerima satu klaim dan menolak klaim lain. Hanya pengaju yang diterima dapat membuka foto temuan dan kontak penemu. Pengaju yang ditolak melihat hasil dan alasan di riwayat.
4. Pengaju yang diterima membuka situs, melihat pop-up dengan nama barang, lalu membuka detail klaim. Pop-up yang sudah dibaca tidak muncul ulang setelah halaman dimuat kembali.
5. Penemu mencatat serah terima setelah barang kembali. Detail publik ditutup. Pengujian masa simpan memastikan klaim ditolak dan foto buktinya dibersihkan setelah 7 hari, sementara klaim aktif tetap dapat diproses.
6. Ulangi alur Barang hilang untuk memastikan kirim foto penemu, pemeriksaan tanggapan, pop-up, dan penutupan laporan tetap berfungsi.

Pengujian lokal memakai akun fiktif dan migrasi PostgreSQL V12. Foto bukti klaim juga bisa dibaca oleh petugas dalam alur administrasi yang berwenang.

## 7. Cara membaca versi website dan versi di IDE

| Acuan | Fungsi | Penanda versi |
| --- | --- | --- |
| Website | Versi yang digunakan pengunjung. React di Vercel meneruskan akses API ke Spring Boot di Railway. Backend menyimpan data di PostgreSQL | Pembaruan V12 berasal dari `main` commit `4286696`; catatan verifikasi rilis ada di AGENTS.md |
| Workspace Antigravity | Tempat membaca, menjalankan, dan menjelaskan source yang dipakai kelompok. Antigravity adalah IDE, yaitu alat untuk bekerja dengan source | Workspace disinkronkan ke `main` berbasis `4286696`. Branch `feat/dua-alur-barang` tetap tersedia sebagai riwayat pengembangan |
| Pedoman Markdown | Acuan perilaku implementasi terbaru | Bagian 2 menjelaskan foto privat, klaim berfoto, dan pemberitahuan V12 |

### Alur temuan untuk demo

1. Masuk sebagai penemu dan buat laporan temuan dengan foto dan kontak fiktif. Periksa katalog publik dan halaman pengelolaan milik sendiri.
2. Sebagai akun lain, buka **Ini barang saya** dan kirim bukti teks, foto, dan kontak. Jika punya laporan kehilangan yang sesuai, pengaju bisa menautkannya.
3. Sebagai penemu, pilih pengajuan di **Lihat klaim masuk**. Sebagai pengaju yang disetujui, buka beranda, tekan **Lihat klaim** pada pemberitahuan, lalu lihat foto temuan dan kontak penemu.
4. Catat serah terima dan periksa riwayat. Pada temuan lama, penemu dapat mengisi kontaknya melalui halaman kelola. Pengajuan lama tanpa foto bukti tetap dapat dibaca.

## 8. Bagaimana data bergerak dari layar sampai tersimpan

```mermaid
flowchart LR
    U[Pengguna di browser] --> R[React dan CSS]
    R --> A[Klien REST API]
    A --> S[Spring Security dan Controller]
    S --> K[Service dan objek domain Java]
    K --> J[Repository Spring Data JPA]
    J --> P[(PostgreSQL)]
    K --> D[DTO respons publik atau privat]
    D --> R
```

- **React** menampilkan layar, menerima event klik dan submit, memeriksa kelengkapan awal, lalu mengirim request. Browser menampilkan kembali hasil atau pesan gagal.
- **Java 21 dan Spring Boot** menjalankan proses utama. Controller menerima permintaan. Service mengoordinasikan akses akun, aturan status, dan penyimpanan. Objek domain seperti `Laporan` dan `Klaim` menjaga aturan masing-masing.
- **Spring Security** menggunakan sesi login, hashing BCrypt, dan token CSRF untuk operasi yang mengubah data. Route privat juga memeriksa akun dan hubungan pengguna dengan laporan. Foto dan kontak temuan mengikuti aturan ini hingga ke endpoint gambar.
- **Spring Data JPA dan Flyway** membantu penyimpanan dan perubahan skema di PostgreSQL. Domain Java tetap menyimpan perilaku yang dibutuhkan demo PBO. V9 menambah tanggapan kehilangan, V10 menambah waktu keputusan untuk retensi tanggapan, V11 menyimpan penanda pemberitahuan tanggapan, dan V12 menyiapkan foto serta penanda pemberitahuan klaim.

### Peta cepat source

| Kebutuhan | File untuk dibuka di IDE |
| --- | --- |
| Rute UI dan pop-up yang berjalan | `frontend/src/App.jsx`, `frontend/src/pages/LossResponses.jsx` |
| Form laporan, detail dan klaim | `frontend/src/pages/Reports.jsx` |
| Keputusan penemu dan pengelolaan laporan | `frontend/src/pages/ManageReport.jsx`, `controller/PenemuController.java`, `service/PenemuService.java` |
| Ciri barang dan perilaku PBO | `model/Barang.java`, `model/BarangElektronik.java`, `model/KartuIdentitas.java`, `model/BarangUmum.java`, `dto/LaporanResponse.java` |
| Data dan aturan kehilangan | `service/TanggapanKehilanganService.java`, `model/TanggapanKehilangan.java` |
| Klaim hingga serah terima | `service/KlaimService.java`, `model/Klaim.java`, `model/BuktiKlaim.java`, `model/Penyerahan.java` |
| Foto, retensi, dan migrasi | `service/FotoLaporanService.java`, `service/PembersihanRiwayat.java`, `backend/src/main/resources/db/postgresql/` |

Awalan path Java pada tabel adalah `backend/src/main/java/id/ac/upnvj/foundly/`.

## 9. Persiapan demo dan hasil pengecekan

- **Demo lokal**. Jalankan dari root dengan JDK 21 dan Node yang sesuai panduan. Siapkan PostgreSQL demo dan dua akun fiktif. Gunakan dua profil browser atau satu jendela biasa dan satu jendela incognito supaya sesi penemu dan pelapor terpisah. [Panduan menjalankan lokal](uas/menjalankan.md)
- **Demo singkat**. Tunjukkan katalog publik, buat laporan kehilangan, kirim tanggapan berfoto dari akun penemu, terima sebagai pelapor, buka beranda sebagai penemu untuk memunculkan pop-up, lalu tutup laporan setelah barang kembali. Tunjukkan riwayat dan hasil pencarian setelah penutupan.
- **Demo kode**. Buka `Barang` dan dua subclass, tunjukkan pemanggilan override di `LaporanResponse.dari()`, lalu ikuti alur event dari React menuju `KlaimService.ajukan()`. Gunakan contoh input kosong atau waktu kejadian masa depan untuk memperlihatkan validasi.
- **Pengecekan untuk dokumen ini**. Akses baca ke beranda, health API, dan katalog menghasilkan HTTP 200. Health API mengembalikan `UP`. Permintaan sesi akun tanpa login menghasilkan HTTP 401. Operasi dengan akun fiktif pada alur penerimaan sebelumnya diuji di lokal, sebagaimana tercatat di `AGENTS.md`. [Beranda produksi](https://www.foundlyupnvj.site/) · [Health API](https://www.foundlyupnvj.site/api/health)
