package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.Pengguna;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PenggunaRepository extends JpaRepository<Pengguna, Long> {
    Optional<Pengguna> findByEmail(String email);
    Optional<Pengguna> findByGoogleSubject(String subject);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pengguna p where p.id = :id")
    Optional<Pengguna> kunciById(Long id);
    Optional<Pengguna> findByIdAndAktifTrue(Long id);
    boolean existsByEmail(String email);
}
