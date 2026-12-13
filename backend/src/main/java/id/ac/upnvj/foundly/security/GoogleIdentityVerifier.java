package id.ac.upnvj.foundly.security;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import id.ac.upnvj.foundly.config.GoogleLoginProperties;
import id.ac.upnvj.foundly.model.Pengguna;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

@Component
public class GoogleIdentityVerifier {
    private final GoogleLoginProperties properties;
    private final GoogleIdTokenVerifier verifier;

    @org.springframework.beans.factory.annotation.Autowired
    public GoogleIdentityVerifier(GoogleLoginProperties properties) {
        this(properties, new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(List.of(properties.clientId())).build());
    }

    GoogleIdentityVerifier(GoogleLoginProperties properties, GoogleIdTokenVerifier verifier) {
        this.properties = properties;
        this.verifier = verifier;
    }

    public GoogleIdentity verify(String credential) {
        if (!properties.enabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Login Google belum tersedia. Gunakan email dan password.");
        }
        GoogleIdToken token;
        try {
            token = GoogleIdToken.parse(GsonFactory.getDefaultInstance(), credential);
        } catch (IOException | IllegalArgumentException exception) {
            throw invalid();
        }
        try {
            // Library Google memeriksa signature, issuer, audience dan masa berlaku.
            if (!verifier.verify(token)) throw invalid();
            GoogleIdToken.Payload payload = token.getPayload();
            String subject = payload.getSubject();
            String email = payload.getEmail();
            Object nonce = payload.get("nonce");
            if (!Boolean.TRUE.equals(payload.getEmailVerified()) || subject == null || subject.isBlank()
                    || subject.length() > 255 || email == null || email.isBlank()
                    || nonce == null || !(nonce instanceof String) || ((String) nonce).isBlank()) {
                throw invalid();
            }
            String nama = payload.get("name") instanceof String name && !name.isBlank() ? name.trim() : "Pengguna Google";
            if (nama.length() > 120) nama = nama.substring(0, 120);
            String foto = payload.get("picture") instanceof String picture ? Pengguna.fotoGoogleValid(picture) : null;
            return new GoogleIdentity(subject, Pengguna.normalisasiEmail(email), nama, (String) nonce, foto);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Google belum dapat dihubungi. Coba lagi sebentar.");
        } catch (GeneralSecurityException | IllegalArgumentException exception) {
            throw invalid();
        }
    }

    private ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login Google tidak valid. Silakan coba lagi.");
    }
}
