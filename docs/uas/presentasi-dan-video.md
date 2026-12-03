# Bahan presentasi dan video Foundly

[Slide HTML](slides.html) dapat dibuka langsung pada browser, dinavigasi dengan tombol Sebelumnya/Berikutnya atau keyboard kiri/kanan, dan dicetak ke PDF. [PDF slide](slides-foundly.pdf) juga tersedia; dapat dihasilkan ulang melalui `npm run slides:pdf` dari frontend. Susunan slide adalah pilihan kelompok untuk membantu penjelasan, bukan ketentuan jumlah slide dari dosen. Isi identitas/kontribusi aktual sebelum menggunakannya sebagai slide final.

Video final **belum dibuat**: seluruh 3–4 anggota wajib terlibat dan menunjukkan pemahaman. Naskah pengguna tidak menentukan durasi video. Jangan menampilkan password, `.env`, `.local/demo-config.json`, atau data identitas asli saat merekam demo.

## Susunan pembicaraan untuk diisi kelompok

| Segmen | Isi yang perlu dijelaskan | Pembicara aktual |
| --- | --- | --- |
| Masalah, tujuan, izin web | Kebutuhan barang hilang/temuan, publik vs privat, penyesuaian desktop ke web menurut konfirmasi pengguna | Perlu diisi anggota |
| Rancangan PBO | Sembilan class domain, relasi, constructor, inheritance dan override | Perlu diisi anggota |
| Jalur source dan SOLID | React → API → controller → service → domain/repository; SRP/LSP/DIP konkret | Perlu diisi anggota |
| Demo pengguna | Daftar/login, form validasi, laporan hilang/temuan, pencarian, bukti klaim | Perlu diisi anggota |
| Demo petugas | Penitipan, pemeriksaan, keputusan, penyerahan, status/riwayat | Perlu diisi anggota |
| Pengujian dan batas | 58 tes backend PostgreSQL, 4 unit API client, 7 browser pada 3 Desember; video/kontribusi manual dan roadmap | Perlu diisi anggota |

Jika kelompok tiga orang, gabungkan segmen; jika empat, bagi sesuai kontribusi nyata. Setiap anggota tetap harus dapat menjawab pertanyaan semua bagian. Jangan mengisi tabel sebagai kontribusi yang sudah terjadi bila baru rencana pembagian.

## Skenario rekaman demo nyata

1. Nyalakan MySQL/backend/React menurut [panduan](menjalankan.md). Buka health dan layar web. Gunakan profil browser/sesi berbeda untuk penemu, calon pemilik, petugas; hindari mengganti akun dengan session yang bercampur.
2. Tunjukkan form registrasi/login: input kosong ditolak, password salah menghasilkan pesan generik, lalu login berhasil. Registrasi publik tidak menyediakan pilihan petugas.
3. Penemu membuat laporan penemuan. Jelaskan perbedaan deskripsi publik dan ciri privat. Laporan menjadi MENUNGGU_PENITIPAN.
4. Buka daftar/detail sebagai pengunjung publik. Cari berdasarkan kategori/lokasi dan perlihatkan panduan BarangElektronik. Identitas pelapor/ciri privat tidak tampil. Klaim belum dibuka sebelum penitipan.
5. Petugas membuka tab **Penitipan barang**, memilih laporan pada antrean, lalu menerima penitipan dengan lokasi lemari/ruang. Status menjadi TERSEDIA.
6. Calon pemilik membuat kehilangan pendukung bila ingin, membuka detail temuan, menekan **Ajukan Klaim Kepemilikan**, lalu mengirim minimal satu bukti teks. Kehilangan pendukung opsional. Coba klaim duplikat untuk memperlihatkan penolakan proses. Status pengajuan tersedia di **Klaim Saya**.
7. Petugas membuka bukti dan ciri pembanding privat. Tekan Mulai pemeriksaan. Tunjukkan bahwa penolakan tanpa alasan ditolak; ambil keputusan yang sesuai skenario. Jika perlu penolakan penuh, gunakan klaim/data lain agar alur sukses tetap dapat dilanjutkan.
8. Untuk klaim disetujui, jelaskan perbedaan DISETUJUI dan sudah diserahkan. Centang pemeriksaan fisik dan catat penyerahan. Buka riwayat pemilik dan detail temuan/kehilangan yang sudah SELESAI.
9. Tunjukkan hasil tes otomatis dan demo terminal PBO. Jangan mengirim request penyerahan dua kali lewat UI hanya untuk memenuhi adegan; tes HTTP sudah membuktikan penolakan pengulangan dan konflik dua petugas.
10. Tutup dengan batas implementasi serta kontribusi aktual. Simpan video dan cek suara/tampilan semua anggota sebelum unggah LeADS.

## File/method yang dibuka saat menjelaskan source

- `LaporanService.buat()` dan constructor subclass: object dibuat dengan constructor/this/super.
- `LaporanResponse.dari()`: referensi Barang memanggil override setelah JPA memuat subclass.
- `Klaim` dan `Laporan`: state private dan method transisi, bukan setter status.
- `Klaim.getBukti()`: List.copyOf; kaitkan dengan tes collection tidak bisa dihapus dari luar.
- `PenggunaService` dan `SecurityConfig`: dependency interface PasswordEncoder dan BCrypt.
- `KlaimService.serahkan()`: satu transaksi, urutan lock, perubahan laporan/klaim dan pencatatan penyerahan.
- V3 SQL: CHECK yang diperluas, generated unique index, dan unique penyerahan.
- `frontend/src/api/client.js`: credentials, CSRF, error dan sesi berakhir; handler React hanya mengurus interaksi.

## Latihan silang semua anggota

Setiap anggota berlatih menjawab: mengapa Barang abstract? Di mana override benar-benar dipanggil? Apa bedanya interface dan abstract class dalam proyek? Mengapa bukti tidak boleh dikirim publik? Siapa yang boleh memutuskan klaim? Apa yang terjadi bila insert penyerahan gagal? Apa yang mencegah dua persetujuan? Mengapa session/CSRF dan hostname perlu konsisten? Apa bukti tiga prinsip SOLID? Bagian mana masih rencana?

Kelompok memeriksa source, laporan, slide, dan video sebelum pengumpulan **18 Desember 2026 pukul 23.59 WIB** melalui LeADS. PDF slide diperbarui untuk PostgreSQL; identitas kelompok tetap perlu diisi. Source ZIP dapat dibuat dengan `scripts/paket-uas.ps1`; script mengecualikan JDK/dependensi, target, .env, cache, dan data demo. Tidak ada upload otomatis pada pekerjaan ini.
