package id.ac.upnvj.foundly.demo;

import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.exception.BuktiKlaimTidakLengkapException;
import id.ac.upnvj.foundly.exception.KonflikProsesException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.LocalDateTime;
import java.util.List;

/** Memakai class produksi, tanpa server, database, atau salinan aturan bisnis. */
public class DemoPBO {
    public static void main(String[] args) {
        // Interface yang sama diinjeksikan ke PenggunaService pada aplikasi.
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        String hash = encoder.encode("password-demo-lokal");
        System.out.println("Interface PasswordEncoder: " + encoder.matches("password-demo-lokal", hash));
        Pengguna penemu = new Pengguna("Penemu Demo", "penemu@demo.local", hash);
        Pengguna pemilik = new Pengguna("Pemilik Demo", "pemilik@demo.local", hash);
        Pengguna petugas = Pengguna.petugasResmi("Petugas Demo", "petugas@demo.local", hash);
        List<Barang> barang = List.of(
                new BarangElektronik("Laptop", "Abu-abu", "Nomor seri privat"),
                new KartuIdentitas("Kartu mahasiswa", "Kartu kampus", "Nomor privat"),
                new BarangUmum("Dompet", "Hitam", "Isi privat"));
        for (Barang item : barang) {
            // Polymorphism: referensi Barang, implementasi berbeda sesuai object.
            System.out.println(item.getKategori() + ": " + item.getPanduanBuktiKlaim());
        }
        Laporan laporan = new Laporan(penemu, JenisLaporan.PENEMUAN, barang.get(0),
                "Pondok Labu", "FIK", "Meja depan", LocalDateTime.of(2026, 1, 1, 10, 0));
        laporan.terimaPenitipan(petugas, "Lemari demo");
        try {
            new Klaim(laporan, null, pemilik, List.of());
        } catch (BuktiKlaimTidakLengkapException exception) {
            System.out.println("Input ditolak domain: " + exception.getMessage());
        }
        Klaim klaim = new Klaim(laporan, null, pemilik, List.of("Nomor seri dan bukti pembelian"));
        System.out.println("Collection bukti: " + klaim.getBukti().size());
        klaim.mulaiPemeriksaan(petugas);
        klaim.setujui(petugas, "Sesuai pemeriksaan");
        laporan.tungguPenyerahan();
        Penyerahan penyerahan = new Penyerahan(klaim, petugas, "Identitas diperiksa langsung");
        klaim.selesaikan(petugas);
        laporan.selesaikanPenemuan();
        System.out.println("Status: " + klaim.getStatus() + ", " + laporan.getStatus());
        System.out.println("Penyerahan: " + penyerahan.getWaktuPenyerahan());
        try {
            new Penyerahan(klaim, petugas, "Percobaan ulang");
        } catch (KonflikProsesException exception) {
            System.out.println("Penyerahan berulang ditolak: " + exception.getMessage());
        }
        System.out.println("Pada API, service menjalankan perubahan lintas object di atas dalam satu transaksi PostgreSQL.");
    }
}
