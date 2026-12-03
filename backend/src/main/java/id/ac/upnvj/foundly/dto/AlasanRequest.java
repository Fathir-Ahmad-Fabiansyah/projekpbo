package id.ac.upnvj.foundly.dto;
import jakarta.validation.constraints.*;
public record AlasanRequest(@NotBlank @Size(max = 2000) String alasan) { }
