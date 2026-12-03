# Membaca kode Foundly sebagai mahasiswa PBO

Contoh padanan pada dokumen ini **hanya bahan belajar**. Kode produksi tetap Java 21 dan tidak diubah menjadi program praktikum terpisah. Tugas penjelasan Fatir/Patir dari konteks lama tidak berarti mengubah JDK atau menimpa repository.

## `record` adalah wadah data

`dto/HealthResponse.java` menggunakan:

```java
public record HealthResponse(String application, String status, String message) { }
```

Compiler menyediakan constructor, accessor `application()`/`status()`/`message()`, serta equals/hashCode/toString. Field tidak diberi setter. Padanan sederhana dengan class biasa, disimpan di bahan belajar saja:

```java
public final class HealthResponseSederhana {
    private final String application;
    private final String status;
    private final String message;
    public HealthResponseSederhana(String application, String status, String message) {
        this.application = application;
        this.status = status;
        this.message = message;
    }
    public String application() { return application; }
    public String status() { return status; }
    public String message() { return message; }
    // equals/hashCode/toString juga disediakan record, belum ditulis di contoh ringkas ini.
}
```

Record tidak otomatis membuat isi List menjadi immutable secara mendalam. Domain Klaim sengaja memakai `List.copyOf` agar bukti tidak bisa dihapus dari luar. Record kredensial menimpa `toString` agar password tidak ikut tercetak ketika request dicatat pada logging debug.

## Switch expression memilih object

Pada `LaporanService.buat()`, `switch (request.kategori())` menghasilkan `new BarangElektronik(...)`, `new KartuIdentitas(...)`, atau `new BarangUmum(...)`. Hasilnya disimpan pada variabel bertipe Barang.

Padanan cara berpikir dengan percabangan biasa:

```java
Barang barang;
if (request.kategori() == KategoriBarang.ELEKTRONIK) {
    barang = new BarangElektronik(request.namaBarang(), request.deskripsiPublik(), request.ciriPrivat());
} else if (request.kategori() == KategoriBarang.KARTU_IDENTITAS) {
    barang = new KartuIdentitas(request.namaBarang(), request.deskripsiPublik(), request.ciriPrivat());
} else {
    barang = new BarangUmum(request.namaBarang(), request.deskripsiPublik(), request.ciriPrivat());
}
```

Sintaks `->` pada switch bukan pemanggilan lambda. `case null` pada switch filter kategori di Java 21 menangani tidak dipilihnya kategori. Switch factory ini tetap perlu diubah jika kategori ditambah; jangan menganggapnya otomatis OCP.

## Annotation JPA adalah petunjuk pemetaan

- `@Entity` menandai class yang dapat disimpan/dimuat JPA.
- `@Id` dan `@GeneratedValue` memetakan ID dari database.
- `@ManyToOne` menghubungkan banyak laporan/klaim ke satu akun; `@OneToOne` untuk deskripsi barang eksklusif atau penyerahan unik.
- `@Inheritance(SINGLE_TABLE)` menyimpan seluruh subclass Barang dalam satu tabel. Discriminator kategori menentukan class saat dibaca.
- `fetch = LAZY` menunda pemuatan relasi. Object bisa berupa proxy; perbandingan identitas memakai getter `getId()` agar tetap benar pada proxy, bukan mengakses private field milik object lain langsung.
- `@Version` adalah nomor versi untuk mendeteksi update dengan state lama.
- `@Transactional` pada service membentuk batas transaksi. Jika terjadi runtime exception sebelum commit, perubahan dalam transaksi dibatalkan.

Annotation saja tidak membuktikan penguasaan PBO. Bukti encapsulation berada pada method transisi, inheritance pada hierarki, dan polymorphism pada pemanggilan kontrak Barang.

## Lambda dan method reference memproses collection

Pada `KlaimResponse.dari()`, `klaim.getBukti().stream().map(BuktiKlaim::getKeterangan).toList()` berarti: ambil setiap bukti, panggil getKeterangan, lalu kumpulkan hasilnya. Padanan sederhana:

```java
List<String> hasil = new ArrayList<>();
for (BuktiKlaim bukti : klaim.getBukti()) {
    hasil.add(bukti.getKeterangan());
}
```

`hasil.map(LaporanResponse::dari)` pada Page menjalankan pemetaan serupa sambil mempertahankan informasi halaman. Ini bukan bukti polymorphism subclass dengan sendirinya; polymorphism terjadi **di dalam** `LaporanResponse.dari()` ketika method Barang di-override.

## Constructor juga menjaga input domain

Annotation `@Size` pada DTO memvalidasi request HTTP. `@Column(length = ...)` membantu pemetaan database. Keduanya tidak otomatis menjalankan validasi ketika teman kelas membuat object dengan `new BarangUmum(...)` di Java biasa. Karena itu constructor domain juga memeriksa batas panjang dan melempar `IllegalArgumentException` bila dilanggar.

Contoh memakai class produksi setelah penyempurnaan backend:

```java
try {
    Barang barang = new BarangUmum("x".repeat(121), "Hitam", "Isi privat");
} catch (IllegalArgumentException exception) {
    System.out.println(exception.getMessage());
}
```

Constructor menolak nama yang melebihi 120 karakter sebelum object dapat digunakan atau disimpan. Pemeriksaan `if`, pemanggilan constructor, dan exception adalah konsep Java. Laporan juga menolak waktu masa depan dengan `LocalDateTime.now(ZoneId.of("Asia/Jakarta"))`; aturan ini tetap benar ketika komputer server memakai UTC. Controller/service meneruskan input ke domain, dan `ApiExceptionHandler` dibantu Spring untuk mengubah kegagalan menjadi HTTP 400.

## Interface, injection, dan event React

`PasswordEncoder encoder` adalah referensi interface. Konfigurasi menyediakan object BCryptPasswordEncoder. `PenggunaService` memanggil `encoder.encode()` tanpa membuat object BCrypt di setiap registrasi. `DemoPBO` menunjukkan penggunaan interface yang sama secara langsung.

`onSubmit={submit}` di React memasang handler pada event submit. Handler mencegah reload form, membaca input, memanggil API client, dan menampilkan hasil. Keputusan siapa pemilik barang tidak diputuskan handler. `KlaimService` dan domain tetap memeriksa role, bukti, dan status walaupun request dikirim langsung melalui Postman.

Saat demo, buka satu jalur lengkap: `Reports.jsx` → `api/client.js` → `KlaimController.ajukan()` → `KlaimService.ajukan()` → constructor Klaim/BuktiKlaim → repository → PostgreSQL → KlaimResponse → aktivitas pengguna. Setelah itu bandingkan dengan jalur DTO publik yang sengaja tidak mengambil ciri privat.
