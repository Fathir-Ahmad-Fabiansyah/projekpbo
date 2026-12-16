package id.ac.upnvj.foundly.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

/** Kunci berasal dari environment aplikasi dan tidak disimpan bersama data laporan. */
@Component
public class EnkripsiCiri {
    private static final String PREFIX = "enc:v1:";
    private static final int NONCE_BYTES = 12;
    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public EnkripsiCiri(@Value("${FOUNDLY_CIRI_KEY:}") String konfigurasi) {
        byte[] bytes = konfigurasi.isBlank() ? null : Base64.getDecoder().decode(konfigurasi);
        if (bytes != null && bytes.length != 32) throw new IllegalStateException("FOUNDLY_CIRI_KEY wajib berupa 32 byte Base64");
        key = bytes == null ? null : new SecretKeySpec(bytes, "AES");
    }

    public String kunci(String teks) {
        byte[] nonce = new byte[NONCE_BYTES];
        random.nextBytes(nonce);
        byte[] hasil = proses(Cipher.ENCRYPT_MODE, nonce, teks.getBytes(StandardCharsets.UTF_8));
        return PREFIX + Base64.getEncoder().encodeToString(
                ByteBuffer.allocate(nonce.length + hasil.length).put(nonce).put(hasil).array());
    }

    public String buka(String tersimpan) {
        if (!tersimpan.startsWith(PREFIX)) return tersimpan;
        ByteBuffer data = ByteBuffer.wrap(Base64.getDecoder().decode(tersimpan.substring(PREFIX.length())));
        byte[] nonce = new byte[NONCE_BYTES];
        data.get(nonce);
        byte[] hasil = new byte[data.remaining()];
        data.get(hasil);
        return new String(proses(Cipher.DECRYPT_MODE, nonce, hasil), StandardCharsets.UTF_8);
    }

    private byte[] proses(int mode, byte[] nonce, byte[] data) {
        if (key == null) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Penyimpanan ciri terkunci belum siap.");
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, key, new GCMParameterSpec(128, nonce));
            return cipher.doFinal(data);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Ciri barang terkunci tidak dapat diproses", e);
        }
    }
}
