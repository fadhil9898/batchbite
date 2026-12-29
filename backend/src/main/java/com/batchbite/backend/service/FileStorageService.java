package com.batchbite.backend.service;

import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_BYTES = 3L * 1024 * 1024;

    private final Path dir;

    public FileStorageService(@Value("${app.upload-dir:uploads}") String uploadDir) {
        this.dir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    public record Stored(String fileName, String contentType) {
    }

    public Stored saveImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Foto bukti wajib diunggah");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException("Ukuran foto maksimal 3 MB");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException("Foto tidak bisa dibaca");
        }

        // jenis file dicek dari isinya, bukan dari nama atau header yang dikirim pengguna
        String type;
        String ext;
        if (isJpeg(bytes)) {
            type = "image/jpeg";
            ext = "jpg";
        } else if (isPng(bytes)) {
            type = "image/png";
            ext = "png";
        } else if (isWebp(bytes)) {
            type = "image/webp";
            ext = "webp";
        } else {
            throw new BusinessException("Foto harus berformat JPG, PNG, atau WEBP");
        }

        String name = UUID.randomUUID() + "." + ext;
        try {
            Files.createDirectories(dir);
            Files.write(dir.resolve(name), bytes);
        } catch (IOException e) {
            throw new IllegalStateException("Gagal menyimpan foto", e);
        }
        return new Stored(name, type);
    }

    public byte[] load(String fileName) {
        Path file = dir.resolve(fileName).normalize();
        if (!file.startsWith(dir) || !Files.isRegularFile(file)) {
            throw new NotFoundException("Foto tidak ditemukan");
        }
        try {
            return Files.readAllBytes(file);
        } catch (IOException e) {
            throw new NotFoundException("Foto tidak ditemukan");
        }
    }

    private static boolean isJpeg(byte[] b) {
        return b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
    }

    private static boolean isPng(byte[] b) {
        return b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
    }

    private static boolean isWebp(byte[] b) {
        return b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
    }
}
