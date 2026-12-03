package id.ac.upnvj.foundly;

import tools.jackson.databind.*;
import java.net.*;
import java.net.http.*;
import java.time.Duration;

/** Client HTTP nyata dengan cookie jar terpisah untuk setiap aktor. */
class TestSession {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final int port;
    private final HttpClient client = HttpClient.newBuilder()
            .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    private String csrf;
    TestSession(int port) { this.port = port; }

    HttpResponse<String> get(String path) throws Exception { return send("GET", path, null, false); }
    HttpResponse<String> post(String path, Object body) throws Exception { return send("POST", path, body, true); }
    HttpResponse<String> send(String method, String path, Object body, boolean withCsrf) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(30)).header("Content-Type", "application/json");
        if (withCsrf) {
            if (csrf == null) { csrf = json(get("/api/auth/csrf")).get("token").asText(); }
            builder.header("X-CSRF-TOKEN", csrf);
        }
        builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(body)));
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
    static JsonNode json(HttpResponse<String> response) { return JSON.readTree(response.body()); }
}
