package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.Optional;

public interface TanggapanKehilanganRepository extends JpaRepository<TanggapanKehilangan, Long> {
    Page<TanggapanKehilangan> findByLaporanId(Long laporanId, Pageable pageable);
    Page<TanggapanKehilangan> findByPengirimIdAndLaporanDihapusAtIsNull(Long pengirimId, Pageable pageable);
    boolean existsByLaporanIdAndStatus(Long laporanId, StatusTanggapan status);
    boolean existsByLaporanIdAndPengirimIdAndStatus(Long laporanId, Long pengirimId, StatusTanggapan status);

    @Query("select t.laporan.id from TanggapanKehilangan t where t.id = :id")
    Optional<Long> cariLaporanId(Long id);

    @Modifying
    @Query("""
        update TanggapanKehilangan t set t.status = id.ac.upnvj.foundly.model.StatusTanggapan.DIBATALKAN
        where t.laporan.id = :laporanId and t.status = id.ac.upnvj.foundly.model.StatusTanggapan.DIAJUKAN
        """)
    void tutupTertunda(Long laporanId);
}
