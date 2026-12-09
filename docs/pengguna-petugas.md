# Daftar pengguna untuk Petugas

Backend tetap Java 21/Spring Boot; halaman memakai React dan CSS yang sudah ada.
Masuk dengan akun **PETUGAS**, buka **Petugas → Pengguna**. Akun PENGGUNA biasa
dan pengunjung tidak dapat membuka daftar, termasuk melalui API langsung.

Daftar menampilkan nama, email, peran, waktu registrasi WIB, status aktif/nonaktif,
dan apakah akun terhubung Google. Akun terbaru tampil lebih dahulu (ID menurun).
Status Google menunjukkan keterhubungan akun, bukan satu-satunya cara login.

Cari berdasarkan sebagian nama/email tanpa membedakan huruf besar/kecil, lalu
tekan **Cari pengguna**. Filter **Status akun** dan **Terhubung Google** dapat
digabungkan. Halaman menampilkan 10 akun; gunakan navigasi halaman untuk hasil
berikutnya. **Reset pencarian** membersihkan pencarian/filter dan kembali ke
halaman pertama; **Muat ulang daftar** mengambil data terbaru.

Fitur ini hanya membaca daftar. Tidak ada perubahan role, penonaktifan, atau
penghapusan akun. Tidak menambah role ADMIN: administrasi menggunakan PETUGAS
sesuai model Foundly.

## Kontrak API

GET `/api/petugas/pengguna`, session PETUGAS aktif.

| Parameter | Nilai/default |
| --- | --- |
| kataKunci | Kosong; maksimal 255 karakter, trim, pencarian literal |
| status | semua (default), aktif, nonaktif |
| google | semua (default), terhubung, belum |
| page | 0 (default), minimal 0 |
| size | 20 (default), 1–100 |

Response menggunakan `HalamanResponse`: data, page, size, totalElements.
Setiap entri berisi id, nama, email, peran, terdaftarAt, aktif, googleTerhubung.
Response memakai Cache-Control: no-store. Query menggunakan proyeksi DTO tanpa
mengambil hash password atau subject Google. Security filter memeriksa authority
PETUGAS dan service membaca ulang role/keaktifan terkini dari database.
Belum login mendapat 401, pengguna biasa/petugas yang dicabut aksesnya 403,
parameter tidak valid 400. Hasil kosong tetap 200.

Tidak ada perubahan skema/migration: memakai tabel pengguna dan kolom V4 yang
sudah tersedia. Tidak membuat akun petugas baru atau mengubah data produksi.

## Verifikasi 9 Desember 2026

- Java 21 + PostgreSQL terisolasi: seluruh **86 tes backend lulus**, tanpa
  failure/error/skipped. Lima tes direktori mencakup otorisasi, pencabutan role,
  akun nonaktif, privasi response, registrasi nyata, pencarian/filter/paginasi dan
  validasi parameter.
- Tujuh tes API client, format frontend dengan end-of-line auto, dan build Vite
  lulus.
- Tujuh alur browser lama dengan backend nyata serta enam skenario UI Google
  dengan provider/API mock lulus. Dua skenario browser direktori dengan backend
  nyata lulus setelah ekspektasi email tes disesuaikan dengan normalisasi
  lowercase backend; kedua skenario diulang dan lulus setelah perapian CSS final.
- Chrome memeriksa tampilan pada lebar 320, 390, 768, dan 1440 tanpa overflow
  horizontal halaman. Bukti lokal memakai akun fiktif/database terpisah.

Pengujian ini tidak memakai login Petugas produksi. Pembacaan daftar menggunakan
sesi Petugas di Railway/Vercel belum diverifikasi langsung; jangan menyamakan tes
lokal atau pemeriksaan endpoint tanpa login dengan pembacaan data cloud.
