package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.service.*;
import jakarta.validation.constraints.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class AkunController {
    private final LaporanService laporanService;
    private final KlaimService klaimService;
    public AkunController(LaporanService laporanService, KlaimService klaimService) {
        this.laporanService = laporanService;
        this.klaimService = klaimService;
    }

    @GetMapping("/api/akun/laporan")
    public HalamanResponse<LaporanResponse> laporan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return laporanService.milikSaya(principal.id(), page, size);
    }

    @GetMapping("/api/akun/laporan/riwayat")
    public HalamanResponse<RiwayatLaporanResponse> riwayatLaporan(
            @AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return laporanService.riwayatSaya(principal.id(), page, size);
    }

    @GetMapping("/api/penyerahan")
    public HalamanResponse<PenyerahanResponse> riwayat(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return klaimService.riwayat(principal.id(), page, size);
    }
}
