package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.Pengguna;
import id.ac.upnvj.foundly.model.PeranPengguna;

public record PenggunaResponse(Long id, String nama, String email, PeranPengguna peran, String fotoProfil) {
    public static PenggunaResponse dari(Pengguna pengguna) {
        return new PenggunaResponse(pengguna.getId(), pengguna.getNama(),
                pengguna.getEmail(), pengguna.getPeran(), pengguna.getFotoProfil());
    }

    public static PenggunaResponse identitas(Pengguna pengguna) {
        return new PenggunaResponse(pengguna.getId(), pengguna.getNama(),
                null, pengguna.getPeran(), null);
    }
}
