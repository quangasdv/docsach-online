package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.ChapterDTO;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.service.ChapterService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chapters")
@RequiredArgsConstructor
public class ChapterController {

    private final ChapterService chapterService;

    // API đọc nội dung chương (tự động tăng view, trả về prev/next ID)
    @GetMapping("/{id}")
    public ApiResponse<ChapterDTO.ChapterDetailResponse> readChapter(@PathVariable Long id) {
        return ApiResponse.ok(chapterService.readChapter(id));
    }

    // API thêm chương mới vào cuốn sách
    @PostMapping("/book/{bookId}")
    public ApiResponse<Chapter> createChapter(
            @PathVariable Long bookId,
            @Valid @RequestBody ChapterDTO.CreateChapterRequest request
    ) {
        Chapter chapter = chapterService.createChapter(bookId, request);
        String msg = "PENDING_APPROVAL".equals(chapter.getStatus()) ?
                "Chương mới đã được gửi lên, đang chờ Quản trị viên duyệt (BR08)" :
                "Đã thêm chương mới thành công";
        return ApiResponse.ok(msg, chapter);
    }

    // API chỉnh sửa chương
    @PutMapping("/{id}")
    public ApiResponse<Chapter> updateChapter(
            @PathVariable Long id,
            @Valid @RequestBody ChapterDTO.CreateChapterRequest request
    ) {
        Chapter chapter = chapterService.updateChapter(id, request);
        return ApiResponse.ok("Đã cập nhật nội dung chương thành công", chapter);
    }

    // API xóa chương
    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteChapter(@PathVariable Long id) {
        chapterService.deleteChapter(id);
        return ApiResponse.ok("Đã xóa chương thành công", null);
    }
}
