package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.Laporan;
import java.time.LocalDateTime;

/** Sengaja terpisah dari DTO publik agar ciri privat tidak ikut bocor. */
public record PetugasLaporanResponse(LaporanResponse laporan, String ciriPrivat,
        PenggunaResponse pelapor, String lokasiPenitipan, LocalDateTime diterimaAt,
        PenggunaResponse penerimaPenitipan) {
    public static PetugasLaporanResponse dari(Laporan laporan) {
        return new PetugasLaporanResponse(LaporanResponse.dari(laporan), laporan.getBarang().getCiriPrivat(),
                PenggunaResponse.dari(laporan.getPelapor()), laporan.getLokasiPenitipan(), laporan.getDiterimaAt(),
                laporan.getPenerimaPenitipan() == null ? null : PenggunaResponse.dari(laporan.getPenerimaPenitipan()));
    }
}
