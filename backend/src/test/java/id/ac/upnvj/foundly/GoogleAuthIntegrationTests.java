package id.ac.upnvj.foundly;

import id.ac.upnvj.foundly.security.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.util.concurrent.*;
import static id.ac.upnvj.foundly.TestSession.json;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

/** HTTP/session/CSRF dan PostgreSQL asli; hanya verifikasi provider yang di-mock.
 * Signature dan claims diuji terpisah dengan RSA lokal di GoogleIdentityVerifierTests. */
@TestPropertySource(properties = {"app.google.enabled=true", "app.google.client-id=test-web.apps.googleusercontent.com"})
class GoogleAuthIntegrationTests extends DatabaseIntegrationTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @MockitoBean GoogleIdentityVerifier verifier;

    private String email() { return UUID.randomUUID() + "@uji.local"; }
    private String subject() { return "google-" + UUID.randomUUID(); }
    private TestSession localAccount(String email) throws Exception {
        var session = new TestSession(port);
        assertThat(session.post("/api/auth/register", Map.of("nama", "Akun Lokal", "email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(201);
        assertThat(session.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
        return session;
    }
    private String credential(TestSession session, String subject, String email) throws Exception {
        return credential(session, subject, email, null);
    }
    private String credential(TestSession session, String subject, String email, String foto) throws Exception {
        var config = session.get("/api/auth/google/config");
        assertThat(config.statusCode()).isEqualTo(200);
        assertThat(config.headers().firstValue("Cache-Control").orElse("")).contains("no-store");
        String token = "token-uji-" + UUID.randomUUID();
        when(verifier.verify(token)).thenReturn(new GoogleIdentity(subject, email, "Nama Google", json(config).get("nonce").asText(), foto));
        return token;
    }

    @Test void fotoGoogleTersimpanDanDibacaKembaliTanpaMengubahProfilLain() throws Exception {
        var session = new TestSession(port); String email = email(), subject = subject();
        String foto = "https://lh3.googleusercontent.com/a/profil-uji=s96-c";
        var login = session.post("/api/auth/google/login", Map.of("credential", credential(session, subject, email, foto), "fotoProfil", "https://asing.example/foto"));
        assertThat(login.statusCode()).isEqualTo(200);
        long id = json(login).get("id").asLong();
        assertThat(json(login).get("fotoProfil").asText()).isEqualTo(foto);
        assertThat(json(session.get("/api/auth/me")).get("fotoProfil").asText()).isEqualTo(foto);
        assertThat(jdbc.queryForObject("select foto_profil from pengguna where id=?", String.class, id)).isEqualTo(foto);
        session.post("/api/auth/logout", Map.of());
        String terbaru = "https://lh3.googleusercontent.com/a/profil-baru=s96-c";
        var again = session.post("/api/auth/google/login", Map.of("credential", credential(session, subject, "berubah@uji.local", terbaru)));
        assertThat(json(again).get("fotoProfil").asText()).isEqualTo(terbaru);
        assertThat(json(again).get("email").asText()).isEqualTo(email);
        assertThat(json(again).get("id").asLong()).isEqualTo(id);
        assertThat(json(again).get("peran").asText()).isEqualTo("PENGGUNA");
    }

    @Test void linkingMemperbaruiFotoDanTokenTanpaFotoMemakaiFallback() throws Exception {
        String email = email(), subject = subject(); var local = localAccount(email);
        String foto = "https://lh3.googleusercontent.com/a/link-uji";
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject, email, foto))).statusCode()).isEqualTo(204);
        assertThat(json(local.get("/api/auth/me")).get("fotoProfil").asText()).isEqualTo(foto);
        local.post("/api/auth/logout", Map.of());
        var login = local.post("/api/auth/google/login", Map.of("credential", credential(local, subject, email)));
        assertThat(json(login).get("fotoProfil").isNull()).isTrue();
    }

    @Test void googleMembuatPenggunaSessionDanMempertahankanIdentitas() throws Exception {
        var first = new TestSession(port); String email = email(), subject = subject();
        String token = credential(first, subject, email), oldSession = first.sessionId();
        var response = first.post("/api/auth/google/login", Map.of("credential", token, "peran", "PETUGAS"));
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(first.sessionId()).isNotEqualTo(oldSession);
        assertThat(response.body()).contains("PENGGUNA").doesNotContain("password", "googleSubject", "token-uji");
        assertThat(first.get("/api/auth/me").statusCode()).isEqualTo(200);
        long id = json(response).get("id").asLong();
        assertThat(first.post("/api/auth/logout", Map.of()).statusCode()).isEqualTo(204);
        assertThat(first.get("/api/auth/me").statusCode()).isEqualTo(401);
        var second = new TestSession(port);
        var again = second.post("/api/auth/google/login", Map.of("credential", credential(second, subject, "changed@uji.local")));
        assertThat(again.statusCode()).isEqualTo(200);
        assertThat(json(again).get("id").asLong()).isEqualTo(id);
        assertThat(json(again).get("email").asText()).isEqualTo(email);
        assertThat(jdbc.queryForObject("select count(*) from pengguna where google_subject=?", Long.class, subject)).isEqualTo(1L);
    }

    @Test void csrfDanTokenValidWajibSebelumMembuatAkun() throws Exception {
        var session = new TestSession(port);
        assertThat(session.send("POST", "/api/auth/google/login", Map.of("credential", "palsu"), false).statusCode()).isEqualTo(403);
        verifyNoInteractions(verifier);
        when(verifier.verify("palsu")).thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login Google tidak valid."));
        assertThat(session.post("/api/auth/google/login", Map.of("credential", "palsu")).statusCode()).isEqualTo(401);
        assertThat(session.post("/api/auth/google/login", Map.of()).statusCode()).isEqualTo(400);
        assertThat(session.get("/api/auth/me").statusCode()).isEqualTo(401);
    }

    @Test void tokenTidakBisaDipakaiDiSessionLainAtauSesudahLogout() throws Exception {
        var owner = new TestSession(port); String token = credential(owner, subject(), email());
        var stranger = new TestSession(port);
        assertThat(stranger.post("/api/auth/google/login", Map.of("credential", token)).statusCode()).isEqualTo(401);
        assertThat(owner.post("/api/auth/google/login", Map.of("credential", token)).statusCode()).isEqualTo(200);
        owner.post("/api/auth/logout", Map.of());
        assertThat(owner.post("/api/auth/google/login", Map.of("credential", token)).statusCode()).isEqualTo(401);
    }

    @Test void emailLokalTidakDitautkanOtomatisDanPasswordTetapBerlaku() throws Exception {
        String email = email(); var local = localAccount(email);
        long id = json(local.get("/api/auth/me")).get("id").asLong();
        var google = new TestSession(port);
        var rejected = google.post("/api/auth/google/login", Map.of("credential", credential(google, subject(), email)));
        assertThat(rejected.statusCode()).isEqualTo(409);
        assertThat(rejected.body()).contains("Masuk dengan password");
        assertThat(google.get("/api/auth/me").statusCode()).isEqualTo(401);
        assertThat(jdbc.queryForObject("select google_subject from pengguna where id=?", String.class, id)).isNull();
        assertThat(google.post("/api/auth/login", Map.of("email", email, "password", "PasswordUji123")).statusCode()).isEqualTo(200);
    }

    @Test void pemilikDapatMenautkanGoogleTanpaMengubahPasswordDanRole() throws Exception {
        String email = email(), subject = subject(); var local = localAccount(email);
        long id = json(local.get("/api/auth/me")).get("id").asLong();
        String oldHash = jdbc.queryForObject("select password_hash from pengguna where id=?", String.class, id);
        var guest = new TestSession(port);
        assertThat(guest.post("/api/auth/google/link", Map.of("credential", "apa-saja")).statusCode()).isEqualTo(401);
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject, email))).statusCode()).isEqualTo(204);
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject, email))).statusCode()).isEqualTo(204);
        assertThat(jdbc.queryForObject("select password_hash from pengguna where id=?", String.class, id)).isEqualTo(oldHash);
        local.post("/api/auth/logout", Map.of());
        assertThat(json(local.post("/api/auth/google/login", Map.of("credential", credential(local, subject, email)))).get("id").asLong()).isEqualTo(id);
        assertThat(json(local.get("/api/auth/me")).get("peran").asText()).isEqualTo("PENGGUNA");
    }

    @Test void emailBerbedaDanPenggantianIdentitasGoogleDitolak() throws Exception {
        String email = email(), subject = subject(); var local = localAccount(email);
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject, email()))).statusCode()).isEqualTo(409);
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject, email))).statusCode()).isEqualTo(204);
        assertThat(local.post("/api/auth/google/link", Map.of("credential", credential(local, subject(), email))).statusCode()).isEqualTo(409);
    }

    @Test void akunNonaktifDanKlaimRolePetugasTidakMemberiAkses() throws Exception {
        String email = email(), subject = subject();var session = new TestSession(port);
        var login = session.post("/api/auth/google/login", Map.of("credential", credential(session, subject, email), "peran", "PETUGAS"));
        assertThat(login.statusCode()).isEqualTo(200);
        assertThat(session.get("/api/petugas/laporan").statusCode()).isEqualTo(403);
        session.post("/api/auth/logout", Map.of());
        jdbc.update("update pengguna set aktif=false where email=?", email);
        assertThat(session.post("/api/auth/google/login", Map.of("credential", credential(session, subject, email))).statusCode()).isEqualTo(403);
        assertThat(session.get("/api/auth/me").statusCode()).isEqualTo(401);
    }

    @Test void loginBersamaanTidakMenggandakanAkun() throws Exception {
        String email = email(), subject = subject();var clients = new ArrayList<TestSession>();var credentials = new ArrayList<String>();
        for (int i=0;i<4;i++){var client = new TestSession(port);clients.add(client);credentials.add(credential(client, subject, email));}
        var start = new CountDownLatch(1);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var futures = new ArrayList<Future<Integer>>();
            for(int i=0;i<clients.size();i++){int index=i;futures.add(executor.submit(()->{start.await();return clients.get(index).post("/api/auth/google/login",Map.of("credential",credentials.get(index))).statusCode();}));}
            start.countDown();
            for(var future:futures)assertThat(future.get(20,TimeUnit.SECONDS)).isIn(200,409);
        }
        assertThat(jdbc.queryForObject("select count(*) from pengguna where email=? or google_subject=?",Long.class,email,subject)).isEqualTo(1L);
    }
}
