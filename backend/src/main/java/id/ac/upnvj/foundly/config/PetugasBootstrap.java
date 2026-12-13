package id.ac.upnvj.foundly.config;

import id.ac.upnvj.foundly.model.Pengguna;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Opt-in administrator lokal, bukan endpoint publik dan bukan password bawaan. */
@Component
@Profile("bootstrap-petugas")
public class PetugasBootstrap implements ApplicationRunner {
    private final PenggunaRepository repository;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;
    private final String nama;
    private final String username;

    public PetugasBootstrap(PenggunaRepository repository, PasswordEncoder encoder,
            @Value("${FOUNDLY_BOOTSTRAP_EMAIL:}") String email,
            @Value("${FOUNDLY_BOOTSTRAP_PASSWORD:}") String password,
            @Value("${FOUNDLY_BOOTSTRAP_NAMA:Petugas Foundly}") String nama,
            @Value("${FOUNDLY_BOOTSTRAP_USERNAME:}") String username) {
        this.repository = repository;
        this.encoder = encoder;
        this.username = username.isBlank() ? null : Pengguna.normalisasiUsername(username);
        this.email = email.isBlank() && this.username != null ? this.username + "@admin.foundly.invalid" : email;
        this.password = password;
        this.nama = nama;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email.isBlank() || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || email.length() > 255
                || password.length() < 12 || password.length() > 64 || nama.isBlank() || nama.length() > 120) {
            throw new IllegalArgumentException("Bootstrap membutuhkan email, nama, dan password 12–64 karakter dari environment.");
        }
        if (repository.existsByEmail(Pengguna.normalisasiEmail(email))) {
            throw new IllegalStateException("Email bootstrap sudah terdaftar. Nonaktifkan profile bootstrap-petugas.");
        }
        if (username != null && repository.existsByUsername(username)) {
            throw new IllegalStateException("Username bootstrap sudah terdaftar. Nonaktifkan profile bootstrap-petugas.");
        }
        Pengguna petugas = Pengguna.petugasResmi(nama, email, encoder.encode(password));
        if (username != null) petugas.tetapkanUsernamePetugas(username);
        repository.saveAndFlush(petugas);
    }
}
