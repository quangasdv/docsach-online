package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.ChapterRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/pdf")
@RequiredArgsConstructor
public class PdfController {

    private final ChapterRepository chapterRepository;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    @Value("${cloudflare.r2.public-url:}")
    private String r2PublicUrl;

    @Value("${server.port:8080}")
    private int serverPort;

    private static final String[] PDF_DIRECTORIES = {
            "uploads/pdfs",
            "uploads/merged-pdfs",
            "backend/uploads/pdfs",
            "backend/uploads/merged-pdfs",
            "DocSachOnlineProject/backend/uploads/pdfs",
            "DocSachOnlineProject/backend/uploads/merged-pdfs",
            "F:/DO AN CHUYEN NGANH/DocSachOnlineProject/backend/uploads/pdfs",
            "F:/DO AN CHUYEN NGANH/DocSachOnlineProject/backend/uploads/merged-pdfs",
            "F:/DO AN CHUYEN NGANH/crawl_books/downloaded_paper_books/pdfs"
    };

    private static final String[] COVER_DIRECTORIES = {
            "uploads/covers",
            "backend/uploads/covers",
            "DocSachOnlineProject/backend/uploads/covers",
            "F:/DO AN CHUYEN NGANH/DocSachOnlineProject/backend/uploads/covers",
            "F:/DO AN CHUYEN NGANH/crawl_books/downloaded_paper_books/covers"
    };

    private static final String[] AVATAR_DIRECTORIES = {
            "uploads/avatars",
            "backend/uploads/avatars",
            "DocSachOnlineProject/backend/uploads/avatars",
            "F:/DO AN CHUYEN NGANH/DocSachOnlineProject/backend/uploads/avatars"
    };

    private record ResolvedPdf(File localFile, String remoteUrl, String fileName) {}

    /**
     * Kiểm tra sự tồn tại thực tế của tệp PDF gắn với chương sách (trả 404 JSON nếu thiếu tệp).
     */
    @GetMapping("/check/{chapterId}")
    public ApiResponse<Map<String, Object>> checkPdf(@PathVariable Long chapterId) {
        ResolvedPdf resolved = resolveChapterPdf(chapterId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("available", true);
        data.put("source", resolved.localFile() != null ? "LOCAL" : "REMOTE");
        data.put("fileName", resolved.fileName());
        data.put("pdfUrl", resolved.remoteUrl() != null
                ? resolved.remoteUrl()
                : "http://localhost:" + serverPort + "/api/pdf/view/" + chapterId);
        if (resolved.localFile() != null) {
            data.put("fileSizeBytes", resolved.localFile().length());
        }
        return ApiResponse.ok("Tệp PDF hợp lệ và sẵn sàng hiển thị", data);
    }

    /**
     * Xem PDF theo ID chương sách. Nếu không có tệp PDF thật trên đĩa hoặc Cloudflare R2 sẽ báo lỗi 404 (không tự sinh PDF giả).
     */
    @GetMapping("/view/{chapterId}")
    public ResponseEntity<Resource> viewPdf(@PathVariable Long chapterId) {
        ResolvedPdf resolved = resolveChapterPdf(chapterId);
        if (resolved.localFile() != null) {
            log.info("Phục vụ file PDF thật từ view: {} ({} MB)",
                    resolved.localFile().getAbsolutePath(),
                    resolved.localFile().length() / (1024 * 1024.0));
            Resource resource = new FileSystemResource(resolved.localFile());
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resolved.localFile().getName() + "\"")
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(resource);
        }
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(resolved.remoteUrl()))
                .build();
    }

    /**
     * Tải hoặc stream trực tiếp file PDF theo tên file (Hỗ trợ cả /file/{filename} và /file/**).
     * Trả về 404 JSON nếu không tìm thấy tệp trên ổ đĩa lẫn Cloudflare R2.
     */
    @GetMapping(value = {"/file/{filename}", "/file/**"})
    public ResponseEntity<Resource> streamPdfFile(@PathVariable(required = false) String filename, HttpServletRequest request) {
        String targetFilename = sanitizeFilename(resolveFilename(filename, request, "/api/pdf/file/"));
        if (targetFilename == null) {
            throw new ResourceNotFoundException("Tệp PDF", "tên tệp", String.valueOf(filename));
        }

        File file = findFile(targetFilename, PDF_DIRECTORIES);
        if (file != null && file.exists() && file.length() > 0) {
            log.info("Phục vụ file PDF thật: {} ({} MB)", file.getAbsolutePath(), file.length() / (1024 * 1024.0));
            Resource resource = new FileSystemResource(file);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getName() + "\"")
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(resource);
        }

        if (r2PublicUrl != null && !r2PublicUrl.isBlank()) {
            String r2Url = buildR2Url("pdfs", targetFilename);
            if (remoteUrlExists(r2Url)) {
                return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(r2Url)).build();
            }
        }

        log.warn("Không tìm thấy file PDF trên ổ cứng hoặc Cloudflare R2: {}", targetFilename);
        throw new ResourceNotFoundException("Tệp PDF không tồn tại trên hệ thống lưu trữ", "tên tệp", targetFilename);
    }

    /**
     * Lấy ảnh bìa sách theo tên file (Hỗ trợ cả /cover/{filename} và /cover/**)
     */
    @GetMapping(value = {"/cover/{filename}", "/cover/**"})
    public ResponseEntity<Resource> viewCover(@PathVariable(required = false) String filename, HttpServletRequest request) {
        String targetFilename = sanitizeFilename(resolveFilename(filename, request, "/api/pdf/cover/"));
        if (targetFilename == null) {
            throw new ResourceNotFoundException("Ảnh bìa", "tên tệp", String.valueOf(filename));
        }

        File file = findFile(targetFilename, COVER_DIRECTORIES);
        if (file != null && file.exists()) {
            Resource resource = new FileSystemResource(file);
            String contentType = "image/jpeg";
            String lower = targetFilename.toLowerCase();
            if (lower.endsWith(".png")) contentType = "image/png";
            else if (lower.endsWith(".webp")) contentType = "image/webp";

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, contentType)
                    .body(resource);
        }

        if (r2PublicUrl != null && !r2PublicUrl.isBlank()) {
            String r2Url = buildR2Url("covers", targetFilename);
            if (remoteUrlExists(r2Url)) {
                return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(r2Url)).build();
            }
        }

        throw new ResourceNotFoundException("Ảnh bìa không tồn tại trên hệ thống lưu trữ", "tên tệp", targetFilename);
    }

    /**
     * Lấy ảnh đại diện người dùng theo tên file (dự phòng khi lưu cục bộ)
     */
    @GetMapping(value = {"/avatar/{filename}", "/avatar/**"})
    public ResponseEntity<Resource> viewAvatar(@PathVariable(required = false) String filename, HttpServletRequest request) {
        String targetFilename = sanitizeFilename(resolveFilename(filename, request, "/api/pdf/avatar/"));
        if (targetFilename == null) {
            throw new ResourceNotFoundException("Ảnh đại diện", "tên tệp", String.valueOf(filename));
        }

        File file = findFile(targetFilename, AVATAR_DIRECTORIES);
        if (file != null && file.exists()) {
            Resource resource = new FileSystemResource(file);
            String contentType = "image/jpeg";
            String lower = targetFilename.toLowerCase();
            if (lower.endsWith(".png")) contentType = "image/png";
            else if (lower.endsWith(".webp")) contentType = "image/webp";
            else if (lower.endsWith(".gif")) contentType = "image/gif";

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, contentType)
                    .body(resource);
        }

        if (r2PublicUrl != null && !r2PublicUrl.isBlank()) {
            String r2Url = buildR2Url("avatars", targetFilename);
            if (remoteUrlExists(r2Url)) {
                return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(r2Url)).build();
            }
        }

        throw new ResourceNotFoundException("Ảnh đại diện không tồn tại trên hệ thống lưu trữ", "tên tệp", targetFilename);
    }

    private ResolvedPdf resolveChapterPdf(Long chapterId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chương sách", "ID", chapterId));

        String pdfUrl = chapter.getPdfFileUrl();
        if (pdfUrl == null || pdfUrl.isBlank()) {
            throw new ResourceNotFoundException(
                    "Chương sách này chưa được đính kèm tệp PDF",
                    "chapterId",
                    chapterId
            );
        }

        String trimmedUrl = pdfUrl.trim();
        if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
            if (!remoteUrlExists(trimmedUrl)) {
                log.warn("URL PDF không tồn tại hoặc không truy cập được cho chapter {}: {}", chapterId, trimmedUrl);
                throw new ResourceNotFoundException(
                        "Tệp PDF của chương này không tồn tại hoặc đã bị gỡ khỏi máy chủ lưu trữ",
                        "chapterId",
                        chapterId
                );
            }
            return new ResolvedPdf(null, trimmedUrl, extractFilename(trimmedUrl));
        }

        String filename = sanitizeFilename(extractFilename(trimmedUrl));
        if (filename == null) {
            throw new ResourceNotFoundException("Đường dẫn tệp PDF không hợp lệ", "chapterId", chapterId);
        }

        File realFile = findFile(filename, PDF_DIRECTORIES);
        if (realFile != null && realFile.exists() && realFile.length() > 0) {
            return new ResolvedPdf(realFile, null, realFile.getName());
        }

        if (r2PublicUrl != null && !r2PublicUrl.isBlank()) {
            String r2Url = buildR2Url("pdfs", filename);
            if (remoteUrlExists(r2Url)) {
                return new ResolvedPdf(null, r2Url, filename);
            }
        }

        log.warn("Thiếu file PDF cho chapter {} (file '{}'): không tìm thấy trên ổ đĩa lẫn Cloudflare R2", chapterId, filename);
        throw new ResourceNotFoundException(
                "Không tìm thấy tệp PDF '" + filename + "' trên máy chủ hoặc Cloudflare R2",
                "chapterId",
                chapterId
        );
    }

    private boolean remoteUrlExists(String url) {
        try {
            URI uri = URI.create(url);
            HttpRequest headReq = HttpRequest.newBuilder()
                    .uri(uri)
                    .header("User-Agent", "DocSachOnline/1.0")
                    .method("HEAD", HttpRequest.BodyPublishers.noBody())
                    .timeout(Duration.ofSeconds(6))
                    .build();
            HttpResponse<Void> headResp = httpClient.send(headReq, HttpResponse.BodyHandlers.discarding());
            int code = headResp.statusCode();
            if (code >= 200 && code < 300) {
                return true;
            }
            if (code == 405 || code == 501) {
                HttpRequest rangeReq = HttpRequest.newBuilder()
                        .uri(uri)
                        .header("User-Agent", "DocSachOnline/1.0")
                        .header("Range", "bytes=0-0")
                        .GET()
                        .timeout(Duration.ofSeconds(6))
                        .build();
                HttpResponse<Void> rangeResp = httpClient.send(rangeReq, HttpResponse.BodyHandlers.discarding());
                int rangeCode = rangeResp.statusCode();
                return rangeCode >= 200 && rangeCode < 300;
            }
            return false;
        } catch (Exception e) {
            log.warn("Kiểm tra tồn tại URL PDF thất bại ({}): {}", url, e.getMessage());
            return false;
        }
    }

    private String buildR2Url(String folder, String filename) {
        String base = r2PublicUrl.endsWith("/") ? r2PublicUrl.substring(0, r2PublicUrl.length() - 1) : r2PublicUrl;
        String encoded = URLEncoder.encode(filename, StandardCharsets.UTF_8).replace("+", "%20");
        return base + "/" + folder + "/" + encoded;
    }

    private String resolveFilename(String pathVariable, HttpServletRequest request, String prefix) {
        String name = pathVariable;
        if (name == null || name.isBlank()) {
            String uri = request.getRequestURI();
            int idx = uri.indexOf(prefix);
            if (idx >= 0) {
                name = uri.substring(idx + prefix.length());
            }
        }
        if (name != null) {
            try {
                name = URLDecoder.decode(name, StandardCharsets.UTF_8);
            } catch (Exception ignored) {}
            int qIdx = name.indexOf('?');
            if (qIdx >= 0) {
                name = name.substring(0, qIdx);
            }
        }
        return name;
    }

    private String extractFilename(String urlOrPath) {
        if (urlOrPath == null) return "";
        try {
            urlOrPath = URLDecoder.decode(urlOrPath, StandardCharsets.UTF_8);
        } catch (Exception ignored) {}
        int qIdx = urlOrPath.indexOf('?');
        if (qIdx >= 0) {
            urlOrPath = urlOrPath.substring(0, qIdx);
        }
        int lastSlash = Math.max(urlOrPath.lastIndexOf('/'), urlOrPath.lastIndexOf('\\'));
        if (lastSlash >= 0 && lastSlash < urlOrPath.length() - 1) {
            return urlOrPath.substring(lastSlash + 1);
        }
        return urlOrPath;
    }

    private String sanitizeFilename(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        if (trimmed.contains("..") || trimmed.contains("/") || trimmed.contains("\\")) {
            return null;
        }
        return trimmed;
    }

    private File findFile(String filename, String[] searchDirs) {
        if (filename == null || filename.isBlank()) return null;
        for (String dir : searchDirs) {
            Path p = Paths.get(dir, filename);
            if (Files.exists(p) && Files.isRegularFile(p)) {
                return p.toFile();
            }
            try {
                File dirFile = new File(dir);
                if (dirFile.exists() && dirFile.isDirectory()) {
                    File[] matches = dirFile.listFiles((d, name) -> name.equalsIgnoreCase(filename));
                    if (matches != null && matches.length > 0 && matches[0].isFile()) {
                        return matches[0];
                    }
                }
            } catch (Exception ignored) {}
        }
        return null;
    }
}
