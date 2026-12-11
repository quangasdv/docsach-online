package com.docquang.docsach.controller;

import com.docquang.docsach.dto.AiDTO;
import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.service.AIService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AIController {

    private final AIService aiService;

    // Kiểm tra trạng thái cấu hình dịch vụ AI (không tiết lộ khóa API)
    @GetMapping("/status")
    public ApiResponse<Map<String, Object>> getAiStatus() {
        return ApiResponse.ok(Map.of(
                "geminiConfigured", aiService.isGeminiConfigured(),
                "geminiModel", aiService.getConfiguredModel()
        ));
    }

    // BR09: OCR Bóc tách chữ từ ảnh chụp sách qua Google Gemini Vision (hỗ trợ JSON body & query param)
    @PostMapping("/ocr-scan")
    public ApiResponse<Map<String, Object>> ocrScan(
            @RequestBody(required = false) AiDTO.OcrRequest request,
            @RequestParam(required = false) String imageUrl
    ) {
        String resolvedUrl = (request != null && request.getImageUrl() != null && !request.getImageUrl().isBlank())
                ? request.getImageUrl()
                : imageUrl;
        String rawBase64 = request != null ? request.getImageBase64() : null;
        String rawMimeType = request != null ? request.getMimeType() : null;

        return ApiResponse.ok(
                "Bóc tách văn bản bằng Gemini Vision OCR thành công (BR09)",
                aiService.ocrExtractText(resolvedUrl, rawBase64, rawMimeType)
        );
    }

    // BR10: Ghép nhiều ảnh scan thành file PDF thật bằng Apache PDFBox + lưu Cloudflare R2 / Local
    @PostMapping("/merge-pdf")
    public ApiResponse<Map<String, Object>> mergePdf(
            @RequestBody List<String> imageUrls,
            @RequestParam(required = false) String bookTitle
    ) {
        return ApiResponse.ok("Ghép PDF hoàn tất (BR10)", aiService.mergeImagesToPdf(imageUrls, bookTitle));
    }

    // Tìm kiếm sách theo ngữ nghĩa câu hỏi tự nhiên qua Google Gemini API
    @GetMapping("/semantic-search")
    public ApiResponse<List<Book>> semanticSearch(@RequestParam String query) {
        return ApiResponse.ok("Kết quả tìm kiếm ngữ nghĩa từ Gemini AI", aiService.semanticSearch(query));
    }
}
