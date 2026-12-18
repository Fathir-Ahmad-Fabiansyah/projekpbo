import java.util.ArrayList;
import java.util.List;

/**
 * Adaptasi belajar dari domain Foundly, bukan pengganti aplikasi produksi.
 * Java 21 tanpa Spring, JPA, database, GUI, autentikasi, foto, atau transaksi.
 * Jalankan dari root: java docs/uas/java-biasa/FoundlyJava21.java
 */
public class FoundlyJava21 {
    record Pengguna(String nama) {
        Pengguna {
            if (nama == null || nama.isBlank())
                throw new IllegalArgumentException("Nama wajib diisi");
        }
    }

    static abstract class Barang {
        private final String nama;
        protected Barang(String nama) {
            if (nama == null || nama.isBlank())
                throw new IllegalArgumentException("Nama barang wajib diisi");
            this.nama = nama.trim();
        }
        public String getNama() { return nama; }
        public abstract String getPanduanBuktiKlaim();
    }

    static final class BarangElektronik extends Barang {
        BarangElektronik(String nama) { super(nama); }
        @Override public String getPanduanBuktiKlaim() {
            return "Siapkan nomor seri atau bukti pembelian.";
        }
    }

    static final class KartuIdentitas extends Barang {
        KartuIdentitas(String nama) { super(nama); }
        @Override public String getPanduanBuktiKlaim() {
            return "Siapkan identitas pendukung secara privat.";
        }
    }

    enum StatusLaporan { TERSEDIA, MENUNGGU_PENYERAHAN, SELESAI }
    enum StatusKlaim { DIAJUKAN, DISETUJUI, SELESAI }

    static final class Laporan {
        private final Pengguna penemu;
        private final Barang barang;
        private StatusLaporan status = StatusLaporan.TERSEDIA;
        Laporan(Pengguna penemu, Barang barang) {
            this.penemu = java.util.Objects.requireNonNull(penemu);
            this.barang = java.util.Objects.requireNonNull(barang);
        }
        void pastikanPenemu(Pengguna aktor) {
            // Demo membandingkan objek; produksi memakai identitas akun/ID.
            if (penemu != aktor) throw new IllegalArgumentException("Bukan penemu");
        }
        void pastikanDapatDiklaim(Pengguna pengaju) {
            if (status != StatusLaporan.TERSEDIA || penemu == pengaju)
                throw new IllegalStateException("Temuan tidak dapat diklaim");
        }
        StatusLaporan getStatus() { return status; }
        void tungguPenyerahan() {
            if (status != StatusLaporan.TERSEDIA)
                throw new IllegalStateException("Temuan tidak tersedia");
            status = StatusLaporan.MENUNGGU_PENYERAHAN;
        }
        void selesaikanPenemuan() {
            if (status != StatusLaporan.MENUNGGU_PENYERAHAN)
                throw new IllegalStateException("Belum menunggu penyerahan");
            status = StatusLaporan.SELESAI;
        }
    }

    static final class BuktiKlaimTidakLengkapException
            extends IllegalArgumentException {
        BuktiKlaimTidakLengkapException() { super("Isi 1-5 bukti teks"); }
    }
    record BuktiKlaim(String keterangan) {
        BuktiKlaim {
            if (keterangan == null || keterangan.trim().length() < 10
                    || keterangan.trim().length() > 2000)
                throw new BuktiKlaimTidakLengkapException();
            keterangan = keterangan.trim();
        }
    }

    static final class Klaim {
        private final Laporan temuan;
        private final List<BuktiKlaim> bukti = new ArrayList<>();
        private StatusKlaim status = StatusKlaim.DIAJUKAN;
        Klaim(Laporan temuan, Pengguna pengaju, List<String> teks) {
            if (temuan == null || pengaju == null)
                throw new IllegalArgumentException("Temuan dan pengaju wajib");
            temuan.pastikanDapatDiklaim(pengaju);
            if (teks == null || teks.isEmpty() || teks.size() > 5)
                throw new BuktiKlaimTidakLengkapException();
            this.temuan = temuan;
            for (String isi : teks) bukti.add(new BuktiKlaim(isi));
        }
        List<BuktiKlaim> getBukti() { return List.copyOf(bukti); }
        StatusKlaim getStatus() { return status; }
        void setujui(Pengguna penemu) {
            temuan.pastikanPenemu(penemu);
            if (status != StatusKlaim.DIAJUKAN)
                throw new IllegalStateException("Klaim sudah diputuskan");
            temuan.tungguPenyerahan();
            status = StatusKlaim.DISETUJUI;
        }
        void serahkan(Pengguna penemu) {
            temuan.pastikanPenemu(penemu);
            if (status != StatusKlaim.DISETUJUI)
                throw new IllegalStateException("Klaim belum disetujui");
            temuan.selesaikanPenemuan();
            status = StatusKlaim.SELESAI;
        }
    }

    // Interface buatan khusus demo. Produksi memakai repository Spring Data.
    interface PenyimpananLaporan {
        void simpan(Laporan laporan);
        List<Laporan> semua();
    }
    static final class PenyimpananMemori implements PenyimpananLaporan {
        private final List<Laporan> data = new ArrayList<>();
        @Override public void simpan(Laporan laporan) { data.add(laporan); }
        @Override public List<Laporan> semua() { return List.copyOf(data); }
    }
    static final class LaporanService {
        private final PenyimpananLaporan penyimpanan;
        LaporanService(PenyimpananLaporan penyimpanan) {
            this.penyimpanan = penyimpanan;
        }
        void buat(Pengguna penemu, Barang barang) {
            penyimpanan.simpan(new Laporan(penemu, barang));
        }
    }

    public static void main(String[] args) {
        Pengguna penemu = new Pengguna("Penemu Demo");
        Pengguna pemilik = new Pengguna("Pemilik Demo");
        List<Barang> barang = List.of(new BarangElektronik("Laptop"),
                new KartuIdentitas("Kartu mahasiswa"));
        for (Barang item : barang)
            System.out.println(item.getNama() + ": " + item.getPanduanBuktiKlaim());
        PenyimpananLaporan penyimpanan = new PenyimpananMemori();
        new LaporanService(penyimpanan).buat(penemu, barang.get(0));
        Laporan laporan = penyimpanan.semua().get(0);
        try {
            new Klaim(laporan, pemilik, List.of());
            throw new AssertionError("Bukti kosong seharusnya ditolak");
        } catch (BuktiKlaimTidakLengkapException e) {
            System.out.println("Input ditolak: " + e.getMessage());
        }
        Klaim klaim = new Klaim(laporan, pemilik, List.of("Nomor seri cocok dengan nota"));
        try {
            klaim.getBukti().clear();
            throw new AssertionError("Getter harus melindungi daftar bukti");
        } catch (UnsupportedOperationException e) {
            System.out.println("Collection bukti terlindungi");
        }
        try {
            klaim.setujui(pemilik);
            throw new AssertionError("Pengaju tidak boleh memutuskan klaim");
        } catch (IllegalArgumentException e) {
            System.out.println("Aktor ditolak: " + e.getMessage());
        }
        klaim.setujui(penemu);
        System.out.println("Setelah diterima: " + laporan.getStatus());
        klaim.serahkan(penemu);
        System.out.println("Setelah diserahkan: " + klaim.getStatus() + ", " + laporan.getStatus());
        try {
            klaim.serahkan(penemu);
            throw new AssertionError("Penyerahan berulang seharusnya ditolak");
        } catch (IllegalStateException e) {
            System.out.println("Proses ditolak: " + e.getMessage());
        }
    }
}
