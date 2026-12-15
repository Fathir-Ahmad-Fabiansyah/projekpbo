ALTER TABLE barang ADD COLUMN kategori_rinci VARCHAR(30);

ALTER TABLE barang ADD CONSTRAINT chk_barang_kategori_rinci CHECK (
    kategori_rinci IS NULL OR (
        kategori = 'UMUM' AND kategori_rinci IN (
            'TAS_DOMPET', 'KUNCI', 'PAKAIAN_AKSESORI', 'BUKU_ALAT_TULIS', 'BOTOL_MINUM'
        )
    )
);
