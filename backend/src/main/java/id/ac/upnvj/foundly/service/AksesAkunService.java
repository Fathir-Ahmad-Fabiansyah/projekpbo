package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.exception.AkunTidakAktifException;
import id.ac.upnvj.foundly.model.Pengguna;
import id.ac.upnvj.foundly.repository.PenggunaRepository;
import org.springframework.stereotype.Service;

/** Selalu baca akun terkini; session lama bukan sumber kebenaran role/aktif. */
@Service
public class AksesAkunService {
    private final PenggunaRepository repository;
    public AksesAkunService(PenggunaRepository repository) { this.repository = repository; }

    public Pengguna aktif(Long id) {
        return repository.findByIdAndAktifTrue(id).orElseThrow(AkunTidakAktifException::new);
    }

    public Pengguna petugas(Long id) {
        Pengguna pengguna = aktif(id);
        pengguna.pastikanPetugas();
        return pengguna;
    }
}
