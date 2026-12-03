package id.ac.upnvj.foundly.dto;
import jakarta.validation.constraints.Size;
public record PenyerahanRequest(@Size(max = 2000) String catatan) { }
