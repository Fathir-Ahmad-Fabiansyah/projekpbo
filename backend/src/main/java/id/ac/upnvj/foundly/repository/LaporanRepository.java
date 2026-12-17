package id.ac.upnvj.foundly.repository;

import id.ac.upnvj.foundly.model.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface LaporanRepository extends JpaRepository<Laporan, Long> {
    String TAMPIL_PUBLIK = """
        l.dihapusAt is null
        and not (l.jenis = id.ac.upnvj.foundly.model.JenisLaporan.PENEMUAN
                 and l.status = id.ac.upnvj.foundly.model.StatusLaporan.SELESAI)
        """;

    @Query("select l from Laporan l where l.id = :id and " + TAMPIL_PUBLIK)
    Optional<Laporan> laporanPublik(@Param("id") Long id);

    // Status publik dan gambar dibaca dalam satu SELECT.
    @Query("select f.data from Laporan l join l.foto f where l.id = :id and " + TAMPIL_PUBLIK)
    Optional<byte[]> fotoPublik(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Laporan l where l.id = :id")
    Optional<Laporan> kunci(@Param("id") Long id);

    Page<Laporan> findByPelaporId(Long pelaporId, Pageable pageable);
    Page<Laporan> findByPelaporIdAndDihapusAtIsNull(Long pelaporId, Pageable pageable);
    Page<Laporan> findByPelaporIdAndDitutupAtIsNotNull(Long pelaporId, Pageable pageable);
    Page<Laporan> findByJenisAndStatus(JenisLaporan jenis, StatusLaporan status, Pageable pageable);
    Page<Laporan> findByJenis(JenisLaporan jenis, Pageable pageable);

    @Query("""
        select l from Laporan l join l.barang b
        where
        """ + TAMPIL_PUBLIK + """
          and l.jenis = coalesce(:jenis, l.jenis)
          and (:terbuka = false or l.status not in (id.ac.upnvj.foundly.model.StatusLaporan.SELESAI,
                                                   id.ac.upnvj.foundly.model.StatusLaporan.DIBATALKAN))
          and (b.kategoriRinci = :kategoriRinci
               or (:kategoriRinci is null and type(b) = coalesce(:tipeBarang, type(b))
                   and (:semuaKategori = true or b.kategoriRinci is null)))
          and (:kataKunci = '' or locate(lower(:kataKunci), lower(b.nama)) > 0
               or locate(lower(:kataKunci), lower(b.deskripsiPublik)) > 0)
          and (:kampus = '' or locate(lower(:kampus), lower(l.kampus)) > 0)
          and (:area = '' or locate(lower(:area), lower(l.area)) > 0)
        """)
    Page<Laporan> cari(@Param("jenis") JenisLaporan jenis,
                       @Param("tipeBarang") Class<? extends Barang> tipeBarang,
                       @Param("kategoriRinci") KategoriBarang kategoriRinci,
                       @Param("semuaKategori") boolean semuaKategori,
                       @Param("kataKunci") String kataKunci, @Param("kampus") String kampus,
                       @Param("area") String area, @Param("terbuka") boolean terbuka, Pageable pageable);
}
