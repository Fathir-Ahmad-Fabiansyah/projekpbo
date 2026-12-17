ALTER TABLE laporan ADD COLUMN IF NOT EXISTS ditutup_at TIMESTAMP(6);

UPDATE laporan l
SET ditutup_at = COALESCE(
    (SELECT MIN(p.waktu_penyerahan)
     FROM penyerahan p JOIN klaim k ON k.id = p.klaim_id
     WHERE k.laporan_temuan_id = l.id OR k.laporan_kehilangan_id = l.id),
    l.dihapus_at,
    l.updated_at
)
WHERE l.ditutup_at IS NULL AND (l.status IN ('SELESAI', 'DIBATALKAN') OR l.dihapus_at IS NOT NULL);
