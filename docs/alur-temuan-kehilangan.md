# Alur barang temuan dan kehilangan

> Dokumen ini mencatat rancangan dan konfigurasi versi awal. Untuk alur kehilangan yang berjalan dan rancangan terbaru foto privat temuan, gunakan [Pedoman alur Foundly](pedoman-alur-foundly.md).

**Barang temuan** (`#/temuan`). Penemu menerbitkan foto, deskripsi publik dan
ciri terkunci. Calon pemilik membuka **Ini barang saya** dan mengirim deskripsi
ciri miliknya. Penemu melihat permintaan masuk melalui **Laporan saya**,
menerima atau menolak, lalu mencatat penyerahan setelah barang dikembalikan.

**Barang hilang** (`#/kehilangan`). Pelapor menerbitkan foto, deskripsi dan
detail barang publik. Penemu membuka **Saya menemukan barang ini** dan
mengirim foto serta deskripsi kepada pelapor. Pelapor melihat tanggapan di
**Laporan saya** dan bisa menerima satu tanggapan. Tanggapan lain yang masih
menunggu keputusan ditutup. Penemu yang diterima membuka WhatsApp atau
Instagram pelapor dari **Tanggapan saya**. Setelah barang kembali, pelapor
menandai **Barang sudah ditemukan**.

Laporan selesai hilang dari kedua beranda. Tombol **Hapus laporan**
mengarsipkan laporan dan menyembunyikan tautan publik beserta fotonya.
Foto tanggapan kehilangan hanya dapat dibuka oleh pelapor dan pengirimnya.
Isi nomor dan username pada kolom kontak. Teks dan foto yang ditandai publik
dapat dilihat semua orang.

## Publikasi dan pengujian

`POST /api/laporan` menerima dua part, `laporan` berisi JSON
dan `foto` berisi JPEG atau PNG. Temuan mengisi `ciriPrivat`.
Kehilangan mengisi `detailBarangPublik` dan `nomorWhatsapp`,
serta dapat mengisi `instagram`. Arsip sebelum V9 tetap dapat dibaca sesuai
izin awal, termasuk laporan lama tanpa foto. Nilai privat temuan lama masih
menggunakan format penyimpanan lama dan tetap hanya tersedia melalui akses
privat. Enkripsi AES-256-GCM berlaku saat temuan baru diterbitkan.

Untuk mencoba akses, gunakan akun terpisah untuk pelapor, penemu dan pengguna
lain. Sebelum diterima, halaman **Tanggapan saya** hanya menampilkan isi dan
status kiriman. Setelah diterima, periksa bahwa kontak hanya muncul di akun
penemu yang dipilih. Gunakan data fiktif di database lokal.

## Kunci enkripsi

Siapkan `FOUNDLY_CIRI_KEY` sebagai Base64 dari 32 byte acak. Skrip
`scripts/demo-lokal.ps1` menyiapkan kunci demo sendiri dan menyimpannya di
konfigurasi lokal yang diabaikan Git. Untuk menjalankan backend manual dari
PowerShell, isi variabel pada sesi yang akan menjalankan backend.

```powershell
$env:FOUNDLY_CIRI_KEY = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Untuk produksi, simpan kunci yang tetap dalam pengelola rahasia. Masukkan nilainya
ke `foundly-api → Variables` di Railway sebelum menerapkan V9. Pertahankan
kunci yang sama saat restart, deploy ulang dan pemulihan basis data. Tanpa kunci
yang sah, backend menolak publikasi temuan baru. Kunci pengganti tidak bisa
membuka temuan yang sudah dienkripsi dengan kunci lama.
