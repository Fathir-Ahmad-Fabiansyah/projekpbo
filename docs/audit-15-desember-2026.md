# Audit Foundly — 15 Desember 2026

Target publik: https://www.foundlyupnvj.site/. Audit membandingkan halaman live,
source main setelah pull `f90b281`, API dan alur lokal dengan Java 21/PostgreSQL 18.
Tidak login dengan Google pribadi, membaca direktori akun produksi, atau membuat
laporan/klaim uji di cloud. Data dan akun tes privat seluruhnya fiktif/lokal.

## Temuan dan tindakan

| Temuan | Tindakan |
| --- | --- |
| Source belum memiliki upload barang; placeholder detail selalu menyatakan foto belum tersedia | Menambah foto opsional temuan end-to-end, penyimpanan PostgreSQL V7 dan pengelolaan khusus pemilik; [kontrak/batas](foto-temuan.md) |
| Label KEHILANGAN pada kartu/tab beranda berbunyi “Dicari pemilik” | Mengganti dengan “Hilang”; PENEMUAN tetap “Ditemukan” |
| Form dan metadata masih menggambarkan verifikasi hanya melalui Petugas | Menyesuaikan penjelasan dengan pemeriksaan bukti oleh penemu; alur Petugas tetap tersedia |
| Kata kunci `%`/`_` diperlakukan sebagai wildcard SQL | Menggunakan pencarian substring literal, seperti filter lokasi; tes regresi membedakan teks `%_` dari teks biasa |
| Logo belum memakai referensi F kiriman pengguna | SVG geometris digambar ulang berdasarkan referensi untuk header, footer, halaman akun dan favicon. Ini adaptasi vektor, bukan file raster asli |
| Foto ponsel dapat membawa EXIF/GPS dan arah tampilan | Normalisasi JPEG, penerapan orientasi JPEG, pembuangan metadata, batas ukuran/dimensi; tidak menyimpan nama berkas |
| Uji ulang menemukan form kosong saat membatalkan pratinjau karena file null masih dibaca | Pratinjau hanya dirender bila file dan URL masih ada; regresi browser memastikan form tetap terlihat dan tidak ada page error |

## Cakupan verifikasi

| Area | Pemeriksaan |
| --- | --- |
| Web publik live awal | Beranda, katalog, panduan, login, daftar serta gerbang anonim laporan baru/laporan saya/Petugas pada 390 dan 1440 px: 16 kombinasi tanpa page error atau overflow; health dan daftar HTTP 200; domain tanpa www mengarah ke www |
| Backend | Domain, validasi, autentikasi/password/Google verifier, role, akun nonaktif, CSRF/CORS, privasi ciri/kontak, IDOR, klaim penemu/Petugas, arsip, konkurensi persetujuan, rollback penyerahan, migrasi lama ke V7 |
| Foto | Multipart HTTP nyata, normalisasi/persistensi, JSON kompatibel, publik tanpa kontak privat, otorisasi ganti/hapus, CSRF, akun nonaktif, berkas salah/terlalu besar/dimensi salah, rollback, arsip 404 dan penghapusan gambar lama |
| Browser lokal | Registrasi/login, pencarian/filter, laporan, klaim, pemeriksaan/penyerahan, pembatalan, direktori Petugas, kontak privat/arsip, foto, empty/error/session expiry, keyboard/menu, login Google dengan provider mock dan layout 320–1440 px |

Hasil putaran backend awal: **112 tes lulus**, tanpa failure/error/skipped.
Putaran browser awal: 29 dari 30 lulus; satu tes lintas hostname dijalankan dengan
alamat awal `127.0.0.1`, sehingga dua origin yang mestinya berbeda menjadi sama.
Uji ulang memakai `localhost` untuk origin awal lulus, sehingga seluruh 30
skenario browser terverifikasi (14 backend/database nyata, 16 API/provider mock).
Tidak melonggarkan CORS/cookie. Delapan tes API client, pemeriksaan format
frontend dengan end-of-line auto, dan build Vite lulus.

Enam tes foto final lulus setelah penambahan orientasi JPEG dan pemeriksaan
penghapusan gambar lama (113 skenario backend unik terverifikasi di kedua
putaran). Pengemasan sempat gagal karena JAR dibuka server audit Windows;
setelah server audit dihentikan, pengemasan ulang berhasil tanpa perubahan kode.
Sesudah restart backend, HTTP 200 dan hash SHA-256/byte foto tetap identik.
Dua tes foto browser terakhir lulus sesudah perbaikan pembatalan pratinjau.
Bootstrap akun dimatikan pada restart database uji yang sudah berisi akun,
sesuai instruksi bootstrap; tidak mengubah mekanisme provisioning produksi.

Audit read-only live tambahan memeriksa lima halaman pada lebar
320/390/768/1024/1440 px (25 kombinasi), tanpa overflow/page error. Iframe Google
resmi tampil tanpa error GSI dan config enabled:true. GET me/klaim/namespace
penemu/direktori Petugas anonim mendapat 401; preflight PUT origin www mendapat
200, origin luar 403.

## Pengiriman dan pemeriksaan setelah deployment

Source dipush sebagai `29f82ba5457f3d67b73c9d1dfc1401647bd2971a` ke main.
[GitHub Actions run 14](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49542868620)
selesai sukses (backend PostgreSQL/Testcontainers, image Docker, format/tes/build
frontend). Vercel foundlyupnvj dan Railway foundly-api melaporkan sukses.

Pemeriksaan ulang domain www membuktikan JS `index-BqePESSJ.js` sesuai build,
logo `/foundly-mark.svg` HTTP 200, DTO publik sudah mempunyai `fotoUrl`, dan
health UP. Sebanyak 25 kombinasi halaman/lebar diulang tanpa overflow/page error.
Iframe Google, enabled:true dan pembatasan API/CORS tetap benar. Screenshot logo
mobile ditinjau langsung. Backend baru tidak membutuhkan env/bucket tambahan.
Server Java/Vite/PostgreSQL uji dihentikan, data lokal tetap disimpan.

Bukti mesin/log/screenshot lokal berada di `.local/audit-*` dan tidak dimasukkan
ke repository. Audit ini tidak mencakup penetration test eksternal, pengujian
beban besar, pemeriksaan billing/backup dashboard hosting, atau consent Google
pribadi. Keberhasilan alur lokal tidak dinyatakan sebagai uji mutasi cloud.
