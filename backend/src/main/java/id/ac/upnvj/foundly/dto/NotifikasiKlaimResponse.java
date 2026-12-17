package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.*;
import java.util.List;

public record NotifikasiKlaimResponse(List<Penerimaan> baru) {
    public record Penerimaan(Long id, String namaBarang, boolean klaimAktif) {
        public static Penerimaan dari(Klaim klaim) {
            return new Penerimaan(klaim.getId(), klaim.getLaporanTemuan().getBarang().getNama(),
                    klaim.getStatus() == StatusKlaim.DISETUJUI);
        }
    }
}
