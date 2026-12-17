# Bahan siap tempel ke Claude Free untuk PPT UAS Foundly

Salin isi dokumen ini sebagai satu prompt. Identitas kelompok bisa diisi sebelum atau setelah materi dibuat.

## Instruksi kepada Claude

Buat presentasi berbahasa Indonesia untuk UAS Pemrograman Berorientasi Objek. Judulnya **Foundly UPNVJ — Sistem Barang Hilang dan Temuan Kampus**. Audiensnya dosen dan mahasiswa. Gunakan uraian dan storyboard di bawah sebagai sumber. Isi tiap slide harus cukup ringkas untuk dibaca sambil presenter bicara. Gunakan speaker notes untuk penjelasan panjang. Jika bisa membuat file, buat deck PPTX yang dapat diedit. Jika file tidak tersedia, keluarkan 14 slide lengkap dalam teks siap salin ke PowerPoint dengan judul, isi layar, petunjuk visual, dan speaker notes.

Gunakan tema putih atau krem, teks gelap, aksen hijau Foundly, font yang mudah dibaca, dan diagram sederhana. Gunakan maksimal sekitar lima poin pendek per slide, kecuali tabel yang memang perlu untuk rubrik. Sisakan ruang untuk screenshot asli. Masukkan placeholder `[Masukkan screenshot asli …]` pada slide demo. Jangan menghasilkan screenshot palsu, nama/NIM yang belum diketahui, angka pengguna, pembagian tugas fiktif, atau klaim keberhasilan pengumpulan.

- **Status berjalan:** katalog, form laporan, klaim temuan dengan bukti teks dan foto, pemeriksaan, serah terima, tanggapan kehilangan berfoto, pop-up tanggapan kehilangan yang diterima, pop-up klaim temuan yang diterima, dan riwayat 7 hari.
- **Pembaruan 18 Desember:** foto laporan temuan privat bagi pengaju yang disetujui, foto bukti klaim dari calon pemilik, kontak penemu yang dibuka kepada pengaju terpilih, dan pop-up klaim temuan diterima. Gunakan catatan AGENTS.md untuk status rilis.
- **Versi:** situs publik [foundlyupnvj.site](https://www.foundlyupnvj.site/) berjalan di Vercel dan Railway. Workspace Antigravity mengikuti `main` berbasis commit `4286696` yang membawa V12. Antigravity adalah IDE yang dipakai membaca atau menjalankan source.
- **GUI:** soal tertulis menyebut desktop berbasis GUI. Kelompok menggunakan GUI web dengan izin dosen yang disampaikan pengguna. Jangan menulis bahwa ada surat izin tertulis.
- **Nama:** [kelas], [nomor kelompok], [anggota 1/NIM], [anggota 2/NIM], [anggota 3/NIM], [anggota 4/NIM bila ada]. Isi kontribusi berdasarkan kenyataan sebelum presentasi.

## Peta slide terhadap jawaban rubrik

Pertahankan nomor butir ini pada catatan pembicara agar presenter bisa langsung menunjukkan jawaban saat dosen bertanya.

| Butir dan poin | Slide | Jawaban yang perlu terdengar atau terlihat |
| --- | --- | --- |
| **1a · 10** | 5–6 | Minimal enam class domain, masing-masing dengan state, perilaku, dan tanggung jawab. Jelaskan association pengguna–laporan, composition klaim–bukti, dan hierarki Barang |
| **1b · 8** | 7 | Tiga prinsip SOLID dengan class dan alasan desain. Sebut SRP, LSP, dan DIP |
| **2a · 18** | 8, bukti pada 11 | Atribut privat dan transisi melalui method, hierarki Barang, serta panggilan override yang benar-benar berjalan di `LaporanResponse.dari()` |
| **2b · 20** | 9, bukti pada 11 | Abstract class, interface `PasswordEncoder`, exception pada input dan proses bisnis, serta collection dinamis `List<BuktiKlaim>` |
| **3a · 6** | 10–11 | Tiga layar dengan gambar asli, tata letak, dan satu contoh pesan validasi |
| **3b · 8** | 4 dan 10 | Ikuti event React hingga controller, service, objek domain, dan repository. Tunjukkan bahwa aturan bisnis dijalankan di Java |
| **4a · 10** | 4 dan 11–12 | Tunjukkan program berfungsi lewat demo, struktur source, dan hasil verifikasi yang tercatat |
| **4b · 10** | 5–9 dan 14 | Tampilkan diagram, narasi OOP/SOLID, serta pembagian kontribusi aktual. Laporan pendamping memuat versi lengkap |
| **4c · 10** | 11 dan 14, serta rekaman video | Perlihatkan demo program dan pastikan semua anggota ikut menjelaskan dalam rekaman |

Slide 13 memuat pembaruan alur temuan. Gunakan demo dan bukti source pada slide 3–12 untuk menjawab rubrik. [Jawaban lengkap butir 1a–4c](jawaban-rubrik-foundly.md)

## Isi slide dan catatan pembicara

### 1 — Foundly UPNVJ

**Layar:** Judul, “Cari, verifikasi, dan kembalikan barang di lingkungan kampus”, identitas, dan alamat website.

**Visual:** Nama Foundly dan satu screenshot beranda asli.

**Narasi:** “Kami membuat Foundly supaya barang yang hilang atau ditemukan dapat tercatat dan diproses. Kami akan menunjukkan rancangan objeknya, implementasi Java, antarmuka, dan demo dua akun.”

### 2 — Masalah, tujuan, dan pengguna

**Layar:** Laporan tersebar, identitas pemilik sulit diperiksa, dan perlu jalur pengembalian. Peran pada proses adalah pelapor, penemu, pengaju klaim dan petugas.

**Visual:** Alur masalah → laporan → verifikasi → penyerahan.

**Narasi:** “Foundly menggabungkan katalog dan pemeriksaan bukti. Penemu dan calon pemilik adalah peran dalam suatu peristiwa, sehingga satu akun bisa berganti posisi di laporan lain. Petugas memiliki fungsi administrasi yang terpisah. Penentuan kepemilikan dilakukan oleh pemeriksa bukti.”

### 3 — Dua alur yang sudah berjalan

**Layar:**

- **Barang temuan** → calon pemilik kirim bukti teks dan foto → penemu menilai → serah terima.
- **Barang hilang** → penemu kirim foto dan deskripsi → pelapor menerima atau menolak → kontak/pemberitahuan → tutup.

**Narasi:** “Perhatikan siapa yang membuat laporan. Pada temuan, pembuatnya adalah penemu. Pada kehilangan, pembuatnya pemilik yang mencari barang. Ini menentukan siapa yang memeriksa bukti, siapa yang boleh membuka kontak, dan di halaman mana status dilacak.”

### 4 — Arsitektur dan aliran data

**Layar:** Browser React/CSS → REST API Spring Boot → service & domain Java 21 → Spring Data JPA → PostgreSQL. Vercel untuk frontend. Railway untuk backend/database.

**Visual:** Lima kotak yang diberi panah.

**Narasi:** “React menampilkan form dan mengirim request. Controller menerima input, service mengoordinasikan proses, objek domain menjaga aturan, repository mengakses database, dan DTO mengembalikan data yang relevan. Antigravity dipakai untuk membuka dan menjelaskan source pada IDE.”

### 5 — Class domain, state dan perilaku

**Layar:** Tabel ringkas minimal enam objek. Gunakan tujuh atau delapan baris pendek berikut.

| Class | State | Perilaku dan tanggung jawab |
| --- | --- | --- |
| Pengguna | Identitas dan status aktif | `pastikanAktif()`, menjaga akses akun |
| Barang | Nama, deskripsi, ciri | Kontrak kategori dan panduan |
| Laporan | Jenis, status, lokasi | `selesaikanKehilangan()`, menjaga siklus laporan |
| Klaim | Pengaju, status, daftar bukti | `putuskanOlehPenemu()`, menjaga keputusan |
| BuktiKlaim | Keterangan bukti | Constructor memvalidasi satu bukti teks |
| Penyerahan | Klaim, waktu, pencatat | Mencatat barang telah dikembalikan |
| TanggapanKehilangan | Pengirim, deskripsi, foto, status | `putuskan()` dan `kontakUntuk()` |

**Narasi:** “State adalah keadaan yang disimpan objek. Behavior adalah cara objek bertindak. Tanggung jawab menjawab kenapa aturan itu berada pada class tersebut. Saya ambil contoh Laporan dan Klaim untuk membedakan status laporan dari status permintaan.”

### 6 — Diagram class dan relasi

**Layar:** Gambar ulang diagram di bawah. Gunakan garis yang mudah diikuti. Tampilkan subset relasi jika slide sempit, dengan diagram lengkap di lampiran.

```mermaid
classDiagram
    Barang <|-- BarangElektronik
    Barang <|-- KartuIdentitas
    Barang <|-- BarangUmum
    Pengguna "1" <-- "0..*" Laporan : pelapor
    Laporan "1" *-- "1" Barang : deskripsi
    Laporan "1" <-- "0..*" Klaim : laporan temuan
    Klaim "1" *-- "1..5" BuktiKlaim : bukti teks
    Klaim "1" <-- "0..1" Penyerahan : hasil serah terima
    Laporan "1" <-- "0..*" TanggapanKehilangan : laporan kehilangan
```

**Narasi:** “Pengguna dan laporan berasosiasi. Akun bisa punya banyak laporan dan hidup tersendiri. Bukti adalah bagian dari klaim dan ikut dibersihkan saat klaim kedaluwarsa, sehingga digunakan composition. Ketiga kategori mewarisi kontrak Barang. Penyerahan memiliki kardinalitas nol atau satu per klaim.”

### 7 — Tiga prinsip SOLID

**Layar:** SRP, LSP, DIP dalam tiga kolom.

- **SRP:** `LaporanController` menerima HTTP, `LaporanService` menjalankan proses, `Laporan` menjaga status, repository mengakses data.
- **LSP:** tiga subclass memenuhi kontrak `Barang` yang dipanggil DTO.
- **DIP:** `PenggunaService` menerima `PasswordEncoder`, dan konfigurasi memberi BCrypt.

**Narasi:** “SRP memisahkan alasan perubahan. LSP memungkinkan pemanggilan melalui tipe Barang pada semua subclass yang memenuhi kontraknya. DIP terlihat ketika service memakai operasi encode dari interface tanpa membuat encoder di setiap registrasi.”

### 8 — Encapsulation, inheritance, dan override

**Layar:** Tiga contoh source, dengan gambar kecil hierarki.

- `Laporan.selesaikanKehilangan()` memvalidasi jenis/status sebelum menutup.
- `BarangElektronik`, `KartuIdentitas`, dan `BarangUmum` memakai `extends Barang` dan constructor `super(...)`.
- `LaporanResponse.dari()` memanggil `barang.getPanduanBuktiKlaim()` pada tipe `Barang`. Java memilih override sesuai objek.

**Narasi:** “Status dijaga lewat operasi domain. Isinya dapat berubah hanya ketika aturan transisi terpenuhi. Kami menunjukkan polymorphism dengan dua objek berbeda yang menjawab panggilan method yang sama sesuai kategori. Nilainya benar-benar dipakai untuk respons aplikasi.”

### 9 — Abstract class, interface, exception, collection

**Layar:** `abstract Barang`; `PasswordEncoder`; `BuktiKlaimTidakLengkapException` dan `KonflikProsesException`; `List<BuktiKlaim>` dan `List.copyOf`.

**Narasi:** “Abstract class memuat state sekaligus kontrak. Interface mendefinisikan operasi hashing yang dipakai service. Exception muncul saat input tidak lengkap atau perubahan status tidak sah. Spring menerjemahkannya menjadi respons HTTP. Klaim menyimpan bukti dalam collection dinamis, dan getter mengembalikan salinan daftar yang tidak bisa diubah pemanggil.”

### 10 — GUI dan jalur event

**Layar:** Tiga tangkapan layar asli, **Cari barang**, **Buat laporan**, **Kelola laporan**. Di bawahnya tampilkan alur **Submit → API client → KlaimController → KlaimService → Klaim/BuktiKlaim → PostgreSQL**.

**Narasi:** “React menerima klik, membaca form, dan menampilkan respons. Controller dan DTO memeriksa request. Service memanggil objek domain sehingga pengecekan seperti kelengkapan bukti dan status tetap berlaku ketika pengguna mengirim lewat API.”

### 11 — Demo dua akun

**Layar:** **Buat → Kirim bukti → Terima → Pop-up → Tutup**.

**Visual:** [Masukkan screenshot dari akun fiktif atau pindah dari PPT ke browser saat demo].

**Narasi:** “Akun pelapor menerbitkan laporan kehilangan. Dari akun penemu, saya tekan Saya menemukan barang ini pada kartu yang cocok dan kirim foto serta deskripsi. Pelapor meninjau di Kelola tanggapan dan menerima. Saat penemu membuka beranda, pop-up menampilkan nama barang dan tautan ke tanggapan. Setelah barang kembali, pelapor menutup laporan. Barang hilang dari daftar publik, dan riwayat masih bisa dibaca selama masa simpan.”

**Bukti rubrik saat demo:** Tunjukkan panduan dua jenis Barang dari respons API atau `DemoPBO` untuk butir 2a. Untuk butir 2b dan 3a, perlihatkan satu input yang ditolak dan pesan validasinya, lalu tunjukkan method Java yang menjaga aturan. Gunakan demo lokal atau rekaman lokal sebagai cadangan.

### 12 — Hasil verifikasi dan keamanan data

**Layar:** `126` tes backend pada verifikasi V12, `8` tes klien API, dan build frontend. Health API **UP**. Foto privat tanggapan dan kontak mengikuti izin akun.

**Narasi:** “Angka tes tersebut merujuk verifikasi di riwayat proyek. Untuk bahan presentasi ini, situs dicek secara baca. Beranda, health dan katalog merespons 200, sedangkan endpoint sesi tanpa login merespons 401. Fitur pop-up dan penutupan juga telah diuji lokal dengan dua akun fiktif. Riwayat mengikuti masa simpan tujuh hari sejak keputusan atau penutupan yang relevan.” [Health API](https://www.foundlyupnvj.site/api/health) · [GitHub Actions](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions)

### 13 — Pembaruan alur Barang temuan

**Layar:** Gunakan screenshot asli dari versi terbaru bila tersedia.

1. Kartu publik memuat informasi umum. Foto temuan privat.
2. Calon pemilik kirim deskripsi rinci dan foto bukti.
3. Penemu memeriksa daftar pengaju dan menerima satu klaim atau menolak dengan alasan.
4. Pengaju terpilih mendapat pop-up serta akses ke foto dan kontak penemu.
5. Klaim ditolak masuk riwayat tujuh hari.

**Narasi:** “Foto temuan sekarang menjadi pembanding privat. Orang yang mengajukan klaim mengirim bukti miliknya, penemu memilih, lalu pengaju yang disetujui mendapat pop-up dan akses ke foto serta kontak penemu.”

### 14 — Kontribusi, penutup, dan tanya jawab

**Layar:** Tabel nama/NIM, kontribusi aktual, dan bagian presentasi. Penutup dengan tautan website.

**Narasi:** “Foundly memperlihatkan penerapan PBO pada proses nyata. Model menjaga aturan, aplikasi mengelola akses, dan antarmuka membantu pengguna mengikuti proses sampai barang dikembalikan. Berikut kontribusi tiap anggota berdasarkan pekerjaan yang benar-benar dilakukan.”

## Pembagian bicara dan rekaman video

| Bagian | Pemegang segmen yang disarankan | Isi yang wajib tampil |
| --- | --- | --- |
| Pembuka dan masalah | [anggota 1] | Identitas, tujuan, dan alur |
| Domain, diagram, SOLID | [anggota 2] | Enam class atau lebih, relasi, dan tiga prinsip |
| Implementasi, GUI, dan demo | [anggota 3] | Contoh source, event, validasi, dan hasil demo |
| Verifikasi atau rancangan | [anggota 4 jika ada; jika tiga anggota, gabungkan] | Bukti uji, batas fitur saat ini, dan penutup |

Setiap anggota harus terlihat atau menjelaskan dalam rekaman sesuai pengaturan kelompok. Semua anggota memahami proyek secara utuh untuk tanya jawab. Waktu slide dan pembagian segmen dapat disesuaikan dengan durasi yang disepakati kelompok.

## Jawaban singkat untuk latihan tanya jawab

| Pertanyaan | Jawaban yang bisa diucapkan |
| --- | --- |
| Kenapa Barang abstrak? | Semua kategori punya nama, deskripsi, dan ciri. Setiap tipe perlu memberi kategori dan panduan sendiri. Induk menyimpan state serta kontrak yang digunakan semua subclass |
| Di mana polymorphism betul-betul berjalan? | `LaporanResponse.dari()` memanggil `getPanduanBuktiKlaim()` melalui tipe `Barang`. Java memilih override dari objek aktual dan hasilnya masuk respons aplikasi |
| Apa bedanya association dengan composition pada proyek? | Pengguna dapat tetap ada tanpa laporan tertentu, sehingga relasinya association. Bukti melekat pada klaim induknya, sehingga dimodelkan composition |
| Apakah React menentukan penerimaan klaim? | React mengirim aksi pengguna. Keanggotaan, aturan status, dan penyimpanan keputusan dijalankan di backend |
| Apa bedanya diterima dan selesai? | Diterima adalah keputusan calon pemilik. Selesai terjadi setelah penyerahan dicatat atau pelapor menutup kehilangan setelah barang kembali |
| Sudah bisa klaim temuan pakai foto bukti? | Ya, pada versi V12. Pengaju mengirim teks dan foto bukti. Foto asli temuan dan kontak penemu baru terbuka pada klaim yang disetujui |
| Kenapa riwayat 7 hari? | Pengguna masih punya waktu membaca keputusan dan catatan. Data terminal kemudian dibersihkan otomatis sesuai waktu keputusan atau penutupan |
| Mana yang merupakan Java dan mana framework? | Hierarki objek, enkapsulasi, override, exception, dan List adalah konsep Java. Spring membantu HTTP, validasi input, injeksi dependensi, transaksi, dan persistence |

## Checklist sebelum presentasi dan pengumpulan

- Isi identitas dan kontribusi aktual. Hapus placeholder pada slide final.
- Siapkan dua akun fiktif, data demo, dan screenshot asli. Saat merekam, sembunyikan kata sandi, token, kontak nyata, dan data pribadi.
- Pastikan diagram, minimal tiga layar GUI, satu validasi, tiga prinsip SOLID, dan override berjalan tampak di slide atau video.
- Pastikan semua anggota ikut presentasi dan demo benar-benar terlihat di rekaman.
- Siapkan source code, laporan, slide, dan video. Berdasarkan screenshot soal, pengumpulan melalui LeADS paling lambat **18 Desember 2026 pukul 23.59 WIB**.

**Acuan:** [Pedoman lengkap Foundly](../pedoman-alur-foundly.md) · [Laporan jawaban seluruh rubrik](jawaban-rubrik-foundly.md) · [Source GitHub](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo)
