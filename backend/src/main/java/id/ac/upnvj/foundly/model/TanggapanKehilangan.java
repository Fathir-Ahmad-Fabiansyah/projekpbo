package id.ac.upnvj.foundly.model;

import id.ac.upnvj.foundly.exception.KonflikProsesException;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "tanggapan_kehilangan")
public class TanggapanKehilangan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "laporan_id")
    private Laporan laporan;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pengirim_id")
    private Pengguna pengirim;
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.PERSIST, optional = false)
    @JoinColumn(name = "foto_id", unique = true)
    private FotoLaporan foto;
    @Column(length = 2000, nullable = false)
    private String deskripsi;
    @Enumerated(EnumType.STRING) @Column(length = 20, nullable = false)
    private StatusTanggapan status;
    @Column(nullable = false)
    private LocalDateTime dibuatAt;
    private LocalDateTime diputuskanAt;
    @Column(nullable = false)
    private boolean notifikasiDibaca;

    protected TanggapanKehilangan() { }

    public TanggapanKehilangan(Laporan laporan, Pengguna pengirim, FotoLaporan foto, String deskripsi) {
        laporan.pastikanMenerimaTanggapan();
        pengirim.pastikanAktif();
        if (laporan.getPelapor().samaDengan(pengirim)) throw new KonflikProsesException("Tanggapi laporan milik orang lain");
        if (deskripsi == null || deskripsi.trim().length() < 10 || deskripsi.trim().length() > 2000 || foto == null) {
            throw new IllegalArgumentException("Isi deskripsi 10 sampai 2000 karakter dan unggah foto");
        }
        this.laporan = laporan;
        this.pengirim = pengirim;
        this.foto = foto;
        this.deskripsi = deskripsi.trim();
        status = StatusTanggapan.DIAJUKAN;
        dibuatAt = LocalDateTime.now(ZoneId.of("Asia/Jakarta"));
    }

    public void putuskan(Pengguna pelapor, boolean terima) {
        laporan.pastikanPelapor(pelapor);
        laporan.pastikanMenerimaTanggapan();
        if (status != StatusTanggapan.DIAJUKAN) throw new KonflikProsesException("Tanggapan sudah ditutup");
        status = terima ? StatusTanggapan.DISETUJUI : StatusTanggapan.DITOLAK;
        diputuskanAt = LocalDateTime.now(ZoneId.of("Asia/Jakarta"));
    }

    public KontakPemilik kontakUntuk(Pengguna aktor) {
        return !laporan.isDihapus() && status == StatusTanggapan.DISETUJUI
                && laporan.getStatus() == StatusLaporan.AKTIF
                && pengirim.samaDengan(aktor) ? laporan.getKontak() : null;
    }

    public Long getId() { return id; }
    public Laporan getLaporan() { return laporan; }
    public Pengguna getPengirim() { return pengirim; }
    public FotoLaporan getFoto() { return foto; }
    public String getDeskripsi() { return deskripsi; }
    public StatusTanggapan getStatus() { return status; }
    public LocalDateTime getDibuatAt() { return dibuatAt; }
    public LocalDateTime getDiputuskanAt() { return diputuskanAt; }
}
