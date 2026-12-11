package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.entity.OriginalAuthor;
import com.docquang.docsach.entity.OriginalPublisher;
import com.docquang.docsach.service.OriginalMetadataService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class OriginalMetadataController {

    private final OriginalMetadataService originalMetadataService;

    // --- TÁC GIẢ GỐC ---

    @GetMapping("/original-authors")
    public ApiResponse<List<OriginalAuthor>> getAuthors(@RequestParam(required = false) String keyword) {
        return ApiResponse.ok(originalMetadataService.getAuthors(keyword));
    }

    @PostMapping("/original-authors")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<OriginalAuthor> createAuthor(@RequestBody AuthorRequest request) {
        return ApiResponse.ok(
                "Đã thêm tác giả gốc vào danh mục",
                originalMetadataService.createAuthor(request != null ? request.getName() : null, request != null ? request.getBio() : null)
        );
    }

    @PutMapping("/original-authors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<OriginalAuthor> updateAuthor(@PathVariable Integer id, @RequestBody AuthorRequest request) {
        return ApiResponse.ok(
                "Đã cập nhật thông tin tác giả gốc",
                originalMetadataService.updateAuthor(id, request != null ? request.getName() : null, request != null ? request.getBio() : null)
        );
    }

    @DeleteMapping("/original-authors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deleteAuthor(@PathVariable Integer id) {
        originalMetadataService.deleteAuthor(id);
        return ApiResponse.ok("Đã xóa tác giả gốc khỏi danh mục", null);
    }

    // --- NHÀ XUẤT BẢN GỐC ---

    @GetMapping("/original-publishers")
    public ApiResponse<List<OriginalPublisher>> getPublishers(@RequestParam(required = false) String keyword) {
        return ApiResponse.ok(originalMetadataService.getPublishers(keyword));
    }

    @PostMapping("/original-publishers")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<OriginalPublisher> createPublisher(@RequestBody PublisherRequest request) {
        return ApiResponse.ok(
                "Đã thêm nhà xuất bản gốc vào danh mục",
                originalMetadataService.createPublisher(request != null ? request.getName() : null, request != null ? request.getDescription() : null)
        );
    }

    @PutMapping("/original-publishers/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<OriginalPublisher> updatePublisher(@PathVariable Integer id, @RequestBody PublisherRequest request) {
        return ApiResponse.ok(
                "Đã cập nhật thông tin nhà xuất bản gốc",
                originalMetadataService.updatePublisher(id, request != null ? request.getName() : null, request != null ? request.getDescription() : null)
        );
    }

    @DeleteMapping("/original-publishers/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deletePublisher(@PathVariable Integer id) {
        originalMetadataService.deletePublisher(id);
        return ApiResponse.ok("Đã xóa nhà xuất bản gốc khỏi danh mục", null);
    }

    @Data
    public static class AuthorRequest {
        private String name;
        private String bio;
    }

    @Data
    public static class PublisherRequest {
        private String name;
        private String description;
    }
}
