package id.ac.upnvj.foundly;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import java.sql.*;
import static org.assertj.core.api.Assertions.*;

class MigrasiUpgradeTests extends DatabaseIntegrationTest {
    @Test void upgradeV1V2V3MempertahankanDataLamaDanMemperluasConstraint() throws Exception {
        Database db = databaseUpgradeBaru();
        Flyway.configure().locations("classpath:db/postgresql").dataSource(db.url(), db.username(), db.password()).target("1").load().migrate();
        try (Connection connection = DriverManager.getConnection(db.url(), db.username(), db.password());
             Statement sql = connection.createStatement()) {
            sql.executeUpdate("INSERT INTO barang(kategori,nama,deskripsi_publik,ciri_privat) VALUES ('UMUM','Barang V1','Publik lama','Privat lama')");
            sql.executeUpdate("INSERT INTO laporan(barang_id,jenis,status,kampus,area,detail_lokasi,waktu_kejadian) VALUES (1,'PENEMUAN','MENUNGGU_PENITIPAN','Limo','Kelas','Meja','2026-01-01 10:00:00')");
        }
        Flyway.configure().locations("classpath:db/postgresql").dataSource(db.url(), db.username(), db.password()).target("2").load().migrate();
        Flyway.configure().locations("classpath:db/postgresql").dataSource(db.url(), db.username(), db.password()).load().migrate();
        try (Connection connection = DriverManager.getConnection(db.url(), db.username(), db.password());
             Statement sql = connection.createStatement()) {
            sql.executeUpdate("INSERT INTO barang(kategori,nama,deskripsi_publik,ciri_privat) VALUES ('UMUM','Riwayat lama','Publik','Privat')");
            sql.executeUpdate("""
                    INSERT INTO laporan(barang_id,pelapor_id,jenis,status,kampus,area,detail_lokasi,waktu_kejadian,dihapus_at)
                    VALUES (2,1,'KEHILANGAN','AKTIF','Limo','Kelas','Meja','2026-01-01 10:00:00','2026-01-02 10:00:00')
                    """);
        }
        Flyway latest = Flyway.configure().locations("classpath:db/postgresql", "classpath:db/fitur-klaim")
                .dataSource(db.url(), db.username(), db.password()).load();
        latest.migrate(); latest.validate();
        assertThat(latest.info().current().getVersion().toString()).isEqualTo("12");
        try (Connection connection = DriverManager.getConnection(db.url(), db.username(), db.password());
             Statement sql = connection.createStatement()) {
            try (ResultSet rows = sql.executeQuery("SELECT diakhiri_at FROM klaim WHERE false")) {
                assertThat(rows.getMetaData().getColumnCount()).isEqualTo(1);
            }
            try (ResultSet rows = sql.executeQuery("SELECT id,ditutup_at FROM laporan ORDER BY id")) {
                assertThat(rows.next()).isTrue();
                assertThat(rows.getTimestamp("ditutup_at")).isNull();
                assertThat(rows.next()).isTrue();
                assertThat(rows.getObject("ditutup_at", java.time.LocalDateTime.class))
                        .isEqualTo(java.time.LocalDateTime.parse("2026-01-02T10:00:00"));
            }
            try (ResultSet row = sql.executeQuery("SELECT l.id,l.status,b.nama,b.kategori,b.kategori_rinci,p.email,p.aktif FROM laporan l JOIN barang b ON b.id=l.barang_id JOIN pengguna p ON p.id=l.pelapor_id WHERE l.id=1")) {
                assertThat(row.next()).isTrue(); assertThat(row.getString("nama")).isEqualTo("Barang V1");
                assertThat(row.getString("status")).isEqualTo("TERSEDIA");
                assertThat(row.getString("email")).isEqualTo("legacy@foundly.local");
                assertThat(row.getBoolean("aktif")).isFalse();
                assertThat(row.getString("kategori")).isEqualTo("UMUM");
                assertThat(row.getString("kategori_rinci")).isNull();
            }
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE barang SET kategori_rinci='KUNCI',kategori='ELEKTRONIK' WHERE id=1")).isInstanceOf(SQLException.class);
            sql.executeUpdate("INSERT INTO pengguna(nama,email,password_hash,peran) VALUES ('Petugas upgrade','upgrade@uji.local','hash','PETUGAS')");
            sql.executeUpdate("UPDATE pengguna SET google_subject='subject-upgrade' WHERE id=2");
            sql.executeUpdate("UPDATE pengguna SET username='admin_uji_upgrade' WHERE id=2");
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE pengguna SET username='admin_uji_upgrade' WHERE id=1")).isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE pengguna SET username='ADMIN SALAH' WHERE id=1")).isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE pengguna SET google_subject='subject-upgrade' WHERE id=1")).isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE pengguna SET google_subject='' WHERE id=1")).isInstanceOf(SQLException.class);
            sql.executeUpdate("UPDATE laporan SET status='TERSEDIA',penerima_penitipan_id=2,diterima_at=LOCALTIMESTAMP(6),lokasi_penitipan='Lemari' WHERE id=1");
            assertThatThrownBy(() -> sql.executeUpdate("UPDATE laporan SET status='AKTIF' WHERE id=1")).isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> sql.executeUpdate("INSERT INTO bukti_klaim(klaim_id,keterangan,created_at) VALUES (999999,'Bukti',LOCALTIMESTAMP(6))")).isInstanceOf(SQLException.class);
        }
    }

    @Test void upgradeV11MempertahankanFotoTemuanDanKlaimTanpaFotoHistoris() throws Exception {
        Database db = databaseUpgradeBaru();
        Flyway.configure().locations("classpath:db/postgresql", "classpath:db/fitur-klaim")
                .dataSource(db.url(), db.username(), db.password()).target("11").load().migrate();
        try (var connection = DriverManager.getConnection(db.url(), db.username(), db.password());
             var sql = connection.createStatement()) {
            sql.executeUpdate("INSERT INTO pengguna(nama,email,password_hash,peran) VALUES ('Penemu lama','lama1@uji.local','hash','PENGGUNA'),('Pengaju lama','lama2@uji.local','hash','PENGGUNA')");
            sql.executeUpdate("INSERT INTO barang(kategori,nama,deskripsi_publik,ciri_privat) VALUES ('UMUM','Dompet lama','Hitam','Tanda privat')");
            sql.executeUpdate("INSERT INTO foto_laporan(data) VALUES (decode('010203','hex'))");
            sql.executeUpdate("INSERT INTO laporan(barang_id,pelapor_id,jenis,status,kampus,area,detail_lokasi,waktu_kejadian,foto_id) VALUES (1,1,'PENEMUAN','TERSEDIA','Limo','FIK','Meja','2026-01-01 10:00:00',1)");
            sql.executeUpdate("INSERT INTO klaim(laporan_temuan_id,pengaju_id,status,diajukan_at,updated_at) VALUES (1,2,'DIAJUKAN',LOCALTIMESTAMP,LOCALTIMESTAMP)");
            sql.executeUpdate("INSERT INTO bukti_klaim(klaim_id,keterangan,created_at) VALUES (1,'Bukti klaim lama',LOCALTIMESTAMP)");
        }
        var latest = Flyway.configure().locations("classpath:db/postgresql", "classpath:db/fitur-klaim")
                .dataSource(db.url(), db.username(), db.password()).load();
        latest.migrate(); latest.validate();
        try (var connection = DriverManager.getConnection(db.url(), db.username(), db.password());
             var sql = connection.createStatement()) {
            try (var row = sql.executeQuery("SELECT k.foto_id,k.notifikasi_dibaca,b.keterangan,l.foto_id AS foto_temuan FROM klaim k JOIN bukti_klaim b ON b.klaim_id=k.id JOIN laporan l ON l.id=k.laporan_temuan_id")) {
                assertThat(row.next()).isTrue();
                assertThat(row.getObject("foto_id")).isNull();
                assertThat(row.getBoolean("notifikasi_dibaca")).isFalse();
                assertThat(row.getString("keterangan")).isEqualTo("Bukti klaim lama");
                assertThat(row.getLong("foto_temuan")).isEqualTo(1);
            }
        }
    }
}
