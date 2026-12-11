package com.docquang.docsach.controller;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.BookDTO;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.entity.Report;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.service.AdminService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final com.docquang.docsach.service.CategoryService categoryService;

    // Thống kê số liệu hệ thống
    @GetMapping("/stats")
    public ApiResponse<Map<String, Object>> getStats() {
        return ApiResponse.ok(adminService.getDashboardStats());
    }

    // --- QUẢN LÝ NGƯỜI DÙNG (UC25A, UC25B) ---
    @GetMapping("/users")
    public ApiResponse<Page<User>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ApiResponse.ok(adminService.getUsers(keyword, role, status, page, size));
    }

    @PutMapping("/users/{id}/status")
    public ApiResponse<User> updateUserStatus(@PathVariable Long id, @RequestParam String status) {
        return ApiResponse.ok("Đã cập nhật trạng thái người dùng thành công", adminService.updateUserStatus(id, status));
    }

    @PutMapping("/users/{id}/role")
    public ApiResponse<User> updateUserRole(@PathVariable Long id, @RequestParam String role) {
        return ApiResponse.ok("Đã cập nhật vai trò phân quyền thành công", adminService.updateUserRole(id, role));
    }

    // --- QUẢN LÝ KHO SÁCH HỆ THỐNG - CRUD (UC26) ---
    @GetMapping("/books")
    public ApiResponse<Page<Book>> getAllBooks(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String bookType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ApiResponse.ok(adminService.getAllBooks(keyword, bookType, status, category, page, size));
    }

    @PostMapping("/books")
    public ApiResponse<Book> createBook(@Valid @RequestBody BookDTO.CreateBookRequest request) {
        return ApiResponse.ok("Đã tạo đầu sách mới thành công", adminService.createBookByAdmin(request));
    }

    @PutMapping("/books/{id}")
    public ApiResponse<Book> updateBook(@PathVariable Long id, @Valid @RequestBody BookDTO.CreateBookRequest request) {
        return ApiResponse.ok("Đã cập nhật thông tin sách thành công", adminService.updateBookByAdmin(id, request));
    }

    @DeleteMapping("/books/{id}")
    public ApiResponse<Void> deleteBook(@PathVariable Long id) {
        adminService.deleteBookByAdmin(id);
        return ApiResponse.ok("Đã xóa đầu sách thành công", null);
    }

    // Danh sách sách chờ kiểm duyệt
    @GetMapping("/books/pending")
    public ApiResponse<List<Book>> getPendingBooks() {
        return ApiResponse.ok(adminService.getPendingBooks());
    }

    // Duyệt hoặc từ chối sách
    @PutMapping("/books/{id}/status")
    public ApiResponse<Book> reviewBook(@PathVariable Long id, @RequestParam String status) {
        return ApiResponse.ok("Đã cập nhật trạng thái sách thành: " + status, adminService.reviewBook(id, status));
    }

    // Danh sách chương chờ kiểm duyệt
    @GetMapping("/chapters/pending")
    public ApiResponse<List<Map<String, Object>>> getPendingChapters() {
        return ApiResponse.ok(adminService.getPendingChapters());
    }

    // Duyệt hoặc từ chối chương
    @PutMapping("/chapters/{id}/status")
    public ApiResponse<Chapter> reviewChapter(@PathVariable Long id, @RequestParam String status) {
        return ApiResponse.ok("Đã cập nhật trạng thái chương thành: " + status, adminService.reviewChapter(id, status));
    }

    // Danh sách báo cáo vi phạm
    @GetMapping("/reports")
    public ApiResponse<List<Report>> getReports() {
        return ApiResponse.ok(adminService.getPendingReports());
    }

    // Xử lý báo cáo vi phạm
    @PutMapping("/reports/{id}/resolve")
    public ApiResponse<Report> resolveReport(
            @PathVariable Long id,
            @RequestParam String status,
            @RequestParam(required = false) String note
    ) {
        return ApiResponse.ok("Đã xử lý báo cáo vi phạm", adminService.resolveReport(id, status, note));
    }

    // Chế độ bảo trì hệ thống
    @GetMapping("/maintenance")
    public ApiResponse<Boolean> getMaintenanceMode() {
        return ApiResponse.ok(adminService.isMaintenanceMode());
    }

    @PostMapping("/maintenance")
    public ApiResponse<String> setMaintenanceMode(@RequestParam boolean enable) {
        adminService.setMaintenanceMode(enable);
        return ApiResponse.ok(enable ? "Đã bật chế độ bảo trì" : "Đã tắt chế độ bảo trì", null);
    }

        // Đồng bộ kho lưu trữ dữ liệu lên Cloudflare R2 Object Storage
    @PostMapping("/storage/migrate-r2")
    public ApiResponse<Map<String, Object>> migrateStorageToR2() {
        return ApiResponse.ok("Bắt đầu di chuyển lưu trữ lên Cloudflare R2", adminService.migrateStorageToR2());
    }

    // --- Quản lý thể loại sách ---
    @GetMapping("/categories")
    public ApiResponse<List<Map<String, Object>>> getCategories() {
        return ApiResponse.ok(categoryService.getAllWithBookCount());
    }

    @PostMapping("/categories")
    public ApiResponse<com.docquang.docsach.entity.Category> createCategory(@RequestBody Map<String, String> body) {
        return ApiResponse.ok("Đã thêm thể loại mới", categoryService.create(body.get("name"), body.get("description")));
    }

    @PutMapping("/categories/{id}")
    public ApiResponse<com.docquang.docsach.entity.Category> updateCategory(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        return ApiResponse.ok("Đã cập nhật thể loại", categoryService.update(id, body.get("name"), body.get("description")));
    }

    @DeleteMapping("/categories/{id}")
    public ApiResponse<Void> deleteCategory(@PathVariable Integer id) {
        categoryService.delete(id);
        return ApiResponse.ok("Đã xóa thể loại", null);
    }
}
