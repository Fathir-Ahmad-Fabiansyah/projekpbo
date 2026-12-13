# Login sederhana, foto Google, dan akun admin

Halaman Masuk/Daftar kini berupa satu form di tengah tanpa navbar, footer atau panel samping
Navbar halaman lain hanya memiliki satu tombol Login untuk pengguna yang belum masuk
Pendaftaran tetap tersedia dari tautan di bawah form login

Foto profil diambil dari claim `picture` token Google yang sudah diverifikasi backend
Foto disimpan pada akun dan ditampilkan kembali setelah refresh atau login email
Login Google berikutnya memperbarui foto tanpa mengganti nama, email atau peran akun lama
Token lama tanpa foto akan menampilkan inisial; jika gambar tidak dapat dimuat, UI juga memakai inisial
Pengguna Google lama perlu login ulang dengan Google sekali agar fotonya tersimpan

## Username admin

Admin tetap menggunakan peran `PETUGAS`
Form login menerima email atau username, sedangkan registrasi publik tetap menggunakan email dan tidak dapat memilih role atau username
Kontrak POST `/api/auth/login` mempertahankan field `email` untuk identitas login, yang kini juga menerima username
Tidak ada akun atau password admin bawaan dalam source

## Menyiapkan akun melalui Railway

Langkah ini hanya dijalankan oleh pemilik atau koneksi Railway yang sudah diberi akses
Menambahkan source ke GitHub tidak otomatis membuat admin dengan password tertentu

1. Di service backend yang sudah berjalan, pertahankan seluruh variabel database dan origin yang ada
2. Tambahkan `bootstrap-petugas` ke daftar profile Spring yang sudah aktif, tanpa menghapus profile cloud sebelumnya
3. Tambahkan variabel privat berikut pada service backend

| Variabel                     | Isi                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `FOUNDLY_BOOTSTRAP_USERNAME` | Username admin yang dipilih pemilik, 3–40 huruf kecil, angka atau garis bawah |
| `FOUNDLY_BOOTSTRAP_PASSWORD` | Password pilihan pemilik, 12–64 karakter, ditetapkan sebagai secret           |
| `FOUNDLY_BOOTSTRAP_NAMA`     | `Admin Foundly`                                                               |
| `FOUNDLY_BOOTSTRAP_EMAIL`    | Opsional bila username diisi                                                  |

4. Deploy sekali untuk membuat akun, lalu hapus profile `bootstrap-petugas` serta variabel bootstrap dan deploy lagi
5. Login dengan username dan password tersebut, lalu pastikan menu Petugas tersedia

Jika email tidak diisi, bootstrap memakai alamat internal `<username>@admin.foundly.invalid` untuk kebutuhan skema akun, bukan alamat kontak atau tujuan pengiriman email
Jika username atau email sudah ada, bootstrap menolak dan tidak mengubah akun atau password lama
Jangan membiarkan profile bootstrap aktif setelah akun dibuat, karena startup berikutnya akan menolak pembuatan duplikat

## Perubahan data

PostgreSQL V5 menambah `pengguna.foto_profil` nullable serta `username` nullable/unik
Data dan SQL V1–V4 dipertahankan
Foto dibatasi ke HTTPS pada host avatar Google `lh<number>.googleusercontent.com`, tanpa kredensial URL, port khusus atau fragment
Backend tidak mengunduh foto; browser memuatnya tanpa referrer
Subject Google, password hash dan token tidak ditambahkan ke response profil

Provisioning admin produksi memerlukan akses Railway pemilik; hasil aktual dan keterbatasan akses dicatat di `AGENTS.md`
