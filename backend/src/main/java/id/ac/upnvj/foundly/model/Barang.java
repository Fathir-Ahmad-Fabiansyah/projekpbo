package id.ac.upnvj.foundly.model;

import jakarta.persistence.*;

@Entity
@Table(name = "barang")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "kategori", length = 30)
public abstract class Barang {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 120)
    private String nama;
    @Column(nullable = false, length = 2000)
    private String deskripsiPublik;
    @Column(nullable = false, columnDefinition = "text")
    private String ciriPrivat;
    @Enumerated(EnumType.STRING)
    @Column(name = "kategori_rinci", length = 30)
    private KategoriBarang kategoriRinci;

    protected Barang() { } // Diperlukan JPA untuk memuat object dari database.

    protected Barang(String nama, String deskripsiPublik, String ciriPrivat) {
        this(nama, deskripsiPublik, ciriPrivat, null);
    }

    protected Barang(String nama, String deskripsiPublik, String ciriPrivat, KategoriBarang kategoriRinci) {
        if (nama == null || nama.isBlank() || deskripsiPublik == null || deskripsiPublik.isBlank()
                || ciriPrivat == null || ciriPrivat.isBlank()) {
            throw new IllegalArgumentException("Data barang dan ciri privat wajib diisi.");
        }
        if (nama.trim().length() > 120 || deskripsiPublik.trim().length() > 2000
                || ciriPrivat.trim().length() > 2000) {
            throw new IllegalArgumentException(
                    "Nama barang maksimal 120 karakter; deskripsi publik dan ciri privat maksimal 2000 karakter.");
        }
        this.nama = nama.trim();
        this.deskripsiPublik = deskripsiPublik.trim();
        this.ciriPrivat = ciriPrivat.trim();
        this.kategoriRinci = kategoriRinci;
    }

    public Long getId() { return id; }
    public String getNama() { return nama; }
    public String getDeskripsiPublik() { return deskripsiPublik; }
    // Hanya dipetakan ke DTO petugas; jangan gunakan pada LaporanResponse publik.
    public String getCiriPrivat() { return ciriPrivat; }
    public void simpanCiriTerkunci(String terenkripsi) {
        if (terenkripsi == null || !terenkripsi.startsWith("enc:v1:")) {
            throw new IllegalArgumentException("Format ciri terkunci tidak valid");
        }
        ciriPrivat = terenkripsi;
    }
    protected KategoriBarang getKategoriRinci() { return kategoriRinci; }
    public abstract KategoriBarang getKategori();
    public abstract String getPanduanBuktiKlaim();
}
