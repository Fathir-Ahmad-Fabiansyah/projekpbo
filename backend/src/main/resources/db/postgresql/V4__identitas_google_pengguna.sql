-- Identitas Google stabil, terpisah dari email yang dapat berubah.
-- Akun/password, laporan, klaim dan data lama dipertahankan.
ALTER TABLE pengguna ADD COLUMN google_subject VARCHAR(255);
ALTER TABLE pengguna ADD CONSTRAINT uk_pengguna_google_subject UNIQUE (google_subject);
ALTER TABLE pengguna ADD CONSTRAINT chk_google_subject_tidak_kosong
    CHECK (google_subject IS NULL OR length(trim(google_subject)) > 0);
