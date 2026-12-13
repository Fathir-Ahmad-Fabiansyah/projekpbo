package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface KlaimRepository extends JpaRepository<Klaim, Long> {
    // Scalar query tidak memuat state entity sebelum laporan induk dikunci.
    @Query("select k.laporanTemuan.id from Klaim k where k.id = :id")
    Optional<Long> cariTemuanId(@Param("id") Long id);

    boolean existsByLaporanTemuanIdAndPengajuIdAndStatusIn(Long temuanId, Long pengajuId, List<StatusKlaim> status);
    List<Klaim> findByLaporanTemuanIdAndStatusInOrderByIdAsc(Long temuanId, List<StatusKlaim> status);
    Page<Klaim> findByPengajuId(Long pengajuId, Pageable pageable);
    Page<Klaim> findByLaporanTemuanId(Long temuanId, Pageable pageable);
    boolean existsByLaporanKehilanganIdAndStatusIn(Long kehilanganId, List<StatusKlaim> status);
    Page<Klaim> findByStatus(StatusKlaim status, Pageable pageable);
}
