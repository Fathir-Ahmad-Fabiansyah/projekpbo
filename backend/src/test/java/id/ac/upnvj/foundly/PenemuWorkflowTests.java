package id.ac.upnvj.foundly;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;
import java.util.concurrent.*;
import java.net.http.HttpResponse;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

class PenemuWorkflowTests extends DatabaseIntegrationTest {
    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private id.ac.upnvj.foundly.service.PembersihanRiwayat pembersihan;
    private static final String NOMOR = "081299990077";
    private static final String INSTAGRAM = "pemilik_uji_privat";
    private static final String BUKTI = "Jahitan merah tersembunyi di sisi dalam kompartemen";
    record Account(long id, TestSession http) { }

    private Account account() throws Exception { return account(false); }

    private Account account(boolean staff) throws Exception {
        String email = "penemu-" + UUID.randomUUID() + "@uji.local";
        TestSession http = new TestSession(port);
        var created = http.post("/api/auth/register", Map.of("nama", "Akun Uji Penemu", "email", email, "password", "PasswordUji123"));
        assertThat(created.statusCode()).isEqualTo(201);
        if (staff) jdbc.update("update pengguna set peran='PETUGAS' where id=?", json(created).get("id").asLong());
        assertThat(http.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
        return new Account(json(created).get("id").asLong(), http);
    }

    private Map<String, Object> reportBody(String jenis) {
        Map<String, Object> body = new HashMap<>(Map.of("jenis", jenis, "kategori", "UMUM",
                "namaBarang", "Dompet " + UUID.randomUUID(), "deskripsiPublik", "Dompet hitam",
                "ciriPrivat", "Kunci rahasia hanya pemilik laporan dan petugas", "kampus", "Limo", "area", "FIK",
                "detailLokasi", "Meja depan", "waktuKejadian", "2026-01-01T10:00:00"));
        body.put("nomorWhatsapp", NOMOR);
        body.put("instagram", INSTAGRAM);
        return body;
    }

    private long report(Account owner, String jenis) throws Exception {
        var created = owner.http().post("/api/laporan", reportBody(jenis));
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        return json(created).get("id").asLong();
    }

    private Map<String, Object> claimBody(long report) {
        return new HashMap<>(Map.of("laporanTemuanId", report, "bukti", List.of(BUKTI),
                "nomorWhatsapp", NOMOR, "instagram", "@" + INSTAGRAM));
    }

    private long claim(Account owner, long report) throws Exception {
        var created = owner.http().klaim(claimBody(report));
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        assertNoContact(created);
        return json(created).get("id").asLong();
    }

    private HttpResponse<String> decide(Account owner, long claim, boolean accept) throws Exception {
        return owner.http().post("/api/penemu/klaim/" + claim + "/keputusan",
                Map.of("disetujui", accept, "alasan", accept ? "Ciri tersembunyi sesuai" : "Warna jahitan berbeda"));
    }

    private void assertNoContact(HttpResponse<String> result) {
        assertThat(result.body()).doesNotContain(NOMOR, INSTAGRAM, "nomorWhatsapp", "instagram");
    }

    private String status(String table, long id) {
        return jdbc.queryForObject("select status from " + table + " where id=?", String.class, id);
    }

    @Test void kontakWajibUntukKehilanganPenemuanDanKlaim() throws Exception {
        Account penemu = account(), pemilik = account();
        Map<String, Object> body = reportBody("KEHILANGAN");
        body.remove("nomorWhatsapp");
        assertThat(pemilik.http().post("/api/laporan", body).statusCode()).isEqualTo(400);
        body.put("jenis", "PENEMUAN");
        assertThat(penemu.http().post("/api/laporan", body).statusCode()).isEqualTo(400);
        body.put("nomorWhatsapp", NOMOR);
        var result = penemu.http().post("/api/laporan", body);
        assertThat(result.statusCode()).isEqualTo(201);
        assertThat(json(result).get("status").asText()).isEqualTo("TERSEDIA");
        long report = json(result).get("id").asLong();
        for (Object number : List.of("", "abc", "123", "1".repeat(16))) {
            var invalid = claimBody(report);
            invalid.put("nomorWhatsapp", number);
            assertThat(pemilik.http().klaim(invalid).statusCode()).isEqualTo(400);
        }
        var missing = claimBody(report);
        missing.remove("nomorWhatsapp");
        assertThat(pemilik.http().klaim(missing).statusCode()).isEqualTo(400);
        for (String text : List.of("milikku", "       x         ")) {
            var invalid = claimBody(report); invalid.put("bukti", List.of(text));
            assertThat(pemilik.http().klaim(invalid).statusCode()).isEqualTo(400);
        }
        var valid = claimBody(report); valid.remove("instagram");
        assertThat(pemilik.http().klaim(valid).statusCode()).isEqualTo(201);
    }

    @Test void kontakDisimpanPrivatDanHanyaPenemuLaporanTerkaitDapatMembaca() throws Exception {
        Account penemu = account(), pemilik = account(), lain = account(), staff = account(true);
        long found = report(penemu, "PENEMUAN"), lost = report(pemilik, "KEHILANGAN"), id = claim(pemilik, found);
        TestSession guest = new TestSession(port);
        for (String path : List.of("/api/laporan", "/api/laporan/" + found, "/api/laporan/" + lost,
                "/api/laporan?kataKunci=" + NOMOR, "/api/laporan?kataKunci=" + INSTAGRAM)) {
            assertNoContact(guest.get(path));
        }
        for (String path : List.of("/api/klaim", "/api/klaim/" + id, "/api/akun/laporan")) assertNoContact(pemilik.http().get(path));
        assertNoContact(staff.http().get("/api/petugas/klaim"));
        assertNoContact(staff.http().get("/api/petugas/laporan/" + lost));
        String inbox = "/api/penemu/laporan/" + found + "/klaim";
        for (Account forbidden : List.of(pemilik, lain, staff)) assertThat(forbidden.http().get(inbox).statusCode()).isEqualTo(403);
        assertThat(guest.get(inbox).statusCode()).isEqualTo(401);
        var permitted = penemu.http().get(inbox);
        assertThat(permitted.statusCode()).isEqualTo(200);
        assertThat(permitted.headers().firstValue("Cache-Control")).contains("no-store");
        assertThat(permitted.body()).contains(NOMOR, INSTAGRAM, BUKTI);
        long ownOther = report(lain, "PENEMUAN");
        assertThat(lain.http().get("/api/penemu/laporan/" + ownOther + "/klaim").body()).doesNotContain(NOMOR);
        assertThat(jdbc.queryForObject("select nomor_whatsapp from laporan where id=?", String.class, lost)).isEqualTo(NOMOR);
        assertThat(jdbc.queryForObject("select instagram from klaim where id=?", String.class, id)).isEqualTo(INSTAGRAM);
    }

    @Test void penemuMenerimaDanMenolakLaluMenyelesaikanBarangTanpaPenitipan() throws Exception {
        Account penemu = account(), pemilik = account(), pesaing = account(), lain = account();
        var gambar = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(16, 16, java.awt.image.BufferedImage.TYPE_INT_RGB), "PNG", gambar);
        var temuan = penemu.http().multipart("POST", "/api/laporan", reportBody("PENEMUAN"), gambar.toByteArray(), "image/png", true);
        assertThat(temuan.statusCode()).as(temuan.body()).isEqualTo(201);
        long found = json(temuan).get("id").asLong(), lost = report(pemilik, "KEHILANGAN");
        String katalog = "/api/laporan?kataKunci=" + json(temuan).get("namaBarang").asText().replace(" ", "%20");
        String detail = "/api/laporan/" + found;
        String foto = "/api/laporan/" + found + "/foto";
        assertThat(json(temuan).get("fotoUrl").isNull()).isTrue();
        String kelola = "/api/penemu/laporan/" + found;
        var publik = new TestSession(port);
        var body = claimBody(found); body.put("laporanKehilanganId", lost);
        var made = pemilik.http().klaim(body);
        assertThat(made.statusCode()).isEqualTo(201);
        long accepted = json(made).get("id").asLong(), rejected = claim(pesaing, found);
        assertThat(lain.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isEqualTo(403);
        assertThat(penemu.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isEqualTo(409);
        assertThat(decide(pemilik, accepted, true).statusCode()).isEqualTo(403);
        assertThat(decide(lain, accepted, true).statusCode()).isEqualTo(403);
        assertThat(penemu.http().post("/api/penemu/klaim/" + rejected + "/keputusan", Map.of("disetujui", false, "alasan", " ")).statusCode()).isEqualTo(400);
        assertThat(decide(penemu, rejected, false).statusCode()).isEqualTo(200);
        long pending = claim(pesaing, found);
        assertThat(decide(penemu, accepted, true).statusCode()).isEqualTo(200);
        assertThat(status("laporan", found)).isEqualTo("MENUNGGU_PENYERAHAN");
        assertThat(publik.get(detail).statusCode()).isEqualTo(200);
        assertThat(publik.gambar(foto).statusCode()).isEqualTo(404);
        assertThat(json(publik.get(katalog)).get("totalElements").asLong()).isEqualTo(1);
        assertThat(status("laporan", lost)).isEqualTo("AKTIF");
        assertThat(decide(penemu, pending, true).statusCode()).isEqualTo(409);
        assertThat(penemu.http().send("DELETE", "/api/penemu/laporan/" + found, null, true).statusCode()).isEqualTo(409);
        assertThat(pemilik.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isEqualTo(403);
        var done = penemu.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of("catatan", "Pemilik menerima barang di FIK"));
        assertThat(done.statusCode()).as(done.body()).isEqualTo(200);
        assertThat(status("laporan", found)).isEqualTo("SELESAI");
        assertThat(status("laporan", lost)).isEqualTo("SELESAI");
        assertThat(status("klaim", accepted)).isEqualTo("SELESAI");
        assertThat(status("klaim", pending)).isEqualTo("DITOLAK");
        assertThat(json(publik.get(katalog)).get("totalElements").asLong()).isZero();
        assertThat(publik.get(detail).statusCode()).isEqualTo(404);
        assertThat(publik.gambar(foto).statusCode()).isEqualTo(404);
        var milikPenemu = penemu.http().get(kelola);
        assertThat(json(milikPenemu).get("status").asText()).isEqualTo("SELESAI");
        String fotoPrivat = json(milikPenemu).get("fotoUrl").asText();
        assertThat(fotoPrivat).startsWith(kelola + "/foto");
        assertThat(publik.gambar(fotoPrivat).statusCode()).isEqualTo(401);
        assertThat(lain.http().gambar(fotoPrivat).statusCode()).isEqualTo(403);
        assertThat(penemu.http().gambar(fotoPrivat).statusCode()).isEqualTo(200);
        assertThat(penemu.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isEqualTo(409);
        assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, accepted)).isEqualTo(1);
        assertThat(json(penemu.http().get("/api/penyerahan")).get("totalElements").asLong()).isEqualTo(1);
        assertNoContact(penemu.http().get("/api/penyerahan"));
    }

    @Test void pengajuDapatMengakhiriKlaimDitolakTanpaMengubahKeputusan() throws Exception {
        Account penemu = account(), pengaju = account(), lain = account();
        long temuan = report(penemu, "PENEMUAN");
        long klaim = claim(pengaju, temuan);
        String detail = "/api/klaim/" + klaim;
        String akhiri = detail + "/akhiri";
        assertThat(pengaju.http().post(akhiri, null).statusCode()).isEqualTo(409);
        var penolakan = decide(penemu, klaim, false);
        assertThat(penolakan.statusCode()).isEqualTo(200);
        var sebelumArsip = json(pengaju.http().get(detail));
        assertThat(new TestSession(port).post(akhiri, null).statusCode()).isEqualTo(401);
        assertThat(lain.http().post(akhiri, null).statusCode()).isEqualTo(403);
        assertThat(penemu.http().post(akhiri, null).statusCode()).isEqualTo(403);
        assertThat(pengaju.http().send("POST", akhiri, null, false).statusCode()).isEqualTo(403);

        var result = pengaju.http().post(akhiri, null);
        assertThat(result.statusCode()).as(result.body()).isEqualTo(200);
        var archived = json(result);
        assertThat(archived.get("diakhiriAt").isTextual()).isTrue();
        String waktu = archived.get("diakhiriAt").asText();
        assertThat(waktu).isNotBlank();
        assertThat(archived.get("status").asText()).isEqualTo("DITOLAK");
        assertThat(archived.get("alasanKeputusan").asText()).isEqualTo("Warna jahitan berbeda");
        assertThat(archived.get("bukti").get(0).asText()).isEqualTo(BUKTI);
        assertThat(archived.get("diperiksaAt")).isEqualTo(sebelumArsip.get("diperiksaAt"));
        assertThat(json(pengaju.http().get("/api/klaim")).get("data").get(0).get("diakhiriAt").asText()).isEqualTo(waktu);
        assertThat(json(pengaju.http().post(akhiri, null)).get("diakhiriAt").asText()).isEqualTo(waktu);
        assertThat(status("laporan", temuan)).isEqualTo("TERSEDIA");

        long klaimBaru = claim(pengaju, temuan);
        assertThat(decide(penemu, klaimBaru, true).statusCode()).isEqualTo(200);
        assertThat(pengaju.http().post("/api/klaim/" + klaimBaru + "/akhiri", null).statusCode()).isEqualTo(409);
    }

    @Test void pembersihanTujuhHariMenghapusRiwayatDanMenjagaProsesAktif() throws Exception {
        Account penemu = account(), pengaju = account(), lain = account();
        var lama = java.time.LocalDateTime.now(java.time.ZoneId.of("Asia/Jakarta")).minusDays(8);
        long selesai = report(penemu, "PENEMUAN");
        var gambar = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(16, 16, java.awt.image.BufferedImage.TYPE_INT_RGB), "PNG", gambar);
        assertThat(penemu.http().multipart("PUT", "/api/penemu/laporan/" + selesai + "/foto", null,
                gambar.toByteArray(), "image/png", true).statusCode()).isEqualTo(200);
        long foto = jdbc.queryForObject("select foto_id from laporan where id=?", Long.class, selesai);
        long barang = jdbc.queryForObject("select barang_id from laporan where id=?", Long.class, selesai);
        long diserahkan = claim(pengaju, selesai);
        assertThat(decide(penemu, diserahkan, true).statusCode()).isEqualTo(200);
        assertThat(penemu.http().post("/api/penemu/klaim/" + diserahkan + "/serahkan", Map.of()).statusCode()).isEqualTo(200);
        jdbc.update("update penyerahan set waktu_penyerahan=? where klaim_id=?", lama, diserahkan);
        jdbc.update("update laporan set ditutup_at=? where id=?", lama, selesai);

        long tersedia = report(penemu, "PENEMUAN");
        long ditolakLama = claim(pengaju, tersedia);
        assertThat(decide(penemu, ditolakLama, false).statusCode()).isEqualTo(200);
        jdbc.update("update klaim set diperiksa_at=? where id=?", lama, ditolakLama);
        long ditolakBaru = claim(pengaju, tersedia);
        assertThat(decide(penemu, ditolakBaru, false).statusCode()).isEqualTo(200);
        long pendukung = report(lain, "KEHILANGAN");
        var body = claimBody(tersedia);
        body.put("laporanKehilanganId", pendukung);
        var pending = lain.http().klaim(body);
        assertThat(pending.statusCode()).isEqualTo(201);
        long aktif = json(pending).get("id").asLong();
        assertThat(lain.http().send("DELETE", "/api/penemu/laporan/" + pendukung, null, true).statusCode()).isEqualTo(204);
        jdbc.update("update laporan set ditutup_at=? where id=?", lama, pendukung);

        var riwayat = json(penemu.http().get("/api/akun/laporan/riwayat"));
        assertThat(riwayat.get("totalElements").asLong()).isEqualTo(1);
        assertThat(riwayat.get("data").get(0).get("id").asLong()).isEqualTo(selesai);
        assertThat(json(pengaju.http().get("/api/akun/laporan/riwayat")).get("totalElements").asLong()).isZero();
        pembersihan.bersihkan();
        pembersihan.bersihkan();

        assertThat(pengaju.http().get("/api/klaim/" + diserahkan).statusCode()).isEqualTo(404);
        assertThat(pengaju.http().get("/api/klaim/" + ditolakLama).statusCode()).isEqualTo(404);
        assertThat(pengaju.http().get("/api/klaim/" + ditolakBaru).statusCode()).isEqualTo(200);
        assertThat(lain.http().get("/api/klaim/" + aktif).statusCode()).isEqualTo(200);
        assertThat(status("laporan", tersedia)).isEqualTo("TERSEDIA");
        assertThat(status("laporan", pendukung)).isEqualTo("AKTIF");
        assertThat(jdbc.queryForObject("select count(*) from laporan where id=?", Long.class, selesai)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from barang where id=?", Long.class, barang)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from foto_laporan where id=?", Long.class, foto)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, diserahkan)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from bukti_klaim where klaim_id=?", Long.class, ditolakLama)).isZero();
    }

    @Test void hapusLaporanHanyaPemilikDenganCsrfDanRiwayatTidakDihapus() throws Exception {
        Account penemu = account(), pemilik = account(), lain = account();
        long found = report(penemu, "PENEMUAN"), id = claim(pemilik, found);
        String path = "/api/penemu/laporan/" + found;
        assertThat(lain.http().send("DELETE", path, null, true).statusCode()).isEqualTo(403);
        assertThat(penemu.http().send("DELETE", path, null, false).statusCode()).isEqualTo(403);
        assertThat(penemu.http().send("DELETE", path, null, true).statusCode()).isEqualTo(204);
        assertThat(new TestSession(port).get("/api/laporan/" + found).statusCode()).isEqualTo(404);
        assertThat(new TestSession(port).get("/api/laporan?kataKunci=" + found).body()).doesNotContain(BUKTI);
        assertThat(json(penemu.http().get("/api/akun/laporan")).get("totalElements").asLong()).isZero();
        assertThat(status("klaim", id)).isEqualTo("DIBATALKAN");
        assertThat(pemilik.http().get("/api/klaim/" + id).statusCode()).isEqualTo(200);
        assertThat(jdbc.queryForObject("select count(*) from laporan where id=?", Long.class, found)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from bukti_klaim where klaim_id=?", Long.class, id)).isEqualTo(1);
        assertThat(pemilik.http().klaim(claimBody(found)).statusCode()).isEqualTo(409);
        assertThat(decide(penemu, id, true).statusCode()).isEqualTo(404);
    }

    @Test void nomorNormalisasiInstagramInvalidDanAkunNonaktifDitangani() throws Exception {
        Account penemu = account(), pemilik = account();
        long found = report(penemu, "PENEMUAN");
        var invalid = claimBody(found); invalid.put("instagram", "https://instagram.com/test");
        assertThat(pemilik.http().klaim(invalid).statusCode()).isEqualTo(400);
        var valid = claimBody(found); valid.put("nomorWhatsapp", "+62 (812) 9999-0077");
        var created = pemilik.http().klaim(valid);
        assertThat(created.statusCode()).isEqualTo(201);
        long id = json(created).get("id").asLong();
        assertThat(jdbc.queryForObject("select nomor_whatsapp from klaim where id=?", String.class, id)).isEqualTo("+6281299990077");
        assertThat(penemu.http().send("POST", "/api/penemu/klaim/" + id + "/keputusan", Map.of("disetujui", true), false).statusCode()).isEqualTo(403);
        jdbc.update("update pengguna set aktif=false where id=?", penemu.id());
        assertThat(penemu.http().get("/api/penemu/laporan/" + found + "/klaim").statusCode()).isEqualTo(403);
        assertThat(decide(penemu, id, true).statusCode()).isEqualTo(403);
        assertThat(status("klaim", id)).isEqualTo("DIAJUKAN");
    }

    @Test void kehilanganBolehSelesaiSendiriTetapiTidakSaatTerkaitKlaimAktif() throws Exception {
        Account penemu = account(), pemilik = account();
        long found = report(penemu, "PENEMUAN"), lost = report(pemilik, "KEHILANGAN");
        assertThat(penemu.http().post("/api/penemu/laporan/" + lost + "/selesai", null).statusCode()).isEqualTo(403);
        assertThat(penemu.http().post("/api/penemu/laporan/" + found + "/selesai", null).statusCode()).isEqualTo(409);
        var body = claimBody(found); body.put("laporanKehilanganId", lost);
        long id = json(pemilik.http().klaim(body)).get("id").asLong();
        assertThat(pemilik.http().post("/api/penemu/laporan/" + lost + "/selesai", null).statusCode()).isEqualTo(409);
        assertThat(pemilik.http().post("/api/klaim/" + id + "/batal", Map.of("alasan", "Barang ditemukan sendiri")).statusCode()).isEqualTo(200);
        assertThat(pemilik.http().post("/api/penemu/laporan/" + lost + "/selesai", null).statusCode()).isEqualTo(200);
        assertThat(status("laporan", lost)).isEqualTo("SELESAI");
    }

    @Test void duaKlaimDiterimaBersamaanTetapSatuPemilik() throws Exception {
        Account penemu = account(), pemilik = account(), pesaing = account();
        long found = report(penemu, "PENEMUAN"), first = claim(pemilik, found), second = claim(pesaing, found);
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> { start.await(); return decide(penemu, first, true).statusCode(); });
            var b = pool.submit(() -> { start.await(); return decide(penemu, second, true).statusCode(); });
            start.countDown();
            assertThat(List.of(a.get(30, TimeUnit.SECONDS), b.get(30, TimeUnit.SECONDS))).containsExactlyInAnyOrder(200, 409);
        }
        assertThat(jdbc.queryForObject("select count(*) from klaim where laporan_temuan_id=? and status='DISETUJUI'", Long.class, found)).isEqualTo(1);
    }

    @Test void petugasYangJugaPernahMengklaimTidakMenghambatPenutupanKlaimLain() throws Exception {
        Account penemu = account(), pemilik = account(), staff = account(true);
        long found = report(penemu, "PENEMUAN"), accepted = claim(pemilik, found), other = claim(staff, found);
        assertThat(staff.http().post("/api/petugas/klaim/" + other + "/periksa", null).statusCode()).isEqualTo(403);
        assertThatThrownBy(() -> jdbc.update("update klaim set status='DITOLAK',petugas_id=pengaju_id,alasan_keputusan='Tolak manual' where id=?", other))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        assertThat(decide(penemu, accepted, true).statusCode()).isEqualTo(200);
        assertThat(staff.http().post("/api/petugas/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isEqualTo(201);
        assertThat(status("klaim", other)).isEqualTo("DITOLAK");
        assertThat(status("laporan", found)).isEqualTo("SELESAI");
        assertThat(jdbc.queryForObject("select ditutup_otomatis from klaim where id=?", Boolean.class, other)).isTrue();
    }

    @Test void kegagalanInsertPenyerahanPenemuMerollbackStatusLaporanDanKlaim() throws Exception {
        Account penemu = account(), pemilik = account(), pesaing = account();
        long found = report(penemu, "PENEMUAN"), accepted = claim(pemilik, found), other = claim(pesaing, found);
        assertThat(decide(penemu, accepted, true).statusCode()).isEqualTo(200);
        jdbc.execute("CREATE FUNCTION gagal_penemu_fn() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulasi rollback uji'; END; $$");
        jdbc.execute("CREATE TRIGGER gagal_penemu BEFORE INSERT ON penyerahan FOR EACH ROW EXECUTE FUNCTION gagal_penemu_fn()");
        try {
            assertThat(penemu.http().post("/api/penemu/klaim/" + accepted + "/serahkan", Map.of()).statusCode()).isBetween(400, 599);
            assertThat(status("klaim", accepted)).isEqualTo("DISETUJUI");
            assertThat(status("klaim", other)).isEqualTo("DIAJUKAN");
            assertThat(status("laporan", found)).isEqualTo("MENUNGGU_PENYERAHAN");
            assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, accepted)).isZero();
        } finally {
            jdbc.execute("DROP TRIGGER gagal_penemu ON penyerahan");
            jdbc.execute("DROP FUNCTION gagal_penemu_fn()");
        }
    }
}
