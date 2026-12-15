package id.ac.upnvj.foundly.model;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("UMUM")
public class BarangUmum extends Barang {
    protected BarangUmum() { }
    public BarangUmum(String nama, String deskripsiPublik, String ciriPrivat) {
        this(nama, deskripsiPublik, ciriPrivat, KategoriBarang.UMUM);
    }
    public BarangUmum(String nama, String deskripsiPublik, String ciriPrivat, KategoriBarang kategori) {
        super(nama, deskripsiPublik, ciriPrivat, rincian(kategori));
    }
    private static KategoriBarang rincian(KategoriBarang kategori) {
        if (kategori == KategoriBarang.UMUM) return null;
        if (kategori != null && kategori.isRincianBarangUmum()) return kategori;
        throw new IllegalArgumentException("Kategori tidak sesuai dengan barang umum.");
    }
    @Override public KategoriBarang getKategori() {
        return getKategoriRinci() == null ? KategoriBarang.UMUM : getKategoriRinci();
    }
    @Override public String getPanduanBuktiKlaim() {
        return "Jelaskan ciri tersembunyi, isi barang, atau siapkan foto kepemilikan sebelumnya.";
    }
}
