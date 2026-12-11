package com.docquang.docsach.service;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.docquang.docsach.dto.BookDTO;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Category;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.entity.Report;
import com.docquang.docsach.entity.SystemConfig;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.AuthorRequestRepository;
import com.docquang.docsach.repository.BookRepository;
import com.docquang.docsach.repository.CategoryRepository;
import com.docquang.docsach.repository.ChapterRepository;
import com.docquang.docsach.repository.CommentRepository;
import com.docquang.docsach.repository.FavoriteRepository;
import com.docquang.docsach.repository.ReadingHistoryRepository;
import com.docquang.docsach.repository.ReportRepository;
import com.docquang.docsach.repository.ReviewRepository;
import com.docquang.docsach.repository.SystemConfigRepository;
import com.docquang.docsach.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;
    private final AuthorRequestRepository authorRequestRepository;
    private final CommentRepository commentRepository;
    private final ReadingHistoryRepository readingHistoryRepository;
    private final FavoriteRepository favoriteRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ReportRepository reportRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final AuthService authService;
    private final CloudflareR2Service cloudflareR2Service;
    private final NotificationService notificationService;
    private final OriginalMetadataService originalMetadataService;

    // --- QUẢN LÝ NGƯỜI DÙNG TOÀN HỆ THỐNG (UC25A, UC25B) ---
    public Page<User> getUsers(String keyword, String role, String status, int page, int size) {
        String kw = (keyword != null && !keyword.trim().isEmpty()) ? "%" + keyword.trim().toLowerCase() + "%" : null;
        String r = (role != null && !role.trim().isEmpty() && !"ALL".equalsIgnoreCase(role)) ? role.trim() : null;
        String s = (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status)) ? status.trim() : null;

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.searchUsers(kw, r, s, pageable);
    }

    @Transactional
    public User updateUserStatus(Long userId, String status) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "ID", userId));

        User currentUser = authService.getCurrentUser();
        if (currentUser != null && currentUser.getUserId().equals(userId) && "BANNED".equalsIgnoreCase(status)) {
            throw new IllegalArgumentException("Quản trị viên không thể tự khóa tài khoản của chính mình!");
        }

        user.setStatus(status.toUpperCase());
        return userRepository.save(user);
    }

    @Transactional
    public User updateUserRole(Long userId, String role) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "ID", userId));

        String upperRole = role.toUpperCase();
        if (!upperRole.startsWith("ROLE_")) {
            upperRole = "ROLE_" + upperRole;
        }

        user.setRole(upperRole);
        return userRepository.save(user);
    }

    // --- QUẢN LÝ KHO SÁCH TOÀN HỆ THỐNG (UC26 - FULL CRUD) ---
    public Page<Book> getAllBooks(String keyword, String bookType, String status, String categorySlug, int page, int size) {
        String kw = (keyword != null && !keyword.trim().isEmpty()) ? "%" + keyword.trim().toLowerCase() + "%" : null;
        String bt = (bookType != null && !bookType.trim().isEmpty() && !"ALL".equalsIgnoreCase(bookType)) ? bookType.trim() : null;
        String st = (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status)) ? status.trim() : null;
        String cat = (categorySlug != null && !categorySlug.trim().isEmpty() && !"ALL".equalsIgnoreCase(categorySlug)) ? categorySlug.trim() : null;

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return bookRepository.adminSearchBooks(kw, bt, st, cat, pageable);
    }

    @Transactional
    public Book createBookByAdmin(BookDTO.CreateBookRequest request) {
        User admin = authService.getCurrentUser();
        Long adminId = admin != null ? admin.getUserId() : 1L;

        String baseSlug = toSlug(request.getTitle());
        String slug = baseSlug;
        int count = 1;
        while (bookRepository.findBySlug(slug).isPresent()) {
            slug = baseSlug + "-" + count++;
        }

        Set<Category> categories = new HashSet<>();
        if (request.getCategoryIds() != null && !request.getCategoryIds().isEmpty()) {
            categories.addAll(categoryRepository.findAllById(request.getCategoryIds()));
        }

        String origAuthorName = request.getOriginalAuthorName() != null ? request.getOriginalAuthorName() : "Nhiều tác giả";
        Integer origAuthorId = originalMetadataService.resolveOrCreateAuthorId(origAuthorName);
        Integer origPublisherId = originalMetadataService.resolveOrCreatePublisherId(request.getOriginalPublisherName());

        Book book = Book.builder()
                .title(request.getTitle())
                .slug(slug)
                .coverImage(request.getCoverImage())
                .summary(request.getSummary())
                .bookType(request.getBookType())
                .status("PUBLISHED") // Admin tạo thì công khai ngay
                .isPersonal(false)
                .allowDownload(request.getAllowDownload() != null ? request.getAllowDownload() : true)
                .isScannedCopyright(request.getIsScannedCopyright() != null ? request.getIsScannedCopyright() : false)
                .originalAuthorId(origAuthorId)
                .originalAuthorName(origAuthorName)
                .originalPublisherId(origPublisherId)
                .originalPublisherName(request.getOriginalPublisherName())
                .createdBy(adminId)
                .categories(categories)
                .build();

        return bookRepository.save(book);
    }

    @Transactional
    public Book updateBookByAdmin(Long bookId, BookDTO.CreateBookRequest request) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        book.setTitle(request.getTitle());
        book.setSummary(request.getSummary());
        String oldCover = book.getCoverImage();
        if (request.getCoverImage() != null) book.setCoverImage(request.getCoverImage());
        if (oldCover != null && !oldCover.equals(book.getCoverImage())
                && bookRepository.countByCoverImageAndBookIdNot(oldCover, bookId) == 0) {
            cloudflareR2Service.deleteAfterCommit(java.util.List.of(oldCover));
        }
        if (request.getBookType() != null) book.setBookType(request.getBookType());
        if (request.getAllowDownload() != null) book.setAllowDownload(request.getAllowDownload());
        if (request.getOriginalAuthorName() != null) {
            book.setOriginalAuthorName(request.getOriginalAuthorName());
            book.setOriginalAuthorId(originalMetadataService.resolveOrCreateAuthorId(request.getOriginalAuthorName()));
        }
        if (request.getOriginalPublisherName() != null) {
            book.setOriginalPublisherName(request.getOriginalPublisherName());
            book.setOriginalPublisherId(originalMetadataService.resolveOrCreatePublisherId(request.getOriginalPublisherName()));
        }

        if (request.getCategoryIds() != null) {
            Set<Category> categories = new HashSet<>(categoryRepository.findAllById(request.getCategoryIds()));
            book.setCategories(categories);
        }

        return bookRepository.save(book);
    }

    @Transactional
    public void deleteBookByAdmin(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        // Gom link tệp trên R2 (bỏ qua tệp còn được sách khác dùng chung) để dọn sau khi xóa DB thành công
        java.util.Set<String> filesToDelete = new java.util.HashSet<>();
        String cover = book.getCoverImage();
        if (cover != null && !cover.isBlank() && bookRepository.countByCoverImageAndBookIdNot(cover, bookId) == 0) {
            filesToDelete.add(cover);
        }
        for (Chapter ch : chapterRepository.findByBookIdOrderByChapterNumberAsc(bookId)) {
            String pdf = ch.getPdfFileUrl();
            if (pdf != null && !pdf.isBlank() && chapterRepository.countByPdfFileUrlAndBookIdNot(pdf, bookId) == 0) {
                filesToDelete.add(pdf);
            }
        }

        // Xóa dữ liệu phụ thuộc trước khi xóa đầu sách để tránh xung đột khóa ngoại trong CSDL
        book.getCategories().clear();
        bookRepository.flush();

        commentRepository.clearParentByBookId(bookId);
        commentRepository.deleteByBookId(bookId);
        readingHistoryRepository.deleteByBookId(bookId);
        favoriteRepository.deleteByBookId(bookId);
        reviewRepository.deleteByBookId(bookId);
        chapterRepository.deleteByBookId(bookId);

        bookRepository.delete(book);

        cloudflareR2Service.deleteAfterCommit(filesToDelete);
    }

    private String toSlug(String input) {
        if (input == null) return "";
        String nowhitespace = Pattern.compile("\\s+").matcher(input).replaceAll("-");
        String normalized = Normalizer.normalize(nowhitespace, Normalizer.Form.NFD);
        String slug = Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("");
        slug = slug.toLowerCase().replaceAll("[^a-z0-9-]", "").replaceAll("-+", "-");
        return slug.replaceAll("^-|-$", "");
    }

    // --- KIỂM DUYỆT SÁCH & CHƯƠNG (BR08) ---
    public List<Book> getPendingBooks() {
        return bookRepository.findByStatus("PENDING_APPROVAL");
    }

    public List<Map<String, Object>> getPendingChapters() {
        List<Chapter> chapters = chapterRepository.findByStatusOrderByCreatedAtDesc("PENDING_APPROVAL");
        List<Map<String, Object>> result = new java.util.ArrayList<>();
        for (Chapter ch : chapters) {
            Map<String, Object> item = new HashMap<>();
            item.put("chapterId", ch.getChapterId());
            item.put("bookId", ch.getBookId());
            item.put("chapterNumber", ch.getChapterNumber());
            item.put("title", ch.getTitle());
            item.put("status", ch.getStatus());
            item.put("createdAt", ch.getCreatedAt());

            Book book = bookRepository.findById(ch.getBookId()).orElse(null);
            if (book != null) {
                item.put("bookTitle", book.getTitle());
                item.put("bookSlug", book.getSlug());
                item.put("bookType", book.getBookType());
                if (book.getCreatedBy() != null) {
                    userRepository.findById(book.getCreatedBy()).ifPresent(u ->
                            item.put("authorName", (u.getFullName() != null && !u.getFullName().isBlank()) ? u.getFullName() : u.getUsername())
                    );
                }
            }
            result.add(item);
        }
        return result;
    }

    @Transactional
    public Book reviewBook(Long bookId, String status) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));
        String normalized = status != null ? status.trim().toUpperCase() : "";
        if (!Set.of("PUBLISHED", "REJECTED", "HIDDEN").contains(normalized)) {
            throw new BadRequestException("Trạng thái duyệt sách không hợp lệ: " + status);
        }
        book.setStatus(normalized);
        Book saved = bookRepository.save(book);
        if (saved.getCreatedBy() != null) {
            if ("PUBLISHED".equals(normalized)) {
                notificationService.sendNotification(
                        saved.getCreatedBy(),
                        "Tác phẩm đã được duyệt xuất bản",
                        "Cuốn sách '" + saved.getTitle() + "' đã được Quản trị viên phê duyệt và hiển thị công khai trên thư viện.",
                        "/book/" + saved.getSlug()
                );
            } else if ("REJECTED".equals(normalized)) {
                notificationService.sendNotification(
                        saved.getCreatedBy(),
                        "Tác phẩm chưa được duyệt xuất bản",
                        "Cuốn sách '" + saved.getTitle() + "' đã bị từ chối kiểm duyệt. Bạn có thể chỉnh sửa lại trong Bàn sáng tác.",
                        "/author/studio"
                );
            } else if ("HIDDEN".equals(normalized)) {
                notificationService.sendNotification(
                        saved.getCreatedBy(),
                        "Tác phẩm đã bị tạm ẩn",
                        "Cuốn sách '" + saved.getTitle() + "' đã được Quản trị viên chuyển sang trạng thái tạm ẩn.",
                        "/author/studio"
                );
            }
        }
        return saved;
    }

    @Transactional
    public Chapter reviewChapter(Long chapterId, String status) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chương", "ID", chapterId));
        String normalized = status != null ? status.trim().toUpperCase() : "";
        if (!Set.of("PUBLISHED", "REJECTED").contains(normalized)) {
            throw new BadRequestException("Trạng thái duyệt chương chỉ chấp nhận PUBLISHED hoặc REJECTED.");
        }
        chapter.setStatus(normalized);
        Chapter saved = chapterRepository.save(chapter);

        if (saved.getBookId() != null) {
            bookRepository.findById(saved.getBookId()).ifPresent(b -> {
                if (b.getCreatedBy() != null) {
                    if ("PUBLISHED".equals(normalized)) {
                        notificationService.sendNotification(
                                b.getCreatedBy(),
                                "Chương mới đã được phê duyệt",
                                "Chương '" + saved.getTitle() + "' của sách '" + b.getTitle() + "' đã được xuất bản công khai.",
                                "/read/" + saved.getChapterId()
                        );
                    } else {
                        notificationService.sendNotification(
                                b.getCreatedBy(),
                                "Chương sách chưa được phê duyệt",
                                "Chương '" + saved.getTitle() + "' của sách '" + b.getTitle() + "' đã bị từ chối. Vui lòng kiểm tra và chỉnh sửa lại.",
                                "/author/studio"
                        );
                    }
                }
            });
        }
        return saved;
    }

    // --- XỬ LÝ BÁO CÁO VI PHẠM (BR15) ---
    public List<Report> getPendingReports() {
        return reportRepository.findByStatusOrderByCreatedAtDesc("PENDING_REVIEW");
    }

    @Transactional
    public Report resolveReport(Long reportId, String status, String note) {
        User admin = authService.getCurrentUser();
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new com.docquang.docsach.exception.ResourceNotFoundException("Báo cáo", "ID", reportId));

        report.setStatus(status); // 'RESOLVED', 'DISMISSED'
        report.setAdminNote(note);
        report.setResolvedBy(admin != null ? admin.getUserId() : null);
        report.setResolvedAt(LocalDateTime.now());

        Report saved = reportRepository.save(report);
        if (saved.getReporterId() != null) {
            String noteSuffix = (note != null && !note.isBlank()) ? " Ghi chú: " + note : "";
            notificationService.sendNotification(
                    saved.getReporterId(),
                    "Báo cáo vi phạm #" + saved.getReportId() + " đã được xử lý",
                    "Quản trị viên đã cập nhật trạng thái báo cáo của bạn sang " + status + "." + noteSuffix,
                    "/"
            );
        }
        return saved;
    }

    // --- BÁO CÁO THỐNG KÊ DASHBOARD (BR19) ---
    public Map<String, Object> getDashboardStats() {
        int pendingReportsCount = reportRepository.findByStatusOrderByCreatedAtDesc("PENDING_REVIEW").size();
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalBooks", bookRepository.count());
        stats.put("totalUsers", userRepository.count());
        stats.put("totalChapters", chapterRepository.count());
        stats.put("pendingBooks", bookRepository.findByStatus("PENDING_APPROVAL").size());
        stats.put("pendingChapters", chapterRepository.countByStatus("PENDING_APPROVAL"));
        stats.put("pendingAuthors", authorRequestRepository.findByStatusOrderByCreatedAtDesc("PENDING").size());
        stats.put("pendingReports", pendingReportsCount);
        stats.put("totalReports", pendingReportsCount);
        return stats;
    }

    // --- CHẾ ĐỘ BẢO TRÌ (BR17) ---
    public boolean isMaintenanceMode() {
        return systemConfigRepository.findById("MAINTENANCE_MODE")
                .map(s -> "true".equalsIgnoreCase(s.getConfigValue()))
                .orElse(false);
    }

    @Transactional
    public void setMaintenanceMode(boolean enable) {
        SystemConfig setting = systemConfigRepository.findById("MAINTENANCE_MODE")
                .orElse(SystemConfig.builder()
                        .configKey("MAINTENANCE_MODE")
                        .description("Chế độ bảo trì hệ thống toàn cục")
                        .build());

        setting.setConfigValue(enable ? "true" : "false");
        systemConfigRepository.save(setting);
    }

    // Chức năng Di chuyển kho lưu trữ sang Cloudflare R2 Object Storage
    @Transactional
    public Map<String, Object> migrateStorageToR2() {
        int coversUploaded = 0;
        int pdfsUploaded = 0;
        java.nio.file.Path rootPath = java.nio.file.Paths.get("uploads");
        if (!rootPath.toFile().exists()) {
            rootPath = java.nio.file.Paths.get("DocSachOnlineProject", "backend", "uploads");
        }

        // 1. Đồng bộ toàn bộ Ảnh Bìa (Covers)
        List<Book> books = bookRepository.findAll();
        for (Book book : books) {
            String cover = book.getCoverImage();
            if (cover != null && !cover.contains("pub-84ad95dcb9034de79f4ebf9e6352a8ef.r2.dev")) {
                if (cover.startsWith("/covers/")) {
                    String filename = cover.substring("/covers/".length());
                    java.io.File file = rootPath.resolve("covers").resolve(filename).toFile();
                    if (file.exists()) {
                        try {
                            String newUrl = cloudflareR2Service.uploadLocalFile(file, "covers/" + filename, "image/jpeg");
                            book.setCoverImage(newUrl);
                            bookRepository.save(book);
                            coversUploaded++;
                        } catch (Exception e) {
                            System.err.println("Lỗi upload cover " + filename + ": " + e.getMessage());
                        }
                    }
                } else if (cover.startsWith("http://") || cover.startsWith("https://")) {
                    try {
                        java.net.URL url = new java.net.URI(cover).toURL();
                        java.net.URLConnection conn = url.openConnection();
                        conn.setRequestProperty("User-Agent", "Mozilla/5.0");
                        try (java.io.InputStream in = conn.getInputStream()) {
                            byte[] bytes = in.readAllBytes();
                            String ext = ".jpg";
                            String key = "covers/text_" + (book.getSlug() != null ? book.getSlug() : book.getBookId()) + ext;
                            java.io.File tempFile = java.io.File.createTempFile("cover_", ext);
                            java.nio.file.Files.write(tempFile.toPath(), bytes);
                            String newUrl = cloudflareR2Service.uploadLocalFile(tempFile, key, "image/jpeg");
                            tempFile.delete();
                            book.setCoverImage(newUrl);
                            bookRepository.save(book);
                            coversUploaded++;
                        }
                    } catch (Exception e) {
                        System.err.println("Lỗi đồng bộ cover từ URL " + cover + ": " + e.getMessage());
                    }
                }
            }
        }

        // 2. Đồng bộ toàn bộ Sách Scan PDF
        List<Chapter> chapters = chapterRepository.findAll();
        for (Chapter chapter : chapters) {
            String pdfUrl = chapter.getPdfFileUrl();
            if (pdfUrl != null && !pdfUrl.contains("pub-84ad95dcb9034de79f4ebf9e6352a8ef.r2.dev") && (pdfUrl.contains(".pdf") || pdfUrl.contains("/pdfs/"))) {
                String filename = pdfUrl;
                int lastSlash = Math.max(filename.lastIndexOf('/'), filename.lastIndexOf('\\'));
                if (lastSlash >= 0 && lastSlash < filename.length() - 1) {
                    filename = filename.substring(lastSlash + 1);
                }
                java.io.File file = rootPath.resolve("pdfs").resolve(filename).toFile();
                if (file.exists()) {
                    try {
                        String newUrl = cloudflareR2Service.uploadLocalFile(file, "pdfs/" + filename, "application/pdf");
                        chapter.setPdfFileUrl(newUrl);
                        chapterRepository.save(chapter);
                        pdfsUploaded++;
                    } catch (Exception e) {
                        System.err.println("Lỗi upload PDF " + filename + ": " + e.getMessage());
                    }
                }
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("status", "SUCCESS");
        result.put("coversMigrated", coversUploaded);
        result.put("pdfsMigrated", pdfsUploaded);
        result.put("message", "Đã di chuyển thành công toàn bộ ảnh và file PDF lên Cloudflare R2!");
        return result;
    }
}
