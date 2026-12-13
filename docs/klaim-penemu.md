# Klaim langsung ke penemu

Perubahan alur sesuai permintaan pemilik pada 13 Desember 2026
Backend tetap Java 21/Spring Boot, frontend React/CSS, database PostgreSQL
Penemu adalah pemilik laporan PENEMUAN, bukan role akun baru

## Cara mencoba

1. Akun A menerbitkan laporan temuan — langsung berstatus TERSEDIA tanpa wajib penitipan
2. Akun B membuka barang dari beranda/katalog lalu memilih Ajukan Klaim Kepemilikan
3. Akun B mengisi 1–5 ciri spesifik (masing-masing 10–2000 karakter setelah trim), WhatsApp wajib, dan Instagram opsional
4. Akun A membuka Laporan saya → Lihat klaim masuk untuk membaca ciri dan kontak
5. Tombol ✓ Terima klaim meminta konfirmasi; tombol ✕ Tolak klaim meminta alasan
6. Setelah menerima klaim dan benar-benar mengembalikan barang, akun A memilih Barang sudah diserahkan → konfirmasi → Tandai laporan selesai
7. Riwayat pengembalian muncul untuk penemu dan penerima; Petugas tetap dapat membaca seluruh riwayat

Persetujuan membuat status MENUNGGU_PENYERAHAN, belum SELESAI
Hanya satu klaim dapat diterima untuk setiap temuan, termasuk saat request bersamaan
Penyerahan atomik menyelesaikan klaim, laporan temuan, kehilangan pendukung jika ada, dan menolak klaim lain yang belum diputuskan
Petugas tetap dapat membantu penitipan, pemeriksaan dan penyerahan melalui portal yang sudah ada

Pelapor kehilangan juga wajib mengisi WhatsApp, dengan Instagram opsional
Kontak laporan kehilangan disimpan privat, tidak menjadi direktori kontak publik
Untuk menghubungi calon pemilik, penemu hanya membuka kontak dari klaim pada laporannya sendiri
Klaim dapat diajukan tanpa laporan kehilangan pendukung; kontak di form klaim tetap wajib

## Privasi dan akses

| Data | Publik/pengguna lain | Pengaju | Penemu laporan terkait | Petugas lain |
| --- | --- | --- | --- | --- |
| Nama/deskripsi/lokasi/status laporan | Ya, selama belum dihapus | Ya | Ya | Ya |
| Bukti klaim | Tidak | Klaim sendiri | Klaim atas laporannya | Ya, untuk pemeriksaan |
| WhatsApp dan Instagram klaim | Tidak | Tidak dikembalikan oleh DTO klaim biasa | Ya, melalui endpoint penemu | Tidak |
| Ciri privat laporan | Tidak | Tidak melalui response publik | Tidak melalui response publik | Ya, DTO Petugas |

Nomor telepon dinormalisasi dengan membuang spasi, tanda kurung, dan tanda hubung
Format menerima 9–15 angka dengan awalan + opsional; format ini tidak membuktikan nomor aktif atau terhubung ke WhatsApp
Instagram menerima username 1–30 karakter huruf/angka/titik/garis bawah, dengan @ di awal opsional
Tautan kontak menggunakan wa.me/Instagram dan hanya tampil di halaman penemu
Pemeriksaan panjang bukti tidak membuktikan kepemilikan — penemu harus membandingkan cirinya sendiri

Otorisasi ada di service/domain dan membaca akun aktif terkini, bukan sekadar menyembunyikan tombol
GET privat menggunakan Cache-Control no-store
Mutasi tetap memerlukan session dan CSRF; payload ID penemu/role tidak dipakai sebagai sumber hak akses

## Hapus dan selesai

Hapus laporan hanya untuk pemiliknya dan memerlukan konfirmasi
Hapus mengisi laporan.dihapus_at, menyembunyikan daftar/detail publik serta Laporan saya, dan membatalkan klaim yang belum diputuskan
Laporan tidak dihapus secara fisik sehingga bukti, relasi dan riwayat lama tetap ada
Laporan yang menunggu penyerahan tidak bisa dihapus sebelum persetujuan dibatalkan atau serah terima diselesaikan
Laporan kehilangan dapat ditandai ditemukan sendiri, kecuali masih menjadi pendukung klaim aktif
Temuan hanya bisa selesai melalui penyerahan terhadap klaim yang sudah diterima

## API

| Method / path | Akses dan hasil |
| --- | --- |
| GET /api/penemu/laporan/{id} | Pemilik laporan sendiri, tanpa kontak |
| GET /api/penemu/laporan/{id}/klaim | Penemu laporan terkait, halaman berisi {klaim, nomorWhatsapp, instagram} |
| POST /api/penemu/klaim/{id}/keputusan | Penemu, body {disetujui, alasan}; 200, alasan wajib bila menolak |
| POST /api/penemu/klaim/{id}/serahkan | Penemu, body {catatan}; 200 |
| DELETE /api/penemu/laporan/{id} | Pemilik laporan, arsip dan batalkan klaim tertunda; 204 |
| POST /api/penemu/laporan/{id}/selesai | Pemilik laporan KEHILANGAN; 200 |

Daftar klaim penemu: default page=0, size=10; maksimum size=100, ID menurun
Namespace penemu terpisah dari GET /api/laporan/** publik agar jalur kontak tidak ikut permitAll
Registrasi/login/role, DTO publik dan endpoint Petugas yang ada tetap dipertahankan
POST laporan kehilangan menerima nomorWhatsapp dan instagram, POST klaim menerima dua field yang sama

## Database dan PBO

Flyway V6 menambah nomor_whatsapp/instagram pada laporan dan klaim serta dihapus_at pada laporan
Kontak data lama tetap NULL; tidak mengarang nomor telepon atau Instagram pemilik
V6 mengubah temuan lama MENUNGGU_PENITIPAN menjadi TERSEDIA dan menghapus prasyarat penitipan sebelum klaim, tanpa menghapus metadata penitipan
Kolom historis klaim.petugas_id dan penyerahan.petugas_id kini dapat menunjuk pemeriksa/pencatat penemu, tanpa mengubah role akun tersebut
klaim.ditutup_otomatis membedakan penolakan turunan saat serah terima dari keputusan manual — termasuk bila pencatat Petugas memiliki klaim lain yang harus ikut ditutup
Larangan keputusan manual atas klaim sendiri tetap dijaga domain dan constraint database
V1–V5 dan arsip MySQL tidak diedit

KontakPemilik adalah class nilai @Embeddable dengan atribut private dan constructor tervalidasi, dipakai langsung oleh Laporan dan Klaim
Domain Laporan menjaga kepemilikan dan status; Klaim menjaga keputusan dan kontrak serah terima
PenemuService menangani akses penemu, DTO khusus kontak, arsip dan keputusan dalam transaksi
KlaimService berbagi proses penyerahan atomik untuk penemu dan Petugas
Empat pilar Barang dan subclass serta demo PBO tetap dipakai

Hasil pengujian dicatat pada [verifikasi aktual](uas/verifikasi.md)
Deploy menjalankan V6 otomatis melalui Flyway, tanpa perlu variabel hosting baru
