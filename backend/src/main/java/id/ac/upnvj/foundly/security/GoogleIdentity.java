package id.ac.upnvj.foundly.security;

/** Hanya dibuat dari token Google yang sudah diverifikasi, bukan dari body pengguna. */
public record GoogleIdentity(String subject, String email, String nama, String nonce) { }
