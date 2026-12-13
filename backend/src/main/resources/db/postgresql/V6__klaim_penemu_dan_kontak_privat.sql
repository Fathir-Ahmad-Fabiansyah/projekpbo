-- Kontak lama tetap NULL: nomor pemilik tidak boleh ditebak atau diisi nomor contoh.
ALTER TABLE laporan
    ADD COLUMN nomor_whatsapp VARCHAR(16),
    ADD COLUMN instagram VARCHAR(30),
    ADD COLUMN dihapus_at TIMESTAMP(6) WITHOUT TIME ZONE;
ALTER TABLE klaim
    ADD COLUMN nomor_whatsapp VARCHAR(16),
    ADD COLUMN instagram VARCHAR(30),
    ADD COLUMN ditutup_otomatis BOOLEAN NOT NULL DEFAULT FALSE;
-- Penolakan manual terhadap klaim sendiri tetap dilarang. Penutupan otomatis
-- semua klaim lain ketika barang diserahkan dicatat terpisah sebagai akibat transaksi.
ALTER TABLE klaim DROP CONSTRAINT chk_bukan_pemeriksa_sendiri;
ALTER TABLE klaim ADD CONSTRAINT chk_bukan_pemeriksa_sendiri CHECK (
    petugas_id IS NULL OR petugas_id <> pengaju_id
    OR (ditutup_otomatis AND status = 'DITOLAK')
);
ALTER TABLE klaim ADD CONSTRAINT chk_penutupan_otomatis CHECK (NOT ditutup_otomatis OR status = 'DITOLAK');
ALTER TABLE laporan ADD CONSTRAINT chk_whatsapp_laporan
    CHECK (nomor_whatsapp IS NULL OR nomor_whatsapp ~ '^\+?[0-9]{9,15}$');
ALTER TABLE klaim ADD CONSTRAINT chk_whatsapp_klaim
    CHECK (nomor_whatsapp IS NULL OR nomor_whatsapp ~ '^\+?[0-9]{9,15}$');
ALTER TABLE laporan ADD CONSTRAINT chk_instagram_laporan
    CHECK (instagram IS NULL OR instagram ~ '^[A-Za-z0-9._]{1,30}$');
ALTER TABLE klaim ADD CONSTRAINT chk_instagram_klaim
    CHECK (instagram IS NULL OR instagram ~ '^[A-Za-z0-9._]{1,30}$');
-- Penemu dapat memeriksa klaim tanpa penitipan; data penitipan yang ada dipertahankan.
ALTER TABLE laporan DROP CONSTRAINT chk_penitipan_sebelum_proses;
UPDATE laporan SET status = 'TERSEDIA', version = version + 1
    WHERE jenis = 'PENEMUAN' AND status = 'MENUNGGU_PENITIPAN';
CREATE INDEX idx_laporan_publik ON laporan(jenis, id) WHERE dihapus_at IS NULL;
