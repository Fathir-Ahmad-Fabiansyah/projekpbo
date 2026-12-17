package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.KontakPemilik;

public record KontakPribadiResponse(String nomorWhatsapp, String instagram, String fotoUrl) {
    public static KontakPribadiResponse dari(KontakPemilik kontak, String fotoUrl) {
        return new KontakPribadiResponse(kontak == null ? null : kontak.getNomorWhatsapp(),
                kontak == null ? null : kontak.getInstagram(), fotoUrl);
    }
}
