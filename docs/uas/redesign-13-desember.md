# Integrasi desain Foundly — 13 Desember 2026

Pengguna meminta desain preview dikirim ke GitHub agar website Vercel berubah
Desain dipindahkan ke aplikasi React yang memang dibangun Vercel dari folder `frontend/`
Folder `design-preview/` tetap menjadi referensi statis dan tidak dipakai sebagai aplikasi produksi

## Perubahan

- Beranda memakai olive/cream dan font lokal Foundly, dua tujuan pengguna yang jelas, pencarian lokasi serta pintasan kategori
- Navbar tidak memiliki strip atau titik dekoratif, menyediakan Masuk/Daftar terpisah, lalu menampilkan navigasi pribadi sesuai sesi dan akses Petugas sesuai peran
- Kartu laporan memakai informasi publik dari API, tanpa gambar generatif, statistik rekaan atau data preview
- Masuk dan Daftar hanya menampilkan satu form yang sesuai, mempertahankan tujuan internal saat berganti halaman serta sesudah registrasi
- Tombol resmi GIS memakai `signin_with` atau `signup_with` sesuai halaman, dengan ukuran yang mengikuti container saat viewport berubah
- Linking akun tetap tersedia pada pengaturan akun bagi pengguna yang sudah masuk
- Form laporan, privasi, penitipan, klaim dan penyerahan tetap menggunakan endpoint dan aturan yang sudah ada
- Setelah koreksi pengguna, seluruh tipografi memakai DM Sans tegak, termasuk judul beranda dan panel akun, tanpa Playfair atau tulisan miring

Pilihan label tombol mengikuti [referensi JavaScript Google Identity Services](https://developers.google.com/identity/gsi/web/reference/js-reference#text)
Tidak mengganti tombol autentikasi produksi dengan tombol simulasi yang ada dalam preview

## Verifikasi lokal

| Pemeriksaan                                                        | Hasil                                                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------- |
| `npm test`                                                         | 7 tes API client lulus                                      |
| `npm run check`                                                    | Format frontend lulus                                       |
| `npm run build`                                                    | Build Vite lulus                                            |
| `npx playwright test e2e/google-auth.spec.js e2e/redesign.spec.js` | 14 lulus, terdiri dari 8 Google UI dan 6 integrasi UI React |
| Tata letak sesi aktif                                              | 7 halaman × 5 lebar layar, tanpa overflow horizontal        |
| Form anonim                                                        | Masuk dan Daftar × 5 lebar layar, satu form per halaman     |
| Lebar layar                                                        | 320, 390, 768, 1024 dan 1440 px                             |

Browser memeriksa pencarian/lokasi yang dikirim ke API, filter kategori dan reset, data response di detail laporan, keadaan kosong/error, login/registrasi dengan payload dan CSRF, tujuan lanjut, tampilkan password, menu ponsel dan fokus keyboard
Tes Google juga memeriksa error/linking lama, callback daftar dan perubahan ukuran tanpa menumpuk tombol atau membuat nonce baru

Screenshot React memakai data fiktif pada fixture browser dan disimpan di `.local/redesign-react/`
Fixture hanya berjalan saat pengujian dan tidak dibundel ke aplikasi produksi

Suite browser ini menggunakan mock API dan provider Google, sehingga tidak membuktikan consent Google nyata atau transaksi database
Tujuh tes alur lama yang membutuhkan backend/PostgreSQL disesuaikan dengan tampilan baru tetapi tidak dijalankan ulang dalam sesi ini
Source Java, SQL, environment dan rewrite Vercel tidak berubah

## Penerapan

Implementasi berhasil dikirim ke `main` melalui [commit 9e3da26](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/commit/9e3da2661bd6bfba1655929a7e6b74b0a7f32c09)
SHA main remote sama dengan commit lokal saat diperiksa
[GitHub Actions run 7](https://github.com/Fathir-Ahmad-Fabiansyah/projekpbo/actions/runs/49082327575) selesai sukses, dan status Vercel/Railway pada commit tersebut sukses

[Website Foundly](https://foundlyupnvj.vercel.app/) berhasil diperiksa lewat Chrome tanpa mengubah data produksi
Beranda memakai desain baru, Masuk/Daftar menampilkan satu form dan iframe tombol Google resmi, konfigurasi Google aktif, dan health API melalui proxy Vercel menghasilkan HTTP 200
Sepuluh kombinasi form akun dan lebar layar lulus tanpa overflow horizontal, tanpa page error atau percobaan POST ke API
Aset live cocok dengan hasil build lokal

Pemeriksaan cloud ini tidak mencakup consent/login Google pribadi, pendaftaran akun nyata, atau transaksi laporan/klaim
Bukti lokal di `.local/redesign-react/live-verification.json` dan catatan pada `AGENTS.md`
