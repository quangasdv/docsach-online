package com.docquang.docsach.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

public class AuthorRequestDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpgradeRequest {
        @NotBlank(message = "Bút danh không được để trống")
        private String penName;

        private String genres;

        private String introduction;

        @NotNull(message = "Bắt buộc phải đồng ý cam kết bản quyền")
        private Boolean copyrightAgreed;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReviewActionRequest {
        @NotBlank(message = "Trạng thái duyệt không được để trống (APPROVED / REJECTED)")
        private String status;

        private String adminNote;
    }
}
