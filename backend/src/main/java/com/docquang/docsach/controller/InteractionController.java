package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.InteractionDTO;
import com.docquang.docsach.entity.*;
import com.docquang.docsach.service.InteractionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class InteractionController {

    private final InteractionService interactionService;

    // --- LỊCH SỬ ĐỌC SÁCH ---
    @PostMapping("/history")
    public ApiResponse<Void> saveProgress(@Valid @RequestBody InteractionDTO.HistoryRequest request) {
        interactionService.saveReadingProgress(request);
        return ApiResponse.ok("Đã lưu tiến độ đọc", null);
    }

    @GetMapping("/history")
    public ApiResponse<List<InteractionDTO.HistoryResponse>> getMyHistory() {
        return ApiResponse.ok(interactionService.getMyReadingHistory());
    }

    // --- TỦ SÁCH YÊU THÍCH (FAVORITES / BOOKMARK) ---
    @PostMapping("/favorites/{bookId}")
    public ApiResponse<Boolean> toggleFavorite(@PathVariable Long bookId) {
        boolean liked = interactionService.toggleFavorite(bookId);
        return ApiResponse.ok(liked ? "Đã thêm vào Tủ sách yêu thích" : "Đã bỏ khỏi Tủ sách yêu thích", liked);
    }

    @PostMapping("/favorites/{bookId}/add")
    public ApiResponse<Boolean> addFavorite(@PathVariable Long bookId) {
        boolean added = interactionService.addFavorite(bookId);
        return ApiResponse.ok("Đã thêm vào Tủ sách yêu thích", added);
    }

    @DeleteMapping("/favorites/{bookId}")
    public ApiResponse<Void> removeFavorite(@PathVariable Long bookId) {
        interactionService.removeFavorite(bookId);
        return ApiResponse.ok("Đã xóa khỏi Tủ sách yêu thích", null);
    }

    @GetMapping("/favorites/check/{bookId}")
    public ApiResponse<Boolean> checkFavorite(@PathVariable Long bookId) {
        return ApiResponse.ok(interactionService.isFavorite(bookId));
    }

    @GetMapping("/favorites")
    public ApiResponse<List<InteractionDTO.FavoriteResponse>> getMyFavorites() {
        return ApiResponse.ok(interactionService.getMyFavorites());
    }

    // --- ĐÁNH GIÁ (REVIEWS) ---
    @PostMapping("/books/{bookId}/reviews")
    public ApiResponse<Review> submitReview(
            @PathVariable Long bookId,
            @Valid @RequestBody InteractionDTO.ReviewRequest request
    ) {
        return ApiResponse.ok("Đánh giá sách thành công (BR13)", interactionService.submitReview(bookId, request));
    }

    @GetMapping("/books/{bookId}/reviews")
    public ApiResponse<List<Review>> getBookReviews(@PathVariable Long bookId) {
        return ApiResponse.ok(interactionService.getBookReviews(bookId));
    }

    // --- BÌNH LUẬN (COMMENTS) ---
    @PostMapping("/books/{bookId}/comments")
    public ApiResponse<Comment> addComment(
            @PathVariable Long bookId,
            @Valid @RequestBody InteractionDTO.CommentRequest request
    ) {
        return ApiResponse.ok("Gửi bình luận thành công", interactionService.addComment(bookId, request));
    }

    @GetMapping("/books/{bookId}/comments")
    public ApiResponse<List<Comment>> getBookComments(@PathVariable Long bookId) {
        return ApiResponse.ok(interactionService.getBookComments(bookId));
    }

    @GetMapping("/chapters/{chapterId}/comments")
    public ApiResponse<List<Comment>> getChapterComments(@PathVariable Long chapterId) {
        return ApiResponse.ok(interactionService.getChapterComments(chapterId));
    }

    @GetMapping("/comments/{commentId}/replies")
    public ApiResponse<List<Comment>> getCommentReplies(@PathVariable Long commentId) {
        return ApiResponse.ok(interactionService.getCommentReplies(commentId));
    }

    // --- BÁO CÁO VI PHẠM (BR15) ---
    @PostMapping("/reports")
    public ApiResponse<Report> submitReport(@Valid @RequestBody InteractionDTO.ReportRequest request) {
        return ApiResponse.ok("Gửi báo cáo vi phạm thành công, quản trị viên sẽ xem xét",
                interactionService.submitReport(request));
    }
}
