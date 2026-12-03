package id.ac.upnvj.foundly.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record AjukanKlaimRequest(
        @NotNull @Positive Long laporanTemuanId,
        @Positive Long laporanKehilanganId,
        @NotNull @Size(min = 1, max = 5) List<@NotBlank @Size(max = 2000) String> bukti) { }
