package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TanggapanKehilanganRepository extends JpaRepository<TanggapanKehilangan, Long> {
    Page<TanggapanKehilangan> findByLaporanIdAndStatusIn(Long laporanId, Collection<StatusTanggapan> status, Pageable pageable);
    @Query("""
        select t from TanggapanKehilangan t join t.laporan l where t.pengirim.id = :pengirimId
         and (:riwayat = true and (t.status in (id.ac.upnvj.foundly.model.StatusTanggapan.DITOLAK, id.ac.upnvj.foundly.model.StatusTanggapan.DIBATALKAN) or l.ditutupAt is not null)
              or :riwayat = false and t.status in (id.ac.upnvj.foundly.model.StatusTanggapan.DIAJUKAN, id.ac.upnvj.foundly.model.StatusTanggapan.DISETUJUI) and l.ditutupAt is null)
        """)
    Page<TanggapanKehilangan> cariKiriman(Long pengirimId, boolean riwayat, Pageable pageable);

    long countByPengirimIdAndStatusAndLaporanDitutupAtIsNull(Long pengirimId, StatusTanggapan status);
    @EntityGraph(attributePaths = {"laporan", "laporan.barang"})
    List<TanggapanKehilangan> findTop10ByPengirimIdAndStatusAndNotifikasiDibacaFalseOrderByDiputuskanAtAscIdAsc(
            Long pengirimId, StatusTanggapan status);

    @Modifying
    @Query("""
        update TanggapanKehilangan t set t.notifikasiDibaca = true
        where t.pengirim.id = :pengirimId and t.id in :id
          and t.status = id.ac.upnvj.foundly.model.StatusTanggapan.DISETUJUI
          and t.notifikasiDibaca = false
        """)
    void tandaiNotifikasiDibaca(Long pengirimId, Collection<Long> id);

    boolean existsByLaporanIdAndStatus(Long laporanId, StatusTanggapan status);
    boolean existsByLaporanIdAndPengirimIdAndStatus(Long laporanId, Long pengirimId, StatusTanggapan status);

    @Query("select t.laporan.id from TanggapanKehilangan t where t.id = :id")
    Optional<Long> cariLaporanId(Long id);

    @Modifying
    @Query("""
        update TanggapanKehilangan t set t.status = id.ac.upnvj.foundly.model.StatusTanggapan.DIBATALKAN,
                t.diputuskanAt = :waktu
        where t.laporan.id = :laporanId and t.status = id.ac.upnvj.foundly.model.StatusTanggapan.DIAJUKAN
        """)
    void tutupTertunda(Long laporanId, LocalDateTime waktu);

    default void tutupTertunda(Long laporanId) {
        tutupTertunda(laporanId, LocalDateTime.now(ZoneId.of("Asia/Jakarta")));
    }
}
