package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.config.GoogleLoginProperties;
import id.ac.upnvj.foundly.dto.PenggunaResponse;
import id.ac.upnvj.foundly.security.*;
import id.ac.upnvj.foundly.service.GoogleAccountService;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth/google")
public class GoogleAuthController {
    private final GoogleLoginProperties properties;
    private final GoogleLoginChallenges challenges;
    private final GoogleIdentityVerifier verifier;
    private final GoogleAccountService accounts;
    private final SecurityContextRepository contexts;
    private final SessionAuthenticationStrategy sessions;
    private final CsrfAuthenticationStrategy csrfRotation;

    public GoogleAuthController(GoogleLoginProperties properties, GoogleLoginChallenges challenges,
                                GoogleIdentityVerifier verifier, GoogleAccountService accounts,
                                SecurityContextRepository contexts, SessionAuthenticationStrategy sessions,
                                CsrfTokenRepository csrfTokens) {
        this.properties = properties;
        this.challenges = challenges;
        this.verifier = verifier;
        this.accounts = accounts;
        this.contexts = contexts;
        this.sessions = sessions;
        this.csrfRotation = new CsrfAuthenticationStrategy(csrfTokens);
    }

    public record Config(boolean enabled, String clientId, String nonce, boolean linked) { }
    public record Credential(@NotBlank @Size(max = 12000) String credential) { }

    @GetMapping("/config")
    public ResponseEntity<Config> config(HttpServletRequest request, @AuthenticationPrincipal FoundlyUserPrincipal current) {
        boolean linked = current != null && accounts.linked(current.id());
        Config config = properties.enabled()
                ? new Config(true, properties.clientId(), challenges.issue(request.getSession()), linked)
                : new Config(false, null, null, linked);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(config);
    }

    @PostMapping("/login")
    public PenggunaResponse login(@Valid @RequestBody Credential credential,
                                  @AuthenticationPrincipal FoundlyUserPrincipal current,
                                  HttpServletRequest request, HttpServletResponse response) {
        if (current != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Anda sudah masuk. Gunakan Hubungkan Google untuk menautkan akun.");
        }
        GoogleIdentity identity = verifier.verify(credential.credential());
        challenges.consume(request.getSession(false), identity.nonce());
        FoundlyUserPrincipal principal = accounts.login(identity);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
        sessions.onAuthentication(authentication, request, response);
        csrfRotation.onAuthentication(authentication, request, response);
        challenges.clear(request.getSession(false));
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        return new PenggunaResponse(principal.id(), principal.nama(), principal.email(), principal.peran(), principal.fotoProfil());
    }

    @PostMapping("/link")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void link(@Valid @RequestBody Credential credential,
                     @AuthenticationPrincipal FoundlyUserPrincipal current, HttpServletRequest request) {
        GoogleIdentity identity = verifier.verify(credential.credential());
        challenges.consume(request.getSession(false), identity.nonce());
        accounts.link(current.id(), identity);
    }
}
