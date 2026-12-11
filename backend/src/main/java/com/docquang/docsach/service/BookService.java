package com.docquang.docsach.service;

import com.docquang.docsach.dto.BookDTO;
import com.docquang.docsach.dto.ChapterDTO;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Category;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.BookRepository;
import com.docquang.docsach.repository.CategoryRepository;
import com.docquang.docsach.repository.ChapterRepository;
import com.docquang.docsach.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("viewCount", "ratingAvg", "createdAt", "updatedAt", "title");

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final ChapterRepository chapterRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final OriginalMetadataService originalMetadataService;
    private final AdminService adminService;
    private final CloudflareR2Service cloudflareR2Service;

    /** Chủ sở hữu xóa sách cá nhân (riêng tư) của chính mình; Admin xóa được mọi sách. */
    @Transactional
    public void deleteOwnBook(Long id) {
        User currentUser = authService.getCurrentUser();
        if (currentUser == null) {
            throw new AuthenticationCredentialsNotFoundException("Vui lòng đăng nhập để thực hiện thao tác này");
        }
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", id));
        boolean isAdmin = "ROLE_ADMIN".equals(currentUser.getRole());
        boolean isOwner = currentUser.getUserId().equals(book.getCreatedBy());
        if (!isAdmin && !(isOwner && Boolean.TRUE.equals(book.getIsPersonal()))) {
            throw new AccessDeniedException("Bạn chỉ có thể xóa sách cá nhân của chính mình!");
        }
        adminService.deleteBookByAdmin(id);
    }

    public Page<Book> searchBooks(String keyword, String bookType, String categorySlug, int page, int size, String sortBy, String sortDir) {
        String kw = null;
        if (keyword != null && !keyword.trim().isEmpty()) {
            kw = "%" + keyword.trim().toLowerCase() + "%";
        }
        String bt = (bookType != null && !bookType.trim().isEmpty()) ? bookType.trim() : null;
        String cat = (categorySlug != null && !categorySlug.trim().isEmpty()) ? categorySlug.trim() : null;

        String safeSortBy = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "viewCount";
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(safeSortBy).descending() : Sort.by(safeSortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return bookRepository.searchBooks(kw, bt, cat, pageable);
    }

    public BookDTO.BookDetailResponse getBookDetailBySlug(String slug) {
        Book book = bookRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "slug", slug));

        validateBookAccess(book);
        return buildBookDetailResponse(book);
    }

    public BookDTO.BookDetailResponse getBookDetailById(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", id));

        validateBookAccess(book);
        return buildBookDetailResponse(book);
    }

    private void validateBookAccess(Book book) {
        if (Boolean.TRUE.equals(book.getIsPersonal())) {
            User currentUser = authService.getCurrentUser();
            if (currentUser == null) {
                throw new ResourceNotFoundException("Sách", "ID", book.getBookId());
            }
            boolean isOwner = currentUser.getUserId().equals(book.getCreatedBy());
            boolean isAdmin = "ROLE_ADMIN".equals(currentUser.getRole());
            if (!isOwner && !isAdmin) {
                throw new ResourceNotFoundException("Sách", "ID", book.getBookId());
            }
        }
    }

    private BookDTO.BookDetailResponse buildBookDetailResponse(Book book) {
        List<Chapter> chapters = chapterRepository.findByBookIdAndStatusOrderByChapterNumberAsc(book.getBookId(), "PUBLISHED");

        List<ChapterDTO.ChapterSummaryResponse> chapterSummaries = chapters.stream()
                .map(ch -> ChapterDTO.ChapterSummaryResponse.builder()
                        .chapterId(ch.getChapterId())
                        .chapterNumber(ch.getChapterNumber())
                        .title(ch.getTitle())
                        .status(ch.getStatus())
                        .viewCount(ch.getViewCount())
                        .createdAt(ch.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<String> categoryNames = book.getCategories().stream()
                .map(Category::getName)
                .collect(Collectors.toList());

        String uploaderName = "Quản Trị Viên Hệ Thống";
        String uploaderRole = "ROLE_ADMIN";
        boolean isUploaderAdmin = true;

        if (book.getCreatedBy() != null) {
            Optional<User> uploaderOpt = userRepository.findById(book.getCreatedBy());
            if (uploaderOpt.isPresent()) {
                User uploader = uploaderOpt.get();
                uploaderName = (uploader.getFullName() != null && !uploader.getFullName().trim().isEmpty())
                        ? uploader.getFullName() : uploader.getUsername();
                uploaderRole = uploader.getRole() != null ? uploader.getRole() : "ROLE_READER";
                isUploaderAdmin = "ROLE_ADMIN".equalsIgnoreCase(uploaderRole);
            }
        }

        return BookDTO.BookDetailResponse.builder()
                .bookId(book.getBookId())
                .title(book.getTitle())
                .slug(book.getSlug())
                .coverImage(book.getCoverImage())
                .summary(book.getSummary())
                .bookType(book.getBookType())
                .status(book.getStatus())
                .isPersonal(book.getIsPersonal())
                .allowDownload(book.getAllowDownload())
                .isScannedCopyright(book.getIsScannedCopyright())
                .originalAuthorName(book.getOriginalAuthorName())
                .originalPublisherName(book.getOriginalPublisherName())
                .createdBy(book.getCreatedBy())
                .uploaderName(uploaderName)
                .uploaderRole(uploaderRole)
                .isUploaderAdmin(isUploaderAdmin)
                .viewCount(book.getViewCount())
                .ratingAvg(book.getRatingAvg())
                .ratingCount(book.getRatingCount())
                .createdAt(book.getCreatedAt())
                .categories(categoryNames)
                .chapters(chapterSummaries)
                .build();
    }

    @Transactional
    public Book createBook(BookDTO.CreateBookRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn cần đăng nhập để tạo sách!");

        boolean isPersonal = Boolean.TRUE.equals(request.getIsPersonal());

        // BR07: Sách giấy scan hoặc sách có bản quyền bắt buộc phải khai báo Tác giả gốc và NXB gốc
        if ("PAPER_SCANNED".equals(request.getBookType()) || Boolean.TRUE.equals(request.getIsScannedCopyright())) {
            if (request.getOriginalAuthorName() == null || request.getOriginalAuthorName().isBlank()) {
                throw new IllegalArgumentException("Sách scan hoặc sách bản quyền bắt buộc phải khai báo Tên Tác giả gốc (BR07)!");
            }
            if (request.getOriginalPublisherName() == null || request.getOriginalPublisherName().isBlank()) {
                throw new IllegalArgumentException("Sách scan hoặc sách bản quyền bắt buộc phải khai báo Tên Nhà xuất bản gốc (BR07)!");
            }
        }

        // BR08: Sách cá nhân thì lưu DRAFT ngay, sách xuất bản công khai thì cần quyền Tác giả/Admin và chờ duyệt
        String initialStatus = "DRAFT";
        if (!isPersonal) {
            if (!"ROLE_AUTHOR".equals(user.getRole()) && !"ROLE_ADMIN".equals(user.getRole())) {
                throw new AccessDeniedException("Độc giả thông thường chỉ được tạo sách vào Tủ sách cá nhân. Vui lòng đăng ký Tác giả để xuất bản công khai (BR05, BR08)!");
            }
            initialStatus = "PENDING_APPROVAL"; // Chờ Admin kiểm duyệt
        }

        String slug = toSlug(request.getTitle()) + "-" + System.currentTimeMillis();

        Set<Category> categories = new HashSet<>();
        if (request.getCategoryIds() != null) {
            categories.addAll(categoryRepository.findAllById(request.getCategoryIds()));
        }

        Integer origAuthorId = originalMetadataService.resolveOrCreateAuthorId(request.getOriginalAuthorName());
        Integer origPublisherId = originalMetadataService.resolveOrCreatePublisherId(request.getOriginalPublisherName());

        Book book = Book.builder()
                .title(request.getTitle())
                .slug(slug)
                .summary(request.getSummary())
                .coverImage(request.getCoverImage())
                .bookType(request.getBookType())
                .status(initialStatus)
                .isPersonal(isPersonal)
                .allowDownload(request.getAllowDownload() != null ? request.getAllowDownload() : true)
                .isScannedCopyright(Boolean.TRUE.equals(request.getIsScannedCopyright()))
                .originalAuthorId(origAuthorId)
                .originalAuthorName(request.getOriginalAuthorName())
                .originalPublisherId(origPublisherId)
                .originalPublisherName(request.getOriginalPublisherName())
                .createdBy(user.getUserId())
                .categories(categories)
                .build();

        return bookRepository.save(book);
    }

    public List<Book> getMyPersonalBooks() {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");
        return bookRepository.findByCreatedByAndIsPersonal(user.getUserId(), true);
    }

    public List<Book> getMyAuthoredBooks() {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");
        return bookRepository.findByCreatedByAndIsPersonal(user.getUserId(), false);
    }

    // BR07, BR11: Gửi yêu cầu xuất bản sách
    @Transactional
    public Book requestPublish(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) {
            throw new BadRequestException("Bạn cần đăng nhập để thực hiện chức năng này.");
        }

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        // Kiểm tra quyền sở hữu sách (người tạo hoặc Admin)
        boolean isAdmin = "ROLE_ADMIN".equalsIgnoreCase(user.getRole());
        boolean isOwner = book.getCreatedBy() != null && book.getCreatedBy().equals(user.getUserId());
        if (!isAdmin && !isOwner) {
            throw new BadRequestException("Bạn không có quyền thao tác trên cuốn sách này.");
        }

        // BR11: Độc giả bị khóa chức năng Đăng tải xuất bản công khai
        if ("ROLE_READER".equalsIgnoreCase(user.getRole())) {
            throw new BadRequestException("Theo quy định BR11, tài khoản Độc giả không được phép yêu cầu xuất bản sách công khai. Vui lòng đăng ký nâng quyền Tác giả (UC16).");
        }

        book.setStatus("PENDING_APPROVAL");
        book.setIsPersonal(false);
        return bookRepository.save(book);
    }

    // Chủ sở hữu (Độc giả với sách cá nhân / Tác giả với sách của mình) hoặc Admin cập nhật thông tin sách
    @Transactional
    public Book updateBook(Long bookId, BookDTO.CreateBookRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) {
            throw new AuthenticationCredentialsNotFoundException("Bạn cần đăng nhập để chỉnh sửa sách!");
        }

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        boolean isAdmin = "ROLE_ADMIN".equalsIgnoreCase(user.getRole());
        boolean isOwner = book.getCreatedBy() != null && book.getCreatedBy().equals(user.getUserId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa cuốn sách này!");
        }

        String targetBookType = request.getBookType() != null ? request.getBookType() : book.getBookType();
        if ("PAPER_SCANNED".equals(targetBookType) || Boolean.TRUE.equals(request.getIsScannedCopyright())) {
            String origAuthor = request.getOriginalAuthorName() != null ? request.getOriginalAuthorName() : book.getOriginalAuthorName();
            String origPub = request.getOriginalPublisherName() != null ? request.getOriginalPublisherName() : book.getOriginalPublisherName();
            if (origAuthor == null || origAuthor.isBlank()) {
                throw new IllegalArgumentException("Sách scan hoặc sách bản quyền bắt buộc phải khai báo Tên Tác giả gốc (BR07)!");
            }
            if (origPub == null || origPub.isBlank()) {
                throw new IllegalArgumentException("Sách scan hoặc sách bản quyền bắt buộc phải khai báo Tên Nhà xuất bản gốc (BR07)!");
            }
        }

        book.setTitle(request.getTitle());
        if (request.getSummary() != null) book.setSummary(request.getSummary());
        String oldCover = book.getCoverImage();
        if (request.getCoverImage() != null && !request.getCoverImage().isBlank()) book.setCoverImage(request.getCoverImage());
        if (oldCover != null && !oldCover.equals(book.getCoverImage())
                && bookRepository.countByCoverImageAndBookIdNot(oldCover, book.getBookId()) == 0) {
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

        if (request.getCategoryIds() != null && !request.getCategoryIds().isEmpty()) {
            Set<Category> categories = new HashSet<>(categoryRepository.findAllById(request.getCategoryIds()));
            if (!categories.isEmpty()) {
                book.setCategories(categories);
            }
        }

        return bookRepository.save(book);
    }

    // Lấy toàn bộ danh sách chương (bao gồm cả chương chờ duyệt/nháp/từ chối) cho Chủ sở hữu sách hoặc Admin quản lý
    public List<ChapterDTO.ChapterSummaryResponse> getManageableChapters(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) {
            throw new AuthenticationCredentialsNotFoundException("Bạn cần đăng nhập để quản lý chương!");
        }

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        boolean isAdmin = "ROLE_ADMIN".equalsIgnoreCase(user.getRole());
        boolean isOwner = book.getCreatedBy() != null && book.getCreatedBy().equals(user.getUserId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("Bạn không có quyền quản lý danh sách chương của cuốn sách này!");
        }

        return chapterRepository.findByBookIdOrderByChapterNumberAsc(bookId).stream()
                .map(ch -> ChapterDTO.ChapterSummaryResponse.builder()
                        .chapterId(ch.getChapterId())
                        .chapterNumber(ch.getChapterNumber())
                        .title(ch.getTitle())
                        .status(ch.getStatus())
                        .viewCount(ch.getViewCount())
                        .createdAt(ch.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    private String toSlug(String input) {
        if (input == null) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        String result = pattern.matcher(normalized).replaceAll("")
                .replace("đ", "d").replace("Đ", "D")
                .replaceAll("[^a-zA-Z0-9\\s-]", "").trim().toLowerCase();
        return result.replaceAll("[\\s-]+", "-");
    }
}
