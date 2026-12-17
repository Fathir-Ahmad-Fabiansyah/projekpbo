-- NULL mempertahankan klaim lama yang dibuat sebelum foto bukti diwajibkan.
ALTER TABLE klaim ADD COLUMN foto_id BIGINT UNIQUE REFERENCES foto_laporan(id);
ALTER TABLE klaim ADD COLUMN notifikasi_dibaca BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX idx_notifikasi_klaim ON klaim(pengaju_id, diperiksa_at, id)
    WHERE status IN ('DISETUJUI', 'SELESAI') AND NOT notifikasi_dibaca;
