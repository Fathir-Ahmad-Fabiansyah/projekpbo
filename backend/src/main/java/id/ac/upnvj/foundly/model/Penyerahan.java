package id.ac.upnvj.foundly.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "penyerahan")
public class Penyerahan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "klaim_id", nullable = false, unique = true)
    private Klaim klaim;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "petugas_id", nullable = false)
    private Pengguna petugas;
    @Column(nullable = false, updatable = false)
    private LocalDateTime waktuPenyerahan;
    @Column(nullable = false, length = 2000)
    private String catatan;

    protected Penyerahan() { }

    public Penyerahan(Klaim klaim, Pengguna petugas, String catatan) {
        if (klaim == null || petugas == null) { throw new IllegalArgumentException("Klaim dan petugas wajib diisi."); }
        klaim.pastikanDapatDiserahkan(petugas);
        if (catatan != null && catatan.trim().length() > 2000) {
            throw new IllegalArgumentException("Catatan maksimal 2000 karakter.");
        }
        this.klaim = klaim;
        this.petugas = petugas;
        this.catatan = catatan == null ? "" : catatan.trim();
        this.waktuPenyerahan = LocalDateTime.now(ZoneId.of("Asia/Jakarta"));
    }

    public Long getId() { return id; }
    public Klaim getKlaim() { return klaim; }
    public Pengguna getPetugas() { return petugas; }
    public LocalDateTime getWaktuPenyerahan() { return waktuPenyerahan; }
    public String getCatatan() { return catatan; }
}
