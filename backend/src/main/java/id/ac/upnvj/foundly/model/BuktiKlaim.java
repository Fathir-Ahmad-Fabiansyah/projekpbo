package id.ac.upnvj.foundly.model;

import id.ac.upnvj.foundly.exception.BuktiKlaimTidakLengkapException;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

/** Bukti teks privat, hanya dibuat sebagai bagian dari Klaim. */
@Entity
@Table(name = "bukti_klaim")
public class BuktiKlaim {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "klaim_id", nullable = false)
    private Klaim klaim;
    @Column(nullable = false, length = 2000)
    private String keterangan;
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected BuktiKlaim() { }

    // Package-private: pemanggil menambahkan bukti melalui constructor Klaim.
    BuktiKlaim(Klaim klaim, String keterangan) {
        if (klaim == null || keterangan == null || keterangan.isBlank()
                || keterangan.trim().length() > 2000) {
            throw new BuktiKlaimTidakLengkapException();
        }
        this.klaim = klaim;
        this.keterangan = keterangan.trim();
        this.createdAt = LocalDateTime.now(ZoneId.of("Asia/Jakarta"));
    }

    public Long getId() { return id; }
    public String getKeterangan() { return keterangan; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
