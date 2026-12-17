package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.Penyerahan;
import java.time.LocalDateTime;

public record PenyerahanResponse(Long id, Long klaimId, Long laporanTemuanId, String namaBarang,
        PenggunaResponse penerima, PenggunaResponse petugas, LocalDateTime waktuPenyerahan, String catatan) {
    public static PenyerahanResponse dari(Penyerahan data) {
        return new PenyerahanResponse(data.getId(), data.getKlaim().getId(),
                data.getKlaim().getLaporanTemuan().getId(), data.getKlaim().getLaporanTemuan().getBarang().getNama(),
                PenggunaResponse.identitas(data.getKlaim().getPengaju()), PenggunaResponse.identitas(data.getPetugas()),
                data.getWaktuPenyerahan(), data.getCatatan());
    }
}
