package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.exception.AkunTidakAktifException;
import id.ac.upnvj.foundly.model.Pengguna;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.security.GoogleIdentity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class GoogleAccountService {
    private final PenggunaRepository repository;
    private final PasswordEncoder passwords;
    private final SecureRandom random = new SecureRandom();

    public GoogleAccountService(PenggunaRepository repository, PasswordEncoder passwords) {
        this.repository = repository;
        this.passwords = passwords;
    }

    @Transactional(readOnly = true)
    public boolean linked(Long userId) {
        return repository.findByIdAndAktifTrue(userId).orElseThrow(AkunTidakAktifException::new).getGoogleSubject() != null;
    }

    @Transactional
    public FoundlyUserPrincipal login(GoogleIdentity identity) {
        Pengguna pengguna = repository.findByGoogleSubject(identity.subject()).orElse(null);
        if (pengguna == null) {
            if (repository.existsByEmail(identity.email())) {
                throw conflict("Email sudah punya akun Foundly. Masuk dengan password, lalu pilih Hubungkan Google di halaman Masuk.");
            }
            // Akun Google tidak menyimpan password Google. Hash acak tidak pernah diberikan kepada siapa pun.
            byte[] secret = new byte[32];
            random.nextBytes(secret);
            pengguna = new Pengguna(identity.nama(), identity.email(),
                    passwords.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(secret)));
            pengguna.hubungkanGoogle(identity.subject());
            pengguna = repository.saveAndFlush(pengguna);
        }
        pengguna.pastikanAktif();
        pengguna.perbaruiFotoGoogle(identity.fotoProfil());
        // Nama/email/peran akun lama tidak diubah oleh klaim profil Google.
        return FoundlyUserPrincipal.dari(pengguna);
    }

    @Transactional
    public void link(Long userId, GoogleIdentity identity) {
        Pengguna pengguna = repository.kunciById(userId).orElseThrow(AkunTidakAktifException::new);
        pengguna.pastikanAktif();
        if (!pengguna.getEmail().equals(identity.email())) {
            throw conflict("Pilih akun Google dengan email yang sama seperti akun Foundly Anda.");
        }
        if (pengguna.getGoogleSubject() != null && !pengguna.getGoogleSubject().equals(identity.subject())) {
            throw conflict("Akun Foundly ini sudah terhubung ke akun Google lain.");
        }
        Pengguna existing = repository.findByGoogleSubject(identity.subject()).orElse(null);
        if (existing != null && !existing.samaDengan(pengguna)) {
            throw conflict("Akun Google sudah terhubung ke akun Foundly lain.");
        }
        pengguna.hubungkanGoogle(identity.subject());
        pengguna.perbaruiFotoGoogle(identity.fotoProfil());
        repository.flush();
    }

    private ResponseStatusException conflict(String detail) {
        return new ResponseStatusException(HttpStatus.CONFLICT, detail);
    }
}
