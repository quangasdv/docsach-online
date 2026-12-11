package com.docquang.docsach.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDateTime;

public class ChapterDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChapterSummaryResponse {
        private Long chapterId;
        private Integer chapterNumber;
        private String title;
        private String status;
        private Long viewCount;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChapterDetailResponse {
        private Long chapterId;
        private Long bookId;
        private Integer chapterNumber;
        private String title;
        private String contentText;
        private String pdfFileUrl;
        private String status;
        private Long viewCount;
        private Long prevChapterId;
        private Long nextChapterId;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateChapterRequest {
        @NotNull(message = "Số chương không được để trống")
        private Integer chapterNumber;
        @NotBlank(message = "Tiêu đề chương không được để trống")
        private String title;
        private String contentText;
        private String pdfFileUrl;
    }
}
