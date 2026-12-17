package id.ac.upnvj.foundly.controller;

import id.ac.upnvj.foundly.dto.*;
import id.ac.upnvj.foundly.model.JenisLaporan;
import id.ac.upnvj.foundly.model.KategoriBarang;
import id.ac.upnvj.foundly.service.LaporanService;
import id.ac.upnvj.foundly.security.FoundlyUserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.web.multipart.MultipartFile;
import id.ac.upnvj.foundly.service.FotoLaporanService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.net.URI;

@RestController
@RequestMapping("/api/laporan")
public class LaporanController {
    private final LaporanService service;
    private final FotoLaporanService fotoService;
    public LaporanController(LaporanService service, FotoLaporanService fotoService) { this.service = service; this.fotoService = fotoService; }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LaporanResponse> buat(@Valid @RequestBody BuatLaporanRequest request,
                                                @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        LaporanResponse response = service.buat(request, principal.id());
        return ResponseEntity.created(URI.create("/api/laporan/" + response.id())).body(response);
    }
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LaporanResponse> buatDenganFoto(@Valid @RequestPart("laporan") BuatLaporanRequest request,
            @RequestPart(value = "foto", required = false) MultipartFile foto, @AuthenticationPrincipal FoundlyUserPrincipal principal) {
        LaporanResponse response = service.buat(request, principal.id(), foto);
        return ResponseEntity.created(URI.create("/api/laporan/" + response.id())).body(response);
    }
    @GetMapping(value = "/{id}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> foto(@PathVariable @Positive Long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(fotoService.baca(id));
    }
    @GetMapping("/{id}")
    public LaporanResponse detail(@PathVariable @Positive Long id) { return service.detail(id); }

    @GetMapping
    public DaftarLaporanResponse cari(@RequestParam(required = false) JenisLaporan jenis,
            @RequestParam(required = false) KategoriBarang kategori,
            @RequestParam(defaultValue = "") @Size(max = 120) String kataKunci,
            @RequestParam(defaultValue = "") @Size(max = 120) String kampus,
            @RequestParam(defaultValue = "") @Size(max = 120) String area,
            @RequestParam(defaultValue = "false") boolean terbuka,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.cari(jenis, kategori, kataKunci, kampus, area, terbuka, page, size);
    }
}
