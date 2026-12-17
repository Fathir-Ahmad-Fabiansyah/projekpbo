package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.*;
import java.time.LocalDateTime;
import java.util.List;

/** Bukti privat tanpa kontak: hanya setelah pemeriksaan pengaju/petugas atau pemilik temuan. */
public record KlaimResponse(Long id, LaporanResponse temuan, Long laporanKehilanganId,
        PenggunaResponse pengaju, PenggunaResponse petugas, StatusKlaim status,
        String alasanKeputusan, LocalDateTime diajukanAt, LocalDateTime diperiksaAt,
        List<String> bukti, LocalDateTime diakhiriAt, String fotoBuktiUrl) {
    public static KlaimResponse dari(Klaim klaim) {
        return new KlaimResponse(klaim.getId(), LaporanResponse.dari(klaim.getLaporanTemuan()),
                klaim.getLaporanKehilangan() == null ? null : klaim.getLaporanKehilangan().getId(),
                PenggunaResponse.dari(klaim.getPengaju()),
                klaim.getPetugas() == null ? null : PenggunaResponse.identitas(klaim.getPetugas()),
                klaim.getStatus(), klaim.getAlasanKeputusan(), klaim.getDiajukanAt(), klaim.getDiperiksaAt(),
                klaim.getBukti().stream().map(BuktiKlaim::getKeterangan).toList(), klaim.getDiakhiriAt(),
                klaim.getFoto() == null ? null : "/api/klaim/" + klaim.getId() + "/foto-bukti");
    }
}
