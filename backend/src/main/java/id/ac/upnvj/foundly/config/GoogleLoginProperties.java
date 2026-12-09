package id.ac.upnvj.foundly.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.google")
public record GoogleLoginProperties(boolean enabled, String clientId) {
    public GoogleLoginProperties {
        clientId = clientId == null ? "" : clientId.trim();
        if (enabled && !clientId.matches("[a-zA-Z0-9_-]+\\.apps\\.googleusercontent\\.com")) {
            throw new IllegalArgumentException("Isi GOOGLE_CLIENT_ID OAuth Web Google sebelum mengaktifkan Google Login.");
        }
    }
}
