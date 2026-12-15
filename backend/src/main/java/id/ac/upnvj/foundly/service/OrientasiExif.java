package id.ac.upnvj.foundly.service;

import java.awt.geom.AffineTransform;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Membaca hanya tag orientasi JPEG. Semua offset dibatasi segmen APP1 yang tersedia. */
final class OrientasiExif {
    private OrientasiExif() { }
    static int baca(byte[] bytes) {
        if (bytes.length < 4 || (bytes[0] & 255) != 255 || (bytes[1] & 255) != 216) return 1;
        int offset = 2;
        while (offset + 4 <= bytes.length) {
            if ((bytes[offset++] & 255) != 255) return 1;
            int marker = bytes[offset++] & 255;
            if (marker == 218 || marker == 217) break;
            if (marker == 255) { offset--; continue; }
            if (marker == 216 || marker == 1 || marker >= 208 && marker <= 215) continue;
            int length = (bytes[offset] & 255) * 256 + (bytes[offset + 1] & 255);
            if (length < 2 || length > bytes.length - offset) return 1;
            int start = offset + 2;
            if (marker == 225 && length >= 16 && bytes[start] == 'E' && bytes[start+1] == 'x'
                    && bytes[start+2] == 'i' && bytes[start+3] == 'f' && bytes[start+4] == 0 && bytes[start+5] == 0) {
                ByteBuffer tiff = ByteBuffer.wrap(bytes, start + 6, length - 8).slice();
                int order = Short.toUnsignedInt(tiff.getShort(0));
                if (order != 0x4949 && order != 0x4d4d) return 1;
                tiff.order(order == 0x4949 ? ByteOrder.LITTLE_ENDIAN : ByteOrder.BIG_ENDIAN);
                if (tiff.getShort(2) != 42) return 1;
                int directory = tiff.getInt(4);
                if (directory < 8 || directory > tiff.limit() - 2) return 1;
                int count = Short.toUnsignedInt(tiff.getShort(directory));
                for (int i = 0, entry = directory + 2; i < count && entry <= tiff.limit() - 12; i++, entry += 12) {
                    if (Short.toUnsignedInt(tiff.getShort(entry)) == 274 && tiff.getShort(entry + 2) == 3 && tiff.getInt(entry + 4) == 1) {
                        int value = Short.toUnsignedInt(tiff.getShort(entry + 8));
                        return value >= 1 && value <= 8 ? value : 1;
                    }
                }
            }
            offset += length;
        }
        return 1;
    }
    static AffineTransform transformasi(int orientation, int width, int height) {
        return switch (orientation) {
            case 2 -> new AffineTransform(-1, 0, 0, 1, width, 0);
            case 3 -> new AffineTransform(-1, 0, 0, -1, width, height);
            case 4 -> new AffineTransform(1, 0, 0, -1, 0, height);
            case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);
            case 6 -> new AffineTransform(0, 1, -1, 0, height, 0);
            case 7 -> new AffineTransform(0, -1, -1, 0, height, width);
            case 8 -> new AffineTransform(0, -1, 1, 0, 0, width);
            default -> new AffineTransform();
        };
    }
}
