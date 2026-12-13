package id.ac.upnvj.foundly.security;

import com.google.api.client.googleapis.auth.oauth2.*;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.client.json.webtoken.JsonWebSignature;
import id.ac.upnvj.foundly.config.GoogleLoginProperties;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.web.server.ResponseStatusException;
import java.security.*;
import java.util.List;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class GoogleIdentityVerifierTests {
    private static final String CLIENT = "test-web.apps.googleusercontent.com";
    private static final long NOW = 1800000000L;
    private KeyPair keys;
    private GoogleIdentityVerifier verifier;

    @BeforeEach void setup() throws Exception {
        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        keys = generator.generateKeyPair();
        var manager = mock(GooglePublicKeysManager.class);
        when(manager.getJsonFactory()).thenReturn(GsonFactory.getDefaultInstance());
        when(manager.getPublicKeys()).thenReturn(List.of(keys.getPublic()));
        var google = new GoogleIdTokenVerifier.Builder(manager).setAudience(List.of(CLIENT))
                .setClock(() -> NOW * 1000).build();
        verifier = new GoogleIdentityVerifier(new GoogleLoginProperties(true, CLIENT), google);
    }

    private GoogleIdToken.Payload payload() {
        return new GoogleIdToken.Payload().setIssuer("https://accounts.google.com").setAudience(CLIENT)
                .setIssuedAtTimeSeconds(NOW).setExpirationTimeSeconds(NOW + 3600)
                .setSubject("google-subject-123").setEmail("Nama@Gmail.com").setEmailVerified(true)
                .set("name", "Nama Google").set("nonce", "nonce-session-uji");
    }

    private String sign(GoogleIdToken.Payload payload, PrivateKey key) throws Exception {
        return JsonWebSignature.signUsingRsaSha256(key, GsonFactory.getDefaultInstance(),
                new JsonWebSignature.Header().setAlgorithm("RS256").setType("JWT"), payload);
    }

    @Test void tokenDenganSignatureDanClaimsValidDiterima() throws Exception {
        var result = verifier.verify(sign(payload(), keys.getPrivate()));
        assertThat(result).isEqualTo(new GoogleIdentity("google-subject-123", "nama@gmail.com", "Nama Google", "nonce-session-uji"));
    }

    @Test void fotoDiambilDariClaimTokenTerverifikasi() throws Exception {
        String foto = "https://lh3.googleusercontent.com/a/foto-uji=s96-c";
        var result = verifier.verify(sign(payload().set("picture", foto), keys.getPrivate()));
        assertThat(result.fotoProfil()).isEqualTo(foto);
    }

    @ParameterizedTest @ValueSource(strings = {"http://lh3.googleusercontent.com/a/foto", "https://asing.example/foto", "javascript:alert(1)", "https://lh3.googleusercontent.com.asing.example/a", "https://user@lh3.googleusercontent.com/a", "https://lh3.googleusercontent.com:444/a"})
    void fotoTidakAmanDiabaikanTanpaMenggagalkanLogin(String foto) throws Exception {
        var result = verifier.verify(sign(payload().set("picture", foto), keys.getPrivate()));
        assertThat(result.fotoProfil()).isNull();
    }

    @ParameterizedTest @ValueSource(strings = {"audience", "issuer", "expired", "future", "unverified", "nonce", "subject", "signature"})
    void tokenPalsuAtauClaimsTidakValidDitolak(String invalid) throws Exception {
        var claims = payload();
        switch (invalid) {
            case "audience" -> claims.setAudience("other-client.apps.googleusercontent.com");
            case "issuer" -> claims.setIssuer("https://asing.example");
            case "expired" -> claims.setExpirationTimeSeconds(NOW - 1000);
            case "future" -> claims.setIssuedAtTimeSeconds(NOW + 1000);
            case "unverified" -> claims.setEmailVerified(false);
            case "nonce" -> claims.set("nonce", null);
            case "subject" -> claims.setSubject("");
        }
        var key = invalid.equals("signature") ? KeyPairGenerator.getInstance("RSA").generateKeyPair().getPrivate() : keys.getPrivate();
        String token = sign(claims, key);
        assertThatThrownBy(() -> verifier.verify(token)).isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode().value()).isEqualTo(401));
    }

    @Test void inputBukanJwtDitolakTanpaDianggapGangguanGoogle() {
        assertThatThrownBy(() -> verifier.verify("bukan-jwt"))
                .isInstanceOfSatisfying(ResponseStatusException.class, error -> assertThat(error.getStatusCode().value()).isEqualTo(401));
    }

    @Test void konfigurasiMatiTidakMemanggilGoogleDanAktivasiButuhClientId() {
        var disabled = new GoogleIdentityVerifier(new GoogleLoginProperties(false, ""));
        assertThatThrownBy(() -> disabled.verify("anything")).isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode().value()).isEqualTo(503));
        assertThatThrownBy(() -> new GoogleLoginProperties(true, "")).isInstanceOf(IllegalArgumentException.class);
    }
}
