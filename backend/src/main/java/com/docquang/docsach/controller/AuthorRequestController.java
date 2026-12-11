package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.AuthorRequestDTO;
import com.docquang.docsach.entity.AuthorRequest;
import com.docquang.docsach.service.AuthorRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/author-requests")
@RequiredArgsConstructor
public class AuthorRequestController {

    private final AuthorRequestService authorRequestService;

    // Độc giả gửi đơn đăng ký nâng quyền Tác giả (BR05)
    @PostMapping
    public ApiResponse<AuthorRequest> submitRequest(@Valid @RequestBody AuthorRequestDTO.UpgradeRequest request) {
        return ApiResponse.ok("Gửi đơn đăng ký nâng quyền Tác giả thành công, vui lòng chờ duyệt",
                authorRequestService.submitUpgradeRequest(request));
    }

    // Xem lịch sử đơn của chính mình
    @GetMapping("/my")
    public ApiResponse<List<AuthorRequest>> getMyRequests() {
        return ApiResponse.ok(authorRequestService.getMyRequests());
    }

    // Admin xem danh sách đơn chờ duyệt
    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<AuthorRequest>> getPendingRequests() {
        return ApiResponse.ok(authorRequestService.getAllPendingRequests());
    }

    // Admin duyệt hoặc từ chối đơn
    @PutMapping("/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<AuthorRequest> reviewRequest(
            @PathVariable Long id,
            @Valid @RequestBody AuthorRequestDTO.ReviewActionRequest request
    ) {
        return ApiResponse.ok("Đã xử lý đơn duyệt Tác giả thành công",
                authorRequestService.reviewRequest(id, request));
    }
}
