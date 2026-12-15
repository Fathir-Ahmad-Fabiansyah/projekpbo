# Foto barang temuan

Mulai V7, satu laporan **PENEMUAN** boleh mempunyai satu foto publik opsional.
Login → Buat laporan → Saya Menemukan Barang → pilih foto pada langkah 2 →
periksa pratinjau → Terbitkan laporan. Laporan tanpa foto tetap dapat dibuat.
Laporan saya → Lihat klaim masuk menyediakan penambahan, penggantian dan
penghapusan foto, termasuk untuk laporan lama. Foto tampil pada kartu dan detail.

- JPEG atau PNG asli, maksimal **2 MiB**, 6000 piksel per sisi dan 12 megapiksel.
  HEIC, SVG, GIF, PDF dan berkas lain ditolak. Ekspor foto ponsel sebagai JPEG/PNG.
- Isi berkas diperiksa memakai ImageIO Java, bukan hanya nama/ekstensi. Gambar
  ditulis ulang sebagai JPEG dengan sisi terpanjang maksimal 1280 piksel dan
  maksimal 1 MiB tersimpan. Metadata EXIF/GPS/nama berkas tidak disimpan;
  orientasi JPEG diterapkan sebelum metadata dibuang.
- Foto ditampilkan publik. Tutupi nomor KTP/KTM, nomor seri, wajah dan ciri
  rahasia sebelum mengunggah. Sistem tidak melakukan sensor atau verifikasi
  kepemilikan otomatis. Bukti klaim tetap teks privat, terpisah dari foto ini.
- Byte gambar disimpan dalam `foto_laporan.data` PostgreSQL (`bytea`), dirujuk
  oleh `laporan.foto_id` yang nullable/unik. Relasi lazy membuat daftar membaca
  referensi foto tanpa memuat byte gambar. Tidak memakai filesystem Railway
  yang sementara, bucket, layanan gambar berbayar, API key, atau URL eksternal.
- Penggantian/penghapusan membuang gambar lama dalam transaksi yang sama.
  Pengarsipan laporan tetap menjaga riwayat, tetapi endpoint foto publik
  mengembalikan 404. URL foto bukan bukti kepemilikan.

## Kontrak API

| Permintaan | Isi dan akses |
| --- | --- |
| POST `/api/laporan`, `application/json` | Kontrak laporan tanpa foto yang lama, login + CSRF |
| POST `/api/laporan`, `multipart/form-data` | Part `laporan`: JSON bertipe `application/json`; part `foto`: JPEG/PNG. Login + CSRF, penyimpanan laporan/gambar atomik |
| GET `/api/laporan/{id}/foto` | Publik, JPEG + `Cache-Control: no-store`; 404 bila tidak ada foto atau laporan diarsipkan |
| PUT `/api/penemu/laporan/{id}/foto` | Multipart part `foto`; pemilik laporan temuan yang akunnya masih aktif + CSRF |
| DELETE `/api/penemu/laporan/{id}/foto` | Pemilik aktif + CSRF; menghapus foto tanpa menghapus laporan |

DTO laporan mendapat `fotoUrl` nullable seperti `/api/laporan/12/foto?v=3`.
Parameter versi berubah saat gambar diganti. Byte/base64 gambar tidak masuk
JSON daftar, DTO klaim, atau riwayat. Frontend memakai FormData dan membiarkan
browser menetapkan boundary; header CSRF dan cookie sesi tetap dikirim.

`PengolahFoto`/`OrientasiExif` menggunakan Java ImageIO, BufferedImage,
AffineTransform, ByteBuffer dan try-with-resources. Spring menerima multipart,
memeriksa session/CSRF, memetakan HTTP, dan menjalankan transaksi JPA. Domain
`Laporan.ubahFoto()` menjaga bahwa foto hanya milik laporan temuan yang belum
diarsipkan. Tidak mengubah versi Java atau mengganti empat pilar PBO.

## Penyimpanan dan hosting

Flyway menambahkan V7 saat backend terbaru dijalankan; V1–V6 dan arsip MySQL
tidak diedit. Tidak perlu environment baru. Gambar tahan restart/redeploy
karena berada di PostgreSQL. Kapasitas, biaya database, backup dan masa aktif
hosting tetap mengikuti akun/plan pemilik; penyimpanan ini bukan kuota tak
terbatas atau jaminan hosting gratis selamanya. Untuk skala lebih besar,
object storage dapat menjadi pekerjaan terpisah.
