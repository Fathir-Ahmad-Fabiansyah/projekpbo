package id.ac.upnvj.foundly.model;

import id.ac.upnvj.foundly.exception.*;
import jakarta.persistence.*;
import org.springframework.security.access.AccessDeniedException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "klaim")
public class Klaim {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "laporan_temuan_id", nullable = false)
    private Laporan laporanTemuan;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "laporan_kehilangan_id")
    private Laporan laporanKehilangan;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pengaju_id", nullable = false)
    private Pengguna pengaju;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "petugas_id")
    private Pengguna petugas;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30)
    private StatusKlaim status;
    @Column(length = 2000)
    private String alasanKeputusan;
    @Column(nullable = false, updatable = false)
    private LocalDateTime diajukanAt;
    private LocalDateTime diperiksaAt;
    @Column(nullable = false)
    private LocalDateTime updatedAt;
    @Version
    private long version;
    @OneToMany(mappedBy = "klaim", cascade = CascadeType.PERSIST)
    @OrderBy("id ASC")
    private List<BuktiKlaim> bukti = new ArrayList<>();

    protected Klaim() { }

    public Klaim(Laporan temuan, Laporan kehilangan, Pengguna pengaju, List<String> keteranganBukti) {
        if (temuan == null || pengaju == null) {
            throw new IllegalArgumentException("Laporan temuan dan pengaju wajib diisi.");
        }
        temuan.pastikanDapatDiklaim(pengaju);
        if (kehilangan != null) { kehilangan.pastikanKehilanganPendukung(pengaju); }
        if (keteranganBukti == null || keteranganBukti.isEmpty() || keteranganBukti.size() > 5) {
            throw new BuktiKlaimTidakLengkapException();
        }
        this.laporanTemuan = temuan;
        this.laporanKehilangan = kehilangan;
        this.pengaju = pengaju;
        this.status = StatusKlaim.DIAJUKAN;
        this.diajukanAt = sekarang();
        this.updatedAt = diajukanAt;
        for (String keterangan : keteranganBukti) { bukti.add(new BuktiKlaim(this, keterangan)); }
    }

    public void mulaiPemeriksaan(Pengguna pemeriksa) {
        pastikanBukanPengaju(pemeriksa);
        pastikanStatus(StatusKlaim.DIAJUKAN);
        this.petugas = pemeriksa;
        this.status = StatusKlaim.DALAM_PEMERIKSAAN;
    }

    public void setujui(Pengguna pemeriksa, String alasan) {
        pastikanPemeriksa(pemeriksa);
        laporanTemuan.pastikanDapatDiklaim(pengaju);
        this.alasanKeputusan = bersihkanAlasan(alasan, false);
        this.diperiksaAt = sekarang();
        this.status = StatusKlaim.DISETUJUI;
    }

    public void tolak(Pengguna pemeriksa, String alasan) {
        pastikanPemeriksa(pemeriksa);
        this.alasanKeputusan = bersihkanAlasan(alasan, true);
        this.diperiksaAt = sekarang();
        this.status = StatusKlaim.DITOLAK;
    }

    public void batalkan(Pengguna aktor, String alasan) {
        aktor.pastikanAktif();
        if (status == StatusKlaim.DISETUJUI) {
            pastikanBukanPengaju(aktor);
        } else if (status == StatusKlaim.DIAJUKAN || status == StatusKlaim.DALAM_PEMERIKSAAN) {
            if (!pengaju.samaDengan(aktor)) {
                throw new AccessDeniedException("Hanya pengaju dapat menarik klaim sebelum keputusan.");
            }
        } else {
            throw new KonflikProsesException("Klaim final tidak dapat dibatalkan.");
        }
        this.alasanKeputusan = bersihkanAlasan(alasan, true);
        this.diperiksaAt = sekarang();
        this.status = StatusKlaim.DIBATALKAN;
    }

    public void selesaikan(Pengguna pencatat) {
        pastikanDapatDiserahkan(pencatat);
        status = StatusKlaim.SELESAI;
    }

    public void pastikanDapatDiserahkan(Pengguna pencatat) {
        pastikanBukanPengaju(pencatat);
        pastikanStatus(StatusKlaim.DISETUJUI);
        if (laporanTemuan.getStatus() != StatusLaporan.MENUNGGU_PENYERAHAN) {
            throw new KonflikProsesException("Temuan tidak sedang menunggu penyerahan.");
        }
    }

    /** Dipanggil service saat temuan diserahkan kepada pemilik klaim lain. */
    public void tutupKarenaBarangDiserahkan(Pengguna pencatat) {
        pencatat.pastikanPetugas();
        if (status != StatusKlaim.DIAJUKAN && status != StatusKlaim.DALAM_PEMERIKSAAN) {
            throw new KonflikProsesException("Hanya klaim yang belum diputuskan dapat ditutup otomatis.");
        }
        petugas = pencatat;
        status = StatusKlaim.DITOLAK;
        alasanKeputusan = "Barang telah diserahkan melalui klaim lain yang terverifikasi.";
        diperiksaAt = sekarang();
    }

    public void pastikanDapatDibaca(Pengguna pembaca) {
        pembaca.pastikanAktif();
        if (!pengaju.samaDengan(pembaca) && pembaca.getPeran() != PeranPengguna.PETUGAS) {
            throw new AccessDeniedException("Bukti klaim hanya untuk pengaju dan petugas.");
        }
    }

    private void pastikanPemeriksa(Pengguna pemeriksa) {
        pastikanBukanPengaju(pemeriksa);
        pastikanStatus(StatusKlaim.DALAM_PEMERIKSAAN);
        if (!petugas.samaDengan(pemeriksa)) {
            throw new AccessDeniedException("Keputusan harus dibuat petugas yang mengambil pemeriksaan.");
        }
    }

    private void pastikanBukanPengaju(Pengguna aktor) {
        aktor.pastikanPetugas();
        if (pengaju.samaDengan(aktor)) {
            throw new AccessDeniedException("Petugas tidak dapat memproses klaimnya sendiri.");
        }
    }

    private void pastikanStatus(StatusKlaim statusWajib) {
        if (status != statusWajib) {
            throw new KonflikProsesException("Klaim harus berstatus " + statusWajib + ". Status saat ini: " + status + ".");
        }
    }

    private String bersihkanAlasan(String alasan, boolean wajib) {
        String hasil = alasan == null ? "" : alasan.trim();
        if (hasil.length() > 2000 || wajib && hasil.isEmpty()) {
            throw new IllegalArgumentException("Alasan wajib untuk penolakan/pembatalan, maksimal 2000 karakter.");
        }
        return hasil;
    }

    private static LocalDateTime sekarang() { return LocalDateTime.now(ZoneId.of("Asia/Jakarta")); }
    @PreUpdate void sebelumPerbarui() { updatedAt = sekarang(); }
    public Long getId() { return id; }
    public Laporan getLaporanTemuan() { return laporanTemuan; }
    public Laporan getLaporanKehilangan() { return laporanKehilangan; }
    public Pengguna getPengaju() { return pengaju; }
    public Pengguna getPetugas() { return petugas; }
    public StatusKlaim getStatus() { return status; }
    public String getAlasanKeputusan() { return alasanKeputusan; }
    public LocalDateTime getDiajukanAt() { return diajukanAt; }
    public LocalDateTime getDiperiksaAt() { return diperiksaAt; }
    public List<BuktiKlaim> getBukti() { return List.copyOf(bukti); }
}
