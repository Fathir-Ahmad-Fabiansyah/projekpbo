-- Dijalankan sesudah skema versioned, baik pada V8 maupun V9.
ALTER TABLE klaim ADD COLUMN IF NOT EXISTS diakhiri_at TIMESTAMP(6)
    CHECK (diakhiri_at IS NULL OR status = 'DITOLAK');
