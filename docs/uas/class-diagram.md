# Class diagram implementasi Foundly

Diagram ini menggambarkan **kode yang sudah ditulis**, bukan seluruh tabel rencana produk. Terdapat sebelas class domain, termasuk abstract class, tiga subclass dengan state warisan, class nilai KontakPemilik dan FotoLaporan (V7). Controller, service, DTO, repository, dan enum tidak ditambahkan ke hitungan domain.

```mermaid
classDiagram
    class FotoLaporan {
        -Long id
        -byte[] data
        +FotoLaporan(data)
        +getId() Long
        +getData() byte[]
    }
    Laporan "1" *-- "0..1" FotoLaporan : foto publik
    class Barang {
        <<abstract>>
        -Long id
        -String nama
        -String deskripsiPublik
        -String ciriPrivat
        +getKategori() KategoriBarang
        +getPanduanBuktiKlaim() String
    }
    class BarangElektronik {
        +BarangElektronik(nama, deskripsiPublik, ciriPrivat)
        +getKategori() KategoriBarang
        +getPanduanBuktiKlaim() String
    }
    class KartuIdentitas {
        +KartuIdentitas(nama, deskripsiPublik, ciriPrivat)
        +getKategori() KategoriBarang
        +getPanduanBuktiKlaim() String
    }
    class BarangUmum {
        +BarangUmum(nama, deskripsiPublik, ciriPrivat)
        +getKategori() KategoriBarang
        +getPanduanBuktiKlaim() String
    }
    class Pengguna {
        -Long id
        -String nama
        -String email
        -String passwordHash
        -String googleSubject
        -PeranPengguna peran
        -boolean aktif
        +normalisasiEmail(email) String
        +petugasResmi(nama, email, hash) Pengguna
        +pastikanAktif()
        +pastikanPetugas()
        +samaDengan(pengguna) boolean
        +hubungkanGoogle(subject)
    }
    class Laporan {
        -Long id
        -JenisLaporan jenis
        -StatusLaporan status
        -String kampus
        -String area
        -String detailLokasi
        -LocalDateTime waktuKejadian
        -String lokasiPenitipan
        -long version
        -KontakPemilik kontak
        -LocalDateTime dihapusAt
        -FotoLaporan foto
        +ubahFoto(foto)
        +terimaPenitipan(petugas, lokasi)
        +pastikanDapatDiklaim(pengaju)
        +pastikanKehilanganPendukung(pengaju)
        +tungguPenyerahan()
        +bukaKembaliSetelahPembatalan()
        +selesaikanPenemuan()
        +selesaikanKehilangan()
        +pastikanPenemu(aktor)
        +hapusDariPublik(aktor)
    }
    class Klaim {
        -Long id
        -StatusKlaim status
        -String alasanKeputusan
        -LocalDateTime diajukanAt
        -long version
        -List~BuktiKlaim~ bukti
        +mulaiPemeriksaan(pemeriksa)
        +setujui(pemeriksa, alasan)
        +tolak(pemeriksa, alasan)
        +batalkan(aktor, alasan)
        +selesaikan(pencatat)
        +pastikanDapatDibaca(pembaca)
        +getBukti() List~BuktiKlaim~
        +putuskanOlehPenemu(penemu, disetujui, alasan)
    }
    class KontakPemilik {
        -String nomorWhatsapp
        -String instagram
        +KontakPemilik(nomorWhatsapp, instagram)
        +getNomorWhatsapp() String
        +getInstagram() String
    }
    class BuktiKlaim {
        -Long id
        -String keterangan
        -LocalDateTime createdAt
        ~BuktiKlaim(klaim, keterangan)
        +getKeterangan() String
    }
    class Penyerahan {
        -Long id
        -LocalDateTime waktuPenyerahan
        -String catatan
        +Penyerahan(klaim, petugas, catatan)
        +getWaktuPenyerahan() LocalDateTime
    }

    Barang <|-- BarangElektronik
    Barang <|-- KartuIdentitas
    Barang <|-- BarangUmum
    Laporan "1" *-- "1" Barang : deskripsi milik laporan
    Pengguna "1" <-- "0..*" Laporan : pelapor
    Pengguna "0..1" <-- "0..*" Laporan : penerima penitipan
    Laporan "1" <-- "0..*" Klaim : laporan temuan
    Laporan "0..1" <-- "0..*" Klaim : kehilangan pendukung
    Pengguna "1" <-- "0..*" Klaim : pengaju
    Pengguna "0..1" <-- "0..*" Klaim : pemeriksa
    Klaim "1" *-- "1..5" BuktiKlaim : bukti privat
    Klaim "1" <-- "0..1" Penyerahan : diselesaikan
    Pengguna "1" <-- "0..*" Penyerahan : penemu atau petugas pencatat
    Laporan "1" *-- "0..1" KontakPemilik : kontak kehilangan privat
    Klaim "1" *-- "0..1" KontakPemilik : kontak klaim privat
```

Composition `Laporan`–`Barang` berarti deskripsi barang dimiliki khusus satu laporan (`barang_id` unique), tidak dibagikan ke laporan lain. Composition `Klaim`–`BuktiKlaim` berarti bukti dibuat melalui klaim dan tidak dapat dipindah atau dihapus lewat collection dari luar. Ini **kepemilikan domain**, bukan perintah cascade delete: aplikasi tidak menyediakan hard delete transaksi dan foreign key memakai RESTRICT.

Relasi ke `Pengguna` dan antara `Klaim`–`Laporan` adalah association. Akun/laporan dapat ada tanpa klaim. `Penyerahan` merupakan record terkait klaim, unique per klaim; penerima diperoleh melalui pengaju klaim. Aggregation tidak dipaksakan ketika association/composition sudah menjelaskan kepemilikan dengan lebih tepat.

```mermaid
classDiagram
    class LaporanController
    class LaporanService
    class KlaimController
    class PetugasController
    class KlaimService
    class PenemuController
    class PenemuService
    class KlaimRepository {
        <<interface>>
    }
    class LaporanRepository {
        <<interface>>
    }
    class PenyerahanRepository {
        <<interface>>
    }
    class PasswordEncoder {
        <<interface>>
    }
    class BCryptPasswordEncoder
    class PenggunaService
    LaporanController --> LaporanService
    LaporanService --> LaporanRepository
    KlaimController --> KlaimService
    PenemuController --> PenemuService
    PenemuController --> KlaimService
    PenemuService --> KlaimRepository
    PenemuService --> LaporanRepository
    PetugasController --> KlaimService
    KlaimService --> KlaimRepository
    KlaimService --> LaporanRepository
    KlaimService --> PenyerahanRepository
    PenggunaService --> PasswordEncoder
    PasswordEncoder <|.. BCryptPasswordEncoder
```

Diagram kedua menjelaskan ketergantungan layanan untuk SOLID. Interface repository dan keamanan sudah digunakan sejak fondasi; interface domain buatan sendiri bukan syarat terpisah pada naskah.
