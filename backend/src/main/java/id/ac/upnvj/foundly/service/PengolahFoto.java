package id.ac.upnvj.foundly.service;

import id.ac.upnvj.foundly.model.FotoLaporan;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import javax.imageio.*;
import javax.imageio.stream.ImageInputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Set;

/** ImageIO adalah pustaka Java. Spring hanya menerima multipart dan memetakan error HTTP. */
@Component
public class PengolahFoto {
    public FotoLaporan proses(MultipartFile file) {
        if (file == null || file.isEmpty()) throw buruk();
        if (file.getSize() > 10 * 1024 * 1024)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Foto maksimal 10 MB.");
        if (!Set.of("image/jpeg", "image/png").contains(String.valueOf(file.getContentType()))) throw buruk();
        try {
            byte[] original = file.getBytes();
            int orientation = OrientasiExif.baca(original);
            try (ImageInputStream imageInput = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
                var readers = ImageIO.getImageReaders(imageInput);
                if (!readers.hasNext()) throw buruk();
                ImageReader reader = readers.next();
                try {
                    reader.setInput(imageInput, true, true);
                    String format = reader.getFormatName();
                    if (!format.equalsIgnoreCase("JPEG") && !format.equalsIgnoreCase("PNG")) throw buruk();
                    int width = reader.getWidth(0), height = reader.getHeight(0);
                    // Periksa dimensi sebelum decode untuk membatasi memori server.
                    if (width < 1 || height < 1 || width > 6000 || height > 6000 || (long) width * height > 12_000_000)
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dimensi foto maksimal 6000 piksel per sisi dan 12 megapiksel.");
                    BufferedImage source = reader.read(0);
                    double scale = Math.min(1.0, 1280.0 / Math.max(width, height));
                    int orientedWidth = orientation >= 5 ? height : width;
                    int orientedHeight = orientation >= 5 ? width : height;
                    BufferedImage output = new BufferedImage(Math.max(1, (int) (orientedWidth * scale)),
                            Math.max(1, (int) (orientedHeight * scale)), BufferedImage.TYPE_INT_RGB);
                    Graphics2D graphics = output.createGraphics();
                    try {
                        graphics.setColor(Color.WHITE);
                        graphics.fillRect(0, 0, output.getWidth(), output.getHeight());
                        graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                        graphics.scale(scale, scale);
                        graphics.drawImage(source, OrientasiExif.transformasi(orientation, width, height), null);
                    } finally { graphics.dispose(); source.flush(); }
                    // Gambar baru menghilangkan metadata EXIF/GPS dan nama berkas pengguna.
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    ImageWriter writer = ImageIO.getImageWritersByFormatName("JPEG").next();
                    try (var stream = ImageIO.createImageOutputStream(bytes)) {
                        writer.setOutput(stream);
                        var options = writer.getDefaultWriteParam();
                        options.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                        options.setCompressionQuality(0.8f);
                        writer.write(null, new IIOImage(output, null, null), options);
                    } finally { writer.dispose(); output.flush(); }
                    return new FotoLaporan(bytes.toByteArray());
                } finally { reader.dispose(); }
            }
        } catch (IOException | IllegalArgumentException exception) { throw buruk(); }
    }
    private ResponseStatusException buruk() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pilih foto JPEG atau PNG yang valid.");
    }
}
