ALTER TABLE tanggapan_kehilangan ADD COLUMN diputuskan_at TIMESTAMP(6);

-- Keputusan lama tidak punya timestamp tersendiri. Beri masa simpan penuh sejak migrasi.
UPDATE tanggapan_kehilangan SET diputuskan_at = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')
WHERE status IN ('DISETUJUI', 'DITOLAK', 'DIBATALKAN');
