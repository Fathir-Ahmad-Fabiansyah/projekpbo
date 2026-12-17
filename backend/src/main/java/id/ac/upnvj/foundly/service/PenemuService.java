package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.*;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.*;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class PenemuService {
    private static final List<StatusKlaim> BELUM_DIPUTUSKAN = List.of(StatusKlaim.DIAJUKAN, StatusKlaim.DALAM_PEMERIKSAAN);
    private static final List<StatusKlaim> AKTIF = List.of(StatusKlaim.DIAJUKAN, StatusKlaim.DALAM_PEMERIKSAAN, StatusKlaim.DISETUJUI);
    private final LaporanRepository laporanRepository;
    private final KlaimRepository klaimRepository;
    private final AksesAkunService akses;
    private final TanggapanKehilanganRepository tanggapan;

    public PenemuService(LaporanRepository laporanRepository, KlaimRepository klaimRepository, AksesAkunService akses,
                        TanggapanKehilanganRepository tanggapan) {
        this.laporanRepository = laporanRepository;
        this.klaimRepository = klaimRepository;
        this.akses = akses;
        this.tanggapan = tanggapan;
    }

    public LaporanResponse laporan(Long aktorId, Long id) {
        Laporan laporan = cariLaporan(id);
        laporan.pastikanPelapor(akses.aktif(aktorId));
        return LaporanResponse.untukPelapor(laporan);
    }

    public KontakPribadiResponse kontak(Long aktorId, Long id) {
        Laporan laporan = cariLaporan(id);
        laporan.pastikanPelapor(akses.aktif(aktorId));
        return KontakPribadiResponse.dari(laporan.getKontak(), null);
    }

    @Transactional
    public KontakPribadiResponse ubahKontak(Long aktorId, Long id, String whatsapp, String instagram) {
        Laporan laporan = kunci(id);
        laporan.ubahKontak(akses.aktif(aktorId), new KontakPemilik(whatsapp, instagram));
        return KontakPribadiResponse.dari(laporan.getKontak(), null);
    }

    public HalamanResponse<KlaimPenemuResponse> klaim(Long aktorId, Long id, int page, int size) {
        Laporan laporan = cariLaporan(id);
        laporan.pastikanPenemu(akses.aktif(aktorId));
        return HalamanResponse.dari(klaimRepository.findByLaporanTemuanId(id,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"))).map(KlaimPenemuResponse::dari));
    }

    @Transactional
    public KlaimPenemuResponse putuskan(Long aktorId, Long id, KeputusanKlaimRequest request) {
        Pengguna penemu = akses.aktif(aktorId);
        Long laporanId = klaimRepository.cariTemuanId(id)
                .orElseThrow(() -> new DataTidakDitemukanException("Klaim tidak ditemukan"));
        Laporan laporan = kunci(laporanId);
        laporan.pastikanPenemu(penemu);
        Klaim klaim = klaimRepository.findById(id)
                .orElseThrow(() -> new DataTidakDitemukanException("Klaim tidak ditemukan"));
        klaim.putuskanOlehPenemu(penemu, Boolean.TRUE.equals(request.disetujui()), request.alasan());
        if (Boolean.TRUE.equals(request.disetujui())) laporan.tungguPenyerahan();
        klaimRepository.flush();
        return KlaimPenemuResponse.dari(klaim);
    }

    @Transactional
    public void hapus(Long aktorId, Long id) {
        Pengguna pemilik = akses.aktif(aktorId);
        Laporan laporan = kunci(id);
        laporan.pastikanPelapor(pemilik);
        laporan.hapusDariPublik(pemilik);
        if (laporan.getJenis() == JenisLaporan.PENEMUAN) {
            for (Klaim klaim : klaimRepository.findByLaporanTemuanIdAndStatusInOrderByIdAsc(id, BELUM_DIPUTUSKAN)) {
                klaim.tutupKarenaLaporanDihapus(pemilik);
            }
        } else {
            tanggapan.tutupTertunda(id);
        }
    }

    @Transactional
    public LaporanResponse selesaikanKehilangan(Long aktorId, Long id) {
        Pengguna pemilik = akses.aktif(aktorId);
        Laporan laporan = kunci(id);
        laporan.pastikanPelapor(pemilik);
        if (klaimRepository.existsByLaporanKehilanganIdAndStatusIn(id, AKTIF)) {
            throw new KonflikProsesException("Laporan masih terkait klaim aktif, selesaikan atau tarik klaim tersebut dahulu");
        }
        laporan.selesaikanKehilangan();
        tanggapan.tutupTertunda(id);
        return LaporanResponse.untukPelapor(laporan);
    }

    private Laporan cariLaporan(Long id) {
        return laporanRepository.findById(id).filter(laporan -> !laporan.isDihapus())
                .orElseThrow(() -> new LaporanTidakDitemukanException(id));
    }

    private Laporan kunci(Long id) {
        return laporanRepository.kunci(id).filter(laporan -> !laporan.isDihapus())
                .orElseThrow(() -> new LaporanTidakDitemukanException(id));
    }
}
