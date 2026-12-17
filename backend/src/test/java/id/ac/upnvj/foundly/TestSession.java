package id.ac.upnvj.foundly;

import tools.jackson.databind.*;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.time.Duration;

/** Client HTTP nyata dengan cookie jar terpisah untuk setiap aktor. */
class TestSession {
    static final String MULTIPART = "multipart/form-data; boundary=FoundlyBoundaryUji";
    private static final ObjectMapper JSON = new ObjectMapper();
    private final int port;
    private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
    private final HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).build();
    private String csrf;
    TestSession(int port) { this.port = port; }
    String sessionId() { return cookies.getCookieStore().getCookies().stream()
            .filter(cookie -> cookie.getName().equals("FOUNDLY_SESSION")).findFirst().orElseThrow().getValue(); }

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
        HttpResponse<String> result = client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        if (path.equals("/api/auth/google/login") && result.statusCode() == 200 || path.equals("/api/auth/logout")) csrf = null;
        return result;
    }
    static JsonNode json(HttpResponse<String> response) { return JSON.readTree(response.body()); }
    HttpResponse<byte[]> gambar(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
    }
    HttpResponse<String> multipart(String method, String path, Object laporan, byte[] foto, String mime, boolean withCsrf) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .header("Content-Type", MULTIPART);
        if (withCsrf) {
            if (csrf == null) { csrf = json(get("/api/auth/csrf")).get("token").asText(); }
            builder.header("X-CSRF-TOKEN", csrf);
        }
        return client.send(builder.method(method, multipartBody(laporan, foto, mime)).build(), HttpResponse.BodyHandlers.ofString());
    }
    HttpResponse<String> publikasi(Object laporan) throws Exception {
        return multipart("POST", "/api/laporan", laporan, png(16, 16), "image/png", true);
    }
    HttpResponse<String> klaim(Object klaim) throws Exception {
        return klaim(klaim, png(16, 16), "image/png", true);
    }
    HttpResponse<String> klaim(Object klaim, byte[] foto, String mime, boolean withCsrf) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/klaim"))
                .header("Content-Type", MULTIPART);
        if (withCsrf) {
            if (csrf == null) csrf = json(get("/api/auth/csrf")).get("token").asText();
            builder.header("X-CSRF-TOKEN", csrf);
        }
        return client.send(builder.POST(multipartBody("klaim", JSON.writeValueAsString(klaim), foto, mime)).build(), HttpResponse.BodyHandlers.ofString());
    }
    static byte[] png(int width, int height) throws IOException {
        var bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB), "PNG", bytes);
        return bytes.toByteArray();
    }
    static HttpRequest.BodyPublisher multipartBody(Object laporan, byte[] foto, String mime) throws Exception {
        if (laporan instanceof String deskripsi) return multipartBody("deskripsi", deskripsi, foto, mime);
        return multipartBody("laporan", laporan == null ? null : JSON.writeValueAsString(laporan), foto, mime);
    }
    static HttpRequest.BodyPublisher multipartBody(String namaField, String nilai, byte[] foto, String mime) throws IOException {
        String boundary = "FoundlyBoundaryUji";
        var bytes = new ByteArrayOutputStream();
        if (nilai != null) {
            String contentType = namaField.equals("laporan") || namaField.equals("klaim") ? "Content-Type: application/json\r\n" : "";
            bytes.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + namaField
                    + "\"\r\n" + contentType + "\r\n" + nilai + "\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
        bytes.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"foto\"; filename=\"uji.png\"\r\nContent-Type: " + mime + "\r\n\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        bytes.write(foto);
        bytes.write(("\r\n--" + boundary + "--\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8));
        return HttpRequest.BodyPublishers.ofByteArray(bytes.toByteArray());
    }
}
