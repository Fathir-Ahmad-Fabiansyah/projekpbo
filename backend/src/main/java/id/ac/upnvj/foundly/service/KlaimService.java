package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.*;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.*;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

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

    public KlaimService(KlaimRepository klaimRepository, LaporanRepository laporanRepository,
                         PenyerahanRepository penyerahanRepository, AksesAkunService akses,
                         TanggapanKehilanganRepository tanggapan) {
        this.klaimRepository = klaimRepository;
        this.laporanRepository = laporanRepository;
        this.penyerahanRepository = penyerahanRepository;
        this.akses = akses;
        this.tanggapan = tanggapan;
    }

    @Transactional
    public KlaimResponse ajukan(Long aktorId, AjukanKlaimRequest request) {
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
        return KlaimResponse.dari(klaimRepository.saveAndFlush(klaim));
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
