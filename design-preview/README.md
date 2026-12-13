# Preview desain Foundly

Preview mandiri untuk review visual, dibuat pada 13 Desember 2026

Setelah pengguna meminta push agar Vercel berubah, desain juga diintegrasikan ke `frontend/src/` pada pekerjaan yang sama

Vercel membangun aplikasi React dari `frontend/`, sedangkan folder ini tetap menjadi referensi desain statis

Acuan struktur: [Nemu](https://nemu.id/), tujuan tautan referensi pengguna `https://share.google/wKCd9NvYumSImm6gN`

Warna olive/cream dan font DM Sans lokal berasal dari Foundly yang sudah ada
Setelah koreksi pengguna, seluruh judul memakai huruf tegak tanpa Playfair atau tulisan miring

## Membuka preview

Dari root proyek jalankan:

```sh
python3 -m http.server 5174 --bind 127.0.0.1
```

Buka [preview lokal](http://127.0.0.1:5174/design-preview/)

Server perlu dijalankan dari root proyek agar font dan favicon lokal dapat dimuat

## Halaman yang bisa direview

| Halaman               | Alamat setelah `/design-preview/` |
| --------------------- | --------------------------------- |
| Beranda               | `#/`                              |
| Katalog dan filter    | `#/barang`                        |
| Detail laporan contoh | `#/barang/1`                      |
| Masuk                 | `#/masuk`                         |
| Daftar                | `#/daftar`                        |
| Form laporan          | `#/lapor`                         |
| Panduan               | `#/panduan`                       |

Pencarian, filter gabungan kategori/lokasi/jenis laporan, keadaan kosong, menu ponsel, tombol tampilkan password, dan validasi form dapat dicoba

## Batas preview

- Seluruh laporan merupakan data contoh, diberi label pada halaman
- Form hanya menjalankan simulasi dan tidak mengirim request ke backend atau menyimpan data di browser
- Tombol Google adalah contoh visual yang membuka penjelasan preview, belum tombol autentikasi aktif
- Saat diintegrasikan, gunakan komponen `frontend/src/GoogleSignIn.jsx` yang merender tombol resmi GIS dan mempertahankan verifikasi token, nonce, linking akun, session serta CSRF yang sudah ada
- Tidak menambah fitur upload, foto, pencocokan otomatis, atau klaim tanpa pemeriksaan petugas
- Folder preview tidak memanggil backend atau mengubah database; aplikasi React yang terintegrasi tetap memakai API dan autentikasi Foundly
- Tidak memakai statistik rekaan, testimoni, foto stok yang dianggap foto laporan, atau ilustrasi generatif

## Memeriksa preview

Gunakan dependency frontend yang sudah tercatat di lockfile, tanpa menambah paket baru:

```sh
cd frontend
npm ci
cd ..
node design-preview/check.mjs
```

Server preview harus tetap berjalan dan Google Chrome harus tersedia

Script memeriksa tujuh halaman pada lima lebar layar, lalu interaksi utama dan screenshot contoh

Hasil akhir tersimpan di [bukti/verification.json](bukti/verification.json) dan screenshot di folder yang sama

Hasil tersebut hanya memverifikasi preview statis, bukan alur backend atau Google Login produksi

Hasil integrasi React dan batas verifikasinya dicatat di [dokumen integrasi](../docs/uas/redesign-13-desember.md)
