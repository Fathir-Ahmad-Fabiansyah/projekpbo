# Matriks kepatuhan UAS Foundly

Pembaruan 15 Desember 2026: foto publik opsional laporan temuan tersedia pada V7,
terpisah dari bukti klaim yang tetap teks privat. Upload lampiran bukti klaim
masih roadmap. Java 21 dan kontrak domain PBO dipertahankan; lihat
[audit](../audit-15-desember-2026.md) dan [foto temuan](../foto-temuan.md).
Pernyataan upload/deployment masih rencana pada bukti November di bawah adalah
catatan historis, bukan keadaan source saat ini.

Pembaruan 3 Desember 2026: database aktif PostgreSQL 18.7, Java tetap 21. Seluruh
57 skenario backend lama dipertahankan dan ditambah satu tes constraint PostgreSQL:
**58 lulus, 0 gagal/error/skip** (16 domain, 26 HTTP, 15 alur, 1 upgrade). Empat tes
API client dan tujuh skenario Chrome juga lulus dengan PostgreSQL nyata. Materi PBO,
method domain, SOLID, class diagram serta request/response tetap berlaku. Perubahan
produksi Java hanya query repository untuk filter opsional dan teks nama database
pada DemoPBO. SQL baru di `db/postgresql/`; SQL/data MySQL lama dipertahankan dan
belum diimpor. Hasil bertanggal November di bawah tetap bukti historis; lihat
[verifikasi terbaru](verifikasi.md).

Pembaruan 27 November 2026 berdasarkan `UAS_Pemrograman-Berorientasi-Objek_Semua-kelas_B0001.pdf` yang telah dibaca langsung: butir 1a/1b pada halaman 1, butir 2–4 dan tata tertib pada halaman 2. Backend diverifikasi 57 tes, kemudian frontend disesuaikan dengan Figma pengguna dan diuji tujuh skenario browser. Audit dimulai pada `main`, HEAD `ea912bf`, dengan perubahan lokal yang dipertahankan. Tidak melakukan checkout mundur, commit, push, merge atau publikasi. Nilai akhir ditentukan dosen.

`TARGET_GUI = WEB_FINAL`: naskah menyebut desktop; pengguna menyampaikan izin dosen untuk web. Tidak tersedia bukti izin tertulis. React + CSS terhubung ke backend Java tetap harus memenuhi layar, validasi, event handling, dan pemisahan bisnis.

**Diimplementasikan** berarti source tersedia; **diuji** berarti dieksekusi pada tanggal verifikasi yang disebutkan; **rencana** belum ada; **tindakan manusia** tidak dapat dibuktikan oleh tes otomatis. Source Java pada tabel berada di `backend/src/main/java/id/ac/upnvj/foundly/`; tes di direktori `backend/src/test/java/id/ac/upnvj/foundly/`.

Koreksi backend pada 27 November: constructor memvalidasi batas panjang, waktu kejadian diperiksa domain dengan WIB, dan `PenggunaService.akunAktif()` membaca akun aktif terkini untuk GET `/api/auth/me`. Lima kegagalan regresi dibuktikan sebelum perbaikan. Verifikasi source akhir memakai Java 21/MySQL 8.4.13 dengan zona server UTC dan berhasil menjalankan 57 tes. Detail/perintah ada di [verifikasi](verifikasi.md). Tidak menambahkan interface atau fitur yang tidak diperlukan oleh alur aplikasi. PDF menyebut minimum satu interface tanpa mensyaratkan interface buatan sendiri; finally, checked exception dan overloading tidak ditulis sebagai syarat terpisah.

| Butir / poin | Implementasi dan bukti file/class/method | Verifikasi aktual | Skenario demo / kekurangan |
| --- | --- | --- | --- |
| 1a / 10 | **Diimplementasikan:** sepuluh class domain di `model/`: Barang, BarangElektronik, KartuIdentitas, BarangUmum, Pengguna, Laporan, Klaim, BuktiKlaim, Penyerahan, KontakPemilik. State/behavior/responsibility pada [laporan](laporan-uas.md); association/composition pada [class diagram](class-diagram.md). | Constructor/transisi diuji DomainFoundlyTests; persist/pemuatan dipakai tes HTTP/MySQL. Class diagram perlu dipahami/direview kelompok. | DemoPBO dan object klaim–bukti–penyerahan. State subclass diwarisi. DTO/service/controller/enum tidak dihitung untuk menambah domain. |
| 1b / 8 | **Diimplementasikan dan dijelaskan:** SRP controller/service/domain/repository/DTO; LSP kontrak Barang; DIP pada constructor `PenggunaService(PenggunaRepository, PasswordEncoder)`. | Tes tiga kategori memuat dari DB dan memanggil override; registrasi menguji BCrypt; alur memakai repository nyata. Tes bukan pembuktian matematis SOLID. | Tunjukkan `LaporanResponse.dari()` dan injection. Switch kategori masih perlu diubah bila kategori bertambah, tidak diklaim OCP. |
| 2a / 18 | **Diimplementasikan:** private state, method transisi, abstract Barang + tiga subclass, constructor this/super, override di DTO aplikasi. | FoundlyApplicationTests menguji tiga kategori termasuk GET setelah penyimpanan JPA; DomainFoundlyTests menjaga transisi. | Bandingkan panduan elektronik/kartu/umum; coba penyerahan ulang sebagai bukti encapsulation. |
| 2b / 20 | **Diimplementasikan:** abstract Barang; interface UserDetailsService/UserDetails/repository/PasswordEncoder; custom exception dan `ApiExceptionHandler`; List/Page/ArrayList bukti serta `Klaim.getBukti()` memakai List.copyOf. | 27 November: 16 tes domain, 26 HTTP, 14 integrasi alur dan 1 upgrade lulus. DemoPBO memakai domain produksi tanpa DB/server; hasil eksekusinya dirinci pada verifikasi. | Bukti kosong dan batas panjang/waktu ditolak; collection tidak bisa dikosongkan dari luar. Tidak memaksakan interface bisnis, finally, checked exception atau overloading sebagai syarat tambahan. |
| 3a / 6 | **Diimplementasikan:** beranda, akun, katalog/filter, form laporan, detail, form klaim, laporan/ klaim saya, petugas, riwayat dan alur sistem pada `frontend/src/pages/`, `App.jsx`, dan CSS responsif. | 27 November: build/check lulus; tujuh skenario Chrome lulus, termasuk validasi, loading/kosong/gagal/expired, keyboard dan lebar 320/390/768/1440px. [Screenshot Figma](bukti/figma/07-beranda-desktop.png) memakai data fiktif. | UI mengikuti Figma pengguna. Minimal tiga layar terpenuhi; jumlah halaman tambahan adalah kebutuhan produk. Present Figma di browser cloud belum dijalankan; pengujian aplikasi memakai Chrome lokal. |
| 3b / 8 | **Diimplementasikan:** handler → `frontend/src/api/client.js` → controller → service → domain/repository → MySQL → DTO → UI. API client memisahkan URL, credentials, CSRF dan error. | 27 November: 4 tes Node dan 7 browser lulus; CORS credentials, HttpOnly/SameSite=Lax, CSRF serta localhost/127.0.0.1 diuji nyata. | Klik submit dan tunjukkan data tersimpan. Kepemilikan/keputusan/otorisasi/transaksi tetap di Java; tidak memakai mock respons sukses. |
| 4a / 10 | **Diimplementasikan:** alur inti sampai penyerahan; V3 memperluas CHECK; locking/version/unique index di `KlaimService` dan migrasi; [panduan menjalankan](menjalankan.md). | 27 November, Java 21/MySQL 8.4.13/server UTC: **BUILD SUCCESS, 57 tes, 0 failure/error/skip**. Frontend baru menguji full flow, penolakan dan pembatalan. Snapshot identik setelah restart tetap bukti 21 November. Jalur Testcontainers terhambat Docker, tidak diklaim lulus. | Demo sukses/gagal. Upload/lampiran, saran komunitas, filter waktu, update umum laporan dan deployment masih rencana; bukan syarat eksplisit alur inti rubrik. |
| 4b / 10 | **Dokumen tersedia:** [laporan](laporan-uas.md), [class diagram](class-diagram.md), [penjelasan kode](penjelasan-kode.md), [API](api-alur-inti.md), [verifikasi](verifikasi.md); ERD target dipisahkan dari enam tabel bisnis nyata. | Kode dan hasil eksekusi dirujuk; riwayat AGENTS dipertahankan. | **Tindakan manusia:** isi nama/NIM dan kontribusi aktual 3–4 anggota, pahami semua bagian, review/finalisasi laporan. Tidak mengarang kontribusi atau izin tertulis dosen. |
| 4c / 10 | **Bahan slide/naskah tersedia:** [slide HTML](slides.html) dan [panduan video](presentasi-dan-video.md) berisi jalur demo dan segmen yang perlu diisi anggota. | Aplikasi demo sudah diuji; tes tidak membuktikan keterlibatan anggota atau video. | **Tindakan manusia:** finalisasi identitas slide, semua anggota tampil/menjelaskan, rekam demo nyata, unggah source/laporan/slide/video ke LeADS. Video final belum dibuat. |

Rincian perintah dan keterbatasan ada di [verifikasi](verifikasi.md). Hasil CI historis 22 tes pada November bukan hasil perubahan ini. Jalur yang terhambat bukan bukti lulus. Roadmap lampiran/saran dipertahankan di [ERD target](../erd.md); GPS/radius dan AI bukan fitur inti UAS.

Pengumpulan source code, laporan, slide, dan video melalui LeADS paling lambat **18 Desember 2026, 23.59 WIB**. Penalti menurut naskah pengguna: terlambat 5 poin/hari maksimal 20; program gagal berjalan membatasi komponen GUI/fungsionalitas/presentasi pada level terendah; plagiasi bernilai 0. Tidak ditetapkan jumlah halaman, slide, durasi video, atau versi JDK oleh naskah.
