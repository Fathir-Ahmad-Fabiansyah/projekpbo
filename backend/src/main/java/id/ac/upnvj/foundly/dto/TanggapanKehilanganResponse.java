package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.*;
import java.time.LocalDateTime;

public record TanggapanKehilanganResponse(Long id, Long laporanId, String namaBarang, String pengirim,
        String deskripsi, String fotoUrl, StatusTanggapan status, LocalDateTime dibuatAt,
        String nomorWhatsapp, String instagram) {
    public static TanggapanKehilanganResponse dari(TanggapanKehilangan data, Pengguna pembaca) {
        KontakPemilik kontak = data.kontakUntuk(pembaca);
        return new TanggapanKehilanganResponse(data.getId(), data.getLaporan().getId(),
                data.getLaporan().getBarang().getNama(), data.getPengirim().getNama(), data.getDeskripsi(),
                "/api/tanggapan-kehilangan/" + data.getId() + "/foto", data.getStatus(), data.getDibuatAt(),
                kontak == null ? null : kontak.getNomorWhatsapp(), kontak == null ? null : kontak.getInstagram());
    }
}
