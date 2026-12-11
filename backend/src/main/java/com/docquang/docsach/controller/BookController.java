package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.BookDTO;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.service.BookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/books")
@RequiredArgsConstructor
public class BookController {

    private final BookService bookService;

    // API tìm kiếm, phân trang và lọc sách
    @GetMapping
    public ApiResponse<Page<Book>> searchBooks(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String bookType,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "viewCount") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Page<Book> books = bookService.searchBooks(keyword, bookType, category, page, size, sortBy, sortDir);
        return ApiResponse.ok(books);
    }

    // API xem chi tiết sách theo slug (kèm danh mục và danh sách chương)
    @GetMapping("/{slug}")
    public ApiResponse<BookDTO.BookDetailResponse> getBookBySlug(@PathVariable String slug) {
        return ApiResponse.ok(bookService.getBookDetailBySlug(slug));
    }

    // API xem chi tiết sách theo ID
    @GetMapping("/id/{id}")
    public ApiResponse<BookDTO.BookDetailResponse> getBookById(@PathVariable Long id) {
        return ApiResponse.ok(bookService.getBookDetailById(id));
    }

    // API tạo sách mới (Cá nhân hoặc Xuất bản)
    @PostMapping
    public ApiResponse<Book> createBook(@Valid @RequestBody BookDTO.CreateBookRequest request) {
        Book book = bookService.createBook(request);
        String msg = Boolean.TRUE.equals(request.getIsPersonal()) ?
                "Đã lưu sách vào Tủ sách cá nhân thành công" :
                "Đã gửi yêu cầu xuất bản sách, vui lòng chờ Quản trị viên duyệt";
        return ApiResponse.ok(msg, book);
    }

    // Lấy danh sách sách trong Tủ sách cá nhân của tôi (BR06)
    @GetMapping("/my-personal")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Book>> getMyPersonalBooks() {
        return ApiResponse.ok(bookService.getMyPersonalBooks());
    }

    // Lấy danh sách sách do tôi sáng tác/đăng tải (Tác giả)
    @GetMapping("/my-authored")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Book>> getMyAuthoredBooks() {
        return ApiResponse.ok(bookService.getMyAuthoredBooks());
    }

    // BR07: Gửi yêu cầu xuất bản sách
    @PutMapping("/{id}/publish")
    public ApiResponse<Book> requestPublish(@PathVariable Long id) {
        return ApiResponse.ok("Đã gửi yêu cầu xuất bản sách, vui lòng chờ duyệt", bookService.requestPublish(id));
    }

    // Chủ sở hữu sách hoặc Admin cập nhật thông tin sách
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Book> updateBook(@PathVariable Long id, @Valid @RequestBody BookDTO.CreateBookRequest request) {
        return ApiResponse.ok("Đã cập nhật thông tin tác phẩm thành công", bookService.updateBook(id, request));
    }

    // Chủ sở hữu xóa sách cá nhân của mình (hoặc Admin)
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> deleteBook(@PathVariable Long id) {
        bookService.deleteOwnBook(id);
        return ApiResponse.ok("Đã xóa sách thành công", null);
    }

    // Lấy toàn bộ danh sách chương của sách để chủ sở hữu / Admin quản lý (thêm, sửa, xóa)
    @GetMapping("/{id}/chapters/manage")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<com.docquang.docsach.dto.ChapterDTO.ChapterSummaryResponse>> getManageableChapters(@PathVariable Long id) {
        return ApiResponse.ok(bookService.getManageableChapters(id));
    }
}
