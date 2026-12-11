package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.service.CloudflareR2Service;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/upload")
@PreAuthorize("isAuthenticated()")
@RequiredArgsConstructor
public class FileUploadController {

    private static final long MAX_AVATAR_BYTES = 5L * 1024 * 1024; // 5MB
    private static final long MAX_COVER_BYTES = 10L * 1024 * 1024; // 10MB
    private static final long MAX_PDF_BYTES = 25L * 1024 * 1024;   // 25MB

    private final CloudflareR2Service cloudflareR2Service;

    @Value("${server.port:8080}")
    private int serverPort;

    /**
     * Tải ảnh đại diện người dùng trực tiếp lên Cloudflare R2 (dự phòng lưu ổ đĩa nội bộ nếu R2 gián đoạn)
     */
    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Map<String, Object>> uploadAvatar(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn tệp ảnh đại diện cần tải lên.");
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new BadRequestException("Ảnh đại diện vượt quá dung lượng tối đa 5MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Không thể đọc dữ liệu ảnh đại diện: " + e.getMessage());
        }

        String ext = detectImageExtension(bytes);
        if (ext == null) {
            throw new BadRequestException("Tệp không phải hình ảnh hợp lệ (chỉ hỗ trợ JPG, PNG, WEBP, GIF).");
        }

        String url;
        String storage;
        if (cloudflareR2Service.isConfigured()) {
            try {
                url = cloudflareR2Service.uploadFile(file, "avatars");
                storage = "CLOUDFLARE_R2";
                log.info("Đã tải ảnh đại diện lên Cloudflare R2: {}", url);
            } catch (Exception r2Ex) {
                log.warn("Tải ảnh đại diện lên Cloudflare R2 thất bại ({}), chuyển sang lưu cục bộ.", r2Ex.getMessage());
                String fileName = saveLocally("avatars", ext, bytes);
                url = "http://localhost:" + serverPort + "/api/pdf/avatar/" + fileName;
                storage = "LOCAL";
            }
        } else {
            String fileName = saveLocally("avatars", ext, bytes);
            url = "http://localhost:" + serverPort + "/api/pdf/avatar/" + fileName;
            storage = "LOCAL";
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("url", url);
        data.put("storage", storage);
        data.put("sizeBytes", bytes.length);
        data.put("originalFileName", file.getOriginalFilename());
        return ApiResponse.ok("Tải ảnh đại diện thành công", data);
    }

    /**
     * Tải ảnh bìa sách trực tiếp lên Cloudflare R2 (dự phòng lưu ổ đĩa nội bộ nếu R2 gián đoạn)
     */
    @PostMapping(value = "/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Map<String, Object>> uploadCover(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn tệp ảnh bìa cần tải lên.");
        }
        if (file.getSize() > MAX_COVER_BYTES) {
            throw new BadRequestException("Ảnh bìa vượt quá dung lượng tối đa 10MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Không thể đọc dữ liệu ảnh bìa: " + e.getMessage());
        }

        String ext = detectImageExtension(bytes);
        if (ext == null) {
            throw new BadRequestException("Tệp không phải hình ảnh hợp lệ (chỉ hỗ trợ JPG, PNG, WEBP, GIF).");
        }

        String url;
        String storage;
        if (cloudflareR2Service.isConfigured()) {
            try {
                url = cloudflareR2Service.uploadFile(file, "covers");
                storage = "CLOUDFLARE_R2";
                log.info("Đã tải ảnh bìa lên Cloudflare R2: {}", url);
            } catch (Exception r2Ex) {
                log.warn("Tải ảnh bìa lên Cloudflare R2 thất bại ({}), chuyển sang lưu cục bộ.", r2Ex.getMessage());
                String fileName = saveLocally("covers", ext, bytes);
                url = "http://localhost:" + serverPort + "/api/pdf/cover/" + fileName;
                storage = "LOCAL";
            }
        } else {
            String fileName = saveLocally("covers", ext, bytes);
            url = "http://localhost:" + serverPort + "/api/pdf/cover/" + fileName;
            storage = "LOCAL";
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("url", url);
        data.put("storage", storage);
        data.put("sizeBytes", bytes.length);
        data.put("originalFileName", file.getOriginalFilename());
        return ApiResponse.ok("Tải ảnh bìa lên thành công", data);
    }

    /**
     * Tải tệp PDF chương sách trực tiếp lên Cloudflare R2 (dự phòng lưu ổ đĩa nội bộ nếu R2 gián đoạn)
     */
    @PostMapping(value = "/pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Map<String, Object>> uploadPdf(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn tệp PDF cần tải lên.");
        }
        if (file.getSize() > MAX_PDF_BYTES) {
            throw new BadRequestException("Tệp PDF vượt quá dung lượng tối đa 25MB.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Không thể đọc dữ liệu tệp PDF: " + e.getMessage());
        }

        if (!isValidPdfMagic(bytes)) {
            throw new BadRequestException("Tệp tải lên không đúng định dạng PDF hợp lệ (%PDF-).");
        }

        String url;
        String storage;
        if (cloudflareR2Service.isConfigured()) {
            try {
                url = cloudflareR2Service.uploadFile(file, "pdfs");
                storage = "CLOUDFLARE_R2";
                log.info("Đã tải tệp PDF lên Cloudflare R2: {}", url);
            } catch (Exception r2Ex) {
                log.warn("Tải tệp PDF lên Cloudflare R2 thất bại ({}), chuyển sang lưu cục bộ.", r2Ex.getMessage());
                String fileName = saveLocally("pdfs", ".pdf", bytes);
                url = "http://localhost:" + serverPort + "/api/pdf/file/" + fileName;
                storage = "LOCAL";
            }
        } else {
            String fileName = saveLocally("pdfs", ".pdf", bytes);
            url = "http://localhost:" + serverPort + "/api/pdf/file/" + fileName;
            storage = "LOCAL";
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("url", url);
        data.put("storage", storage);
        data.put("sizeBytes", bytes.length);
        data.put("originalFileName", file.getOriginalFilename());
        return ApiResponse.ok("Tải tệp PDF lên thành công", data);
    }

    private String saveLocally(String subFolder, String extension, byte[] bytes) {
        String fileName = UUID.randomUUID() + extension.toLowerCase(Locale.ROOT);
        Path dir = Files.exists(Paths.get("backend"))
                ? Paths.get("backend", "uploads", subFolder)
                : Paths.get("uploads", subFolder);
        try {
            Files.createDirectories(dir);
            Files.write(dir.resolve(fileName), bytes);
            return fileName;
        } catch (IOException e) {
            throw new BadRequestException("Không thể lưu tệp trên máy chủ cục bộ: " + e.getMessage());
        }
    }

    private String detectImageExtension(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return ".jpg";
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return ".png";
        if (b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') return ".gif";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return ".webp";
        return null;
    }

    private boolean isValidPdfMagic(byte[] b) {
        if (b == null || b.length < 5) return false;
        return b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F' && b[4] == '-';
    }
}
