package id.ac.upnvj.foundly;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;
import java.sql.*;
import java.time.Duration;
import java.util.UUID;

/** Default Testcontainers PostgreSQL; opt-in portabel menjalankan skenario yang sama. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "logging.level.root=WARN", "logging.level.org.springframework=WARN", "logging.level.org.hibernate=WARN",
        "foundly.riwayat.jeda-awal=PT24H"
})
abstract class DatabaseIntegrationTest {
    private static final Database DATABASE = mulaiDatabase();
    record Database(String url, String username, String password, String adminUrl, String adminPassword) { }

    @DynamicPropertySource
    static void databasePengujian(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", DATABASE::url);
        registry.add("spring.datasource.username", DATABASE::username);
        registry.add("spring.datasource.password", DATABASE::password);
        registry.add("FOUNDLY_CIRI_KEY", () -> java.util.Base64.getEncoder().encodeToString(new byte[32]));
    }

    private static Database mulaiDatabase() {
        String external = System.getenv("FOUNDLY_TEST_DB_URL");
        if (external != null && !external.isBlank()) {
            if (!external.matches("jdbc:postgresql://127\\.0\\.0\\.1:[0-9]+/foundly_uas_test_[a-z0-9_]+")
                    || external.substring(external.lastIndexOf('/') + 1).length() > 63) {
                throw new IllegalArgumentException("Database eksternal harus PostgreSQL loopback, nama foundly_uas_test_<unik> maksimal 63 karakter, tanpa query URL.");
            }
            String username = System.getenv().getOrDefault("FOUNDLY_TEST_DB_USERNAME", "postgres");
            String password = System.getenv().getOrDefault("FOUNDLY_TEST_DB_PASSWORD", "");
            String adminUrl = external.substring(0, external.lastIndexOf('/') + 1) + "postgres";
            String nama = external.substring(external.lastIndexOf('/') + 1);
            try (Connection connection = DriverManager.getConnection(adminUrl, username, password);
                 Statement statement = connection.createStatement()) {
                if (!connection.getMetaData().getDatabaseProductName().equals("PostgreSQL")) {
                    throw new IllegalStateException("Tes ini memerlukan PostgreSQL.");
                }
                // Tidak menimpa database yang ada: nama baru harus dipilih setiap run.
                statement.execute("CREATE DATABASE \"" + nama + "\"");
            } catch (SQLException exception) { throw new IllegalStateException("Gagal menyiapkan database uji baru.", exception); }
            return new Database(external, username, password, adminUrl, password);
        }
        PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:18.7")
                .withDatabaseName("foundly_uas_test")
                .withStartupTimeout(Duration.ofMinutes(5));
        postgres.start();
        Runtime.getRuntime().addShutdownHook(new Thread(postgres::stop));
        String adminUrl = "jdbc:postgresql://" + postgres.getHost() + ":" + postgres.getMappedPort(5432) + "/postgres";
        return new Database(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword(), adminUrl, postgres.getPassword());
    }

    static Database databaseUpgradeBaru() throws SQLException {
        String nama = "foundly_uas_test_upgrade_" + UUID.randomUUID().toString().replace("-", "");
        String username = DATABASE.username();
        try (Connection connection = DriverManager.getConnection(DATABASE.adminUrl(), username, DATABASE.adminPassword());
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE DATABASE \"" + nama + "\"");
        }
        String url = DATABASE.adminUrl().substring(0, DATABASE.adminUrl().lastIndexOf('/') + 1) + nama;
        return new Database(url, username, DATABASE.adminPassword(), DATABASE.adminUrl(), DATABASE.adminPassword());
    }
}
