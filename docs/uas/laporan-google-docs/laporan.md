# 1. Analisis dan perancangan sistem berorientasi objek

Foundly adalah aplikasi barang hilang dan barang temuan di lingkungan UPN “Veteran” Jakarta. Aplikasi membantu pengguna membuat laporan, mencari barang, mengirim bukti, memeriksa kepemilikan, dan mencatat pengembalian. Penemu serta calon pemilik merupakan posisi dalam suatu laporan; peran akun aplikasi adalah PENGGUNA dan PETUGAS.

Laporan ini mengacu pada source Java 21 di commit 3f867ca, dengan Spring Boot 4.1.2, Spring Data JPA, dan PostgreSQL. Antarmuka menggunakan React dan CSS. Naskah soal meminta desktop GUI; proyek memakai GUI web sesuai persetujuan dosen yang disampaikan pemilik proyek dan tercatat dalam AGENTS.md. Bukti izin tertulis tidak dilampirkan. Pembahasan nomor 1–4 mengikuti rubrik pada PDF soal; slide dan video tidak dibuat dalam pekerjaan ini.

## 1a. Class domain, state, behavior, responsibility, dan relasi (10 poin)

Class adalah rancangan objek. State adalah data objek, behavior adalah tindakan melalui method, dan responsibility adalah tugas class tersebut dalam sistem. Seluruh class pada tabel berikut benar-benar dipakai backend. Lokasi foldernya: backend/src/main/java/id/ac/upnvj/foundly/model/. Nama pada kolom pertama sekaligus menunjukkan nama file .java.

| Class / file .java | State utama | Behavior dan responsibility |
| --- | --- | --- |
| Pengguna | nama, email, passwordHash, peran, aktif | pastikanAktif(), pastikanPetugas(), samaDengan(): menjaga identitas dan syarat akses akun. |
| Barang (abstract) | nama, deskripsiPublik, ciriPrivat | Constructor memvalidasi data; getKategori() dan getPanduanBuktiKlaim() menetapkan kontrak semua barang. |
| BarangElektronik | State dasar diwarisi dari Barang | Override kategori dan panduan bukti perangkat elektronik. |
| KartuIdentitas | State dasar diwarisi dari Barang | Override kategori dan panduan identitas pendukung secara privat. |
| BarangUmum | State dasar, kategoriRinci | Validasi kategori rinci dan override panduan umum; misalnya dompet, kunci, atau botol. |
| Laporan | pelapor, barang, jenis, status, lokasi, waktu, foto | pastikanDapatDiklaim(), tungguPenyerahan(), selesaikanPenemuan(): mengendalikan siklus laporan. |
| Klaim | laporanTemuan, pengaju, status, bukti, foto | putuskanOlehPenemu(), pastikanDapatDiserahkan(), getBukti(): menjaga keputusan dan prasyarat serah terima. |
| BuktiKlaim | klaim, keterangan, createdAt | Constructor memvalidasi satu bukti teks privat; hanya dibuat sebagai bagian dari Klaim. |
| Penyerahan | klaim, petugas, waktuPenyerahan, catatan | Constructor memeriksa klaim layak diserahkan dan merekam pengembalian. Kolom petugas historis juga dapat berisi penemu pencatat. |
| TanggapanKehilangan | laporan, pengirim, foto, deskripsi, status | putuskan(), kontakUntuk(): mengelola kiriman penemu ke pelapor kehilangan dan akses kontak sesudah diterima. |

### Diagram class dan makna relasinya

Gambar 1 menampilkan hierarki Barang. Segitiga kosong mengarah ke induk. Tanda − berarti atribut private; tanda + berarti method public. Subclass memperoleh state melalui pewarisan dan constructor super(...).

![](hierarki-barang.png)

Gambar 1. Hierarki class Barang pada implementasi Java.

Gambar 2 menampilkan relasi inti. Garis biasa adalah association, sedangkan belah ketupat hitam di sisi pemilik adalah composition. Kardinalitas 0..* berarti nol atau banyak, 0..1 berarti opsional satu, dan 1..5 berarti satu sampai lima bukti pada klaim valid.

![](relasi-domain.png)

Gambar 2. Relasi inti domain; atribut tambahan dipersingkat agar diagram terbaca.

Association: satu Pengguna dapat membuat banyak Laporan dan mengajukan banyak Klaim; tiap Laporan/Klaim mempunyai satu pelapor/pengaju. Satu Laporan temuan dapat memiliki banyak Klaim, satu klaim dapat mempunyai 0..1 laporan kehilangan pendukung, dan satu klaim mempunyai 0..1 Penyerahan. TanggapanKehilangan selalu mengacu satu laporan kehilangan dan satu pengirim.

Composition: Laporan memiliki satu objek deskripsi Barang secara eksklusif (barang_id unik), sedangkan Klaim membuat dan memiliki 1–5 BuktiKlaim. Klaim tidak membagikan bukti yang sama ke klaim lain. Ini kepemilikan domain, bukan klaim bahwa semua relasi menggunakan cascade delete. Aggregation tidak dipaksakan karena association dan composition lebih sesuai. FotoLaporan dan KontakPemilik juga dipakai aplikasi tetapi disederhanakan dari gambar.

Bukti relasi terlihat pada field pelapor/barang di Laporan.java serta field laporanTemuan/bukti di Klaim.java. JPA memetakan relasi itu ke database; relasi objek Java tetap dapat dipahami tanpa anotasi JPA.

## 1b. Penerapan tiga prinsip SOLID (8 poin)

| Prinsip | Class nyata dan alasan |
| --- | --- |
| SRP — Single Responsibility Principle | LaporanController menangani HTTP, LaporanService mengoordinasikan pembuatan laporan, Laporan menjaga aturan status, LaporanRepository mengakses data, dan LaporanResponse membentuk keluaran. Perubahan bentuk respons tidak dicampurkan dengan aturan status. |
| LSP — Liskov Substitution Principle | BarangElektronik, KartuIdentitas, dan BarangUmum dapat digunakan melalui referensi Barang. Semuanya menyediakan kategori dan panduan yang valid. LaporanResponse memanggil kontrak yang sama tanpa cast ke subclass. |
| DIP — Dependency Inversion Principle | PenggunaService menerima interface PasswordEncoder melalui constructor. SecurityConfig menyediakan BCryptPasswordEncoder. Kebijakan registrasi memakai encode() tanpa membuat algoritma hashing sendiri di dalam service. |

Bukti SRP: method controller berikut meneruskan request ke service dan mengembalikan HTTP 201. Aturan pembuatan barang/laporan berada pada service dan constructor domain, bukan pada controller.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/controller/LaporanController.java, baris 24–29](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/controller/LaporanController.java#L24-L29)

```java
@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
public ResponseEntity<LaporanResponse> buat(@Valid @RequestBody BuatLaporanRequest request,
                                            @AuthenticationPrincipal FoundlyUserPrincipal principal) {
    LaporanResponse response = service.buat(request, principal.id());
    return ResponseEntity.created(URI.create("/api/laporan/" + response.id())).body(response);
}
```

Bukti DIP: tipe field adalah interface PasswordEncoder. Interface ini berasal dari Spring Security; konsep kontrak dan polymorphism-nya adalah mekanisme Java. Spring menghubungkan implementasinya melalui dependency injection.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/service/PenggunaService.java, baris 15–21](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/service/PenggunaService.java#L15-L21)

```java
private final PenggunaRepository repository;
private final PasswordEncoder passwordEncoder;

public PenggunaService(PenggunaRepository repository, PasswordEncoder passwordEncoder) {
    this.repository = repository;
    this.passwordEncoder = passwordEncoder;
}
```

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/config/SecurityConfig.java, baris 28–31](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/config/SecurityConfig.java#L28-L31)

```java
@Bean
PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
}
```

Contoh LSP yang dieksekusi ditunjukkan pada 2a. Laporan ini tidak mengklaim seluruh SOLID sudah sempurna: switch pemilihan subclass di LaporanService masih perlu diubah jika tipe barang dengan perilaku baru ditambahkan. Karena itu OCP tidak dipakai sebagai bukti utama.

# 2. Implementasi konsep OOP

## 2a. Encapsulation, inheritance, dan polymorphism (18 poin)

### Encapsulation: status berubah melalui aturan domain

Atribut status pada Laporan adalah private. Tidak ada setter status umum. Method selesaikanKehilangan() hanya mengizinkan laporan KEHILANGAN yang masih AKTIF menjadi SELESAI. Bila aturan gagal, pastikanStatus(...) melempar KonflikProsesException; waktu penutupan dicatat hanya setelah validasi lolos.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Laporan.java, baris 18–19](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Laporan.java#L18-L19)

```java
private StatusLaporan status;
```

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Laporan.java, baris 169–173](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Laporan.java#L169-L173)

```java
public void selesaikanKehilangan() {
    pastikanStatus(JenisLaporan.KEHILANGAN, StatusLaporan.AKTIF);
    status = StatusLaporan.SELESAI;
    ditutupAt = LocalDateTime.now(ZONA_JAKARTA);
}
```

Klaim juga melindungi collection internal: getBukti() mengembalikan List.copyOf(bukti). Pemanggil dapat membaca bukti tetapi tidak mengubah struktur daftar melalui getter. Perlindungan data publik dilanjutkan pada DTO: LaporanResponse tidak mengekspor ciriPrivat; foto temuan tidak masuk katalog publik.

### Inheritance dan abstract class: satu hierarki yang dipakai

Barang tidak dapat dibuat langsung dengan new Barang(...), karena abstract. Ia menyimpan state bersama dan kontrak getKategori()/getPanduanBuktiKlaim(). BarangElektronik, KartuIdentitas, dan BarangUmum mewarisinya. Anotasi @Entity dan @Inheritance mengatur penyimpanan JPA, sedangkan abstract, extends, super, dan @Override menunjukkan konsep Java.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Barang.java, baris 9–52](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Barang.java#L9-L52)

```java
public abstract class Barang {
    // Cuplikan: atribut, constructor, dan anotasi JPA lain dihilangkan.
    public abstract KategoriBarang getKategori();
    public abstract String getPanduanBuktiKlaim();
}
```

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/BarangElektronik.java, baris 7–15](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/BarangElektronik.java#L7-L15)

```java
public class BarangElektronik extends Barang {
    // Cuplikan: anotasi JPA dan constructor kosong dihilangkan.
    public BarangElektronik(String nama, String deskripsiPublik,
                            String ciriPrivat) {
        super(nama, deskripsiPublik, ciriPrivat);
    }
    @Override public String getPanduanBuktiKlaim() {
        return "Siapkan nomor seri, bukti pembelian, atau ciri khusus perangkat.";
    }
}
```

super(...) memanggil constructor Barang. Di constructor induk, this.nama = nama.trim() menyimpan parameter ke atribut objek sesudah divalidasi. BarangUmum juga memiliki constructor overloading: versi tiga parameter meneruskan ke versi empat parameter dengan kategori UMUM. Overloading dibedakan dari overriding: overload memakai parameter berbeda; override mengganti implementasi kontrak induk.

### Polymorphism: override benar-benar dipanggil saat API membentuk respons

LaporanService.buat() menciptakan subclass sesuai kategori. Setelah laporan dibaca, LaporanResponse.dari() mengambil barang bertipe Barang dan memanggil getKategori() serta getPanduanBuktiKlaim(). Java memilih implementasi sesuai objek aktual saat runtime. BarangElektronik mengembalikan panduan nomor seri/pembelian, sedangkan KartuIdentitas meminta identitas pendukung. Jadi perbedaan perilakunya muncul pada data respons, bukan hanya pada deklarasi class.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/dto/LaporanResponse.java, baris 17–25](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/dto/LaporanResponse.java#L17-L25)

```java
// Cuplikan dari pembentukan LaporanResponse; argumen lain dihilangkan.
Barang barang = laporan.getBarang();
barang.getKategori();
barang.getPanduanBuktiKlaim();
```

Bukti demo tambahan tersedia di backend/src/main/java/id/ac/upnvj/foundly/demo/DemoPBO.java. Demo ini memakai class produksi dan List<Barang>, lalu memanggil panduan dalam loop. Ia bisa dijalankan tanpa server/database melalui executable JAR, tetapi tetap memakai dependensi JAR Spring Security untuk PasswordEncoder.

## 2b. Abstract class, interface, exception handling, dan collection (20 poin)

Abstract class sudah ditunjukkan pada Barang. Interface produksi ditunjukkan oleh PasswordEncoder pada 1b dan LaporanRepository pada potongan berikut. implements diterapkan oleh class BCryptPasswordEncoder dalam pustaka Spring Security; aplikasi benar-benar memakai implementasi tersebut. Repository aplikasi adalah interface yang di-extends dari JpaRepository, bukan class yang mengimplementasikannya secara manual.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/repository/LaporanRepository.java, baris 11–11](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/repository/LaporanRepository.java#L11-L11)

```java
public interface LaporanRepository extends JpaRepository<Laporan, Long> {
    // Query dan method repository berada di source lengkap.
}
```

### Exception handling pada input dan proses utama

Input klaim diperiksa pada tiga lapis: form, DTO, dan Java service/domain. DTO membatasi 1–5 bukti teks dengan panjang 10–2000 karakter. KlaimService memeriksa panjang minimal setelah trim, karena spasi tidak membuktikan kepemilikan. Constructor Klaim menolak daftar kosong/terlalu banyak; constructor BuktiKlaim memeriksa teks kosong dan batas maksimal. Foto bukti wajib pada jalur API klaim saat ini.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/dto/AjukanKlaimRequest.java, baris 6–11](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/dto/AjukanKlaimRequest.java#L6-L11)

```java
public record AjukanKlaimRequest(
        @NotNull @Positive Long laporanTemuanId,
        @Positive Long laporanKehilanganId,
        @NotNull @Size(min = 1, max = 5) List<@NotBlank @Size(min = 10, max = 2000) String> bukti,
        @NotBlank @Size(max = 40) String nomorWhatsapp,
        @Size(max = 31) String instagram) { }
```

BuktiKlaimTidakLengkapException adalah custom unchecked exception yang extends IllegalArgumentException. Pada proses utama, laporan yang tidak tersedia atau penyerahan berulang menghasilkan KonflikProsesException. API menerjemahkan input tidak valid menjadi HTTP 400, konflik proses menjadi HTTP 409, dan akses terlarang menjadi HTTP 403.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/exception/ApiExceptionHandler.java, baris 29–32](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/exception/ApiExceptionHandler.java#L29-L32)

```java
@ExceptionHandler(KonflikProsesException.class)
public ProblemDetail konflikProses(KonflikProsesException exception) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
}
```

Contoh try-catch nyata ada pada registrasi untuk menangani benturan constraint email. Ini menangani duplikasi yang mungkin terjadi walaupun pemeriksaan awal sudah dilakukan; exception diubah menjadi pesan domain EmailSudahTerdaftarException.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/service/PenggunaService.java, baris 37–41](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/service/PenggunaService.java#L37-L41)

```java
try {
    return PenggunaResponse.dari(repository.saveAndFlush(pengguna));
} catch (DataIntegrityViolationException exception) {
    throw new EmailSudahTerdaftarException();
}
```

finally digunakan untuk melepas resource pemrosesan foto walaupun operasi gagal. PengolahFoto.java memakai try-with-resources untuk stream dan finally untuk reader/graphics/writer, misalnya reader.dispose() pada baris 63. IOException dan IllegalArgumentException ditangkap dan diubah menjadi respons input foto tidak valid. Batas unggah saat ini 10 MB, JPEG/PNG, maksimal 6000 piksel per sisi dan 12 megapiksel; hasilnya dikompresi ulang.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/service/PengolahFoto.java, baris 23–65](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/service/PengolahFoto.java#L23-L65)

```java
// Cuplikan kontrol resource dari PengolahFoto.proses(...).
// Pembacaan dan pengolahan gambar di dalam try dipersingkat.
try {
    reader.setInput(imageInput, true, true);
    // ... validasi dimensi dan pengolahan gambar ...
} finally { reader.dispose(); }
```

### Collection framework dan generics

Klaim menyimpan data bukti dinamis dengan List<BuktiKlaim> dan ArrayList<>. Generics membatasi elemen daftar menjadi BuktiKlaim, bukan sembarang Object. Constructor membuat tiap bukti menggunakan new BuktiKlaim(this, keterangan); this menunjuk klaim induk. Pencarian memakai Page<Laporan> dari Spring Data untuk paginasi; ini dibedakan dari List milik Java Collections.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java, baris 41–44](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java#L41-L44)

```java
private List<BuktiKlaim> bukti = new ArrayList<>();
```

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java, baris 71–71](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java#L71-L71)

```java
for (String keterangan : keteranganBukti) { bukti.add(new BuktiKlaim(this, keterangan)); }
```

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java, baris 258–258](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/model/Klaim.java#L258-L258)

```java
public List<BuktiKlaim> getBukti() { return List.copyOf(bukti); }
```

### Adaptasi Java 21 tanpa Spring untuk penjelasan lisan

File tambahan docs/uas/java-biasa/FoundlyJava21.java dapat dijalankan dengan JDK 21 saja. Ini adaptasi belajar dari konsep Foundly, bukan source backend pengganti atau fitur baru yang sudah terpasang di web. Class dibuat nested dalam satu file agar mudah dibuka. Demo menghilangkan JPA, HTTP, foto, autentikasi, PostgreSQL, transaksi, dan cabang alur lain; aturan produksi tetap menjadi rujukan utama.

Padanannya: anotasi @Entity tidak diperlukan untuk membuat objek Java; constructor dependency injection dapat dipanggil manual dengan new; repository database diganti interface PenyimpananLaporan dan implementasi List di memori; handler HTTP diganti main() dan try-catch. Interface buatan pada demo ini tidak diklaim sudah dipakai backend produksi.

Lokasi: docs/uas/java-biasa/FoundlyJava21.java

```java
// Cuplikan demo Java biasa; file lengkap dapat dijalankan terpisah.
interface PenyimpananLaporan {
    void simpan(Laporan laporan);
    List<Laporan> semua();
}
static final class PenyimpananMemori implements PenyimpananLaporan {
    private final List<Laporan> data = new ArrayList<>();
    @Override public void simpan(Laporan laporan) { data.add(laporan); }
    @Override public List<Laporan> semua() { return List.copyOf(data); }
}
```

PenyimpananMemori memenuhi kontrak interface melalui implements. LaporanService pada demo menerima interface tersebut lewat constructor, sehingga contoh DIP dapat diperagakan tanpa container Spring. Dalam aplikasi sesungguhnya, contoh DIP yang utama tetap PasswordEncoder pada PenggunaService.

```java
// Cuplikan main() pada demo Java biasa.
PenyimpananLaporan penyimpanan = new PenyimpananMemori();
new LaporanService(penyimpanan).buat(penemu, barang.get(0));
Klaim klaim = new Klaim(laporan, pemilik,
        List.of("Nomor seri cocok dengan nota"));
klaim.setujui(penemu);
klaim.serahkan(penemu);
```

Jalankan dari root proyek dengan JDK 21: java docs/uas/java-biasa/FoundlyJava21.java. Hasil eksekusi memperlihatkan dua panduan berbeda, bukti kosong ditolak, daftar bukti tidak bisa diubah lewat getter, aktor yang bukan penemu ditolak, status MENUNGGU_PENYERAHAN sesudah persetujuan, lalu SELESAI sesudah penyerahan. Percobaan penyerahan kedua juga ditolak. Data demo hanya berada di memori.

# 3. Antarmuka grafis (GUI)

## 3a. Minimal tiga form/layar dan validasi input (6 poin)

GUI final adalah web React/CSS yang berkomunikasi dengan backend Java 21. Java tidak mengatur layout halaman. Form disusun dalam komponen React, sedangkan aturan keputusan, status, hak akses, dan penyimpanan tetap diperiksa di backend. Tiga layar pertama pada tabel sudah mencukupi jumlah minimal; layar tambahan memperlihatkan alur lengkap.

| Form / layar | File dan komponen | Layout serta validasi |
| --- | --- | --- |
| Login / daftar | frontend/src/pages/Reports.jsx — AuthPage | Satu form di tengah, label jelas, tombol Login/Daftar dan Google jika diaktifkan; field wajib, pesan gagal, dan status proses. |
| Cari barang | frontend/src/pages/Reports.jsx — ReportsPage | Filter kategori/lokasi/kata kunci, kartu hasil, paginasi, keadaan kosong dan error. |
| Buat laporan | frontend/src/pages/Reports.jsx — NewReportPage | Jenis laporan, barang, kategori, lokasi, waktu, kontak, foto opsional; input wajib dan pemeriksaan backend. |
| Ajukan klaim | frontend/src/pages/Reports.jsx — ClaimForm | 1–5 bukti, foto wajib, WhatsApp wajib dan Instagram opsional; kesalahan ditampilkan di form. |
| Kelola laporan | frontend/src/pages/ManageReport.jsx — ManageReport, FinderClaimCard | Penemu membaca bukti privat, menerima/menolak dengan alasan saat menolak, lalu mengonfirmasi pengembalian. |

Konsistensi layout berasal dari frontend/src/styles.css dan frontend/src/redesign.css: warna, tipografi, tombol, panel, dan tampilan responsif digunakan bersama. Validasi frontend membantu pengguna; backend tetap memeriksa request yang dikirim langsung tanpa form. DTO BuatLaporanRequest membatasi panjang nama/lokasi, Laporan memeriksa waktu WIB, dan PengolahFoto membatasi jenis/ukuran/dimensi file.

## 3b. Event handling terhubung ke class OOP (8 poin)

Contoh event: pengguna menekan Kirim klaim. ClaimForm memasang onSubmit={submit}; handler mencegah reload, menyiapkan FormData berisi JSON dan foto, memanggil API, lalu menampilkan sukses atau error. Handler tidak memutuskan kepemilikan dan tidak mengubah status database. Pemeriksaan foto kosong di frontend adalah validasi pengalaman pengguna; syarat yang sama tetap ditegakkan backend.

[Lokasi: frontend/src/pages/Reports.jsx, baris 1006–1018](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/frontend/src/pages/Reports.jsx#L1006-L1018)

```javascript
// Cuplikan handler ClaimForm; FormData body dibuat sebelumnya.
try {
  await api.request("/api/klaim", { method: "POST", body });
  setFlash("Permintaan dikirim ke penemu");
  navigate("/klaim-saya");
} catch (e) {
  setError(e);
} finally {
  setBusy(false);
}
```

Urutan objek: ClaimForm → frontend/src/api/client.js → KlaimController.ajukanFoto() → KlaimService.ajukan() → Laporan.pastikanDapatDiklaim() dan constructor Klaim/BuktiKlaim → KlaimRepository → PostgreSQL → KlaimResponse → GUI. Controller mengambil ID akun dari principal sesi, bukan mempercayai ID pengaju dari formulir.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/controller/KlaimController.java, baris 33–38](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/controller/KlaimController.java#L33-L38)

```java
@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
public ResponseEntity<KlaimResponse> ajukanFoto(@AuthenticationPrincipal FoundlyUserPrincipal principal,
        @Valid @RequestPart("klaim") AjukanKlaimRequest request, @RequestPart("foto") MultipartFile foto) {
    KlaimResponse hasil = service.ajukan(principal.id(), request, foto);
    return ResponseEntity.created(URI.create("/api/klaim/" + hasil.id())).body(hasil);
}
```

KlaimService memeriksa akun aktif, klaim aktif ganda, panjang bukti setelah trim, dan foto. Keputusan penemu diproses PenemuService.putuskan(); method ini mengunci laporan, memeriksa penemu, memanggil Klaim.putuskanOlehPenemu(), lalu mengubah laporan ke MENUNGGU_PENYERAHAN bila diterima. Penerimaan belum berarti barang telah dikembalikan.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/service/PenemuService.java, baris 56–69](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/service/PenemuService.java#L56-L69)

```java
// Cuplikan: pemeriksaan akun dan pengambilan lock ada sebelum baris ini.
klaim.putuskanOlehPenemu(penemu,
        Boolean.TRUE.equals(request.disetujui()), request.alasan());
if (Boolean.TRUE.equals(request.disetujui())) laporan.tungguPenyerahan();
```

Serah terima dijalankan KlaimService.serahkanOlehPenemu() dengan @Transactional, lalu catatPenyerahan() membuat Penyerahan dan menyelesaikan klaim/laporan. Jika penyimpanan gagal, transaksi membatalkan perubahan database. Lock dan constraint database membantu mencegah dua persetujuan bersamaan. Perlindungan ini tidak disimulasikan sebagai transaksi pada demo Java biasa.

[Lokasi: backend/src/main/java/id/ac/upnvj/foundly/service/KlaimService.java, baris 165–193](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/blob/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48/backend/src/main/java/id/ac/upnvj/foundly/service/KlaimService.java#L165-L193)

```java
// Cuplikan catatPenyerahan(); cabang laporan pendukung dipersingkat.
Penyerahan penyerahan = new Penyerahan(klaim, petugas, catatan);
klaim.selesaikan(petugas);
klaim.getLaporanTemuan().selesaikanPenemuan();
// ... penutupan laporan pendukung dan klaim tertunda lainnya ...
return PenyerahanResponse.dari(
        penyerahanRepository.saveAndFlush(penyerahan));
```

# 4. Program dan laporan

## 4a. Fungsionalitas, struktur kode, dan bukti program berjalan (10 poin)

Fungsi dasar yang tersedia meliputi registrasi/login, pencarian, laporan kehilangan/temuan, klaim temuan dengan bukti teks dan foto, tanggapan berfoto pada kehilangan, keputusan terima/tolak, notifikasi penerimaan, kontak privat sesuai hak akses, penyerahan, serta riwayat. Penemu dapat memeriksa klaim laporannya sendiri; alur Petugas tetap tersedia. Tidak ada pencocokan AI atau penetapan pemilik otomatis dari kecocokan ciri.

| Folder | Isi dan tanggung jawab |
| --- | --- |
| backend/src/main/java/id/ac/upnvj/foundly/model/ | Class domain dan aturan objek. |
| …/controller/ dan …/dto/ | Endpoint HTTP, validasi request, dan pemetaan respons yang membatasi data privat. |
| …/service/ dan …/repository/ | Koordinasi proses, transaksi, dan akses data melalui Spring Data JPA. |
| …/exception/ dan …/config/ | Custom exception, penanganan error, konfigurasi keamanan/dependensi. Tanda … merujuk folder foundly di baris pertama. |
| backend/src/main/resources/db/postgresql/ | Migrasi skema PostgreSQL V1–V12. SQL tambahan fitur klaim berada pada db/fitur-klaim/. |
| backend/src/test/java/id/ac/upnvj/foundly/ | Pengujian domain/API, migrasi, hak akses, foto, dan alur utama. |
| frontend/src/ dan frontend/e2e/ | React/CSS, API client, serta pengujian browser. |
| docs/uas/java-biasa/ | Adaptasi demonstrasi Java 21 tambahan untuk memahami konsep tanpa framework. |

Cara menjalankan aplikasi: aktifkan PostgreSQL khusus Foundly, isi environment lokal sesuai .env.example, jalankan ./mvnw spring-boot:run dari backend, lalu npm ci dan npm run dev dari frontend. JDK yang dipakai harus 21. Panduan lengkap dan mode demo terisolasi ada di docs/uas/menjalankan.md. File .env dan kredensial tidak dicantumkan dalam laporan.

| Bukti verifikasi | Hasil dan batas bukti |
| --- | --- |
| Riwayat versi V12 pada AGENTS.md | Tercatat 126 tes Java/PostgreSQL lulus untuk versi V12 dan privasi identitas pemeriksa. Ini hasil pengujian terdahulu, bukan suite yang diulang saat penulisan laporan. |
| Perubahan batas foto 10 MB | Tercatat 23 tes Java/PostgreSQL, 8 tes API client, format/build Vite dan 2 skenario Chrome lulus untuk perubahan terkait; 23 bukan tambahan yang boleh dijumlahkan ke 126. |
| Pemeriksaan sesi penulisan ini | Build Vite lulus. File JavaScript dan CSS live identik dengan build lokal commit 3f867ca; health API HTTP 200/UP. Status deployment GitHub melaporkan Vercel dan Railway sukses. |
| Demo Java biasa tambahan | Dijalankan dengan OpenJDK 21.0.13.1: polymorphism, input tidak valid, perlindungan collection, penolakan aktor salah, perubahan status dan penyerahan berulang berhasil diperagakan. |
| Batas kesimpulan | Build dan health tidak membuktikan seluruh alur produksi bebas error. Sesi ini tidak login memakai akun produksi, menjalankan mutasi cloud, atau mengulang suite Java/PostgreSQL penuh. |

Skenario demonstrasi lokal: buat akun A sebagai penemu dan B sebagai calon pemilik; A membuat temuan, B mengirim klaim berbukti teks/foto, A memeriksa dan menerima, B membuka kontak/foto sesuai haknya, lalu A mencatat pengembalian. Tunjukkan juga satu input yang ditolak dan satu panduan barang berbeda. Untuk kehilangan, penemu mengirim TanggapanKehilangan kepada pelapor; ini jalur berbeda dari Klaim atas temuan.

[Aplikasi publik: https://www.foundlyupnvj.site/](https://www.foundlyupnvj.site/)

[Source rujukan: commit 3f867ca pada Fathir-Ahmad-Fabiansyah/projekpbo](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/tree/3f867ca65afede9bdd20ebf98b8ecf45ac7aaa48)

## 4b. Narasi source code, diagram, OOP, SOLID, dan anggota (10 poin)

Narasi source dan pemetaan class terdapat pada bagian 1a; diagram relasi pada Gambar 1–2; SRP, LSP, dan DIP pada 1b; implementasi OOP pada bagian 2; integrasi GUI–backend pada 3b; serta struktur dan verifikasi program pada 4a. Potongan kode diberi lokasi folder/file dan penanda cuplikan bila ada bagian yang dipersingkat. Adaptasi Java biasa diberi label terpisah dari source produksi.

| No. | Nama anggota | NIM |
| --- | --- | --- |
| 1 | Fathir Ahmad Fabiansyah | 2510511013 |
| 2 | Adrian Firmansyah | 2510511015 |
| 3 | Dini Sofiana | 2510511002 |

## 4c. Slide dan video presentasi (10 poin)

Slide dan video presentasi berada di luar lingkup pengerjaan dokumen ini sesuai permintaan pengguna.
