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
    @Autowired id.ac.upnvj.foundly.service.PembersihanRiwayat pembersihan;
    TestSession akun() throws Exception {
        var session = new TestSession(port);
        String email = "foto-" + UUID.randomUUID() + "@uji.local";
        assertThat(session.post("/api/auth/register", Map.of("nama", "Penguji Foto", "email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(201);
        assertThat(session.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
        return session;
    }
    Map<String, Object> laporan() {
        return new HashMap<>(Map.of("nomorWhatsapp", "081200000001", "jenis", "PENEMUAN", "kategori", "UMUM", "namaBarang", "Tas foto " + UUID.randomUUID(),
                "deskripsiPublik", "Tas biru", "ciriPrivat", "Nomor rahasia foto", "kampus", "Limo", "area", "FIK",
                "detailLokasi", "Ruang baca", "waktuKejadian", "2026-01-01T10:00:00"));
    }
    byte[] png(int width, int height) throws IOException {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB), "PNG", bytes);
        return bytes.toByteArray();
    }
    @Test void seluruhJalurFotoMenerimaSepuluhMbDanMenolakLebihDariBatas() throws Exception {
        var penemu = akun(); var pengaju = akun();
        // PNG sintetis dengan padding menguji batas byte HTTP, tanpa decode gambar raksasa.
        byte[] tepatBatas = Arrays.copyOf(png(40, 30), 10 * 1024 * 1024);
        byte[] lewatBatas = Arrays.copyOf(tepatBatas, tepatBatas.length + 1);
        var temuan = penemu.multipart("POST", "/api/laporan", laporan(), tepatBatas, "image/png", true);
        assertThat(temuan.statusCode()).as(temuan.body()).isEqualTo(201);
        long temuanId = json(temuan).get("id").asLong();
        String ubahFoto = "/api/penemu/laporan/" + temuanId + "/foto";
        assertThat(penemu.multipart("PUT", ubahFoto, null, tepatBatas, "image/png", true).statusCode()).isEqualTo(200);
        assertThat(penemu.multipart("PUT", ubahFoto, null, lewatBatas, "image/png", true).statusCode()).isEqualTo(413);
        var kehilangan = laporan(); kehilangan.put("jenis", "KEHILANGAN");
        var laporanHilang = pengaju.multipart("POST", "/api/laporan", kehilangan, tepatBatas, "image/png", true);
        assertThat(laporanHilang.statusCode()).as(laporanHilang.body()).isEqualTo(201);
        String tanggapan = "/api/tanggapan-kehilangan/laporan/" + json(laporanHilang).get("id").asLong();
        assertThat(penemu.multipart("POST", tanggapan, "Tas ditemukan di meja ruang baca", tepatBatas, "image/png", true).statusCode()).isEqualTo(201);
        assertThat(penemu.multipart("POST", tanggapan, "Tas ditemukan di meja ruang baca", lewatBatas, "image/png", true).statusCode()).isEqualTo(413);
        var bukti = Map.of("laporanTemuanId", temuanId, "bukti", List.of("Ada goresan di sisi bagian dalam"), "nomorWhatsapp", "081200000001");
        var klaim = pengaju.klaim(bukti, tepatBatas, "image/png", true);
        assertThat(klaim.statusCode()).as(klaim.body()).isEqualTo(201);
        assertThat(pengaju.klaim(bukti, lewatBatas, "image/png", true).statusCode()).isEqualTo(413);
        assertThat(penemu.gambar(ubahFoto).body().length).isLessThan(1048576);
        assertThat(pengaju.gambar(json(klaim).get("fotoBuktiUrl").asText()).statusCode()).isEqualTo(200);
        assertThat(new TestSession(port).gambar("/api/laporan/" + temuanId + "/foto").statusCode()).isEqualTo(404);
    }
    @Test void tanggapanKehilanganMembatasiFotoDanMembukaKontakHanyaUntukYangDiterima() throws Exception {
        var owner = akun();
        var accepted = akun();
        var rejected = akun();
        var pending = akun();
        var publicSession = new TestSession(port);
        var body = laporan();
        String detail = "Resleting kuning pada kantong depan";
        String whatsapp = "081277776543";
        String instagram = "pelapor_uji";
        body.put("jenis", "KEHILANGAN");
        body.remove("ciriPrivat");
        body.put("nomorWhatsapp", whatsapp);
        body.put("instagram", instagram);
        var photo = png(30, 40);
        body.put("deskripsiPublik", detail);
        var created = owner.multipart("POST", "/api/laporan", body, photo, "image/png", true);
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        long id = json(created).get("id").asLong();
        String publicPath = "/api/laporan/" + id;
        assertThat(publicSession.get(publicPath).body()).contains(detail).doesNotContain(whatsapp, instagram);
        assertThat(publicSession.gambar(json(created).get("fotoUrl").asText()).statusCode()).isEqualTo(200);
        String boardPath = "/api/laporan?jenis=KEHILANGAN&terbuka=true&size=100";
        assertThat(publicSession.get(boardPath).body()).contains(detail).doesNotContain(whatsapp, instagram);

        String replies = "/api/tanggapan-kehilangan";
        String incoming = replies + "/laporan/" + id;
        String description = "Saya menemukan tas dengan resleting kuning.";
        assertThat(accepted.multipart("POST", incoming, description, photo, "image/png", false).statusCode()).isEqualTo(403);
        assertThat(owner.multipart("POST", incoming, description, photo, "image/png", true).statusCode()).isEqualTo(409);
        var proposed = accepted.multipart("POST", incoming, description, photo, "image/png", true);
        assertThat(proposed.statusCode()).as(proposed.body()).isEqualTo(201);
        var rejectedProposal = rejected.multipart("POST", incoming, description, photo, "image/png", true);
        var pendingProposal = pending.multipart("POST", incoming, description, photo, "image/png", true);
        assertThat(rejectedProposal.statusCode()).as(rejectedProposal.body()).isEqualTo(201);
        assertThat(pendingProposal.statusCode()).as(pendingProposal.body()).isEqualTo(201);
        assertThat(accepted.multipart("POST", incoming, description, photo, "image/png", true).statusCode()).isEqualTo(409);
        var proposal = json(proposed);
        assertThat(proposal.get("fotoUrl").isNull()).isTrue();
        String photoUrl = replies + "/" + proposal.get("id").asLong() + "/foto";
        assertThat(publicSession.gambar(photoUrl).statusCode()).isEqualTo(401);
        assertThat(rejected.gambar(photoUrl).statusCode()).isEqualTo(403);
        assertThat(accepted.gambar(photoUrl).statusCode()).isEqualTo(403);
        var ownerPhoto = owner.gambar(photoUrl);
        assertThat(ownerPhoto.statusCode()).isEqualTo(200);
        assertThat(ownerPhoto.headers().firstValue("Cache-Control")).hasValue("no-store");
        assertThat(rejected.get(incoming).statusCode()).isEqualTo(403);
        assertThat(owner.get(incoming).body()).contains(description, photoUrl).doesNotContain(whatsapp, instagram);
        assertThat(accepted.get(replies).body()).doesNotContain(whatsapp, instagram);

        String decision = replies + "/" + proposal.get("id").asLong() + "/keputusan";
        String rejectPath = replies + "/" + json(rejectedProposal).get("id").asLong() + "/keputusan";
        assertThat(accepted.post(decision, Map.of("disetujui", true)).statusCode()).isEqualTo(403);
        assertThat(owner.post(rejectPath, Map.of("disetujui", false)).body()).contains("DITOLAK");
        var approval = owner.post(decision, Map.of("disetujui", true));
        assertThat(approval.statusCode()).as(approval.body()).isEqualTo(200);
        assertThat(accepted.get(replies).body()).contains(whatsapp, instagram);
        assertThat(rejected.get(replies).body()).doesNotContain("DITOLAK", whatsapp, instagram);
        assertThat(rejected.get(replies + "?riwayat=true").body()).contains("DITOLAK").doesNotContain(whatsapp, instagram);
        String notifikasi = replies + "/notifikasi";
        var notification = accepted.get(notifikasi);
        long acceptedId = proposal.get("id").asLong();
        assertThat(json(notification).get("diterima").asInt()).isEqualTo(1);
        assertThat(json(notification).get("baru").get(0).get("id").asLong()).isEqualTo(acceptedId);
        assertThat(json(notification).get("baru").get(0).get("laporanAktif").asBoolean()).isTrue();
        assertThat(notification.body()).doesNotContain(whatsapp, instagram, description, photoUrl);
        assertThat(json(rejected.get(notifikasi)).get("baru").size()).isZero();
        var dibaca = Map.of("ids", List.of(acceptedId));
        assertThat(rejected.post(notifikasi + "/dibaca", dibaca).statusCode()).isEqualTo(204);
        assertThat(json(accepted.get(notifikasi)).get("baru").size()).isEqualTo(1);
        assertThat(pending.get(replies + "?riwayat=true").body()).contains("DIBATALKAN").doesNotContain(whatsapp, instagram);
        long rejectedId = json(rejectedProposal).get("id").asLong();
        Long rejectedPhoto = jdbc.queryForObject("select foto_id from tanggapan_kehilangan where id=?", Long.class, rejectedId);
        jdbc.update("update tanggapan_kehilangan set diputuskan_at=LOCALTIMESTAMP - interval '8 days' where id=?", rejectedId);
        pembersihan.bersihkan();
        assertThat(rejected.get(replies + "?riwayat=true").body()).doesNotContain("DITOLAK");
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan where id=?", Long.class, rejectedPhoto)).isZero();
        assertThat(publicSession.get(publicPath).body()).contains(detail).doesNotContain(whatsapp, instagram);
        assertThat(owner.post("/api/penemu/laporan/" + id + "/selesai", null).statusCode()).isEqualTo(200);
        assertThat(publicSession.get(boardPath).body()).doesNotContain(detail);
        assertThat(publicSession.get("/api/laporan?size=100").body()).doesNotContain(detail);
        assertThat(publicSession.get(publicPath).statusCode()).isEqualTo(404);
        assertThat(publicSession.gambar(json(created).get("fotoUrl").asText()).statusCode()).isEqualTo(404);
        var privateUrl = json(owner.get("/api/penemu/laporan/" + id)).get("fotoUrl").asText();
        assertThat(privateUrl).startsWith("/api/penemu/laporan/" + id + "/foto");
        assertThat(owner.gambar(privateUrl).statusCode()).isEqualTo(200);
        assertThat(accepted.gambar(privateUrl).statusCode()).isEqualTo(403);
        var notificationAfterClose = json(accepted.get(notifikasi));
        assertThat(notificationAfterClose.get("diterima").asInt()).isZero();
        assertThat(notificationAfterClose.get("baru").get(0).get("laporanAktif").asBoolean()).isFalse();
        assertThat(accepted.post(notifikasi + "/dibaca", dibaca).statusCode()).isEqualTo(204);
        assertThat(accepted.post(notifikasi + "/dibaca", dibaca).statusCode()).isEqualTo(204);
        assertThat(json(accepted.get(notifikasi)).get("baru").size()).isZero();
        assertThat(accepted.get(replies + "?riwayat=true").body()).contains("DISETUJUI").doesNotContain(whatsapp, instagram);
        assertThat(owner.send("DELETE", "/api/penemu/laporan/" + id, null, true).statusCode()).isEqualTo(204);
        assertThat(publicSession.get(publicPath).statusCode()).isEqualTo(404);
        assertThat(accepted.gambar(photoUrl).statusCode()).isEqualTo(404);
        assertThat(accepted.get(replies).body()).doesNotContain(whatsapp, instagram);
        jdbc.update("update laporan set ditutup_at=LOCALTIMESTAMP - interval '8 days' where id=?", id);
        pembersihan.bersihkan();
        assertThat(jdbc.queryForObject("select count(*) from laporan where id=?", Long.class, id)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from tanggapan_kehilangan where laporan_id=?", Long.class, id)).isZero();
    }
    @Test void fotoTemuanPrivatDiterbitkanAtomikDanDipadatkan() throws Exception {
        var owner = akun();
        var result = owner.multipart("POST", "/api/laporan", laporan(), png(1600, 900), "image/png", true);
        assertThat(result.statusCode()).as(result.body()).isEqualTo(201);
        long id = json(result).get("id").asLong();
        assertThat(json(result).get("fotoUrl").isNull()).isTrue();
        String url = json(owner.get("/api/penemu/laporan/" + id)).get("fotoUrl").asText();
        assertThat(url).startsWith("/api/penemu/laporan/" + id + "/foto?v=");
        var publicSession = new TestSession(port);
        assertThat(publicSession.gambar("/api/laporan/" + id + "/foto").statusCode()).isEqualTo(404);
        assertThat(publicSession.gambar(url).statusCode()).isEqualTo(401);
        var photo = owner.gambar(url);
        assertThat(photo.statusCode()).isEqualTo(200);
        assertThat(photo.headers().firstValue("Content-Type").orElse("")).startsWith("image/jpeg");
        assertThat(photo.headers().firstValue("Cache-Control").orElse("")).contains("no-store");
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(photo.body()));
        assertThat(image.getWidth()).isEqualTo(1280);
        assertThat(image.getHeight()).isEqualTo(720);
        assertThat(photo.body()).hasSizeLessThan(1048576);
        assertThat(jdbc.queryForObject("select octet_length(f.data) from foto_laporan f join laporan l on l.foto_id=f.id where l.id=?", Integer.class, id)).isEqualTo(photo.body().length);
        var detail = publicSession.get("/api/laporan/" + id);
        assertThat(json(detail).get("fotoUrl").isNull()).isTrue();
        assertThat(detail.body()).doesNotContain("Nomor rahasia foto", "data:image", "password", "nomorWhatsapp");
    }
    @Test void pemilikSajaBisaGantiHapusDanArsipMenyembunyikanFoto() throws Exception {
        var owner = akun(); var other = akun();
        var created = owner.multipart("POST", "/api/laporan", laporan(), png(30, 40), "image/png", true);
        long id = json(created).get("id").asLong();
        long originalPhoto = jdbc.queryForObject("select foto_id from laporan where id=?", Long.class, id);
        String path = "/api/penemu/laporan/" + id + "/foto";
        assertThat(other.multipart("PUT", path, null, png(40, 50), "image/png", true).statusCode()).isEqualTo(403);
        assertThat(other.send("DELETE", path, null, true).statusCode()).isEqualTo(403);
        assertThat(owner.multipart("PUT", path, null, png(40, 50), "image/png", false).statusCode()).isEqualTo(403);
        var replaced = owner.multipart("PUT", path, null, png(40, 50), "image/png", true);
        assertThat(replaced.statusCode()).as(replaced.body()).isEqualTo(200);
        assertThat(json(replaced).get("fotoUrl").asText()).isNotEqualTo(json(created).get("fotoUrl").asText());
        long oldPhoto = originalPhoto;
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
    }
    @Test void batasUkuranSesiDanAkunNonaktifDiperiksa() throws Exception {
        var owner = akun();
        var large = owner.multipart("POST", "/api/laporan", laporan(), new byte[10 * 1024 * 1024 + 1], "image/png", true);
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
        byte[] output = owner.gambar("/api/penemu/laporan/" + json(created).get("id").asLong() + "/foto").body();
        var image = ImageIO.read(new ByteArrayInputStream(output));
        assertThat(image.getWidth()).isEqualTo(40); assertThat(image.getHeight()).isEqualTo(80);
        assertThat(new java.awt.Color(image.getRGB(20, 10)).getRed()).isGreaterThan(200);
        assertThat(new java.awt.Color(image.getRGB(20, 70)).getBlue()).isGreaterThan(200);
        assertThat(new String(output, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("Exif");
    }
}
