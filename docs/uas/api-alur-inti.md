# API alur inti Foundly

Semua perubahan data membutuhkan session dan `X-CSRF-TOKEN`, kecuali registrasi/login yang tetap membutuhkan CSRF tetapi belum login. GET `/api/auth/csrf` mengembalikan headerName/token; cookie jar harus dipertahankan. ID pelapor/pengaju/petugas diambil dari session, tidak dipercaya dari body.

| Method / URL | Akses | Fungsi |
| --- | --- | --- |
| GET `/api/health` | Publik | Memeriksa server UP |
| GET `/api/auth/csrf` | Publik | Mengambil token CSRF terikat session |
| POST `/api/auth/register` | Publik + CSRF | Membuat PENGGUNA dengan BCrypt, tidak menerima role petugas |
| POST `/api/auth/login` | Publik + CSRF | Login, rotasi session ID |
| GET `/api/auth/me` | Login | Mengambil ID dari session, lalu membaca identitas dan peran terkini akun aktif dari database; akun nonaktif mendapat 403 |
| GET `/api/auth/google/config` | Publik | Client ID publik + nonce terikat sesi; no-store; status linked untuk sesi sendiri |
| POST `/api/auth/google/login` | Publik + CSRF | Verifikasi Google + nonce, signup PENGGUNA atau login subject; email lama tidak digabung otomatis |
| POST `/api/auth/google/link` | Login + CSRF | Tautkan Google dengan email sama ke akun sesi; pertahankan ID/password/role |
| POST `/api/auth/logout` | Login + CSRF | Menghapus session/cookie |
| GET `/api/laporan` | Publik | Filter jenis/kategori/kataKunci/kampus/area dan page/size. `terbuka=true` menyembunyikan laporan selesai atau dibatalkan |
| GET `/api/laporan/{id}` | Publik | Data publik dan panduan subclass |
| POST `/api/laporan` multipart | Login + CSRF | Part JSON `laporan` dan part JPEG/PNG `foto` wajib untuk kedua jenis laporan, disimpan dalam satu transaksi |
| GET `/api/laporan/{id}/foto` | Publik | Foto JPEG normalisasi, no-store; 404 bila kosong/diarsipkan |
| PUT/DELETE `/api/penemu/laporan/{id}/foto` | Pemilik dengan akun aktif + CSRF | Tambah atau ganti multipart `foto`. Hapus foto hanya jika opsional pada laporan lama |
| GET `/api/akun/laporan` | Login | Hanya laporan milik sendiri |
| GET `/api/akun/laporan/riwayat` | Login | Laporan milik sendiri yang sudah ditutup, diurutkan dari penutupan terbaru |
| GET `/api/penemu/laporan/{id}` | Pemilik laporan | Laporan sendiri untuk halaman kelola |
| GET `/api/penemu/laporan/{id}/ciri` | Penemu laporan terkait | Membuka ciri privat temuan, no-store |
| GET `/api/penemu/laporan/{id}/klaim` | Penemu laporan terkait | Bukti dan kontak klaim privat, no-store |
| POST `/api/penemu/klaim/{id}/keputusan` | Penemu laporan terkait | Terima/tolak langsung, alasan wajib saat menolak |
| POST `/api/penemu/klaim/{id}/serahkan` | Penemu laporan terkait | Selesaikan penyerahan atomik setelah klaim diterima |
| DELETE `/api/penemu/laporan/{id}` | Pemilik laporan | Arsipkan dari publik, batalkan klaim atau tanggapan yang tertunda |
| POST `/api/penemu/laporan/{id}/selesai` | Pemilik kehilangan | Tandai sudah ditemukan, selama tidak mendukung klaim aktif |
| POST `/api/tanggapan-kehilangan/laporan/{id}` | Pengguna lain + CSRF | Kirim part multipart `foto` dan field `deskripsi` ke laporan kehilangan yang aktif |
| GET `/api/tanggapan-kehilangan/laporan/{id}` | Pelapor kehilangan | Daftar privat tanggapan masuk |
| GET `/api/tanggapan-kehilangan` | Pengirim | Daftar privat tanggapan sendiri. Kontak pelapor hanya muncul saat tanggapan disetujui |
| POST `/api/tanggapan-kehilangan/{id}/keputusan` | Pelapor kehilangan + CSRF | Terima atau tolak dengan `{"disetujui": true}` atau `false` |
| GET `/api/tanggapan-kehilangan/{id}/foto` | Pelapor dan pengirim tanggapan terkait | Foto privat, no-store |
| GET `/api/petugas/pengguna` | Petugas aktif | Daftar akun privat; pencarian nama/email, filter status/Google, paginasi; hanya baca |
| GET `/api/petugas/laporan?status=...` | Petugas | Antrean temuan dengan DTO privat |
| GET `/api/petugas/laporan/{id}` | Petugas | Ciri privat, pelapor, dan penitipan untuk pemeriksaan |
| POST `/api/petugas/laporan/{id}/terima` | Petugas | Menerima penitipan sehingga TERSEDIA |
| POST `/api/klaim` | Login | Mengajukan 1–5 bukti teks 10–2000 karakter, WhatsApp wajib, Instagram opsional |
| GET `/api/klaim` | Login | Klaim milik sendiri, termasuk bukti privat |
| GET `/api/klaim/{id}` | Pengaju/petugas | Detail klaim privat |
| GET `/api/petugas/klaim?status=...` | Petugas | Antrean pemeriksaan |
| POST `/api/petugas/klaim/{id}/periksa` | Petugas | Mengambil pemeriksaan DIAJUKAN → DALAM_PEMERIKSAAN |
| POST `/api/petugas/klaim/{id}/keputusan` | Pemeriksa klaim | Menyetujui/menolak; penolakan wajib alasan |
| POST `/api/klaim/{id}/batal` | Pengaju sebelum keputusan; penemu terkait/petugas setelah disetujui | Pembatalan dengan alasan |
| POST `/api/klaim/{id}/akhiri` | Pengaju + CSRF | Arsipkan klaim berstatus DITOLAK dengan mencatat `diakhiriAt`. Status dan alasan penolakan tetap tersedia. Permintaan ulang mempertahankan waktu pertama |
| POST `/api/petugas/klaim/{id}/serahkan` | Petugas | Mencatat penyerahan dan seluruh penutupan terkait secara atomik |
| GET `/api/penyerahan` | Login | Riwayat milik pengaju/penemu, atau seluruh riwayat untuk petugas |

Riwayat pengguna terdiri dari klaim dan laporan. Klaim ditolak atau dibatalkan
kedaluwarsa 7 hari setelah keputusan. Untuk klaim selesai, hitungan dimulai
sejak penyerahan. Laporan kedaluwarsa 7 hari setelah ditutup. Pembersihan
berjalan dalam batch dan tetap menyimpan laporan yang masih dirujuk klaim.

Daftar baru memiliki `data`, `page`, `size`, `totalElements`. Default page 0, size 20, maksimal 100. `status` opsional pada antrean petugas, bukan status yang dapat dikirim pada pembuatan laporan. Waktu API adalah LocalDateTime WIB.

Constructor domain juga menjaga panjang data: nama barang/pengguna serta kampus/area maksimal 120 karakter; deskripsi publik/ciri privat maksimal 2000; detail lokasi maksimal 500; email/password hash maksimal 255. Panjang teks domain dihitung setelah trim, kecuali password hash yang dipertahankan persis. DTO tetap membatasi panjang input HTTP sebelum trim. Ini mencegah object domain tidak valid terbentuk melalui pemanggilan Java langsung.

Waktu kejadian yang melebihi waktu sekarang ditolak oleh constructor `Laporan` dengan zona `Asia/Jakarta`, termasuk bila server berjalan dalam UTC. DTO memeriksa kehadiran dan format waktu; aturan waktu bisnis tidak lagi bergantung pada zona default validator. Input masa depan tetap mendapat 400 tanpa menyimpan barang/laporan.

GET `/api/auth/me` tidak mengubah authority yang tersimpan di session. Bila role diubah secara administratif, login ulang diperlukan untuk memperoleh authority baru. Service privat tetap memeriksa role/keaktifan terkini sehingga pencabutan akses tidak menunggu login ulang. Tidak ada endpoint publik untuk mengubah role atau mengaktifkan akun.

Daftar pengguna mengembalikan id, nama, email, peran, terdaftarAt, aktif dan
googleTerhubung, tanpa password hash/subject Google, dengan Cache-Control no-store.
Parameter kataKunci maksimal 255 karakter; status=semua|aktif|nonaktif dan
google=semua|terhubung|belum. Default page=0/size=20, maksimum size=100, urut ID
menurun. UI Petugas → Pengguna memakai size=10. Rincian:
[daftar pengguna Petugas](../pengguna-petugas.md).

Contoh penerimaan:

```json
{"lokasiPenitipan":"Ruang petugas FIK, lemari A"}
```

Contoh pengajuan (angka disesuaikan data nyata):

```json
{
  "laporanTemuanId": 10,
  "laporanKehilanganId": null,
  "bukti": ["Ciri tersembunyi milik saya", "Bukti pembelian siap diperiksa langsung"],
  "nomorWhatsapp": "081200000001",
  "instagram": "pemilik_uji"
}
```

Contoh keputusan setelah mulai pemeriksaan:

```json
{"disetujui":false,"alasan":"Nomor seri pendukung berbeda dari barang fisik."}
```

Contoh penyerahan:

```json
{"catatan":"Identitas penerima diperiksa langsung."}
```

Pembuatan klaim dan penyerahan Petugas menghasilkan 201; penyerahan penemu dan mutasi lain 200; logout/hapus laporan 204. Kesalahan: 400 format/validasi, 401 belum login, 403 pihak tidak berhak/CSRF, 404 data tidak ada, 409 transisi/duplikasi/konflik. Kegagalan infrastruktur dapat menghasilkan 500 dan harus membatalkan transaksi. Bukti/ciri/kontak privat tidak dikirim melalui endpoint publik. Semua aturan tetap diuji pada backend walaupun UI menyembunyikan tombol yang tidak relevan.

Sejak V6, laporan penemuan langsung TERSEDIA tanpa wajib penitipan, dan laporan kehilangan baru wajib nomorWhatsapp dengan instagram opsional
Kontak klaim hanya dikembalikan endpoint penemu terkait; DTO klaim biasa/Petugas tidak memuat kontak
Panduan alur, pengarsipan, migrasi dan batas privasi: [klaim penemu](../klaim-penemu.md)
