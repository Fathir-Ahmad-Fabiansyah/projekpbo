package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.model.*;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/petugas")
public class PetugasController {
    private final PetugasService petugasService;
    private final KlaimService klaimService;
    public PetugasController(PetugasService petugasService, KlaimService klaimService) {
        this.petugasService = petugasService;
        this.klaimService = klaimService;
    }

    @GetMapping("/pengguna")
    public ResponseEntity<HalamanResponse<PetugasPenggunaResponse>> pengguna(
            @AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(defaultValue = "") @Size(max = 255) String kataKunci,
            @RequestParam(defaultValue = "semua") @Pattern(regexp = "semua|aktif|nonaktif") String status,
            @RequestParam(defaultValue = "semua") @Pattern(regexp = "semua|terhubung|belum") String google,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(petugasService.pengguna(principal.id(), kataKunci, status, google, page, size));
    }

    @GetMapping("/laporan")
    public HalamanResponse<PetugasLaporanResponse> laporan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(required = false) StatusLaporan status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return petugasService.daftar(principal.id(), status, page, size);
    }

    @GetMapping("/laporan/{id}")
    public PetugasLaporanResponse detailLaporan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
                                               @PathVariable @Positive Long id) {
        return petugasService.detail(principal.id(), id);
    }

    @PostMapping("/laporan/{id}/terima")
    public PetugasLaporanResponse terima(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @PathVariable @Positive Long id, @Valid @RequestBody TerimaPenitipanRequest request) {
        return petugasService.terima(principal.id(), id, request);
    }

    @GetMapping("/klaim")
    public HalamanResponse<KlaimResponse> klaim(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(required = false) StatusKlaim status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return klaimService.antrean(principal.id(), status, page, size);
    }

    @PostMapping("/klaim/{id}/periksa")
    public KlaimResponse periksa(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return klaimService.periksa(principal.id(), id);
    }

    @PostMapping("/klaim/{id}/keputusan")
    public KlaimResponse putuskan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @PathVariable @Positive Long id, @Valid @RequestBody KeputusanKlaimRequest request) {
        return klaimService.putuskan(principal.id(), id, request);
    }

    @PostMapping("/klaim/{id}/serahkan")
    @ResponseStatus(HttpStatus.CREATED)
    public PenyerahanResponse serahkan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @PathVariable @Positive Long id, @Valid @RequestBody PenyerahanRequest request) {
        return klaimService.serahkan(principal.id(), id, request.catatan());
    }
}
