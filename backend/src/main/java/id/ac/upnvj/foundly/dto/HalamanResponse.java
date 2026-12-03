package id.ac.upnvj.foundly.dto;

import org.springframework.data.domain.Page;
import java.util.List;

public record HalamanResponse<T>(List<T> data, int page, int size, long totalElements) {
    public static <T> HalamanResponse<T> dari(Page<T> hasil) {
        return new HalamanResponse<>(List.copyOf(hasil.getContent()), hasil.getNumber(),
                hasil.getSize(), hasil.getTotalElements());
    }
}
