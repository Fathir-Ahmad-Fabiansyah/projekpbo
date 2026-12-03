package id.ac.upnvj.foundly;

import id.ac.upnvj.foundly.exception.*;
import id.ac.upnvj.foundly.model.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import java.time.LocalDateTime;
import java.util.List;
import static org.assertj.core.api.Assertions.*;

class DomainFoundlyTests {
    private final Pengguna penemu = new Pengguna("Penemu", "penemu@uji.local", "hash");
    private final Pengguna pemilik = new Pengguna("Pemilik", "pemilik@uji.local", "hash");
    private final Pengguna petugas = Pengguna.petugasResmi("Petugas", "petugas@uji.local", "hash");

    private Laporan temuan() {
        return new Laporan(penemu, JenisLaporan.PENEMUAN, new BarangElektronik("Laptop", "Abu", "Seri privat"),
                "Pondok Labu", "FIK", "Ruang kelas", LocalDateTime.of(2026, 1, 1, 10, 0));
    }
    private Laporan tersedia() {
        Laporan temuan = temuan();
        temuan.terimaPenitipan(petugas, "Lemari A");
        return temuan;
    }

    @Test void barangMenolakTeksTerlaluPanjangTanpaMelaluiController() {
        assertThatThrownBy(() -> new BarangElektronik("x".repeat(121), "Publik", "Privat"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new KartuIdentitas("Kartu", "x".repeat(2001), "Privat"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new BarangUmum("Dompet", "Publik", "x".repeat(2001)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test void barangMenerimaBatasMaksimumDanMembersihkanSpasi() {
        Barang barang = new BarangUmum("x".repeat(120), "x".repeat(2000), "x".repeat(2000));
        assertThat(barang.getNama()).hasSize(120);
        assertThat(barang.getDeskripsiPublik()).hasSize(2000);
        assertThat(barang.getCiriPrivat()).hasSize(2000);
        assertThat(new BarangUmum(" Dompet ", " Hitam ", " Isi privat ").getNama()).isEqualTo("Dompet");
    }

    @Test void laporanMenolakLokasiTerlaluPanjangTanpaMelaluiController() {
        Barang barang = new BarangUmum("Dompet", "Hitam", "Isi privat");
        LocalDateTime waktu = LocalDateTime.of(2026, 1, 1, 10, 0);
        assertThatThrownBy(() -> new Laporan(penemu, JenisLaporan.PENEMUAN, barang,
                "x".repeat(121), "FIK", "Meja", waktu)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Laporan(penemu, JenisLaporan.PENEMUAN, barang,
                "Pondok Labu", "x".repeat(121), "Meja", waktu)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Laporan(penemu, JenisLaporan.PENEMUAN, barang,
                "Pondok Labu", "FIK", "x".repeat(501), waktu)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test void laporanMenolakWaktuMasaDepanTanpaMelaluiController() {
        assertThatThrownBy(() -> new Laporan(penemu, JenisLaporan.PENEMUAN,
                new BarangUmum("Dompet", "Hitam", "Isi privat"), "Pondok Labu", "FIK", "Meja",
                LocalDateTime.now(java.time.ZoneId.of("Asia/Jakarta")).plusDays(1)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test void laporanMenerimaBatasLokasiDanWaktuLampau() {
        Laporan laporan = new Laporan(penemu, JenisLaporan.KEHILANGAN,
                new BarangUmum("Dompet", "Hitam", "Isi privat"),
                "x".repeat(120), "x".repeat(120), "x".repeat(500), LocalDateTime.of(2026, 1, 1, 10, 0));
        assertThat(laporan.getKampus()).hasSize(120);
        assertThat(laporan.getArea()).hasSize(120);
        assertThat(laporan.getDetailLokasi()).hasSize(500);
        assertThat(laporan.getStatus()).isEqualTo(StatusLaporan.AKTIF);
    }

    @Test void penggunaMenolakDataTerlaluPanjangDanNormalisasiEmailNull() {
        assertThatThrownBy(() -> new Pengguna("x".repeat(121), "uji@foundly.local", "hash"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Pengguna("Pengguna", "x".repeat(256), "hash"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Pengguna("Pengguna", "uji@foundly.local", "x".repeat(256)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Pengguna.normalisasiEmail(null)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test void penitipanWajibPetugasDanTidakBisaDiulang() {
        Laporan temuan = temuan();
        assertThatThrownBy(() -> temuan.terimaPenitipan(pemilik, "Lemari")).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> temuan.terimaPenitipan(petugas, " ")).isInstanceOf(IllegalArgumentException.class);
        temuan.terimaPenitipan(petugas, "Lemari");
        assertThat(temuan.getPenerimaPenitipan()).isSameAs(petugas);
        assertThatThrownBy(() -> temuan.terimaPenitipan(petugas, "Lemari")).isInstanceOf(KonflikProsesException.class);
    }

    @Test void klaimBelumDititipkanDanKlaimSendiriDitolak() {
        assertThatThrownBy(() -> new Klaim(temuan(), null, pemilik, List.of("Nomor seri")))
                .isInstanceOf(KonflikProsesException.class);
        assertThatThrownBy(() -> new Klaim(tersedia(), null, penemu, List.of("Nomor seri")))
                .isInstanceOf(KonflikProsesException.class);
    }

    @Test void buktiKosongAtauLebihDariLimaDitolakDiDomain() {
        for (List<String> bukti : List.of(List.<String>of(), List.of(" "), List.of("x".repeat(2001)),
                List.of("a", "b", "c", "d", "e", "f"))) {
            assertThatThrownBy(() -> new Klaim(tersedia(), null, pemilik, bukti))
                    .isInstanceOf(BuktiKlaimTidakLengkapException.class);
        }
    }

    @Test void collectionBuktiTidakDapatDiubahDariLuar() {
        Klaim klaim = new Klaim(tersedia(), null, pemilik, List.of("Seri 123"));
        assertThatThrownBy(() -> klaim.getBukti().clear()).isInstanceOf(UnsupportedOperationException.class);
        assertThat(klaim.getBukti()).hasSize(1);
    }

    @Test void keputusanMemerlukanPemeriksaanDanAlasanPenolakan() {
        Klaim klaim = new Klaim(tersedia(), null, pemilik, List.of("Seri 123"));
        assertThatThrownBy(() -> klaim.setujui(petugas, "Cukup")).isInstanceOf(KonflikProsesException.class);
        klaim.mulaiPemeriksaan(petugas);
        assertThatThrownBy(() -> klaim.tolak(petugas, " ")).isInstanceOf(IllegalArgumentException.class);
        klaim.tolak(petugas, "Seri tidak sesuai");
        assertThat(klaim.getStatus()).isEqualTo(StatusKlaim.DITOLAK);
        assertThatThrownBy(() -> klaim.mulaiPemeriksaan(petugas)).isInstanceOf(KonflikProsesException.class);
    }

    @Test void hanyaPemeriksaYangMengambilKlaimBolehMemutuskan() {
        Klaim klaim = new Klaim(tersedia(), null, pemilik, List.of("Seri 123"));
        klaim.mulaiPemeriksaan(petugas);
        Pengguna lain = Pengguna.petugasResmi("Lain", "lain@uji.local", "hash");
        assertThatThrownBy(() -> klaim.setujui(lain, "Cukup")).isInstanceOf(AccessDeniedException.class);
    }

    @Test void petugasTidakBolehMemeriksaKlaimSendiri() {
        Klaim klaim = new Klaim(tersedia(), null, petugas, List.of("Seri 123"));
        assertThatThrownBy(() -> klaim.mulaiPemeriksaan(petugas)).isInstanceOf(AccessDeniedException.class);
    }

    @Test void hanyaPengajuAtauPetugasDapatMembacaBukti() {
        Klaim klaim = new Klaim(tersedia(), null, pemilik, List.of("Seri 123"));
        klaim.pastikanDapatDibaca(pemilik);
        klaim.pastikanDapatDibaca(petugas);
        assertThatThrownBy(() -> klaim.pastikanDapatDibaca(penemu)).isInstanceOf(AccessDeniedException.class);
    }

    @Test void penyerahanMemerlukanPersetujuanDanTidakDapatDiulang() {
        Laporan laporan = tersedia();
        Klaim klaim = new Klaim(laporan, null, pemilik, List.of("Seri 123"));
        assertThatThrownBy(() -> new Penyerahan(klaim, petugas, "Catatan")).isInstanceOf(KonflikProsesException.class);
        klaim.mulaiPemeriksaan(petugas);
        klaim.setujui(petugas, "Cukup");
        laporan.tungguPenyerahan();
        Penyerahan penyerahan = new Penyerahan(klaim, petugas, "Cocok");
        klaim.selesaikan(petugas);
        laporan.selesaikanPenemuan();
        assertThat(penyerahan.getWaktuPenyerahan()).isNotNull();
        assertThatThrownBy(() -> new Penyerahan(klaim, petugas, "Ulang")).isInstanceOf(KonflikProsesException.class);
    }

    @Test void pembatalanKlaimDisetujuiHanyaPetugasDenganAlasan() {
        Laporan laporan = tersedia();
        Klaim klaim = new Klaim(laporan, null, pemilik, List.of("Seri 123"));
        klaim.mulaiPemeriksaan(petugas);
        klaim.setujui(petugas, "Cukup");
        laporan.tungguPenyerahan();
        assertThatThrownBy(() -> klaim.batalkan(pemilik, "Tarik")).isInstanceOf(AccessDeniedException.class);
        klaim.batalkan(petugas, "Bukti perlu diperiksa ulang");
        laporan.bukaKembaliSetelahPembatalan();
        assertThat(laporan.getStatus()).isEqualTo(StatusLaporan.TERSEDIA);
    }
}
