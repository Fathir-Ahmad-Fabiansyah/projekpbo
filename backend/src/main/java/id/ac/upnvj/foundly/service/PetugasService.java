package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.LaporanTidakDitemukanException;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.LaporanRepository;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PetugasService {
    private final LaporanRepository laporanRepository;
    private final AksesAkunService akses;
    private final PenggunaRepository penggunaRepository;
    public PetugasService(LaporanRepository laporanRepository, AksesAkunService akses,
                          PenggunaRepository penggunaRepository) {
        this.laporanRepository = laporanRepository;
        this.akses = akses;
        this.penggunaRepository = penggunaRepository;
    }

    public HalamanResponse<PetugasPenggunaResponse> pengguna(Long aktorId, String kataKunci,
                                                            String status, String google, int page, int size) {
        akses.petugas(aktorId);
        return HalamanResponse.dari(penggunaRepository.cariUntukPetugas(kataKunci.trim(), status, google,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"))));
    }

    public HalamanResponse<PetugasLaporanResponse> daftar(Long aktorId, StatusLaporan status, int page, int size) {
        akses.petugas(aktorId);
        Pageable halaman = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));
        Page<Laporan> hasil = status == null
                ? laporanRepository.findByJenis(JenisLaporan.PENEMUAN, halaman)
                : laporanRepository.findByJenisAndStatus(JenisLaporan.PENEMUAN, status, halaman);
        return HalamanResponse.dari(hasil.map(PetugasLaporanResponse::dari));
    }

    public PetugasLaporanResponse detail(Long aktorId, Long laporanId) {
        akses.petugas(aktorId);
        return PetugasLaporanResponse.dari(laporanRepository.findById(laporanId)
                .orElseThrow(() -> new LaporanTidakDitemukanException(laporanId)));
    }

    @Transactional
    public PetugasLaporanResponse terima(Long aktorId, Long laporanId, TerimaPenitipanRequest request) {
        Pengguna petugas = akses.petugas(aktorId);
        Laporan laporan = laporanRepository.kunci(laporanId)
                .orElseThrow(() -> new LaporanTidakDitemukanException(laporanId));
        laporan.terimaPenitipan(petugas, request.lokasiPenitipan());
        return PetugasLaporanResponse.dari(laporan);
    }
}
