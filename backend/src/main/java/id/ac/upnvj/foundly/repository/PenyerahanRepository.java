package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.Penyerahan;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PenyerahanRepository extends JpaRepository<Penyerahan, Long> {
    Page<Penyerahan> findByKlaimPengajuId(Long pengajuId, Pageable pageable);
    Page<Penyerahan> findByKlaimPengajuIdOrKlaimLaporanTemuanPelaporId(Long pengajuId, Long penemuId, Pageable pageable);
}
