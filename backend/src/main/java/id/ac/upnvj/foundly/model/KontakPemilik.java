package id.ac.upnvj.foundly.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Nilai kontak privat; tidak pernah diserialisasi langsung sebagai entity. */
@Embeddable
public class KontakPemilik {
    @Column(name = "nomor_whatsapp", length = 16)
    private String nomorWhatsapp;
    @Column(length = 30)
    private String instagram;

    protected KontakPemilik() { }

    public KontakPemilik(String nomorWhatsapp, String instagram) {
        String nomor = nomorWhatsapp == null ? "" : nomorWhatsapp.trim().replaceAll("[ ()-]", "");
        if (!nomor.matches("\\+?[0-9]{9,15}")) {
            throw new IllegalArgumentException("Nomor WhatsApp wajib diisi dengan 9–15 angka, boleh diawali +");
        }
        String akun = instagram == null ? "" : instagram.trim().replaceFirst("^@", "");
        if (!akun.isEmpty() && !akun.matches("[A-Za-z0-9._]{1,30}")) {
            throw new IllegalArgumentException("Isi username Instagram tanpa tautan, maksimal 30 karakter");
        }
        this.nomorWhatsapp = nomor;
        this.instagram = akun.isEmpty() ? null : akun;
    }

    public String getNomorWhatsapp() { return nomorWhatsapp; }
    public String getInstagram() { return instagram; }
}
