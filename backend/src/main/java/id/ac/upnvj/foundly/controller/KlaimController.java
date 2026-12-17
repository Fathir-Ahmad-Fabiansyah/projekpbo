package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import id.ac.upnvj.foundly.service.KlaimService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.net.URI;

@RestController
@RequestMapping("/api/klaim")
public class KlaimController {
    private final KlaimService service;
    public KlaimController(KlaimService service) { this.service = service; }

    @PostMapping
    public ResponseEntity<KlaimResponse> ajukan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
                                               @Valid @RequestBody AjukanKlaimRequest request) {
        KlaimResponse hasil = service.ajukan(principal.id(), request);
        return ResponseEntity.created(URI.create("/api/klaim/" + hasil.id())).body(hasil);
    }

    @GetMapping
    public HalamanResponse<KlaimResponse> milikSaya(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.milikSaya(principal.id(), page, size);
    }

    @GetMapping("/{id}")
    public KlaimResponse detail(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return service.detail(principal.id(), id);
    }

    @PostMapping("/{id}/batal")
    public KlaimResponse batalkan(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id,
                                   @Valid @RequestBody AlasanRequest request) {
        return service.batalkan(principal.id(), id, request.alasan());
    }

    @PostMapping("/{id}/akhiri")
    public KlaimResponse akhiri(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return service.akhiri(principal.id(), id);
    }
}
