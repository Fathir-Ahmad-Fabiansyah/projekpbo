package id.ac.upnvj.foundly;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

class PetugasPenggunaTests extends DatabaseIntegrationTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    record Account(long id, String email, TestSession http) { }
    private String marker() { return "directory-" + UUID.randomUUID(); }
    private Account account(String name, boolean staff) throws Exception {
        var http = new TestSession(port); String email = UUID.randomUUID() + "@uji.local";
        var result = http.post("/api/auth/register", Map.of("nama", name, "email", email, "password", "PasswordUji123"));
        assertThat(result.statusCode()).isEqualTo(201);
        long id = json(result).get("id").asLong();
        if (staff) jdbc.update("update pengguna set peran='PETUGAS' where id=?", id);
        assertThat(http.post("/api/auth/login", Map.of("email",email,"password","PasswordUji123")).statusCode()).isEqualTo(200);
        return new Account(id,email,http);
    }
    private String query(String term) { return "/api/petugas/pengguna?kataKunci=" + URLEncoder.encode(term, StandardCharsets.UTF_8); }

    @Test void hanyaPetugasAktifBolehMembacaDaftar() throws Exception {
        assertThat(new TestSession(port).get("/api/petugas/pengguna").statusCode()).isEqualTo(401);
        assertThat(account("Pengguna biasa",false).http().get("/api/petugas/pengguna").statusCode()).isEqualTo(403);
        var staff = account("Petugas direktori",true);
        var response = staff.http().get("/api/petugas/pengguna");
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Cache-Control").orElse("")).contains("no-store");
    }

    @Test void roleDanKeaktifanDibacaUlangMeskiCookiePetugasMasihAda() throws Exception {
        var demoted = account("Petugas turun peran",true);
        jdbc.update("update pengguna set peran='PENGGUNA' where id=?",demoted.id());
        assertThat(demoted.http().get("/api/petugas/pengguna").statusCode()).isEqualTo(403);
        var inactive = account("Petugas nonaktif",true);
        jdbc.update("update pengguna set aktif=false where id=?",inactive.id());
        assertThat(inactive.http().get("/api/petugas/pengguna").statusCode()).isEqualTo(403);
    }

    @Test void daftarMemuatRegistrasiNyataTanpaHashPasswordAtauSubjectGoogle() throws Exception {
        var staff=account("Petugas",true);String prefix=marker();
        var registered=account(prefix+" Nama",false);
        String subject="subject-private-"+UUID.randomUUID();
        jdbc.update("update pengguna set google_subject=? where id=?",subject,registered.id());
        var response=staff.http().get(query(prefix));
        assertThat(response.statusCode()).isEqualTo(200);
        var result=json(response);assertThat(result.get("totalElements").asLong()).isEqualTo(1);
        var row=result.get("data").get(0);
        assertThat(row.get("id").asLong()).isEqualTo(registered.id());
        assertThat(row.get("email").asText()).isEqualTo(registered.email());
        assertThat(row.get("aktif").asBoolean()).isTrue();
        assertThat(row.get("googleTerhubung").asBoolean()).isTrue();
        assertThat(row.get("terdaftarAt").asText()).isNotBlank();
        assertThat(response.body()).doesNotContain("password", "passwordHash", "password_hash", "googleSubject", "google_subject", subject);
    }

    @Test void pencarianFilterDanPaginasiBerjalanPadaPostgresql() throws Exception {
        var staff=account("Petugas",true);String prefix=marker();
        var first=account(prefix+" Alpha",false);
        var linked=account(prefix+" Beta",false);
        var inactive=account(prefix+" Gamma",false);
        jdbc.update("update pengguna set google_subject=? where id=?","google-"+UUID.randomUUID(),linked.id());
        jdbc.update("update pengguna set aktif=false where id=?",inactive.id());
        String base=query(prefix.toUpperCase());
        var firstPage=json(staff.http().get(base+"&size=1&page=0"));
        assertThat(firstPage.get("totalElements").asLong()).isEqualTo(3);
        assertThat(firstPage.get("data").size()).isEqualTo(1);
        assertThat(firstPage.get("data").get(0).get("id").asLong()).isEqualTo(inactive.id());
        var secondPage=json(staff.http().get(base+"&size=1&page=1"));
        assertThat(secondPage.get("data").get(0).get("id").asLong()).isEqualTo(linked.id());
        var selected=json(staff.http().get(base+"&status=aktif&google=terhubung"));
        assertThat(selected.get("totalElements").asLong()).isEqualTo(1);
        assertThat(selected.get("data").get(0).get("id").asLong()).isEqualTo(linked.id());
        assertThat(json(staff.http().get(base+"&status=nonaktif&google=belum")).get("totalElements").asLong()).isEqualTo(1);
        assertThat(json(staff.http().get(query(first.email().toUpperCase()))).get("totalElements").asLong()).isEqualTo(1);
        assertThat(json(staff.http().get(query("' OR 1=1 --"))).get("totalElements").asLong()).isZero();
        assertThat(json(staff.http().get(query("%"))).get("totalElements").asLong()).isZero();
    }

    @Test void parameterTidakValidDitolakDanHalamanKosongTetapValid() throws Exception {
        var staff=account("Petugas",true);
        for(String params:new String[]{"page=-1","size=0","size=101","status=rahasia","google=invalid","kataKunci="+"a".repeat(256)}) {
            assertThat(staff.http().get("/api/petugas/pengguna?"+params).statusCode()).as(params).isEqualTo(400);
        }
        var empty=staff.http().get(query(marker())+"&page=5");
        assertThat(empty.statusCode()).isEqualTo(200);
        assertThat(json(empty).get("totalElements").asLong()).isZero();
        assertThat(json(empty).get("data").size()).isZero();
    }
}
