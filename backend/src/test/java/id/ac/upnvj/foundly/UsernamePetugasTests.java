package id.ac.upnvj.foundly;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Map;
import java.util.UUID;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;

@ActiveProfiles("bootstrap-petugas")
@TestPropertySource(properties = {
        "app.google.enabled=false", "FOUNDLY_BOOTSTRAP_USERNAME=admin_uji_lokal",
        "FOUNDLY_BOOTSTRAP_EMAIL=", "FOUNDLY_BOOTSTRAP_NAMA=Admin Uji",
        "FOUNDLY_BOOTSTRAP_PASSWORD=PasswordFixtureBootstrap123"
})
class UsernamePetugasTests extends DatabaseIntegrationTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;

    @Test void bootstrapMembuatAdminDenganUsernameHashDanSession() throws Exception {
        var session = new TestSession(port);
        var login = session.post("/api/auth/login", Map.of("email", " ADMIN_UJI_LOKAL ", "password", "PasswordFixtureBootstrap123"));
        assertThat(login.statusCode()).isEqualTo(200);
        assertThat(json(login).get("nama").asText()).isEqualTo("Admin Uji");
        assertThat(json(login).get("peran").asText()).isEqualTo("PETUGAS");
        assertThat(session.get("/api/petugas/pengguna").statusCode()).isEqualTo(200);
        String hash = jdbc.queryForObject("select password_hash from pengguna where username='admin_uji_lokal'", String.class);
        assertThat(encoder.matches("PasswordFixtureBootstrap123", hash)).isTrue();
        assertThat(login.body()).doesNotContain(hash, "PasswordFixtureBootstrap123", "googleSubject");
        assertThat(session.post("/api/auth/logout", Map.of()).statusCode()).isEqualTo(204);
        assertThat(session.get("/api/auth/me").statusCode()).isEqualTo(401);
    }

    @Test void passwordSalahAtauUsernameTidakAdaTidakMemberiSession() throws Exception {
        var session = new TestSession(port);
        assertThat(session.post("/api/auth/login", Map.of("email", "admin_uji_lokal", "password", "SalahFixture123")).statusCode()).isEqualTo(401);
        assertThat(session.post("/api/auth/login", Map.of("email", "bukan_admin_uji", "password", "PasswordFixtureBootstrap123")).statusCode()).isEqualTo(401);
        assertThat(session.get("/api/auth/me").statusCode()).isEqualTo(401);
    }

    @Test void registrasiPublikTidakBisaMemilihUsernameAtauRolePetugas() throws Exception {
        var session = new TestSession(port); String email = UUID.randomUUID() + "@uji.local";
        var register = session.post("/api/auth/register", Map.of("nama", "Pengguna Uji", "email", email,
                "password", "PasswordPublikUji123", "username", "admin_uji_lokal", "peran", "PETUGAS"));
        assertThat(register.statusCode()).isEqualTo(201);
        assertThat(json(register).get("peran").asText()).isEqualTo("PENGGUNA");
        assertThat(jdbc.queryForObject("select username from pengguna where email=?", String.class, email)).isNull();
        assertThat(session.post("/api/auth/login", Map.of("email", email, "password", "PasswordPublikUji123")).statusCode()).isEqualTo(200);
        assertThat(session.get("/api/petugas/pengguna").statusCode()).isEqualTo(403);
    }
}
