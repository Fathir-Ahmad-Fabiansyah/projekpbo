package id.ac.upnvj.foundly;

import id.ac.upnvj.foundly.repository.LaporanRepository;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.dao.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

class WorkflowIntegrationTests extends DatabaseIntegrationTest {
    @LocalServerPort private int port;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private LaporanRepository laporanRepository;
    @Autowired private PenggunaRepository penggunaRepository;
    @Autowired private PlatformTransactionManager transactions;
    record Account(long id, String email, TestSession http) { }
    record Fixture(Account penemu, Account pemilik, Account petugas, long temuan) { }

    private Account account(boolean staff) throws Exception {
        String email = "alur-" + UUID.randomUUID() + "@foundly.local";
        TestSession http = new TestSession(port);
        var registered = http.post("/api/auth/register", Map.of("nama", staff ? "Petugas Uji" : "Mahasiswa Uji", "email", email, "password", "rahasiaUji123"));
        assertThat(registered.statusCode()).isEqualTo(201);
        long id = json(registered).get("id").asLong();
        if (staff) { jdbc.update("update pengguna set peran='PETUGAS' where id=?", id); }
        assertThat(http.post("/api/auth/login", Map.of("email", email, "password", "rahasiaUji123")).statusCode()).isEqualTo(200);
        return new Account(id, email, http);
    }
    private long report(Account actor, String jenis) throws Exception {
        var result = actor.http().publikasi(Map.ofEntries(Map.entry("jenis", jenis), Map.entry("kategori", "ELEKTRONIK"),
                Map.entry("namaBarang", "Perangkat " + UUID.randomUUID()), Map.entry("deskripsiPublik", "Hitam dan ringan"),
                Map.entry("ciriPrivat", "SERIAL-PRIVAT-ALUR"), Map.entry("kampus", "Pondok Labu"), Map.entry("area", "FIK"),
                Map.entry("detailLokasi", "Meja depan"), Map.entry("waktuKejadian", "2026-01-01T10:00:00"),
                Map.entry("nomorWhatsapp", "081200000001"), Map.entry("detailBarangPublik", "Hitam dengan bingkai abu")));
        assertThat(result.statusCode()).isEqualTo(201);
        return json(result).get("id").asLong();
    }
    private Fixture fixture() throws Exception {
        Account penemu = account(false), pemilik = account(false), petugas = account(true);
        long temuan = report(penemu, "PENEMUAN");
        assertThat(petugas.http().post("/api/petugas/laporan/" + temuan + "/terima", Map.of("lokasiPenitipan", "Lemari FIK A")).statusCode()).isEqualTo(200);
        return new Fixture(penemu, pemilik, petugas, temuan);
    }
    private long claim(Account actor, long temuan, Long kehilangan) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("laporanTemuanId", temuan); body.put("laporanKehilanganId", kehilangan);
        body.put("nomorWhatsapp", "081200000001");
        body.put("bukti", List.of("BUKTI-PRIVAT-ALUR", "Nomor seri cocok dengan bukti pembelian"));
        var result = actor.http().post("/api/klaim", body);
        assertThat(result.statusCode()).as(result.body()).isEqualTo(201);
        return json(result).get("id").asLong();
    }
    private void review(Account staff, long klaim) throws Exception {
        assertThat(staff.http().post("/api/petugas/klaim/" + klaim + "/periksa", null).statusCode()).isEqualTo(200);
    }
    private HttpResponse<String> decide(Account staff, long klaim, boolean approve, String reason) throws Exception {
        return staff.http().post("/api/petugas/klaim/" + klaim + "/keputusan", Map.of("disetujui", approve, "alasan", reason));
    }
    private String status(String table, long id) { return jdbc.queryForObject("select status from " + table + " where id=?", String.class, id); }

    @Test void alurLengkapMenyelesaikanLaporanPendukungDanMenolakKlaimLain() throws Exception {
        Fixture f = fixture();
        long kehilangan = report(f.pemilik(), "KEHILANGAN");
        long klaim = claim(f.pemilik(), f.temuan(), kehilangan);
        Account pesaing = account(false);
        long lainnya = claim(pesaing, f.temuan(), null);
        review(f.petugas(), klaim);
        assertThat(decide(f.petugas(), klaim, true, "Ciri dan bukti cocok").statusCode()).isEqualTo(200);
        assertThat(status("laporan", f.temuan())).isEqualTo("MENUNGGU_PENYERAHAN");
        assertThat(status("laporan", kehilangan)).isEqualTo("AKTIF");
        assertThat(f.petugas().http().post("/api/petugas/klaim/" + klaim + "/serahkan", Map.of("catatan", "Identitas diperiksa langsung")).statusCode()).isEqualTo(201);
        assertThat(status("klaim", klaim)).isEqualTo("SELESAI");
        assertThat(status("laporan", f.temuan())).isEqualTo("SELESAI");
        assertThat(status("laporan", kehilangan)).isEqualTo("SELESAI");
        assertThat(status("klaim", lainnya)).isEqualTo("DITOLAK");
        assertThat(jdbc.queryForObject("select alasan_keputusan from klaim where id=?", String.class, lainnya)).contains("telah diserahkan");
        assertThat(json(f.pemilik().http().get("/api/penyerahan")).get("totalElements").asLong()).isEqualTo(1);
        assertThat(json(pesaing.http().get("/api/penyerahan")).get("totalElements").asLong()).isZero();
        assertThat(f.petugas().http().post("/api/petugas/klaim/" + klaim + "/serahkan", Map.of()).statusCode()).isEqualTo(409);
        assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, klaim)).isEqualTo(1L);
    }

    @Test void buktiKosongRusakDanTerlaluBanyakTidakMeninggalkanData() throws Exception {
        Fixture f = fixture();
        long sebelum = jdbc.queryForObject("select count(*) from klaim", Long.class);
        for (Object bukti : List.of(List.of(), List.of(" "), List.of("x".repeat(2001)), List.of("1", "2", "3", "4", "5", "6"))) {
            assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan(), "bukti", bukti)).statusCode()).isEqualTo(400);
        }
        assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan())).statusCode()).isEqualTo(400);
        assertThat(jdbc.queryForObject("select count(*) from klaim", Long.class)).isEqualTo(sebelum);
        assertThat(jdbc.queryForObject("select count(*) from bukti_klaim b left join klaim k on k.id=b.klaim_id where k.id is null", Long.class)).isZero();
    }

    @Test void jenisStatusPelaporDanKepemilikanPendukungDiperiksa() throws Exception {
        Fixture f = fixture();
        long kehilanganOrangLain = report(f.penemu(), "KEHILANGAN");
        long belumDititipkan = report(f.penemu(), "PENEMUAN");
        assertThat(claim(f.pemilik(), belumDititipkan, null)).isPositive();
        for (long target : List.of(kehilanganOrangLain)) {
            assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", target, "bukti", List.of("Nomor seri berbeda"))).statusCode()).isEqualTo(409);
        }
        assertThat(f.penemu().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan(), "bukti", List.of("Nomor seri berbeda"))).statusCode()).isEqualTo(409);
        assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan(), "laporanKehilanganId", kehilanganOrangLain, "bukti", List.of("Nomor seri berbeda"))).statusCode()).isEqualTo(403);
        assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", 9223372036854775807L, "bukti", List.of("Nomor seri berbeda"))).statusCode()).isEqualTo(404);
        long temuanMilikPengaju = report(f.pemilik(), "PENEMUAN");
        assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan(), "laporanKehilanganId", temuanMilikPengaju, "bukti", List.of("Nomor seri berbeda"))).statusCode()).isEqualTo(409);
    }

    @Test void klaimAktifTidakBolehDuplikatTetapiBolehDiajukanLagiSetelahDitarik() throws Exception {
        Fixture f = fixture(); long id = claim(f.pemilik(), f.temuan(), null);
        assertThat(f.pemilik().http().post("/api/klaim", Map.of("nomorWhatsapp", "081200000001", "laporanTemuanId", f.temuan(), "bukti", List.of("Tanda lain yang berbeda"))).statusCode()).isEqualTo(409);
        assertThat(f.penemu().http().post("/api/klaim/" + id + "/batal", Map.of("alasan", "Tarik")).statusCode()).isEqualTo(403);
        assertThat(f.pemilik().http().post("/api/klaim/" + id + "/batal", Map.of("alasan", "Ternyata barang berbeda")).statusCode()).isEqualTo(200);
        assertThat(claim(f.pemilik(), f.temuan(), null)).isNotEqualTo(id);
    }

    @Test void buktiDanCiriPrivatHanyaDapatDibacaPihakYangBerhak() throws Exception {
        Fixture f = fixture(); long id = claim(f.pemilik(), f.temuan(), null);
        Account orangLain = account(false); TestSession guest = new TestSession(port);
        for (String path : List.of("/api/laporan", "/api/laporan/" + f.temuan())) {
            var publik = guest.get(path);
            assertThat(publik.statusCode()).isEqualTo(200);
            assertThat(publik.body()).doesNotContain("SERIAL-PRIVAT-ALUR", "BUKTI-PRIVAT-ALUR", "ciriPrivat", "pelapor", f.penemu().email(), "Lemari FIK A");
        }
        assertThat(f.penemu().http().get("/api/klaim/" + id).statusCode()).isEqualTo(403);
        assertThat(orangLain.http().get("/api/klaim/" + id).statusCode()).isEqualTo(403);
        assertThat(guest.get("/api/klaim/" + id).statusCode()).isEqualTo(401);
        assertThat(f.pemilik().http().get("/api/klaim/" + id).body()).contains("BUKTI-PRIVAT-ALUR").doesNotContain("SERIAL-PRIVAT-ALUR");
        assertThat(f.petugas().http().get("/api/klaim/" + id).body()).contains("BUKTI-PRIVAT-ALUR");
        assertThat(f.petugas().http().get("/api/petugas/laporan/" + f.temuan()).body()).contains("SERIAL-PRIVAT-ALUR", "Lemari FIK A");
        assertThat(json(orangLain.http().get("/api/klaim")).get("totalElements").asLong()).isZero();
    }

    @Test void endpointPetugasCsrfDanRoleTerkiniDijaga() throws Exception {
        Fixture f = fixture(); long id = claim(f.pemilik(), f.temuan(), null);
        assertThat(f.pemilik().http().get("/api/petugas/laporan").statusCode()).isEqualTo(403);
        assertThat(f.pemilik().http().post("/api/petugas/klaim/" + id + "/periksa", null).statusCode()).isEqualTo(403);
        assertThat(f.petugas().http().send("POST", "/api/petugas/klaim/" + id + "/periksa", null, false).statusCode()).isEqualTo(403);
        jdbc.update("update pengguna set peran='PENGGUNA' where id=?", f.petugas().id());
        assertThat(f.petugas().http().get("/api/petugas/klaim").statusCode()).isEqualTo(403);
        jdbc.update("update pengguna set aktif=false where id=?", f.pemilik().id());
        assertThat(f.pemilik().http().get("/api/klaim/" + id).statusCode()).isEqualTo(403);
    }

    @Test void registrasiPublikTidakDapatMembuatPetugas() throws Exception {
        TestSession guest = new TestSession(port); String email = UUID.randomUUID() + "@uji.local";
        var response = guest.post("/api/auth/register", Map.of("nama", "Pengguna Biasa", "email", email, "password", "rahasia123", "peran", "PETUGAS", "aktif", true));
        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(jdbc.queryForObject("select peran from pengguna where email=?", String.class, email)).isEqualTo("PENGGUNA");
    }

    @Test void keputusanWajibMelaluiPemeriksaanDanPenolakanWajibAlasan() throws Exception {
        Fixture f = fixture(); long id = claim(f.pemilik(), f.temuan(), null); Account lain = account(true);
        assertThat(decide(f.petugas(), id, true, "Cocok").statusCode()).isEqualTo(409);
        assertThat(f.petugas().http().post("/api/petugas/klaim/" + id + "/serahkan", Map.of()).statusCode()).isEqualTo(409);
        review(f.petugas(), id);
        assertThat(decide(lain, id, true, "Cocok").statusCode()).isEqualTo(403);
        assertThat(decide(f.petugas(), id, false, " ").statusCode()).isEqualTo(400);
        assertThat(status("klaim", id)).isEqualTo("DALAM_PEMERIKSAAN");
        assertThat(decide(f.petugas(), id, false, "Bukti berbeda").statusCode()).isEqualTo(200);
        assertThat(status("laporan", f.temuan())).isEqualTo("TERSEDIA");
        assertThat(decide(f.petugas(), id, true, "Ubah").statusCode()).isEqualTo(409);
    }

    @Test void pembatalanPersetujuanMembukaLagiBarangDanUniqueIndex() throws Exception {
        Fixture f = fixture(); long id = claim(f.pemilik(), f.temuan(), null);
        Account lainnya = account(false); long kedua = claim(lainnya, f.temuan(), null);
        review(f.petugas(), id); review(f.petugas(), kedua);
        assertThat(decide(f.petugas(), id, true, "Cocok").statusCode()).isEqualTo(200);
        assertThat(f.pemilik().http().post("/api/klaim/" + id + "/batal", Map.of("alasan", "Tarik")).statusCode()).isEqualTo(403);
        assertThat(f.petugas().http().post("/api/klaim/" + id + "/batal", Map.of("alasan", "Perlu koreksi pemeriksaan")).statusCode()).isEqualTo(200);
        assertThat(status("laporan", f.temuan())).isEqualTo("TERSEDIA");
        assertThat(decide(f.petugas(), kedua, true, "Cocok").statusCode()).isEqualTo(200);
    }

    @Test void indexPostgresMenolakKlaimAktifGandaDanMengizinkanPengajuanSetelahBatal() throws Exception {
        Fixture f = fixture();
        long pertama = claim(f.pemilik(), f.temuan(), null);
        String salin = "insert into klaim(laporan_temuan_id,pengaju_id,status,diajukan_at,updated_at,version) "
                + "select laporan_temuan_id,pengaju_id,'DIAJUKAN',diajukan_at,updated_at,0 from klaim where id=?";
        assertThatThrownBy(() -> jdbc.update(salin, pertama)).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(f.pemilik().http().post("/api/klaim/" + pertama + "/batal", Map.of("alasan", "Perbaikan bukti")).statusCode()).isEqualTo(200);
        long kedua = claim(f.pemilik(), f.temuan(), null);
        assertThat(kedua).isNotEqualTo(pertama);
        assertThatThrownBy(() -> jdbc.update(salin, kedua)).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(jdbc.queryForObject("select count(*) from klaim where laporan_temuan_id=? and pengaju_id=?", Long.class, f.temuan(), f.pemilik().id())).isEqualTo(2L);
    }

    @Test void duaPersetujuanBersamaanHanyaMenghasilkanSatuPemenang() throws Exception {
        Fixture f = fixture(); Account pengaju2 = account(false), petugas2 = account(true);
        long pertama = claim(f.pemilik(), f.temuan(), null), kedua = claim(pengaju2, f.temuan(), null);
        review(f.petugas(), pertama); review(petugas2, kedua);
        List<Integer> codes = bersamaan(() -> decide(f.petugas(), pertama, true, "Cocok").statusCode(),
                () -> decide(petugas2, kedua, true, "Cocok").statusCode());
        assertThat(codes).containsExactlyInAnyOrder(200, 409);
        assertThat(jdbc.queryForObject("select count(*) from klaim where laporan_temuan_id=? and status='DISETUJUI'", Long.class, f.temuan())).isEqualTo(1L);
        long kalah = status("klaim", pertama).equals("DISETUJUI") ? kedua : pertama;
        assertThatThrownBy(() -> jdbc.update("update klaim set status='DISETUJUI' where id=?", kalah)).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(status("laporan", f.temuan())).isEqualTo("MENUNGGU_PENYERAHAN");
    }

    @Test void duaPenyerahanBersamaanTidakMembuatDuplikat() throws Exception {
        Fixture f = fixture(); Account petugas2 = account(true); long id = claim(f.pemilik(), f.temuan(), null);
        review(f.petugas(), id); assertThat(decide(f.petugas(), id, true, "Cocok").statusCode()).isEqualTo(200);
        String path = "/api/petugas/klaim/" + id + "/serahkan";
        assertThat(bersamaan(() -> f.petugas().http().post(path, Map.of()).statusCode(),
                () -> petugas2.http().post(path, Map.of()).statusCode())).containsExactlyInAnyOrder(201, 409);
        assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, id)).isEqualTo(1L);
    }

    @Test void kegagalanInsertPenyerahanMerollbackSemuaStatusDanKlaimLain() throws Exception {
        Fixture f = fixture(); long kehilangan = report(f.pemilik(), "KEHILANGAN");
        long id = claim(f.pemilik(), f.temuan(), kehilangan), lain = claim(account(false), f.temuan(), null);
        review(f.petugas(), id); assertThat(decide(f.petugas(), id, true, "Cocok").statusCode()).isEqualTo(200);
        jdbc.execute("CREATE FUNCTION uas_gagal_penyerahan_fn() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Simulasi kegagalan insert uji'; END; $$");
        jdbc.execute("CREATE TRIGGER uas_gagal_penyerahan BEFORE INSERT ON penyerahan FOR EACH ROW EXECUTE FUNCTION uas_gagal_penyerahan_fn()");
        try {
            var response = f.petugas().http().post("/api/petugas/klaim/" + id + "/serahkan", Map.of());
            assertThat(response.statusCode()).isBetween(400, 599);
            assertThat(response.body()).doesNotContain("password_hash", "stackTrace", "Simulasi kegagalan");
            assertThat(status("klaim", id)).isEqualTo("DISETUJUI");
            assertThat(status("klaim", lain)).isEqualTo("DIAJUKAN");
            assertThat(status("laporan", kehilangan)).isEqualTo("AKTIF");
            assertThat(status("laporan", f.temuan())).isEqualTo("MENUNGGU_PENYERAHAN");
            assertThat(jdbc.queryForObject("select count(*) from penyerahan where klaim_id=?", Long.class, id)).isZero();
        } finally {
            jdbc.execute("DROP TRIGGER uas_gagal_penyerahan ON penyerahan");
            jdbc.execute("DROP FUNCTION uas_gagal_penyerahan_fn()");
        }
    }

    @Test void optimisticVersionMencegahStateLamaMenimpaPerubahan() throws Exception {
        Account penemu = account(false), petugas = account(true); long id = report(penemu, "PENEMUAN");
        assertThatThrownBy(() -> new TransactionTemplate(transactions).executeWithoutResult(tx -> {
            var laporan = laporanRepository.findById(id).orElseThrow();
            jdbc.update("update laporan set version=version+1 where id=?", id);
            laporan.terimaPenitipan(penggunaRepository.findById(petugas.id()).orElseThrow(), "Lemari");
            laporanRepository.flush();
        })).isInstanceOfAny(OptimisticLockingFailureException.class, jakarta.persistence.OptimisticLockException.class);
        assertThat(status("laporan", id)).isEqualTo("TERSEDIA");
    }

    @Test void corsHanyaMengizinkanOriginYangDikonfigurasiDenganCredentials() throws Exception {
        HttpClient http = HttpClient.newHttpClient();
        for (String origin : List.of("http://localhost:5173", "https://asing.example")) {
            var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/auth/login"))
                    .timeout(Duration.ofSeconds(10)).header("Origin", origin)
                    .header("Access-Control-Request-Method", "POST")
                    .header("Access-Control-Request-Headers", "content-type,x-csrf-token")
                    .method("OPTIONS", HttpRequest.BodyPublishers.noBody()).build();
            var result = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (origin.contains("localhost")) {
                assertThat(result.statusCode()).isEqualTo(200);
                assertThat(result.headers().firstValue("Access-Control-Allow-Origin")).contains(origin);
                assertThat(result.headers().firstValue("Access-Control-Allow-Credentials")).contains("true");
            } else { assertThat(result.statusCode()).isEqualTo(403); }
        }
    }

    private List<Integer> bersamaan(Callable<Integer> first, Callable<Integer> second) throws Exception {
        CountDownLatch ready = new CountDownLatch(2), start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            List<Future<Integer>> results = new ArrayList<>();
            for (Callable<Integer> action : List.of(first, second)) {
                results.add(pool.submit(() -> { ready.countDown(); if (!start.await(10, TimeUnit.SECONDS)) throw new TimeoutException(); return action.call(); }));
            }
            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue(); start.countDown();
            return List.of(results.get(0).get(30, TimeUnit.SECONDS), results.get(1).get(30, TimeUnit.SECONDS));
        }
    }
}
