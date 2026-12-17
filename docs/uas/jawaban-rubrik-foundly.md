# Laporan UAS PBO Foundly UPNVJ

**Proyek:** Foundly, sistem barang hilang dan temuan kampus

**Mata kuliah:** Pemrograman Berorientasi Objek

**Kelompok / kelas:** [isi nomor kelompok dan kelas]

**Aplikasi:** [foundlyupnvj.site](https://www.foundlyupnvj.site/)

**Source:** [Fathir-Ahmad-Fabiansyah/projekpbo](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo)

> Isi identitas, kontribusi aktual, dan tautan pengumpulan sebelum menyerahkan laporan. Versi antarmuka proyek adalah web sesuai izin yang disampaikan pengguna. Naskah soal pada screenshot menyebut desktop berbasis GUI.

## Ringkasan proyek

Foundly mempertemukan pelapor barang hilang dengan orang yang menemukan barang di lingkungan UPN “Veteran” Jakarta. Pengguna menelusuri katalog atau membuat laporan. Pada laporan temuan, calon pemilik mengirim klaim yang dapat diperiksa penemu terkait. Pada laporan kehilangan, penemu bisa mengirim foto dan deskripsi langsung kepada pelapor. Bukti, kontak, keputusan, serah terima, dan riwayat memiliki batas akses yang sesuai dengan peran pengguna pada laporan tersebut.

Frontend terdiri dari React dan CSS. Java 21 dengan Spring Boot menangani REST API dan proses bisnis. PostgreSQL menyimpan data melalui Spring Data JPA. Frontend publik berjalan di Vercel dan backend serta PostgreSQL berjalan di Railway.

## Peta seluruh pertanyaan pada screenshot

| Butir | Poin | Jawaban dalam laporan |
| --- | ---: | --- |
| 1a. Minimal 6 class domain, state, behavior, tanggung jawab, dan diagram relasi | 10 | Bagian 1a |
| 1b. Minimal 3 prinsip SOLID pada desain dan source | 8 | Bagian 1b |
| 2a. Encapsulation, inheritance, dan override yang berjalan | 18 | Bagian 2a |
| 2b. Abstract class, interface, exception handling, dan collection | 20 | Bagian 2b |
| 3a. Minimal 3 form atau layar, tata letak, dan validasi | 6 | Bagian 3a |
| 3b. Event GUI terhubung ke class OOP dan aturan bisnis dibagi dengan tepat | 8 | Bagian 3b |
| 4a. Program berjalan, fungsi dasar lengkap, dan struktur kode konsisten | 10 | Bagian 4a |
| 4b. Laporan, diagram, narasi OOP/SOLID, dan pembagian tugas | 10 | Bagian 4b |
| 4c. Slide dan video seluruh anggota dengan demo | 10 | Bagian 4c |
| **Total rubrik** | **100** | Penilaian mengikuti evaluasi dosen |

**Cara membaca bukti source.** Path Java di bawah berawalan `backend/src/main/java/id/ac/upnvj/foundly/`. Workspace yang diperiksa mengikuti `main` berbasis commit `4286696` yang membawa V12. Pembaruan 18 Desember menambahkan klaim dengan foto bukti, foto privat dan kontak penemu bagi pengaju yang disetujui, serta pop-up penerimaan klaim. Hasil verifikasi rilis tercatat pada AGENTS.md. Foto dan pop-up untuk **tanggapan kehilangan** sudah tersedia. [Pedoman produk dan perbedaan versi](../pedoman-alur-foundly.md)

## 1a. Analisis dan desain class domain (10 poin)

*State* adalah data yang dipegang objek. *Behavior* adalah tindakan yang dilakukan melalui method. Tanggung jawab menjelaskan alasan aturan tersebut berada pada class itu.

| Class domain | State utama | Behavior di source | Tanggung jawab |
| --- | --- | --- | --- |
| `Pengguna` | Identitas, email, hash password, peran, status aktif | `pastikanAktif()`, `pastikanPetugas()`, `samaDengan()` | Menjaga identitas akun dan syarat akses yang bergantung pada akun |
| `Barang` | Nama, deskripsi publik, ciri privat | Constructor memvalidasi data, kontrak `getKategori()` dan `getPanduanBuktiKlaim()` | Menyatukan state dan kontrak dasar seluruh kategori barang |
| `BarangElektronik` | State barang yang diwarisi | Override `getKategori()` dan `getPanduanBuktiKlaim()` | Menyediakan kategori elektronik dan panduan ciri yang sesuai |
| `KartuIdentitas` | State barang yang diwarisi | Override `getKategori()` dan `getPanduanBuktiKlaim()` | Menyediakan kategori identitas dan panduan pembuktian sesuai tipe barang |
| `BarangUmum` | State dasar dan kategori rinci jika dipilih | Validasi kategori, override `getKategori()` dan `getPanduanBuktiKlaim()` | Mewakili barang yang memakai panduan umum |
| `Laporan` | Pelapor, barang, jenis, status, lokasi, waktu, foto, waktu tutup | `pastikanPelapor()`, `tungguPenyerahan()`, `selesaikanKehilangan()`, `selesaikanPenemuan()` | Menjaga siklus laporan dan aturan status |
| `Klaim` | Laporan temuan, pengaju, status, alasan keputusan, daftar bukti | `putuskanOlehPenemu()`, `pastikanDapatDiserahkan()`, `getBukti()` | Menjaga keputusan klaim, akses yang terkait, serta prasyarat penyerahan |
| `BuktiKlaim` | Klaim induk dan keterangan bukti | Constructor memvalidasi panjang dan kelengkapan keterangan | Mewakili satu bukti teks bagian dari klaim |
| `Penyerahan` | Klaim, pencatat, waktu penyerahan, catatan | Constructor memvalidasi klaim/pencatat dan panjang catatan | Mencatat pengembalian barang yang dikaitkan ke klaim tertentu |
| `TanggapanKehilangan` | Laporan kehilangan, pengirim, foto, deskripsi, status, keputusan, tanda notifikasi dibaca | Constructor memvalidasi foto/deskripsi, `putuskan()`, `kontakUntuk()` | Menjaga penawaran barang temuan kepada pelapor kehilangan dan membuka kontak sesuai keputusan |

### Diagram class

Diagram menggambarkan relasi inti dan kardinalitas yang relevan bagi demo. Setiap laporan menyimpan deskripsi barang untuk laporan itu. Laporan temuan dan kehilangan bisa merujuk benda fisik yang sama setelah diverifikasi, sekalipun punya objek deskripsi yang berbeda.

```mermaid
classDiagram
    class Barang {
        <<abstract>>
        -String nama
        -String deskripsiPublik
        -String ciriPrivat
        +getKategori()
        +getPanduanBuktiKlaim()
    }
    class Laporan {
        -JenisLaporan jenis
        -StatusLaporan status
        +tungguPenyerahan()
        +selesaikanKehilangan()
    }
    class Klaim {
        -StatusKlaim status
        -List~BuktiKlaim~ bukti
        +putuskanOlehPenemu()
        +getBukti()
    }
    Barang <|-- BarangElektronik
    Barang <|-- KartuIdentitas
    Barang <|-- BarangUmum
    Pengguna "1" <-- "0..*" Laporan : pelapor
    Laporan "1" *-- "1" Barang : deskripsi barang
    Laporan "1" *-- "0..1" FotoLaporan : foto laporan
    Laporan "1" <-- "0..*" Klaim : laporan temuan
    Pengguna "1" <-- "0..*" Klaim : pengaju
    Klaim "1" *-- "1..5" BuktiKlaim : bukti teks
    Klaim "1" <-- "0..1" Penyerahan : dicatat untuk
    Laporan "1" <-- "0..*" TanggapanKehilangan : laporan kehilangan
    Pengguna "1" <-- "0..*" TanggapanKehilangan : pengirim
```

| Jenis relasi | Bukti dan alasan |
| --- | --- |
| Inheritance | Ketiga subclass memakai `extends Barang`. Segitiga kosong mengarah ke tipe induk |
| Association | Banyak `Laporan` dapat memiliki pelapor yang sama. Akun punya siklus hidup tersendiri dan juga dapat mengajukan klaim atau tanggapan |
| Composition | `Klaim` membuat `BuktiKlaim` yang melekat pada klaim induk. Pembersihan menghapus bukti ketika klaim kedaluwarsa. Foto laporan dimiliki satu laporan dan pemetaan memakai orphan removal. Deskripsi `Barang` juga dimiliki eksklusif per laporan dan dibersihkan bersama laporan |
| Relasi serah terima | Satu klaim dapat mempunyai nol atau satu catatan `Penyerahan`. Klaim yang belum diserahkan masih bisa ada |

Relasi pada diagram dipilih berdasarkan kepemilikan dan siklus hidup objek. Association dan composition digunakan pada contoh yang sesuai. [Diagram class pendamping dan penjelasan relasi](class-diagram.md)

## 1b. Tiga prinsip SOLID pada source (8 poin)

| Prinsip | Contoh nyata | Alasan desain dan cara menjelaskan |
| --- | --- | --- |
| **SRP**, tanggung jawab tunggal | `LaporanController` menangani HTTP. `LaporanService` mengoordinasikan publikasi. `Laporan` menjaga status. `LaporanRepository` menangani query. `LaporanResponse` membentuk data keluaran | Perubahan format respons dapat dilakukan pada DTO. Perubahan aturan transisi dicari pada model. Pada demo, tunjukkan cara satu request melewati tiap tanggung jawab tersebut |
| **LSP**, objek turunan bisa menggantikan induk sesuai kontrak | `BarangElektronik`, `KartuIdentitas`, dan `BarangUmum` dipanggil melalui referensi `Barang` dalam `LaporanResponse.dari()` | Ketiganya memenuhi kontrak kategori dan panduan. DTO memanggil method yang sama pada tiap objek. Isi panduan berubah sesuai jenis aktual tanpa meminta pemanggil melakukan cast |
| **DIP**, bergantung pada abstraksi | `PenggunaService` menerima `PasswordEncoder` lewat constructor. `SecurityConfig.passwordEncoder()` menyediakan implementasi `BCryptPasswordEncoder` | Service menggunakan operasi `encode()` melalui interface. Pembuatan implementasi ditempatkan pada konfigurasi. Ini memperlihatkan pemisahan kebijakan registrasi dari cara hashing |

LSP di sini dinilai pada kontrak perilaku `Barang` yang konkret. Switch pemilihan subclass dalam `LaporanService` masih perlu disesuaikan saat kategori tertentu bertambah.

## 2a. Encapsulation, inheritance, dan polymorphism (18 poin)

**Encapsulation.** `Laporan` dan `Klaim` menempatkan status pada atribut privat. Pada alur aplikasi, perubahan berjalan melalui method domain. Contohnya, `Laporan.selesaikanKehilangan()` memeriksa jenis `KEHILANGAN` serta status `AKTIF`, lalu menyimpan `SELESAI` dan waktu penutupan. `Klaim.pastikanDapatDiserahkan()` menjaga prasyarat pencatatan penyerahan. `Klaim.getBukti()` mengembalikan `List.copyOf(bukti)` agar pemanggil tidak dapat menyisipkan atau menghapus isi daftar lewat getter.

**Inheritance.** `Barang` adalah induk abstrak. Subclass mewarisi state dan aturan dasar, memanggil constructor induk lewat `super(...)`, dan menyediakan perilaku khusus kategori lewat `@Override`. Constructor memvalidasi data sejak objek dibuat.

**Polymorphism yang berjalan dalam aplikasi.** Saat publikasi, service memilih subclass berdasarkan kategori. Saat pencarian atau detail dibaca, `LaporanResponse.dari()` menjalankan pola berikut dari source:

```java
Barang barang = laporan.getBarang();
// Pemanggilan berikut merupakan bagian dari pembentukan LaporanResponse.
barang.getKategori();
barang.getPanduanBuktiKlaim();
```

Tipe variabel adalah `Barang`. Kalau objeknya `BarangElektronik`, Java menjalankan override elektronik. Kalau objeknya `KartuIdentitas`, Java menjalankan override kartu. Respons API memuat nilai `panduanBuktiKlaim`. Saat presentasi, tunjukkan dua kategori dengan hasil panduan berbeda melalui respons API atau jalankan `DemoPBO.java` memakai kelas domain yang sama. [Perintah DemoPBO](menjalankan.md) · [Penjelasan kode](penjelasan-kode.md)

## 2b. Abstract class, interface, exception, dan collection (20 poin)

| Konsep | Penerapan | Bukti untuk demo |
| --- | --- | --- |
| Abstract class | `model/Barang.java` mendefinisikan state bersama dan method abstrak kategori/panduan | Buka induk, constructor, dan override dari dua subclass |
| Interface | `PasswordEncoder` dipakai `PenggunaService` saat hashing password. Spring juga memakai interface repository seperti `LaporanRepository` | Tunjukkan deklarasi interface yang menjadi tipe dependensi dan cara konfigurasi menyediakan BCrypt |
| Exception pada input | `Laporan` menolak waktu masa depan. `BuktiKlaim` menolak bukti tidak lengkap. DTO seperti `AjukanKlaimRequest` memberi batas panjang dan jumlah bukti | Kirim input fiktif yang kosong atau tidak valid pada demo. Jelaskan kenapa request langsung ke API juga diperiksa |
| Exception pada proses utama | `KonflikProsesException` dipakai untuk transisi tidak sah. Pemeriksaan pemilik dapat menghasilkan `AccessDeniedException` | Coba ulang keputusan atau penyerahan dari keadaan yang tidak sesuai pada lingkungan lokal. `ApiExceptionHandler` mengubah konflik menjadi HTTP 409 dan akses terlarang menjadi HTTP 403 |
| Collection dinamis | `Klaim` menyimpan `List<BuktiKlaim>` dengan `ArrayList`. Jumlah bukti berbeda per klaim. Hasil pencarian dipaginasi dengan `Page<Laporan>` | Tunjukkan objek bukti dari dua entri teks, `List.copyOf`, dan pemetaan koleksi ke respons |

`List`, generics, `ArrayList`, constructor, pewarisan, dan pelemparan exception adalah konsep Java. Spring membantu validasi request, penyediaan dependensi, handler HTTP, dan transaksi. Collection `Page` berasal dari Spring Data. `PasswordEncoder` berasal dari Spring Security dan digunakan lewat mekanisme interface Java.

## 3a. GUI, layout, dan validasi (6 poin)

| Form atau layar | Elemen yang diperlihatkan | Validasi dan umpan balik |
| --- | --- | --- |
| Login dan daftar | Form akun, tombol aksi, pesan hasil | Kolom wajib, validasi input akun, pesan kredensial atau kesalahan |
| Cari barang dan detail | Kata kunci, filter kategori/lokasi, status, kartu hasil | Keadaan pencarian, hasil kosong, dan kegagalan API |
| Buat laporan | Jenis laporan, nama barang, kategori, lokasi, waktu, kontak, foto sesuai alur | Field wajib pada form. DTO dan domain memeriksa format, ukuran, dan waktu. Unggahan diproses backend |
| Ini barang saya | Form bukti klaim yang merekam bukti teks, foto bukti, dan kontak | Jumlah dan panjang bukti divalidasi. Error konflik ditampilkan bila laporan tidak bisa diklaim |
| Tanggapi barang hilang | Form foto dan deskripsi langsung dalam konteks laporan kehilangan | Foto wajib dan deskripsi diverifikasi. Pelapor meninjau kiriman dari halaman kelola |

Gunakan tiga layar utama saat demo, misalnya **Cari barang**, **Buat laporan**, dan **Kelola laporan**. Tunjukkan satu validasi dan satu alur sukses. React/CSS menerapkan layout desktop dan ponsel.

## 3b. Event GUI menuju objek OOP (8 poin)

Contoh **Ini barang saya** pada barang temuan saat ini:

1. Pengguna menekan **Kirim klaim**. Handler submit di `frontend/src/pages/Reports.jsx`, komponen `ClaimForm`, menangani event dan mengirim input melalui `frontend/src/api/client.js`.
2. `KlaimController` menerima `POST /api/klaim` dan DTO `AjukanKlaimRequest`. Spring memeriksa request dan sesi.
3. `KlaimService.ajukan()` mencari laporan serta akun, memeriksa aturan pengajuan, lalu membuat objek `Klaim` dan `BuktiKlaim`.
4. `KlaimRepository` menyimpan perubahan di PostgreSQL. `KlaimResponse` membentuk data yang perlu ditampilkan pengguna.
5. React menampilkan sukses atau pesan error. Keputusan kepemilikan, validasi domain, dan status klaim dijalankan di Java. Pada tindakan serah terima, `KlaimService` mengoordinasikan perubahan klaim, laporan, dan pencatatan `Penyerahan` dalam transaksi.

Pola serupa digunakan pada `ResponseForm` → `TanggapanKehilanganController` → `TanggapanKehilanganService` untuk kirim bukti foto ke laporan kehilangan.

## 4a. Program, fungsi, struktur dan verifikasi (10 poin)

Fungsi yang bisa ditunjukkan meliputi login, katalog, pembuatan laporan, pengajuan klaim teks dan foto atas temuan, kirim tanggapan berfoto atas kehilangan, terima/tolak, pop-up klaim dan tanggapan yang diterima, pencatatan serah terima, serta riwayat. Struktur source membagi controller, service, model, repository, DTO, exception, dan konfigurasi.

| Bukti | Hasil yang dapat disebutkan |
| --- | --- |
| Pengecekan khusus dokumen ini | Beranda/katalog/health merespons HTTP 200, health berstatus `UP`, dan sesi anonim pada `/api/auth/me` merespons HTTP 401. Ini pemeriksaan baca |
| Pengujian versi yang tercatat | Catatan verifikasi V12 mencatat 126 tes Java/PostgreSQL, delapan tes klien API, dan build Vite. Lihat AGENTS.md untuk status rilis |
| Uji fitur kehilangan | Chrome dengan dua akun fiktif membuktikan pop-up, penanda dibaca, dan hilangnya laporan setelah ditutup. Data produksi tidak dipakai untuk uji mutasi ini |
| Implementasi temuan terbaru | V12 mengaktifkan foto bukti privat, akses foto temuan setelah persetujuan, dan pop-up klaim. Pembukaan detail dan foto diotorisasi melalui backend |

[Situs publik](https://www.foundlyupnvj.site/) · [Health API](https://www.foundlyupnvj.site/api/health) · [GitHub Actions](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions) · [Panduan pengujian](verifikasi.md)

## 4b. Penyusunan laporan dan pembagian tugas (10 poin)

Bagian 1–3 menyediakan diagram class, narasi source, penerapan OOP, dan SOLID. Sertakan bukti screenshot yang benar-benar diambil, hasil demo, versi source, dan pembagian kerja berikut.

| Anggota | Nama lengkap / NIM | Kontribusi aktual | File, bukti, atau skenario yang dipahami |
| --- | --- | --- | --- |
| 1 | [isi] | [isi pekerjaan yang dilakukan] | [isi] |
| 2 | [isi] | [isi pekerjaan yang dilakukan] | [isi] |
| 3 | [isi] | [isi pekerjaan yang dilakukan] | [isi] |
| 4 jika ada | [isi atau hapus baris] | [isi pekerjaan yang dilakukan] | [isi] |

Setiap anggota menyiapkan penjelasan alur end-to-end, keterkaitan class utama, contoh SOLID, dan cara menjalankan demo. Isi pembagian tugas dari kontribusi yang benar-benar terjadi.

## 4c. Slide, video, dan demonstrasi (10 poin)

Gunakan [bahan lengkap PPT untuk Claude](bahan-ppt-claude-foundly.md). Dalam video, semua anggota tampil atau menjelaskan bagian mereka dan program didemokan. Susunan yang disarankan adalah masalah, dua alur, desain class, SOLID/OOP, GUI, demo, hasil verifikasi, lalu pembaruan temuan terbaru. Saat mendemokan pembaruan, gunakan versi yang sudah diverifikasi.

Skenario utama adalah dua akun fiktif pada alur kehilangan. Tampilkan katalog, kirim tanggapan foto, terima, pop-up penemu, penutupan, lalu riwayat. Untuk bagian PBO, tunjukkan dua panduan barang berbeda dari override dan satu kasus input yang ditolak. Siapkan demo lokal sebagai pengganti apabila koneksi situs bermasalah. [Pedoman demo lokal](menjalankan.md)

## Pengumpulan sesuai screenshot

- Kelompok terdiri dari **3–4 mahasiswa**. Penilaian akhir mempertimbangkan penguasaan individu atas proyek.
- Kirim **source code, laporan, slide, dan video presentasi** melalui **LeADS** paling lambat **18 Desember 2026 pukul 23.59 WIB**.
- Keterlambatan mengurangi **5 poin per hari**, maksimal **20 poin**.
- Program yang tidak dapat dijalankan membatasi penilaian GUI, fungsionalitas, dan presentasi pada level terendah. Plagiasi dapat membuat nilai menjadi **0** sesuai naskah.
- Identitas kelompok, kontribusi aktual, rekaman semua anggota, dan pengumpulan harus dilengkapi kelompok. Dokumen ini menyediakan isi laporan dan bahan presentasi.
