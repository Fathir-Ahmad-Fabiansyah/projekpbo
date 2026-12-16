# Foto barang

Mulai V9, setiap laporan baru punya satu foto publik, baik temuan maupun
kehilangan. Setelah login, buat laporan, pilih foto, periksa pratinjau lalu
terbitkan laporan. Foto tampil di kartu dan detail. Pemilik dapat mengganti
foto lewat **Laporan saya**. Laporan lama yang fotonya opsional masih bisa
menambah atau menghapus foto. Foto tanggapan penemu untuk laporan kehilangan
hanya terlihat oleh pengirim dan pelapor.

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
| POST `/api/laporan`, `multipart/form-data` | Part `laporan` berupa JSON bertipe `application/json` dan part `foto` berupa JPEG/PNG. Login + CSRF, keduanya disimpan dalam satu transaksi |
| GET `/api/laporan/{id}/foto` | Publik, JPEG + `Cache-Control: no-store`; 404 bila tidak ada foto atau laporan diarsipkan |
| PUT `/api/penemu/laporan/{id}/foto` | Multipart part `foto`, pemilik laporan dengan akun aktif + CSRF |
| DELETE `/api/penemu/laporan/{id}/foto` | Pemilik dengan akun aktif + CSRF, khusus laporan lama dengan foto opsional |

DTO laporan mendapat `fotoUrl` nullable seperti `/api/laporan/12/foto?v=3`.
Parameter versi berubah saat gambar diganti. Byte/base64 gambar tidak masuk
JSON daftar, DTO klaim, atau riwayat. Frontend memakai FormData dan membiarkan
browser menetapkan boundary; header CSRF dan cookie sesi tetap dikirim.

`PengolahFoto`/`OrientasiExif` menggunakan Java ImageIO, BufferedImage,
AffineTransform, ByteBuffer dan try-with-resources. Spring menerima multipart,
memeriksa session/CSRF, memetakan HTTP, dan menjalankan transaksi JPA. Domain
`Laporan.ubahFoto()` menjaga aturan foto wajib dan status arsip.

## Penyimpanan dan hosting

Flyway menambahkan aturan foto wajib melalui V9. Gambar tahan restart/redeploy
karena berada di PostgreSQL. Kapasitas, biaya database, backup dan masa aktif
hosting tetap mengikuti akun/plan pemilik; penyimpanan ini bukan kuota tak
terbatas atau jaminan hosting gratis selamanya. Untuk skala lebih besar,
object storage dapat menjadi pekerjaan terpisah.
