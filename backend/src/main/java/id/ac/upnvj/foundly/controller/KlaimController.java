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
import java.util.List;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/klaim")
public class KlaimController {
    private final KlaimService service;
    public KlaimController(KlaimService service) { this.service = service; }

    @ModelAttribute
    void tanpaCache(HttpServletResponse response) { response.setHeader("Cache-Control", "no-store"); }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<KlaimResponse> ajukan(@AuthenticationPrincipal FoundlyUserPrincipal principal,
                                               @Valid @RequestBody AjukanKlaimRequest request) {
        KlaimResponse hasil = service.ajukan(principal.id(), request);
        return ResponseEntity.created(URI.create("/api/klaim/" + hasil.id())).body(hasil);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<KlaimResponse> ajukanFoto(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @Valid @RequestPart("klaim") AjukanKlaimRequest request, @RequestPart("foto") MultipartFile foto) {
        KlaimResponse hasil = service.ajukan(principal.id(), request, foto);
        return ResponseEntity.created(URI.create("/api/klaim/" + hasil.id())).body(hasil);
    }

    @GetMapping(value = "/{id}/foto-bukti", produces = MediaType.IMAGE_JPEG_VALUE)
    public byte[] fotoBukti(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return service.fotoBukti(principal.id(), id);
    }

    @GetMapping("/{id}/penemu")
    public KontakPribadiResponse kontakPenemu(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return service.kontakPenemu(principal.id(), id);
    }

    @GetMapping(value = "/{id}/foto-temuan", produces = MediaType.IMAGE_JPEG_VALUE)
    public byte[] fotoTemuan(@AuthenticationPrincipal FoundlyUserPrincipal principal, @PathVariable @Positive Long id) {
        return service.fotoTemuan(principal.id(), id);
    }

    @GetMapping("/notifikasi")
    public NotifikasiKlaimResponse notifikasi(@AuthenticationPrincipal FoundlyUserPrincipal principal) {
        return service.notifikasi(principal.id());
    }

    public record NotifikasiDibaca(@NotEmpty @Size(max = 10) List<@NotNull @Positive Long> ids) { }

    @PostMapping("/notifikasi/dibaca")
    public ResponseEntity<Void> tandaiDibaca(@AuthenticationPrincipal FoundlyUserPrincipal principal,
            @Valid @RequestBody NotifikasiDibaca request) {
        service.tandaiDibaca(principal.id(), request.ids());
        return ResponseEntity.noContent().build();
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
