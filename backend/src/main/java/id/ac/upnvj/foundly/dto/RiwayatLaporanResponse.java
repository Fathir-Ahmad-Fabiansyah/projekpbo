package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.JenisLaporan;
import id.ac.upnvj.foundly.model.Laporan;
import id.ac.upnvj.foundly.model.StatusLaporan;
import java.time.LocalDateTime;

public record RiwayatLaporanResponse(Long id, JenisLaporan jenis, StatusLaporan status,
        String namaBarang, String kampus, String area, LocalDateTime ditutupAt, boolean diarsipkan) {
    public static RiwayatLaporanResponse dari(Laporan laporan) {
        return new RiwayatLaporanResponse(laporan.getId(), laporan.getJenis(), laporan.getStatus(),
                laporan.getBarang().getNama(), laporan.getKampus(), laporan.getArea(),
                laporan.getDitutupAt(), laporan.isDihapus());
    }
}
