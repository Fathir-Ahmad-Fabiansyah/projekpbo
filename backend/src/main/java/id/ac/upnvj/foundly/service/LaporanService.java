package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.exception.LaporanTidakDitemukanException;
import id.ac.upnvj.foundly.exception.AkunTidakAktifException;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.repository.LaporanRepository;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LaporanService {
    private final LaporanRepository repository;
    private final PenggunaRepository penggunaRepository;
    private final PengolahFoto pengolahFoto;
    public LaporanService(LaporanRepository repository, PenggunaRepository penggunaRepository, PengolahFoto pengolahFoto) {
        this.repository = repository;
        this.penggunaRepository = penggunaRepository;
        this.pengolahFoto = pengolahFoto;
    }

    @Transactional
    public LaporanResponse buat(BuatLaporanRequest request, Long penggunaId) {
        return buat(request, penggunaId, null);
    }
    @Transactional
    public LaporanResponse buat(BuatLaporanRequest request, Long penggunaId, org.springframework.web.multipart.MultipartFile foto) {
        Pengguna pelapor = penggunaRepository.findByIdAndAktifTrue(penggunaId)
                .orElseThrow(AkunTidakAktifException::new);
        boolean kehilangan = request.jenis() == JenisLaporan.KEHILANGAN;
        String ciri = kehilangan ? "Laporan kehilangan memakai deskripsi publik" : request.ciriPrivat();
        if (ciri == null || ciri.isBlank()) throw new IllegalArgumentException("Ciri barang wajib diisi");
        Barang barang = switch (request.kategori()) {
            case ELEKTRONIK -> new BarangElektronik(request.namaBarang(), request.deskripsiPublik(), ciri);
            case KARTU_IDENTITAS -> new KartuIdentitas(request.namaBarang(), request.deskripsiPublik(), ciri);
            case UMUM, TAS_DOMPET, KUNCI, PAKAIAN_AKSESORI, BUKU_ALAT_TULIS, BOTOL_MINUM ->
                    new BarangUmum(request.namaBarang(), request.deskripsiPublik(), ciri, request.kategori());
        };
        Laporan laporan = new Laporan(pelapor, request.jenis(), barang, request.kampus(), request.area(),
                request.detailLokasi(), request.waktuKejadian());
        laporan.ubahKontak(pelapor, new KontakPemilik(request.nomorWhatsapp(), request.instagram()));
        if (kehilangan) {
            laporan.tetapkanKontakKehilangan(new KontakPemilik(request.nomorWhatsapp(), request.instagram()));
            if (request.detailBarangPublik() != null) {
                laporan.tetapkanDetailBarangPublik(request.detailBarangPublik());
            }
        }
        if (foto != null) laporan.ubahFoto(pengolahFoto.proses(foto));
        return LaporanResponse.dari(repository.saveAndFlush(laporan));
    }
    public LaporanResponse detail(Long id) {
        return LaporanResponse.dari(repository.laporanPublik(id)
                .orElseThrow(() -> new LaporanTidakDitemukanException(id)));
    }
    public HalamanResponse<LaporanResponse> milikSaya(Long penggunaId, int page, int size) {
        penggunaRepository.findByIdAndAktifTrue(penggunaId).orElseThrow(AkunTidakAktifException::new);
        return HalamanResponse.dari(repository.findByPelaporIdAndDihapusAtIsNull(penggunaId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"))).map(LaporanResponse::untukPelapor));
    }
    public HalamanResponse<RiwayatLaporanResponse> riwayatSaya(Long penggunaId, int page, int size) {
        penggunaRepository.findByIdAndAktifTrue(penggunaId).orElseThrow(AkunTidakAktifException::new);
        return HalamanResponse.dari(repository.findByPelaporIdAndDitutupAtIsNotNull(penggunaId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "ditutupAt", "id")))
                .map(RiwayatLaporanResponse::dari));
    }

    public DaftarLaporanResponse cari(JenisLaporan jenis, KategoriBarang kategori, String kataKunci,
                                     String kampus, String area, int page, int size) {
        Class<? extends Barang> tipeBarang = switch (kategori) {
            case null -> null;
            case ELEKTRONIK -> BarangElektronik.class;
            case KARTU_IDENTITAS -> KartuIdentitas.class;
            case UMUM -> BarangUmum.class;
            case TAS_DOMPET, KUNCI, PAKAIAN_AKSESORI, BUKU_ALAT_TULIS, BOTOL_MINUM -> null;
        };
        KategoriBarang kategoriRinci = kategori != null && kategori.isRincianBarangUmum() ? kategori : null;
        Page<Laporan> hasil = repository.cari(jenis, tipeBarang, kategoriRinci, kategori == null,
                kataKunci.trim(), kampus.trim(), area.trim(),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id")));
        return new DaftarLaporanResponse(hasil.map(LaporanResponse::dari).getContent(),
                page, size, hasil.getTotalElements());
    }
}
