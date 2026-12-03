package id.ac.upnvj.foundly.exception;

/** Input terbaca tetapi tindakan bertentangan dengan keadaan bisnis saat ini. */
public class KonflikProsesException extends RuntimeException {
    public KonflikProsesException(String pesan) { super(pesan); }
}
