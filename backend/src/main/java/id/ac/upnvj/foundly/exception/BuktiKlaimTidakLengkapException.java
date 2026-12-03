package id.ac.upnvj.foundly.exception;

public class BuktiKlaimTidakLengkapException extends IllegalArgumentException {
    public BuktiKlaimTidakLengkapException() {
        super("Klaim wajib menyertakan 1–5 bukti teks, masing-masing 1–2000 karakter.");
    }
}
