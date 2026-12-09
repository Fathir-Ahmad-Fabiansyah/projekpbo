package id.ac.upnvj.foundly.security;

import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.Serializable;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;

/** Nonce sekali pakai, lima menit, terikat cookie sesi. Maks. lima tab login. */
@Component
public class GoogleLoginChallenges {
    private static final String KEY = GoogleLoginChallenges.class.getName();
    private final SecureRandom random = new SecureRandom();
    private final Clock clock;

    public GoogleLoginChallenges() { this(Clock.systemUTC()); }
    GoogleLoginChallenges(Clock clock) { this.clock = clock; }

    public String issue(HttpSession session) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String nonce = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Store store = store(session);
        synchronized (store) {
            store.values.entrySet().removeIf(entry -> !entry.getValue().isAfter(clock.instant()));
            while (store.values.size() >= 5) store.values.remove(store.values.keySet().iterator().next());
            store.values.put(nonce, clock.instant().plusSeconds(300));
        }
        return nonce;
    }

    public void consume(HttpSession session, String nonce) {
        if (session == null || !(session.getAttribute(KEY) instanceof Store store)) throw invalid();
        synchronized (store) {
            Instant expiry = store.values.remove(nonce);
            if (expiry == null || !expiry.isAfter(clock.instant())) throw invalid();
        }
    }

    public void clear(HttpSession session) { if (session != null) session.removeAttribute(KEY); }

    private Store store(HttpSession session) {
        synchronized (session) {
            if (!(session.getAttribute(KEY) instanceof Store)) session.setAttribute(KEY, new Store());
            return (Store) session.getAttribute(KEY);
        }
    }

    private ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Permintaan login Google kedaluwarsa atau sudah digunakan. Silakan coba lagi.");
    }

    private static class Store implements Serializable {
        private final LinkedHashMap<String, Instant> values = new LinkedHashMap<>();
    }
}
