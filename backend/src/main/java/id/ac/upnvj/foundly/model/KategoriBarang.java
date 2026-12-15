package id.ac.upnvj.foundly.model;
public enum KategoriBarang {
    ELEKTRONIK, KARTU_IDENTITAS, TAS_DOMPET, KUNCI, PAKAIAN_AKSESORI,
    BUKU_ALAT_TULIS, BOTOL_MINUM, UMUM;

    public boolean isRincianBarangUmum() {
        return switch (this) {
            case TAS_DOMPET, KUNCI, PAKAIAN_AKSESORI, BUKU_ALAT_TULIS, BOTOL_MINUM -> true;
            case ELEKTRONIK, KARTU_IDENTITAS, UMUM -> false;
        };
    }
}
