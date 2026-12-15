package id.ac.upnvj.foundly;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

class FotoLaporanTests extends DatabaseIntegrationTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    TestSession akun() throws Exception {
        var session = new TestSession(port);
        String email = "foto-" + UUID.randomUUID() + "@uji.local";
        assertThat(session.post("/api/auth/register", Map.of("nama", "Penguji Foto", "email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(201);
        assertThat(session.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
        return session;
    }
    Map<String, Object> laporan() {
        return new HashMap<>(Map.of("jenis", "PENEMUAN", "kategori", "UMUM", "namaBarang", "Tas foto " + UUID.randomUUID(),
                "deskripsiPublik", "Tas biru", "ciriPrivat", "Nomor rahasia foto", "kampus", "Limo", "area", "FIK",
                "detailLokasi", "Ruang baca", "waktuKejadian", "2026-01-01T10:00:00"));
    }
    byte[] png(int width, int height) throws IOException {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB), "PNG", bytes);
        return bytes.toByteArray();
    }
    @Test void fotoDiterbitkanAtomikDipadatkanDanDapatDibacaTanpaLogin() throws Exception {
        var owner = akun();
        var result = owner.multipart("POST", "/api/laporan", laporan(), png(1600, 900), "image/png", true);
        assertThat(result.statusCode()).as(result.body()).isEqualTo(201);
        long id = json(result).get("id").asLong();
        String url = json(result).get("fotoUrl").asText();
        assertThat(url).startsWith("/api/laporan/" + id + "/foto?v=");
        var publicSession = new TestSession(port);
        var photo = publicSession.gambar(url);
        assertThat(photo.statusCode()).isEqualTo(200);
        assertThat(photo.headers().firstValue("Content-Type").orElse("")).startsWith("image/jpeg");
        assertThat(photo.headers().firstValue("Cache-Control").orElse("")).contains("no-store");
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(photo.body()));
        assertThat(image.getWidth()).isEqualTo(1280);
        assertThat(image.getHeight()).isEqualTo(720);
        assertThat(photo.body()).hasSizeLessThan(1048576);
        assertThat(jdbc.queryForObject("select octet_length(f.data) from foto_laporan f join laporan l on l.foto_id=f.id where l.id=?", Integer.class, id)).isEqualTo(photo.body().length);
        var detail = publicSession.get("/api/laporan/" + id);
        assertThat(json(detail).get("fotoUrl").asText()).isEqualTo(url);
        assertThat(detail.body()).doesNotContain("Nomor rahasia foto", "data:image", "password", "nomorWhatsapp");
    }
    @Test void pemilikSajaBisaGantiHapusDanArsipMenyembunyikanFoto() throws Exception {
        var owner = akun(); var other = akun();
        var created = owner.multipart("POST", "/api/laporan", laporan(), png(30, 40), "image/png", true);
        long id = json(created).get("id").asLong();
        String path = "/api/penemu/laporan/" + id + "/foto";
        assertThat(other.multipart("PUT", path, null, png(40, 50), "image/png", true).statusCode()).isEqualTo(403);
        assertThat(other.send("DELETE", path, null, true).statusCode()).isEqualTo(403);
        assertThat(owner.multipart("PUT", path, null, png(40, 50), "image/png", false).statusCode()).isEqualTo(403);
        var replaced = owner.multipart("PUT", path, null, png(40, 50), "image/png", true);
        assertThat(replaced.statusCode()).as(replaced.body()).isEqualTo(200);
        assertThat(json(replaced).get("fotoUrl").asText()).isNotEqualTo(json(created).get("fotoUrl").asText());
        long oldPhoto = Long.parseLong(json(created).get("fotoUrl").asText().split("v=")[1]);
        long newPhoto = Long.parseLong(json(replaced).get("fotoUrl").asText().split("v=")[1]);
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan where id=?", Long.class, oldPhoto)).isZero();
        assertThat(owner.send("DELETE", path, null, true).statusCode()).isEqualTo(200);
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan where id=?", Long.class, newPhoto)).isZero();
        assertThat(owner.gambar("/api/laporan/" + id + "/foto").statusCode()).isEqualTo(404);
        owner.multipart("PUT", path, null, png(40, 50), "image/png", true);
        assertThat(owner.send("DELETE", "/api/penemu/laporan/" + id, null, true).statusCode()).isEqualTo(204);
        assertThat(new TestSession(port).gambar("/api/laporan/" + id + "/foto").statusCode()).isEqualTo(404);
        assertThat(owner.multipart("PUT", path, null, png(40, 50), "image/png", true).statusCode()).isEqualTo(404);
    }
    @Test void berkasTidakValidDanDimensiBerbahayaDitolakTanpaLaporanYatim() throws Exception {
        var owner = akun();
        for (var data : List.of(new byte[0], "<svg onload='alert(1)'/>".getBytes(), png(6001, 1))) {
            var body = laporan();
            var result = owner.multipart("POST", "/api/laporan", body, data, "image/png", true);
            assertThat(result.statusCode()).as(result.body()).isEqualTo(400);
            assertThat(jdbc.queryForObject("select count(*) from barang where nama=?", Long.class, body.get("namaBarang"))).isZero();
        }
        assertThat(owner.multipart("POST", "/api/laporan", laporan(), png(10, 10), "image/svg+xml", true).statusCode()).isEqualTo(400);
        var body = laporan(); body.put("jenis", "KEHILANGAN"); body.put("nomorWhatsapp", "081299990011");
        assertThat(owner.multipart("POST", "/api/laporan", body, png(10, 10), "image/png", true).statusCode()).isEqualTo(409);
        assertThat(jdbc.queryForObject("select count(*) from barang where nama=?", Long.class, body.get("namaBarang"))).isZero();
    }
    @Test void batasUkuranSesiDanAkunNonaktifDiperiksa() throws Exception {
        var owner = akun();
        var large = owner.multipart("POST", "/api/laporan", laporan(), new byte[2097153], "image/png", true);
        assertThat(large.statusCode()).as(large.body()).isEqualTo(413);
        assertThat(new TestSession(port).multipart("POST", "/api/laporan", laporan(), png(10, 10), "image/png", true).statusCode()).isEqualTo(401);
        long id = json(owner.post("/api/laporan", laporan())).get("id").asLong();
        jdbc.update("update pengguna set aktif=false where id=(select pelapor_id from laporan where id=?)", id);
        assertThat(owner.multipart("PUT", "/api/penemu/laporan/" + id + "/foto", null, png(10, 10), "image/png", true).statusCode()).isEqualTo(403);
    }
    @Test void persenDanGarisBawahDicariSebagaiTeksLiteral() throws Exception {
        var owner = akun();
        String prefix = "Literal" + UUID.randomUUID().toString().replace("-", "");
        var body = laporan(); body.put("namaBarang", prefix + "%_"); owner.post("/api/laporan", body);
        body.put("namaBarang", prefix + "biasa"); owner.post("/api/laporan", body);
        var result = owner.get("/api/laporan?kataKunci=" + prefix + "%25_");
        assertThat(json(result).get("totalElements").asInt()).isEqualTo(1);
    }
    @Test void orientasiFotoPonselDiterapkanSebelumMetadataDibuang() throws Exception {
        var source = new BufferedImage(80, 40, BufferedImage.TYPE_INT_RGB);
        var graphics = source.createGraphics();
        graphics.setColor(java.awt.Color.RED); graphics.fillRect(0, 0, 40, 40);
        graphics.setColor(java.awt.Color.BLUE); graphics.fillRect(40, 0, 40, 40); graphics.dispose();
        var jpeg = new ByteArrayOutputStream(); ImageIO.write(source, "JPEG", jpeg);
        var exif = new ByteArrayOutputStream(); exif.write(jpeg.toByteArray(), 0, 2);
        exif.write(HexFormat.of().parseHex("ffe1002245786966000049492a0008000000010012010300010000000600000000000000"));
        exif.write(jpeg.toByteArray(), 2, jpeg.size() - 2);
        var owner = akun();
        var created = owner.multipart("POST", "/api/laporan", laporan(), exif.toByteArray(), "image/jpeg", true);
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        byte[] output = owner.gambar(json(created).get("fotoUrl").asText()).body();
        var image = ImageIO.read(new ByteArrayInputStream(output));
        assertThat(image.getWidth()).isEqualTo(40); assertThat(image.getHeight()).isEqualTo(80);
        assertThat(new java.awt.Color(image.getRGB(20, 10)).getRed()).isGreaterThan(200);
        assertThat(new java.awt.Color(image.getRGB(20, 70)).getBlue()).isGreaterThan(200);
        assertThat(new String(output, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("Exif");
    }
}
