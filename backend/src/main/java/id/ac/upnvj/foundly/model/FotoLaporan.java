package id.ac.upnvj.foundly.model;

import jakarta.persistence.*;

/** JPEG publik yang sudah divalidasi dan ditulis ulang oleh pengolah gambar. */
@Entity
@Table(name = "foto_laporan")
public class FotoLaporan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    // bytea, bukan @Lob/OID PostgreSQL. Relasi laporan dimuat secara lazy.
    @Column(nullable = false, columnDefinition = "bytea")
    private byte[] data;
    protected FotoLaporan() { }
    public FotoLaporan(byte[] data) {
        if (data == null || data.length == 0 || data.length > 1048576)
            throw new IllegalArgumentException("Foto hasil pemrosesan maksimal 1 MiB.");
        this.data = data.clone();
    }
    public Long getId() { return id; }
    public byte[] getData() { return data.clone(); }
}
