package id.ac.upnvj.foundly.dto;
import jakarta.validation.constraints.*;
public record TerimaPenitipanRequest(@NotBlank @Size(max = 500) String lokasiPenitipan) { }
