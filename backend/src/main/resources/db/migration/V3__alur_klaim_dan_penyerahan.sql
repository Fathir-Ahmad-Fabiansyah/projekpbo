-- V1/V2 tetap utuh. Migrasi ini memperluas status tanpa menghapus laporan lama.
ALTER TABLE laporan DROP CHECK chk_status_awal;
ALTER TABLE laporan
    ADD CONSTRAINT chk_status_laporan CHECK (
        (jenis = 'KEHILANGAN' AND status IN ('AKTIF', 'SELESAI', 'DIBATALKAN')) OR
        (jenis = 'PENEMUAN' AND status IN ('MENUNGGU_PENITIPAN', 'TERSEDIA',
            'MENUNGGU_PENYERAHAN', 'SELESAI', 'DIBATALKAN'))
    ),
    ADD COLUMN penerima_penitipan_id BIGINT NULL,
    ADD COLUMN diterima_at DATETIME(6) NULL,
    ADD COLUMN lokasi_penitipan VARCHAR(500) NULL,
    ADD CONSTRAINT fk_laporan_penerima FOREIGN KEY (penerima_penitipan_id)
        REFERENCES pengguna(id) ON DELETE RESTRICT,
    ADD CONSTRAINT chk_data_penitipan CHECK (
        (penerima_penitipan_id IS NULL AND diterima_at IS NULL AND lokasi_penitipan IS NULL) OR
        (jenis = 'PENEMUAN' AND penerima_penitipan_id IS NOT NULL AND diterima_at IS NOT NULL
            AND lokasi_penitipan IS NOT NULL AND CHAR_LENGTH(TRIM(lokasi_penitipan)) > 0)
    ),
    ADD CONSTRAINT chk_penitipan_sebelum_proses CHECK (
        jenis <> 'PENEMUAN' OR status NOT IN ('TERSEDIA', 'MENUNGGU_PENYERAHAN', 'SELESAI')
        OR penerima_penitipan_id IS NOT NULL
    ),
    ADD INDEX idx_laporan_status_waktu (jenis, status, waktu_kejadian),
    ADD INDEX idx_laporan_lokasi (kampus, area);
CREATE INDEX idx_barang_kategori ON barang(kategori);

CREATE TABLE klaim (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    laporan_temuan_id BIGINT NOT NULL,
    laporan_kehilangan_id BIGINT NULL,
    pengaju_id BIGINT NOT NULL,
    petugas_id BIGINT NULL,
    status VARCHAR(30) NOT NULL,
    alasan_keputusan VARCHAR(2000) NULL,
    diajukan_at DATETIME(6) NOT NULL,
    diperiksa_at DATETIME(6) NULL,
    updated_at DATETIME(6) NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    -- MySQL mengizinkan banyak NULL pada unique index. Hanya klaim relevan yang
    -- menghasilkan ID sehingga constraint bekerja sebagai unique index bersyarat.
    temuan_disetujui_id BIGINT GENERATED ALWAYS AS (
        CASE WHEN status IN ('DISETUJUI', 'SELESAI') THEN laporan_temuan_id ELSE NULL END
    ) STORED,
    temuan_aktif_id BIGINT GENERATED ALWAYS AS (
        CASE WHEN status IN ('DIAJUKAN', 'DALAM_PEMERIKSAAN', 'DISETUJUI')
            THEN laporan_temuan_id ELSE NULL END
    ) STORED,
    CONSTRAINT uk_satu_klaim_disetujui UNIQUE (temuan_disetujui_id),
    CONSTRAINT uk_satu_klaim_aktif_pengaju UNIQUE (temuan_aktif_id, pengaju_id),
    CONSTRAINT fk_klaim_temuan FOREIGN KEY (laporan_temuan_id) REFERENCES laporan(id) ON DELETE RESTRICT,
    CONSTRAINT fk_klaim_kehilangan FOREIGN KEY (laporan_kehilangan_id) REFERENCES laporan(id) ON DELETE RESTRICT,
    CONSTRAINT fk_klaim_pengaju FOREIGN KEY (pengaju_id) REFERENCES pengguna(id) ON DELETE RESTRICT,
    CONSTRAINT fk_klaim_petugas FOREIGN KEY (petugas_id) REFERENCES pengguna(id) ON DELETE RESTRICT,
    CONSTRAINT chk_status_klaim CHECK (status IN ('DIAJUKAN', 'DALAM_PEMERIKSAAN',
        'DISETUJUI', 'DITOLAK', 'DIBATALKAN', 'SELESAI')),
    CONSTRAINT chk_alasan_klaim CHECK (status NOT IN ('DITOLAK', 'DIBATALKAN') OR
        (alasan_keputusan IS NOT NULL AND CHAR_LENGTH(TRIM(alasan_keputusan)) > 0)),
    CONSTRAINT chk_pemeriksa_klaim CHECK (status NOT IN ('DALAM_PEMERIKSAAN', 'DISETUJUI', 'DITOLAK', 'SELESAI')
        OR petugas_id IS NOT NULL),
    CONSTRAINT chk_bukan_pemeriksa_sendiri CHECK (petugas_id IS NULL OR petugas_id <> pengaju_id),
    INDEX idx_klaim_temuan_status (laporan_temuan_id, status),
    INDEX idx_klaim_pengaju (pengaju_id, id)
);

CREATE TABLE bukti_klaim (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    klaim_id BIGINT NOT NULL,
    keterangan VARCHAR(2000) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_bukti_klaim FOREIGN KEY (klaim_id) REFERENCES klaim(id) ON DELETE RESTRICT,
    CONSTRAINT chk_bukti_berisi CHECK (CHAR_LENGTH(TRIM(keterangan)) > 0)
);

CREATE TABLE penyerahan (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    klaim_id BIGINT NOT NULL,
    petugas_id BIGINT NOT NULL,
    waktu_penyerahan DATETIME(6) NOT NULL,
    catatan VARCHAR(2000) NOT NULL,
    CONSTRAINT uk_penyerahan_klaim UNIQUE (klaim_id),
    CONSTRAINT fk_penyerahan_klaim FOREIGN KEY (klaim_id) REFERENCES klaim(id) ON DELETE RESTRICT,
    CONSTRAINT fk_penyerahan_petugas FOREIGN KEY (petugas_id) REFERENCES pengguna(id) ON DELETE RESTRICT
);
