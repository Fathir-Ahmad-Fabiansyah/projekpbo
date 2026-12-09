package id.ac.upnvj.foundly.dto;

import id.ac.upnvj.foundly.model.PeranPengguna;
import java.time.LocalDateTime;

/** Proyeksi khusus petugas; tidak memuat hash password atau subject Google. */
public record PetugasPenggunaResponse(Long id, String nama, String email, PeranPengguna peran,
                                     LocalDateTime terdaftarAt, boolean aktif, boolean googleTerhubung) { }
