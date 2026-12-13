package id.ac.upnvj.foundly.model;

import id.ac.upnvj.foundly.exception.AkunTidakAktifException;
import org.springframework.security.access.AccessDeniedException;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Locale;
import java.net.URI;

@Entity
@Table(name = "pengguna")
public class Pengguna {
    private static final ZoneId ZONA_JAKARTA = ZoneId.of("Asia/Jakarta");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nama;

    @Column(nullable = false, length = 255, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "google_subject", length = 255, unique = true)
    private String googleSubject;

    @Column(name = "foto_profil", length = 2048)
    private String fotoProfil;

    @Column(length = 40, unique = true)
    private String username;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PeranPengguna peran;

    @Column(nullable = false)
    private boolean aktif;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Pengguna() { }

    public Pengguna(String nama, String email, String passwordHash) {
        if (nama == null || nama.isBlank() || email == null || email.isBlank()
                || passwordHash == null || passwordHash.isBlank()) {
            throw new IllegalArgumentException("Nama, email, dan password hash wajib diisi.");
        }
        if (nama.trim().length() > 120 || passwordHash.length() > 255) {
            throw new IllegalArgumentException("Nama maksimal 120 karakter dan password hash maksimal 255 karakter.");
        }
        this.nama = nama.trim();
        this.email = normalisasiEmail(email);
        this.passwordHash = passwordHash;
        this.peran = PeranPengguna.PENGGUNA;
        this.aktif = true;
    }

    public static String normalisasiEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email wajib diisi.");
        }
        String hasil = email.trim().toLowerCase(Locale.ROOT);
        if (hasil.length() > 255) {
            throw new IllegalArgumentException("Email maksimal 255 karakter.");
        }
        return hasil;
    }

    /** Dipakai bootstrap lokal resmi, tidak dipanggil oleh registrasi publik. */
    public static Pengguna petugasResmi(String nama, String email, String passwordHash) {
        Pengguna petugas = new Pengguna(nama, email, passwordHash);
        petugas.peran = PeranPengguna.PETUGAS;
        return petugas;
    }

    public void pastikanAktif() {
        if (!aktif) { throw new AkunTidakAktifException(); }
    }

    public void pastikanPetugas() {
        pastikanAktif();
        if (peran != PeranPengguna.PETUGAS) {
            throw new AccessDeniedException("Tindakan ini hanya untuk petugas.");
        }
    }

    public boolean samaDengan(Pengguna pengguna) {
        // Getter juga bekerja ketika salah satu akun adalah lazy proxy dari JPA.
        return pengguna != null && (this == pengguna || getId() != null && getId().equals(pengguna.getId()));
    }

    public void hubungkanGoogle(String subject) {
        pastikanAktif();
        if (subject == null || subject.isBlank() || subject.length() > 255) {
            throw new IllegalArgumentException("Identitas Google tidak valid.");
        }
        if (googleSubject != null && !googleSubject.equals(subject)) {
            throw new IllegalArgumentException("Akun sudah terhubung ke identitas Google lain.");
        }
        googleSubject = subject;
    }

    public void tetapkanUsernamePetugas(String username) {
        pastikanPetugas();
        this.username = normalisasiUsername(username);
    }

    public static String normalisasiUsername(String username) {
        String hasil = username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
        if (!hasil.matches("[a-z][a-z0-9_]{2,39}")) {
            throw new IllegalArgumentException("Username harus 3–40 karakter berupa huruf, angka atau garis bawah.");
        }
        return hasil;
    }

    /** Sumber foto hanya claim token Google yang sudah diverifikasi oleh backend. */
    public void perbaruiFotoGoogle(String foto) {
        pastikanAktif();
        if (googleSubject == null) {
            throw new IllegalStateException("Foto Google memerlukan akun Google yang terhubung.");
        }
        fotoProfil = fotoGoogleValid(foto);
    }

    public static String fotoGoogleValid(String foto) {
        if (foto == null || foto.isBlank() || foto.length() > 2048) return null;
        try {
            URI uri = URI.create(foto);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getHost().matches("lh[0-9]+\\.googleusercontent\\.com")
                    && uri.getUserInfo() == null && uri.getPort() == -1 && uri.getFragment() == null
                    ? foto : null;
        } catch (IllegalArgumentException exception) { return null; }
    }

    @PrePersist
    void sebelumSimpan() {
        LocalDateTime sekarang = LocalDateTime.now(ZONA_JAKARTA);
        createdAt = sekarang;
        updatedAt = sekarang;
    }

    @PreUpdate
    void sebelumPerbarui() {
        updatedAt = LocalDateTime.now(ZONA_JAKARTA);
    }

    public Long getId() { return id; }
    public String getNama() { return nama; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public String getGoogleSubject() { return googleSubject; }
    public String getFotoProfil() { return fotoProfil; }
    public String getUsername() { return username; }
    public PeranPengguna getPeran() { return peran; }
    public boolean isAktif() { return aktif; }
}
