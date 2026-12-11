package com.docquang.docsach.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;

public class InteractionDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReviewRequest {
        @NotNull(message = "Số sao đánh giá không được để trống")
        @Min(value = 1, message = "Đánh giá tối thiểu 1 sao")
        @Max(value = 5, message = "Đánh giá tối đa 5 sao")
        private Integer ratingStar;
        private String content;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CommentRequest {
        private Long chapterId;
        private Long parentCommentId;
        @NotBlank(message = "Nội dung bình luận không được để trống")
        private String content;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HistoryRequest {
        @NotNull(message = "bookId không được để trống")
        private Long bookId;
        private Long lastChapterId;
        private Integer lastPageNumber;
        private BigDecimal readingProgressPercent;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReportRequest {
        @NotBlank(message = "Loại đối tượng không được để trống")
        private String targetType; // 'BOOK', 'CHAPTER', 'COMMENT'
        @NotNull(message = "ID đối tượng không được để trống")
        private Long targetId;
        @NotBlank(message = "Lý do báo cáo không được để trống")
        private String reasonType;
        private String description;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FavoriteResponse {
        private Long userId;
        private Long bookId;
        private Long favoriteId;
        private String bookTitle;
        private String bookSlug;
        private String coverImage;
        private String bookType;
        private String originalAuthorName;
        private java.time.LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HistoryResponse {
        private Long historyId;
        private Long userId;
        private Long bookId;
        private String bookTitle;
        private String bookSlug;
        private String coverImage;
        private Long lastChapterId;
        private String chapterTitle;
        private Integer lastPageNumber;
        private Integer readingProgressPercent;
        private java.time.LocalDateTime lastReadAt;
        private java.time.LocalDateTime updatedAt;
    }
}
