package id.ac.upnvj.foundly.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import static org.assertj.core.api.Assertions.*;

class GoogleLoginChallengesTests {
    @Test void nonceTerikatSessionSekaliPakai() {
        var challenges = new GoogleLoginChallenges();
        var session = new MockHttpSession();
        String nonce = challenges.issue(session);
        assertThat(nonce).hasSize(43);
        assertThatThrownBy(() -> challenges.consume(new MockHttpSession(), nonce)).isInstanceOf(ResponseStatusException.class);
        challenges.consume(session, nonce);
        assertThatThrownBy(() -> challenges.consume(session, nonce)).isInstanceOf(ResponseStatusException.class);
    }

    @Test void nonceKedaluwarsaSetelahLimaMenit() {
        var session = new MockHttpSession();
        Instant now = Instant.parse("2026-12-09T00:00:00Z");
        String nonce = new GoogleLoginChallenges(Clock.fixed(now, ZoneOffset.UTC)).issue(session);
        var later = new GoogleLoginChallenges(Clock.fixed(now.plusSeconds(301), ZoneOffset.UTC));
        assertThatThrownBy(() -> later.consume(session, nonce)).isInstanceOf(ResponseStatusException.class);
    }

    @Test void tabDibatasiDanLoginMembersihkanSemuaChallenge() {
        var challenges = new GoogleLoginChallenges();
        var session = new MockHttpSession();
        String first = challenges.issue(session);
        for (int i = 0; i < 5; i++) challenges.issue(session);
        assertThatThrownBy(() -> challenges.consume(session, first)).isInstanceOf(ResponseStatusException.class);
        String last = challenges.issue(session);
        challenges.clear(session);
        assertThatThrownBy(() -> challenges.consume(session, last)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> challenges.consume(null, last)).isInstanceOf(ResponseStatusException.class);
    }
}
