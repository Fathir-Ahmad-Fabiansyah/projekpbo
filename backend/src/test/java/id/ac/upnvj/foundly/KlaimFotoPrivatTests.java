package id.ac.upnvj.foundly;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import id.ac.upnvj.foundly.service.PembersihanRiwayat;
import java.util.*;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

class KlaimFotoPrivatTests extends DatabaseIntegrationTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired PembersihanRiwayat pembersihan;

    TestSession akun() throws Exception {
        var session = new TestSession(port);
        String email = "klaim-foto-" + UUID.randomUUID() + "@uji.local";
        assertThat(session.post("/api/auth/register", Map.of("nama", "Akun Uji Foto Klaim", "email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(201);
        assertThat(session.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
        return session;
    }

    long temuan(TestSession penemu) throws Exception {
        var body = new HashMap<String, Object>(Map.of("jenis", "PENEMUAN", "kategori", "UMUM",
                "namaBarang", "Dompet privat " + UUID.randomUUID(), "deskripsiPublik", "Dompet hitam",
                "ciriPrivat", "Tanda rahasia di kompartemen", "kampus", "Limo", "area", "FIK",
                "detailLokasi", "Ruang baca", "waktuKejadian", "2026-01-01T10:00:00"));
        body.put("nomorWhatsapp", "081288887777");
        body.put("instagram", "penemu_privat");
        var created = penemu.publikasi(body);
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        assertThat(json(created).get("fotoUrl").isNull()).isTrue();
        return json(created).get("id").asLong();
    }

    Map<String, Object> bukti(long temuan) {
        return Map.of("laporanTemuanId", temuan, "bukti", List.of("Ada jahitan merah tersembunyi di bagian dalam"), "nomorWhatsapp", "081233334444");
    }

    long kirim(TestSession pengaju, long temuan) throws Exception {
        var created = pengaju.klaim(bukti(temuan));
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        return json(created).get("id").asLong();
    }

    @Test void fotoDanKontakTerbukaHanyaSetelahDiterimaDanDicabutSesudahPembatalan() throws Exception {
        var penemu = akun(); var pengaju = akun(); var lain = akun(); var publik = new TestSession(port);
        long laporan = temuan(penemu), klaim = kirim(pengaju, laporan);
        String path = "/api/klaim/" + klaim;
        for (String route : List.of("/api/laporan/" + laporan, "/api/laporan?jenis=PENEMUAN&size=100")) {
            var body = publik.get(route).body();
            assertThat(body).doesNotContain("081288887777", "penemu_privat", "Tanda rahasia", "/foto?v=");
        }
        assertThat(publik.gambar("/api/laporan/" + laporan + "/foto").statusCode()).isEqualTo(404);
        assertThat(pengaju.gambar("/api/laporan/" + laporan + "/foto").statusCode()).isEqualTo(404);
        assertThat(pengaju.get(path + "/penemu").statusCode()).isEqualTo(403);
        assertThat(pengaju.gambar(path + "/foto-temuan").statusCode()).isEqualTo(403);
        assertThat(publik.gambar(path + "/foto-bukti").statusCode()).isEqualTo(401);
        assertThat(lain.gambar(path + "/foto-bukti").statusCode()).isEqualTo(403);
        assertThat(pengaju.gambar(path + "/foto-bukti").statusCode()).isEqualTo(200);
        assertThat(penemu.gambar(path + "/foto-bukti").statusCode()).isEqualTo(200);
        assertThat(penemu.get("/api/penemu/laporan/" + laporan + "/klaim").body()).contains(path + "/foto-bukti");
        assertThat(json(pengaju.get("/api/klaim/notifikasi")).get("baru").size()).isZero();
        assertThat(penemu.post("/api/penemu/klaim/" + klaim + "/keputusan", Map.of("disetujui", true)).statusCode()).isEqualTo(200);
        var kontak = pengaju.get(path + "/penemu");
        assertThat(kontak.statusCode()).as(kontak.body()).isEqualTo(200);
        assertThat(kontak.headers().firstValue("Cache-Control")).hasValue("no-store");
        assertThat(kontak.body()).contains("081288887777", "penemu_privat", path + "/foto-temuan");
        assertThat(pengaju.gambar(path + "/foto-temuan").statusCode()).isEqualTo(200);
        assertThat(lain.get(path + "/penemu").statusCode()).isEqualTo(403);
        assertThat(lain.gambar(path + "/foto-temuan").statusCode()).isEqualTo(403);
        assertThat(penemu.get(path + "/penemu").statusCode()).isEqualTo(403);
        var notification = pengaju.get("/api/klaim/notifikasi");
        assertThat(json(notification).get("baru").get(0).get("id").asLong()).isEqualTo(klaim);
        assertThat(notification.body()).doesNotContain("081288887777", "penemu_privat", "jahitan");
        var ids = Map.of("ids", List.of(klaim));
        assertThat(lain.post("/api/klaim/notifikasi/dibaca", ids).statusCode()).isEqualTo(204);
        assertThat(json(pengaju.get("/api/klaim/notifikasi")).get("baru").size()).isEqualTo(1);
        assertThat(pengaju.send("POST", "/api/klaim/notifikasi/dibaca", ids, false).statusCode()).isEqualTo(403);
        assertThat(pengaju.post("/api/klaim/notifikasi/dibaca", ids).statusCode()).isEqualTo(204);
        assertThat(pengaju.post("/api/klaim/notifikasi/dibaca", ids).statusCode()).isEqualTo(204);
        assertThat(json(pengaju.get("/api/klaim/notifikasi")).get("baru").size()).isZero();
        assertThat(penemu.post(path + "/batal", Map.of("alasan", "Bukti tambahan tidak sesuai")).statusCode()).isEqualTo(200);
        assertThat(pengaju.get(path + "/penemu").statusCode()).isEqualTo(403);
        assertThat(pengaju.gambar(path + "/foto-temuan").statusCode()).isEqualTo(403);
    }

    @Test void fotoWajibValidDanGagalUploadTidakMenyimpanKlaimAtauFotoYatim() throws Exception {
        var penemu = akun(); var pengaju = akun(); long laporan = temuan(penemu);
        long sebelum = jdbc.queryForObject("select count(*) from foto_laporan", Long.class);
        assertThat(pengaju.post("/api/klaim", bukti(laporan)).statusCode()).isEqualTo(400);
        assertThat(pengaju.klaim(bukti(laporan), new byte[0], "image/png", true).statusCode()).isEqualTo(400);
        assertThat(pengaju.klaim(bukti(laporan), "bukan gambar".getBytes(), "image/png", true).statusCode()).isEqualTo(400);
        assertThat(pengaju.klaim(bukti(laporan), TestSession.png(10, 10), "image/svg+xml", true).statusCode()).isEqualTo(400);
        assertThat(pengaju.klaim(bukti(laporan), TestSession.png(10, 10), "image/png", false).statusCode()).isEqualTo(403);
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan", Long.class)).isEqualTo(sebelum);
        assertThat(jdbc.queryForObject("select count(*) from klaim where laporan_temuan_id=?", Long.class, laporan)).isZero();
    }

    @Test void penolakanKedaluwarsaMenghapusFotoBuktiTanpaMenghapusTemuanDanKlaimBaru() throws Exception {
        var penemu = akun(); var pengaju = akun(); long laporan = temuan(penemu), klaim = kirim(pengaju, laporan);
        Long foto = jdbc.queryForObject("select foto_id from klaim where id=?", Long.class, klaim);
        assertThat(penemu.post("/api/penemu/klaim/" + klaim + "/keputusan", Map.of("disetujui", false, "alasan", "Foto dan ciri berbeda")).statusCode()).isEqualTo(200);
        assertThat(pengaju.get("/api/klaim/" + klaim + "/penemu").statusCode()).isEqualTo(403);
        String emailPenemu = json(penemu.get("/api/auth/me")).get("email").asText();
        assertThat(pengaju.get("/api/klaim/" + klaim).body()).doesNotContain(emailPenemu);
        assertThat(pengaju.get("/api/klaim").body()).contains("DITOLAK", "Foto dan ciri berbeda");
        assertThat(json(pengaju.get("/api/klaim/notifikasi")).get("baru").size()).isZero();
        jdbc.update("update klaim set diperiksa_at=LOCALTIMESTAMP - interval '8 days' where id=?", klaim);
        long baru = kirim(pengaju, laporan);
        pembersihan.bersihkan();
        assertThat(pengaju.get("/api/klaim/" + klaim).statusCode()).isEqualTo(404);
        assertThat(pengaju.gambar("/api/klaim/" + klaim + "/foto-bukti").statusCode()).isEqualTo(404);
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan where id=?", Long.class, foto)).isZero();
        assertThat(pengaju.get("/api/klaim/" + baru).statusCode()).isEqualTo(200);
        assertThat(penemu.gambar("/api/penemu/laporan/" + laporan + "/foto").statusCode()).isEqualTo(200);
    }

    @Test void kontakLaporanLamaBisaDilengkapiHanyaPemilikDanAksesBerakhirSaatSerahTerima() throws Exception {
        var penemu = akun(); var pengaju = akun(); long laporan = temuan(penemu);
        jdbc.update("update laporan set nomor_whatsapp=null,instagram=null where id=?", laporan);
        String path = "/api/penemu/laporan/" + laporan + "/kontak";
        var data = Map.of("nomorWhatsapp", "081277776666", "instagram", "penemu_baru");
        assertThat(pengaju.get(path).statusCode()).isEqualTo(403);
        assertThat(pengaju.send("PUT", path, data, true).statusCode()).isEqualTo(403);
        assertThat(penemu.send("PUT", path, data, false).statusCode()).isEqualTo(403);
        assertThat(penemu.send("PUT", path, data, true).statusCode()).isEqualTo(200);
        long klaim = kirim(pengaju, laporan);
        assertThat(penemu.post("/api/penemu/klaim/" + klaim + "/keputusan", Map.of("disetujui", true)).statusCode()).isEqualTo(200);
        assertThat(pengaju.get("/api/klaim/" + klaim + "/penemu").body()).contains("081277776666", "penemu_baru");
        assertThat(penemu.post("/api/penemu/klaim/" + klaim + "/serahkan", Map.of()).statusCode()).isEqualTo(200);
        assertThat(pengaju.get("/api/klaim/" + klaim + "/penemu").statusCode()).isEqualTo(403);
        assertThat(pengaju.gambar("/api/klaim/" + klaim + "/foto-temuan").statusCode()).isEqualTo(403);
        var notification = pengaju.get("/api/klaim/notifikasi");
        assertThat(json(notification).get("baru").get(0).get("klaimAktif").asBoolean()).isFalse();
        assertThat(pengaju.post("/api/klaim/notifikasi/dibaca", Map.of("ids", List.of(klaim))).statusCode()).isEqualTo(204);
        assertThat(json(pengaju.get("/api/klaim/notifikasi")).get("baru").size()).isZero();
    }
}
