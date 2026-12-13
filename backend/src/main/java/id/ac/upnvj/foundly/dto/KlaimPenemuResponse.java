package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.Klaim;
import id.ac.upnvj.foundly.model.KontakPemilik;

/** Hanya endpoint penemu pemilik laporan; DTO Petugas/publik tidak memuat kontak. */
public record KlaimPenemuResponse(KlaimResponse klaim, String nomorWhatsapp, String instagram) {
    public static KlaimPenemuResponse dari(Klaim klaim) {
        KontakPemilik kontak = klaim.getKontak();
        return new KlaimPenemuResponse(KlaimResponse.dari(klaim),
                kontak == null ? null : kontak.getNomorWhatsapp(),
                kontak == null ? null : kontak.getInstagram());
    }
}
