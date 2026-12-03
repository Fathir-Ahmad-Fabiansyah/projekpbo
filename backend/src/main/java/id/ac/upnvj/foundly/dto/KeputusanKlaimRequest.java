package id.ac.upnvj.foundly.dto;
import jakarta.validation.constraints.*;
public record KeputusanKlaimRequest(@NotNull Boolean disetujui, @Size(max = 2000) String alasan) { }
