package id.ac.upnvj.foundly.model;

import id.ac.upnvj.foundly.exception.KonflikProsesException;
import org.springframework.security.access.AccessDeniedException;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "laporan")
public class Laporan {
    private static final ZoneId ZONA_JAKARTA = ZoneId.of("Asia/Jakarta");

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private JenisLaporan jenis;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30)
    private StatusLaporan status;
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.PERSIST, optional = false)
    @JoinColumn(name = "barang_id", nullable = false, unique = true)
    private Barang barang;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pelapor_id", nullable = false)
    private Pengguna pelapor;
    @Column(nullable = false, length = 120)
    private String kampus;
    @Column(nullable = false, length = 120)
    private String area;
    @Column(nullable = false, length = 500)
    private String detailLokasi;
    @Column(nullable = false)
    private LocalDateTime waktuKejadian;
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    @Version
    @Column(nullable = false)
    private long version;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "penerima_penitipan_id")
    private Pengguna penerimaPenitipan;
    private LocalDateTime diterimaAt;
    @Column(length = 500)
    private String lokasiPenitipan;
    @Embedded
    private KontakPemilik kontak;
    private LocalDateTime dihapusAt;
    private LocalDateTime ditutupAt;
    @Column(length = 2000)
    private String detailBarangPublik;
    @Column(nullable = false)
    private boolean fotoWajib;
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "foto_id", unique = true)
    private FotoLaporan foto;

    public FotoLaporan getFoto() { return foto; }
    public boolean isFotoWajib() { return fotoWajib; }
    public void wajibkanFoto() {
        if (foto == null) throw new IllegalArgumentException("Foto barang wajib diisi");
        fotoWajib = true;
    }
    public void ubahFoto(FotoLaporan foto) {
        if (dihapusAt != null)
            throw new KonflikProsesException("Laporan sudah dihapus.");
        if (foto == null && fotoWajib) throw new KonflikProsesException("Laporan ini wajib memiliki foto");
        this.foto = foto;
    }

    protected Laporan() { }

    public Laporan(Pengguna pelapor, JenisLaporan jenis, Barang barang, String kampus, String area,
                   String detailLokasi, LocalDateTime waktuKejadian) {
        if (pelapor == null || jenis == null || barang == null || waktuKejadian == null
                || kampus == null || kampus.isBlank() || area == null || area.isBlank()
                || detailLokasi == null || detailLokasi.isBlank()) {
            throw new IllegalArgumentException("Data laporan wajib lengkap.");
        }
        if (kampus.trim().length() > 120 || area.trim().length() > 120 || detailLokasi.trim().length() > 500) {
            throw new IllegalArgumentException("Kampus dan area maksimal 120 karakter; detail lokasi maksimal 500 karakter.");
        }
        // API memakai waktu lokal WIB, termasuk saat zona komputer server berbeda.
        if (waktuKejadian.isAfter(LocalDateTime.now(ZONA_JAKARTA))) {
            throw new IllegalArgumentException("Waktu kejadian tidak boleh di masa depan (WIB).");
        }
        this.pelapor = pelapor;
        this.jenis = jenis;
        this.barang = barang;
        this.kampus = kampus.trim();
        this.area = area.trim();
        this.detailLokasi = detailLokasi.trim();
        this.waktuKejadian = waktuKejadian;
        // Status awal ditentukan object, tidak diterima dari pemanggil API.
        this.status = jenis == JenisLaporan.KEHILANGAN
                ? StatusLaporan.AKTIF : StatusLaporan.TERSEDIA;
    }
    @PrePersist
    void sebelumSimpan() {
        LocalDateTime sekarang = LocalDateTime.now(ZONA_JAKARTA);
        createdAt = sekarang;
        updatedAt = sekarang;
    }
    @PreUpdate
    void sebelumPerbarui() { updatedAt = LocalDateTime.now(ZONA_JAKARTA); }

    public void terimaPenitipan(Pengguna petugas, String lokasi) {
        petugas.pastikanPetugas();
        if (dihapusAt != null || penerimaPenitipan != null || jenis != JenisLaporan.PENEMUAN
                || status != StatusLaporan.TERSEDIA && status != StatusLaporan.MENUNGGU_PENITIPAN) {
            throw new KonflikProsesException("Penitipan hanya dapat diterima sekali untuk temuan yang tersedia");
        }
        if (lokasi == null || lokasi.isBlank() || lokasi.trim().length() > 500) {
            throw new IllegalArgumentException("Lokasi penitipan wajib diisi, maksimal 500 karakter.");
        }
        penerimaPenitipan = petugas;
        diterimaAt = LocalDateTime.now(ZONA_JAKARTA);
        lokasiPenitipan = lokasi.trim();
        status = StatusLaporan.TERSEDIA;
    }

    public void pastikanDapatDiklaim(Pengguna pengaju) {
        pengaju.pastikanAktif();
        if (dihapusAt != null) throw new KonflikProsesException("Laporan sudah dihapus");
        pastikanStatus(JenisLaporan.PENEMUAN, StatusLaporan.TERSEDIA);
        if (pelapor.samaDengan(pengaju)) {
            throw new KonflikProsesException("Pelapor temuan tidak dapat mengklaim laporannya sendiri.");
        }
    }

    public void pastikanKehilanganPendukung(Pengguna pengaju) {
        if (!pelapor.samaDengan(pengaju)) {
            throw new AccessDeniedException("Laporan kehilangan pendukung harus milik pengaju.");
        }
        pastikanStatus(JenisLaporan.KEHILANGAN, StatusLaporan.AKTIF);
    }

    public void pastikanMenerimaTanggapan() {
        if (isDihapus()) throw new KonflikProsesException("Laporan sudah dihapus");
        pastikanStatus(JenisLaporan.KEHILANGAN, StatusLaporan.AKTIF);
    }

    public void tetapkanDetailBarangPublik(String detail) {
        if (jenis != JenisLaporan.KEHILANGAN || detail == null || detail.isBlank() || detail.trim().length() > 2000) {
            throw new IllegalArgumentException("Isi detail publik laporan kehilangan");
        }
        detailBarangPublik = detail.trim();
    }

    public String getDetailBarangPublik() { return detailBarangPublik; }

    public void tungguPenyerahan() {
        pastikanStatus(JenisLaporan.PENEMUAN, StatusLaporan.TERSEDIA);
        status = StatusLaporan.MENUNGGU_PENYERAHAN;
    }

    public void bukaKembaliSetelahPembatalan() {
        pastikanStatus(JenisLaporan.PENEMUAN, StatusLaporan.MENUNGGU_PENYERAHAN);
        status = StatusLaporan.TERSEDIA;
    }

    public void selesaikanPenemuan() {
        pastikanStatus(JenisLaporan.PENEMUAN, StatusLaporan.MENUNGGU_PENYERAHAN);
        status = StatusLaporan.SELESAI;
        ditutupAt = LocalDateTime.now(ZONA_JAKARTA);
    }

    public void selesaikanKehilangan() {
        pastikanStatus(JenisLaporan.KEHILANGAN, StatusLaporan.AKTIF);
        status = StatusLaporan.SELESAI;
        ditutupAt = LocalDateTime.now(ZONA_JAKARTA);
    }

    public void pastikanPelapor(Pengguna aktor) {
        aktor.pastikanAktif();
        if (!pelapor.samaDengan(aktor)) throw new AccessDeniedException("Hanya pemilik laporan dapat mengelola laporan ini");
    }

    public void pastikanPenemu(Pengguna aktor) {
        pastikanPelapor(aktor);
        if (jenis != JenisLaporan.PENEMUAN) throw new KonflikProsesException("Laporan ini bukan laporan penemuan");
    }

    public void tetapkanKontakKehilangan(KontakPemilik kontak) {
        if (jenis != JenisLaporan.KEHILANGAN || kontak == null) {
            throw new IllegalArgumentException("Kontak pemilik hanya untuk laporan kehilangan");
        }
        this.kontak = kontak;
    }

    public void ubahKontak(Pengguna aktor, KontakPemilik kontak) {
        pastikanPelapor(aktor);
        if (isDihapus() || isDitutup()) throw new KonflikProsesException("Laporan sudah ditutup");
        if (kontak == null) throw new IllegalArgumentException("Kontak pribadi wajib diisi");
        this.kontak = kontak;
    }

    public void hapusDariPublik(Pengguna aktor) {
        pastikanPelapor(aktor);
        if (status == StatusLaporan.MENUNGGU_PENYERAHAN) {
            throw new KonflikProsesException("Selesaikan penyerahan atau batalkan persetujuan sebelum menghapus laporan");
        }
        if (dihapusAt == null) {
            dihapusAt = LocalDateTime.now(ZONA_JAKARTA);
            if (ditutupAt == null) ditutupAt = dihapusAt;
        }
    }

    private void pastikanStatus(JenisLaporan jenisWajib, StatusLaporan statusWajib) {
        if (jenis != jenisWajib || status != statusWajib) {
            throw new KonflikProsesException("Laporan harus berjenis " + jenisWajib
                    + " dengan status " + statusWajib + ". Status saat ini: " + status + ".");
        }
    }
    public Long getId() { return id; }
    public JenisLaporan getJenis() { return jenis; }
    public StatusLaporan getStatus() { return status; }
    public Barang getBarang() { return barang; }
    public Pengguna getPelapor() { return pelapor; }
    public String getKampus() { return kampus; }
    public String getArea() { return area; }
    public String getDetailLokasi() { return detailLokasi; }
    public LocalDateTime getWaktuKejadian() { return waktuKejadian; }
    public Pengguna getPenerimaPenitipan() { return penerimaPenitipan; }
    public LocalDateTime getDiterimaAt() { return diterimaAt; }
    public String getLokasiPenitipan() { return lokasiPenitipan; }
    public KontakPemilik getKontak() { return kontak; }
    public boolean isDihapus() { return dihapusAt != null; }
    public LocalDateTime getDitutupAt() { return ditutupAt; }
    public boolean isDitutup() {
        return ditutupAt != null;
    }
}
