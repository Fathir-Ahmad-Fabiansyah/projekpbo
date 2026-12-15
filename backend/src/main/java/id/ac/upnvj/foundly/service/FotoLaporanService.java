package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.LaporanResponse;
import id.ac.upnvj.foundly.exception.LaporanTidakDitemukanException;
import id.ac.upnvj.foundly.model.Laporan;
import id.ac.upnvj.foundly.repository.LaporanRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class FotoLaporanService {
    private final LaporanRepository repository;
    private final AksesAkunService akses;
    private final PengolahFoto pengolah;
    public FotoLaporanService(LaporanRepository repository, AksesAkunService akses, PengolahFoto pengolah) {
        this.repository = repository; this.akses = akses; this.pengolah = pengolah;
    }
    public byte[] baca(Long id) {
        return repository.fotoPublik(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto belum tersedia atau laporan sudah dihapus."));
    }
    @Transactional
    public LaporanResponse ubah(Long id, Long aktorId, MultipartFile file) {
        var aktor = akses.aktif(aktorId);
        Laporan laporan = repository.kunci(id).filter(l -> !l.isDihapus())
                .orElseThrow(() -> new LaporanTidakDitemukanException(id));
        laporan.pastikanPelapor(aktor);
        laporan.ubahFoto(file == null ? null : pengolah.proses(file));
        repository.saveAndFlush(laporan);
        return LaporanResponse.dari(laporan);
    }
}
