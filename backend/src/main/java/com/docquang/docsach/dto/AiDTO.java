package com.docquang.docsach.dto;

import lombok.Data;

import java.util.List;

public class AiDTO {

    @Data
    public static class OcrRequest {
        /** Có thể là URL ảnh http(s):// hoặc data URL base64 (data:image/...;base64,...) */
        private String imageUrl;
        /** Trường tùy chọn nếu client gửi chuỗi base64 tách riêng */
        private String imageBase64;
        private String mimeType;
    }

    @Data
    public static class MergePdfRequest {
        private List<String> imageUrls;
        private String bookTitle;
    }
}
