ALTER TABLE pengguna ADD COLUMN foto_profil VARCHAR(2048);
ALTER TABLE pengguna ADD COLUMN username VARCHAR(40);
ALTER TABLE pengguna ADD CONSTRAINT uq_pengguna_username UNIQUE (username);
ALTER TABLE pengguna ADD CONSTRAINT chk_pengguna_username
    CHECK (username IS NULL OR username ~ '^[a-z][a-z0-9_]{2,39}$');
