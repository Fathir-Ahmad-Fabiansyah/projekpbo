package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Namespace terautentikasi, terpisah dari GET /api/laporan publik. */
@RestController
@RequestMapping("/api/penemu")
public class PenemuController {
    private final PenemuService service;
    private final KlaimService klaimService;
    private final FotoLaporanService fotoService;
    public PenemuController(PenemuService service, KlaimService klaimService, FotoLaporanService fotoService) {
        this.service = service;
        this.klaimService = klaimService;
        this.fotoService = fotoService;
    }

    public record KontakRequest(@NotBlank @Size(max = 40) String nomorWhatsapp, @Size(max = 31) String instagram) { }

    @GetMapping("/laporan/{id}/kontak")
    public ResponseEntity<KontakPribadiResponse> kontak(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.kontak(aktor.id(), id));
    }

    @PutMapping("/laporan/{id}/kontak")
    public ResponseEntity<KontakPribadiResponse> kontak(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id, @Valid @RequestBody KontakRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.ubahKontak(aktor.id(), id, request.nomorWhatsapp(), request.instagram()));
    }

    @GetMapping(value = "/laporan/{id}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> foto(@AuthenticationPrincipal FoundlyUserPrincipal aktor, @PathVariable @Positive Long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(fotoService.bacaMilikPelapor(id, aktor.id()));
    }
    @PutMapping(value = "/laporan/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public LaporanResponse foto(@AuthenticationPrincipal FoundlyUserPrincipal aktor, @PathVariable @Positive Long id,
            @RequestPart("foto") org.springframework.web.multipart.MultipartFile foto) {
        return fotoService.ubah(id, aktor.id(), foto);
    }
    @DeleteMapping("/laporan/{id}/foto")
    public LaporanResponse hapusFoto(@AuthenticationPrincipal FoundlyUserPrincipal aktor, @PathVariable @Positive Long id) {
        return fotoService.ubah(id, aktor.id(), null);
    }

    @GetMapping("/laporan/{id}")
    public ResponseEntity<LaporanResponse> laporan(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.laporan(aktor.id(), id));
    }

    @GetMapping("/laporan/{id}/klaim")
    public ResponseEntity<HalamanResponse<KlaimPenemuResponse>> klaim(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id, @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.klaim(aktor.id(), id, page, size));
    }

    @PostMapping("/klaim/{id}/keputusan")
    public ResponseEntity<KlaimPenemuResponse> keputusan(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id, @Valid @RequestBody KeputusanKlaimRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.putuskan(aktor.id(), id, request));
    }

    @PostMapping("/klaim/{id}/serahkan")
    public PenyerahanResponse serahkan(@AuthenticationPrincipal FoundlyUserPrincipal aktor,
            @PathVariable @Positive Long id, @Valid @RequestBody PenyerahanRequest request) {
        return klaimService.serahkanOlehPenemu(aktor.id(), id, request.catatan());
    }

    @DeleteMapping("/laporan/{id}")
    public ResponseEntity<Void> hapus(@AuthenticationPrincipal FoundlyUserPrincipal aktor, @PathVariable @Positive Long id) {
        service.hapus(aktor.id(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/laporan/{id}/selesai")
    public LaporanResponse selesai(@AuthenticationPrincipal FoundlyUserPrincipal aktor, @PathVariable @Positive Long id) {
        return service.selesaikanKehilangan(aktor.id(), id);
    }
}
