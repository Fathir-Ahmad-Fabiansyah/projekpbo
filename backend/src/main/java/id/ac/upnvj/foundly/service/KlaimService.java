package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.*;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.*;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

/** Mengatur otorisasi, urutan lock, dan transaksi lintas object domain. */
@Service
@Transactional(readOnly = true)
public class KlaimService {
    private static final List<StatusKlaim> STATUS_AKTIF = List.of(
            StatusKlaim.DIAJUKAN, StatusKlaim.DALAM_PEMERIKSAAN, StatusKlaim.DISETUJUI);
    private static final List<StatusKlaim> BELUM_DIPUTUSKAN = List.of(
            StatusKlaim.DIAJUKAN, StatusKlaim.DALAM_PEMERIKSAAN);
    private final KlaimRepository klaimRepository;
    private final LaporanRepository laporanRepository;
    private final PenyerahanRepository penyerahanRepository;
    private final AksesAkunService akses;
    private final TanggapanKehilanganRepository tanggapan;
    private final PengolahFoto pengolahFoto;

    public KlaimService(KlaimRepository klaimRepository, LaporanRepository laporanRepository,
                         PenyerahanRepository penyerahanRepository, AksesAkunService akses,
                         TanggapanKehilanganRepository tanggapan, PengolahFoto pengolahFoto) {
        this.klaimRepository = klaimRepository;
        this.laporanRepository = laporanRepository;
        this.penyerahanRepository = penyerahanRepository;
        this.akses = akses;
        this.tanggapan = tanggapan;
        this.pengolahFoto = pengolahFoto;
    }

    @Transactional
    public KlaimResponse ajukan(Long aktorId, AjukanKlaimRequest request) {
        throw new IllegalArgumentException("Foto bukti barang wajib diisi. Kirim deskripsi dan foto bersama formulir klaim.");
    }

    @Transactional
    public KlaimResponse ajukan(Long aktorId, AjukanKlaimRequest request, MultipartFile foto) {
        Pengguna pengaju = akses.aktif(aktorId);
        Laporan temuan = kunciLaporan(request.laporanTemuanId());
        temuan.pastikanDapatDiklaim(pengaju);
        if (klaimRepository.existsByLaporanTemuanIdAndPengajuIdAndStatusIn(temuan.getId(), aktorId, STATUS_AKTIF)) {
            throw new KonflikProsesException("Anda sudah memiliki klaim aktif untuk temuan ini.");
        }
        Laporan kehilangan = request.laporanKehilanganId() == null ? null : kunciLaporan(request.laporanKehilanganId());
        if (request.bukti().stream().anyMatch(teks -> teks.trim().length() < 10)) {
            throw new IllegalArgumentException("Jelaskan setiap ciri spesifik minimal 10 karakter, tanpa menghitung spasi di awal dan akhir");
        }
        Klaim klaim = new Klaim(temuan, kehilangan, pengaju, request.bukti(),
                new KontakPemilik(request.nomorWhatsapp(), request.instagram()));
        klaim.lampirkanFoto(pengolahFoto.proses(foto));
        return KlaimResponse.dari(klaimRepository.saveAndFlush(klaim));
    }

    public byte[] fotoBukti(Long aktorId, Long id) {
        Klaim klaim = cariKlaim(id);
        klaim.pastikanDapatMelihatBukti(akses.aktif(aktorId));
        if (klaim.getFoto() == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto bukti tidak tersedia");
        return klaim.getFoto().getData();
    }

    public KontakPribadiResponse kontakPenemu(Long aktorId, Long id) {
        Klaim klaim = cariKlaim(id);
        klaim.pastikanAksesPenemu(akses.aktif(aktorId));
        return KontakPribadiResponse.dari(klaim.getLaporanTemuan().getKontak(),
                klaim.getLaporanTemuan().getFoto() == null ? null : "/api/klaim/" + id + "/foto-temuan");
    }

    public byte[] fotoTemuan(Long aktorId, Long id) {
        Klaim klaim = cariKlaim(id);
        klaim.pastikanAksesPenemu(akses.aktif(aktorId));
        var foto = klaim.getLaporanTemuan().getFoto();
        if (foto == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto temuan tidak tersedia");
        return foto.getData();
    }

    public NotifikasiKlaimResponse notifikasi(Long aktorId) {
        akses.aktif(aktorId);
        return new NotifikasiKlaimResponse(klaimRepository
                .findTop10ByPengajuIdAndStatusInAndNotifikasiDibacaFalseOrderByDiperiksaAtAscIdAsc(aktorId, List.of(StatusKlaim.DISETUJUI, StatusKlaim.SELESAI))
                .stream().map(NotifikasiKlaimResponse.Penerimaan::dari).toList());
    }

    @Transactional
    public void tandaiDibaca(Long aktorId, List<Long> ids) {
        akses.aktif(aktorId);
        klaimRepository.tandaiNotifikasiDibaca(aktorId, ids);
    }

    public KlaimResponse detail(Long aktorId, Long klaimId) {
        Pengguna pembaca = akses.aktif(aktorId);
        Klaim klaim = cariKlaim(klaimId);
        klaim.pastikanDapatDibaca(pembaca);
        return KlaimResponse.dari(klaim);
    }

    public HalamanResponse<KlaimResponse> milikSaya(Long aktorId, int page, int size) {
        akses.aktif(aktorId);
        return HalamanResponse.dari(klaimRepository.findByPengajuId(aktorId, halaman(page, size)).map(KlaimResponse::dari));
    }

    public HalamanResponse<KlaimResponse> antrean(Long aktorId, StatusKlaim status, int page, int size) {
        akses.petugas(aktorId);
        Page<Klaim> hasil = status == null ? klaimRepository.findAll(halaman(page, size))
                : klaimRepository.findByStatus(status, halaman(page, size));
        return HalamanResponse.dari(hasil.map(KlaimResponse::dari));
    }

    @Transactional
    public KlaimResponse periksa(Long aktorId, Long klaimId) {
        Pengguna petugas = akses.petugas(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        klaim.mulaiPemeriksaan(petugas);
        return KlaimResponse.dari(klaim);
    }

    @Transactional
    public KlaimResponse putuskan(Long aktorId, Long klaimId, KeputusanKlaimRequest request) {
        Pengguna petugas = akses.petugas(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        if (Boolean.TRUE.equals(request.disetujui())) {
            klaim.setujui(petugas, request.alasan());
            klaim.getLaporanTemuan().tungguPenyerahan();
        } else {
            klaim.tolak(petugas, request.alasan());
        }
        klaimRepository.flush(); // Konflik constraint dilaporkan sebelum response berhasil.
        return KlaimResponse.dari(klaim);
    }

    @Transactional
    public KlaimResponse batalkan(Long aktorId, Long klaimId, String alasan) {
        Pengguna aktor = akses.aktif(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        boolean sudahDisetujui = klaim.getStatus() == StatusKlaim.DISETUJUI;
        klaim.batalkan(aktor, alasan);
        if (sudahDisetujui) { klaim.getLaporanTemuan().bukaKembaliSetelahPembatalan(); }
        return KlaimResponse.dari(klaim);
    }

    @Transactional
    public KlaimResponse akhiri(Long aktorId, Long klaimId) {
        Pengguna pengaju = akses.aktif(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        klaim.akhiriOlehPengaju(pengaju);
        return KlaimResponse.dari(klaim);
    }

    @Transactional
    public PenyerahanResponse serahkan(Long aktorId, Long klaimId, String catatan) {
        Pengguna petugas = akses.petugas(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        return catatPenyerahan(petugas, klaim, catatan);
    }

    @Transactional
    public PenyerahanResponse serahkanOlehPenemu(Long aktorId, Long klaimId, String catatan) {
        Pengguna penemu = akses.aktif(aktorId);
        Klaim klaim = kunciKlaim(klaimId);
        klaim.getLaporanTemuan().pastikanPenemu(penemu);
        return catatPenyerahan(penemu, klaim, catatan);
    }

    private PenyerahanResponse catatPenyerahan(Pengguna petugas, Klaim klaim, String catatan) {
        Penyerahan penyerahan = new Penyerahan(klaim, petugas, catatan);
        Laporan kehilangan = klaim.getLaporanKehilangan();
        if (kehilangan != null) {
            // Urutan lock selalu temuan dahulu, lalu kehilangan pendukung.
            kehilangan = kunciLaporan(kehilangan.getId());
            kehilangan.pastikanKehilanganPendukung(klaim.getPengaju());
        }
        klaim.selesaikan(petugas);
        klaim.getLaporanTemuan().selesaikanPenemuan();
        if (kehilangan != null) {
            kehilangan.selesaikanKehilangan();
            tanggapan.tutupTertunda(kehilangan.getId());
        }
        for (Klaim lainnya : klaimRepository.findByLaporanTemuanIdAndStatusInOrderByIdAsc(
                klaim.getLaporanTemuan().getId(), BELUM_DIPUTUSKAN)) {
            lainnya.tutupKarenaBarangDiserahkan(petugas);
        }
        // Satu transaksi: kegagalan insert ini membatalkan SEMUA perubahan di atas.
        return PenyerahanResponse.dari(penyerahanRepository.saveAndFlush(penyerahan));
    }

    public HalamanResponse<PenyerahanResponse> riwayat(Long aktorId, int page, int size) {
        Pengguna pembaca = akses.aktif(aktorId);
        Page<Penyerahan> hasil = pembaca.getPeran() == PeranPengguna.PETUGAS
                ? penyerahanRepository.findAll(halaman(page, size))
                : penyerahanRepository.findByKlaimPengajuIdOrKlaimLaporanTemuanPelaporId(aktorId, aktorId, halaman(page, size));
        return HalamanResponse.dari(hasil.map(PenyerahanResponse::dari));
    }

    private Klaim kunciKlaim(Long id) {
        Long temuanId = klaimRepository.cariTemuanId(id)
                .orElseThrow(() -> new DataTidakDitemukanException("Klaim tidak ditemukan."));
        kunciLaporan(temuanId);
        return cariKlaim(id);
    }

    private Klaim cariKlaim(Long id) {
        return klaimRepository.findById(id).orElseThrow(() -> new DataTidakDitemukanException("Klaim tidak ditemukan."));
    }

    private Laporan kunciLaporan(Long id) {
        return laporanRepository.kunci(id).orElseThrow(() -> new LaporanTidakDitemukanException(id));
    }

    private Pageable halaman(int page, int size) { return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id")); }
}
