package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.Pengguna;
import id.ac.upnvj.foundly.dto.PetugasPenggunaResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PenggunaRepository extends JpaRepository<Pengguna, Long> {
    @Query("""
        select new id.ac.upnvj.foundly.dto.PetugasPenggunaResponse(
            p.id, p.nama, p.email, p.peran, p.createdAt, p.aktif,
            case when p.googleSubject is not null then true else false end)
        from Pengguna p
        where (:kataKunci = '' or locate(lower(:kataKunci), lower(p.nama)) > 0
               or locate(lower(:kataKunci), lower(p.email)) > 0)
          and (:status = 'semua' or (:status = 'aktif' and p.aktif = true)
               or (:status = 'nonaktif' and p.aktif = false))
          and (:google = 'semua' or (:google = 'terhubung' and p.googleSubject is not null)
               or (:google = 'belum' and p.googleSubject is null))
        """)
    Page<PetugasPenggunaResponse> cariUntukPetugas(@Param("kataKunci") String kataKunci,
            @Param("status") String status, @Param("google") String google, Pageable pageable);

    Optional<Pengguna> findByEmail(String email);
    Optional<Pengguna> findByUsername(String username);
    boolean existsByUsername(String username);
    Optional<Pengguna> findByGoogleSubject(String subject);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pengguna p where p.id = :id")
    Optional<Pengguna> kunciById(Long id);
    Optional<Pengguna> findByIdAndAktifTrue(Long id);
    boolean existsByEmail(String email);
}
