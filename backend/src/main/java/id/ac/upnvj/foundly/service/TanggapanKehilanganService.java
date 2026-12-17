package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.*;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.*;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class TanggapanKehilanganService {
    private final LaporanRepository laporan;
    private final TanggapanKehilanganRepository tanggapan;
    private final AksesAkunService akses;
    private final PengolahFoto pengolah;

    public TanggapanKehilanganService(LaporanRepository laporan, TanggapanKehilanganRepository tanggapan,
                                     AksesAkunService akses, PengolahFoto pengolah) {
        this.laporan = laporan;
        this.tanggapan = tanggapan;
        this.akses = akses;
        this.pengolah = pengolah;
    }

    @Transactional
    public TanggapanKehilanganResponse kirim(Long id, Long aktorId, MultipartFile foto, String deskripsi) {
        Pengguna aktor = akses.aktif(aktorId);
        Laporan target = kunci(id);
        target.pastikanMenerimaTanggapan();
        if (tanggapan.existsByLaporanIdAndStatus(id, StatusTanggapan.DISETUJUI)) {
            throw new KonflikProsesException("Pelapor sudah menerima satu tanggapan");
        }
        if (tanggapan.existsByLaporanIdAndPengirimIdAndStatus(id, aktorId, StatusTanggapan.DIAJUKAN)) {
            throw new KonflikProsesException("Tanggapan Anda masih menunggu keputusan");
        }
        TanggapanKehilangan baru = new TanggapanKehilangan(target, aktor, pengolah.proses(foto), deskripsi);
        return TanggapanKehilanganResponse.dari(tanggapan.saveAndFlush(baru), aktor);
    }

    public HalamanResponse<TanggapanKehilanganResponse> masuk(Long id, Long aktorId, int page, int size) {
        Pengguna aktor = akses.aktif(aktorId);
        laporan.findById(id).filter(l -> !l.isDihapus())
                .orElseThrow(() -> new LaporanTidakDitemukanException(id)).pastikanPelapor(aktor);
        return HalamanResponse.dari(tanggapan.findByLaporanIdAndStatusIn(id,
                List.of(StatusTanggapan.DIAJUKAN, StatusTanggapan.DISETUJUI), halaman(page, size))
                .map(t -> TanggapanKehilanganResponse.dari(t, aktor)));
    }

    public HalamanResponse<TanggapanKehilanganResponse> keluar(Long aktorId, boolean riwayat, int page, int size) {
        Pengguna aktor = akses.aktif(aktorId);
        return HalamanResponse.dari(tanggapan.cariKiriman(aktorId, riwayat, halaman(page, size))
                .map(t -> TanggapanKehilanganResponse.dari(t, aktor)));
    }

    public NotifikasiTanggapanResponse notifikasi(Long aktorId) {
        akses.aktif(aktorId);
        long diterima = tanggapan.countByPengirimIdAndStatusAndLaporanDitutupAtIsNull(aktorId, StatusTanggapan.DISETUJUI);
        var baru = tanggapan.findTop10ByPengirimIdAndStatusAndNotifikasiDibacaFalseOrderByDiputuskanAtAscIdAsc(
                aktorId, StatusTanggapan.DISETUJUI)
                .stream().map(NotifikasiTanggapanResponse.Penerimaan::dari).toList();
        return new NotifikasiTanggapanResponse(diterima, baru);
    }

    @Transactional
    public void tandaiDibaca(Long aktorId, List<Long> ids) {
        akses.aktif(aktorId);
        tanggapan.tandaiNotifikasiDibaca(aktorId, ids);
    }

    @Transactional
    public TanggapanKehilanganResponse putuskan(Long id, Long aktorId, boolean terima) {
        Pengguna aktor = akses.aktif(aktorId);
        Long laporanId = tanggapan.cariLaporanId(id).orElseThrow(this::tidakAda);
        kunci(laporanId).pastikanPelapor(aktor);
        TanggapanKehilangan data = cari(id);
        if (terima && tanggapan.existsByLaporanIdAndStatus(laporanId, StatusTanggapan.DISETUJUI)) {
            throw new KonflikProsesException("Pelapor sudah menerima satu tanggapan");
        }
        data.putuskan(aktor, terima);
        if (terima) {
            tanggapan.flush();
            tanggapan.tutupTertunda(laporanId);
        }
        return TanggapanKehilanganResponse.dari(data, aktor);
    }

    public byte[] foto(Long id, Long aktorId) {
        TanggapanKehilangan data = cari(id);
        data.getLaporan().pastikanPelapor(akses.aktif(aktorId));
        return data.getFoto().getData();
    }

    private TanggapanKehilangan cari(Long id) {
        return tanggapan.findById(id).filter(data -> !data.getLaporan().isDihapus())
                .orElseThrow(this::tidakAda);
    }

    private DataTidakDitemukanException tidakAda() {
        return new DataTidakDitemukanException("Tanggapan tidak ditemukan");
    }

    private Laporan kunci(Long id) {
        return laporan.kunci(id).filter(l -> !l.isDihapus()).orElseThrow(() -> new LaporanTidakDitemukanException(id));
    }

    private Pageable halaman(int page, int size) {
        return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));
    }
}
