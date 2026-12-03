-- ARSIP MySQL/MariaDB, bukan database aktif (PostgreSQL).
-- Ganti placeholder secara lokal bila masih memakai arsip ini; jangan unggah kredensial.
CREATE DATABASE IF NOT EXISTS foundly;

CREATE USER IF NOT EXISTS 'foundly'@'localhost' IDENTIFIED BY 'GANTI_PASSWORD_LOKAL';
CREATE USER IF NOT EXISTS 'foundly'@'127.0.0.1' IDENTIFIED BY 'GANTI_PASSWORD_LOKAL';

-- Berikan hak akses penuh ke database foundly
GRANT ALL PRIVILEGES ON foundly.* TO 'foundly'@'localhost';
GRANT ALL PRIVILEGES ON foundly.* TO 'foundly'@'127.0.0.1';

FLUSH PRIVILEGES;
