package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.TanggapanKehilangan;
import java.util.List;

public record NotifikasiTanggapanResponse(long diterima, List<Penerimaan> baru) {
    public record Penerimaan(Long id, String namaBarang, boolean laporanAktif) {
        public static Penerimaan dari(TanggapanKehilangan tanggapan) {
            var laporan = tanggapan.getLaporan();
            return new Penerimaan(tanggapan.getId(), laporan.getBarang().getNama(), !laporan.isDitutup());
        }
    }
}
