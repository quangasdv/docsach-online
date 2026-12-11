package com.docquang.docsach.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public class BookDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateBookRequest {
        @NotBlank(message = "Tên sách không được để trống")
        private String title;
        private String summary;
        private String coverImage;
        @NotBlank(message = "Loại sách không được để trống")
        private String bookType; // 'TEXT_BOOK' hoặc 'PAPER_SCANNED'
        private Boolean isPersonal;
        private Boolean allowDownload;
        private Boolean isScannedCopyright;
        private String originalAuthorName;
        private String originalPublisherName;
        private Set<Integer> categoryIds;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BookDetailResponse {
        private Long bookId;
        private String title;
        private String slug;
        private String coverImage;
        private String summary;
        private String bookType;
        private String status;
        private Boolean isPersonal;
        private Boolean allowDownload;
        private Boolean isScannedCopyright;
        private String originalAuthorName;
        private String originalPublisherName;
        private Long createdBy;
        private String uploaderName;
        private String uploaderRole;
        private Boolean isUploaderAdmin;
        private Long viewCount;
        private BigDecimal ratingAvg;
        private Integer ratingCount;
        private LocalDateTime createdAt;
        private List<String> categories;
        private List<ChapterDTO.ChapterSummaryResponse> chapters;
    }
}
