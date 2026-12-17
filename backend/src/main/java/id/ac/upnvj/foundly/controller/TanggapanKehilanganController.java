package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.service.TanggapanKehilanganService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/tanggapan-kehilangan")
public class TanggapanKehilanganController {
    private final TanggapanKehilanganService service;
    public TanggapanKehilanganController(TanggapanKehilanganService service) { this.service = service; }

    @PostMapping(value = "/laporan/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TanggapanKehilanganResponse> kirim(@PathVariable @Positive Long id,
            @RequestParam @NotBlank @Size(min = 10, max = 2000) String deskripsi,
            @RequestPart MultipartFile foto, @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(service.kirim(id, principal.id(), foto, deskripsi));
    }

    @GetMapping("/laporan/{id}")
    public ResponseEntity<HalamanResponse<TanggapanKehilanganResponse>> masuk(@PathVariable @Positive Long id,
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size,
            @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.masuk(id, principal.id(), page, size));
    }

    @GetMapping
    public ResponseEntity<HalamanResponse<TanggapanKehilanganResponse>> keluar(
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size,
            @RequestParam(defaultValue = "false") boolean riwayat,
            @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.keluar(principal.id(), riwayat, page, size));
    }

    public record Notifikasi(long diterima) { }

    @GetMapping("/notifikasi")
    public ResponseEntity<Notifikasi> notifikasi(@AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new Notifikasi(service.notifikasi(principal.id())));
    }

    public record Keputusan(@NotNull Boolean disetujui) { }

    @PostMapping("/{id}/keputusan")
    public ResponseEntity<TanggapanKehilanganResponse> putuskan(@PathVariable @Positive Long id,
            @RequestBody @Valid Keputusan keputusan, @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.putuskan(id, principal.id(), keputusan.disetujui()));
    }

    @GetMapping(value = "/{id}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> foto(@PathVariable @Positive Long id,
            @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.foto(id, principal.id()));
    }
}
