package com.docquang.docsach.service;

import com.docquang.docsach.controller.PdfController;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.BookRepository;
import com.docquang.docsach.repository.ChapterRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class AIServiceAndPdfTest {

    @Mock
    private BookRepository bookRepository;

    @Mock
    private ChapterRepository chapterRepository;

    @Mock
    private CloudflareR2Service cloudflareR2Service;

    private AIService aiService;
    private PdfController pdfController;

    @BeforeEach
    void setUp() {
        aiService = new AIService(bookRepository, cloudflareR2Service);
        ReflectionTestUtils.setField(aiService, "geminiApiKey", "");
        ReflectionTestUtils.setField(aiService, "geminiModel", "gemini-3.5-flash-lite");
        ReflectionTestUtils.setField(aiService, "serverPort", 8080);

        pdfController = new PdfController(chapterRepository);
        ReflectionTestUtils.setField(pdfController, "r2PublicUrl", "");
        ReflectionTestUtils.setField(pdfController, "serverPort", 8080);
    }

    private String makePngDataUrl(int width, int height, Color bgColor) throws Exception {
        BufferedImage img = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setColor(bgColor);
        g.fillRect(0, 0, width, height);
        g.setColor(Color.BLACK);
        g.drawRect(10, 10, width - 20, height - 20);
        g.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "png", baos);
        return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
    }

    @Test
    @DisplayName("Merge PDF: Ghép 2 ảnh PNG thật (dọc + ngang) tạo ra tệp PDF 2 trang đọc được bằng PDFBox")
    void testMergeImagesToPdf_CreatesRealTwoPagePdf() throws Exception {
        when(cloudflareR2Service.isConfigured()).thenReturn(false);

        String page1 = makePngDataUrl(400, 600, new Color(255, 245, 220));
        String page2 = makePngDataUrl(640, 420, new Color(230, 242, 255));

        Map<String, Object> res = aiService.mergeImagesToPdf(List.of(page1, page2), "Sách Kiểm Thử PDF");

        assertEquals("SUCCESS", res.get("status"));
        assertEquals(2, res.get("totalImages"));
        assertEquals("LOCAL", res.get("storage"));
        String fileName = (String) res.get("fileName");
        assertNotNull(fileName);
        assertTrue(fileName.endsWith(".pdf"));

        Path outputPath = Files.exists(Paths.get("backend"))
                ? Paths.get("backend", "uploads", "merged-pdfs", fileName)
                : Paths.get("uploads", "merged-pdfs", fileName);
        File pdfFile = outputPath.toFile();
        assertTrue(pdfFile.exists(), "Tệp PDF thật phải tồn tại trên đĩa");
        assertTrue(pdfFile.length() > 500, "Tệp PDF phải có dung lượng thực tế");

        try (PDDocument loaded = Loader.loadPDF(pdfFile)) {
            assertEquals(2, loaded.getNumberOfPages());
            assertEquals("Sách Kiểm Thử PDF", loaded.getDocumentInformation().getTitle());
        } finally {
            Files.deleteIfExists(outputPath);
        }
    }

    @Test
    @DisplayName("AI OCR: Không trả dữ liệu giả lập khi chưa có GEMINI_API_KEY")
    void testOcrExtractText_WithoutApiKey_ThrowsClearError() throws Exception {
        String sampleImage = makePngDataUrl(200, 100, Color.WHITE);
        BadRequestException ex = assertThrows(
                BadRequestException.class,
                () -> aiService.ocrExtractText(sampleImage, null, null)
        );
        assertTrue(ex.getMessage().contains("GEMINI_API_KEY"));
    }

    @Test
    @DisplayName("AI Semantic Search: Không chạy fallback giả AI khi chưa có GEMINI_API_KEY")
    void testSemanticSearch_WithoutApiKey_ThrowsClearError() {
        Book sample = Book.builder().bookId(1L).title("Mục Thần Ký").status("PUBLISHED").build();
        when(bookRepository.findByStatus("PUBLISHED")).thenReturn(List.of(sample));

        BadRequestException ex = assertThrows(
                BadRequestException.class,
                () -> aiService.semanticSearch("sách về triết học")
        );
        assertTrue(ex.getMessage().contains("GEMINI_API_KEY"));
    }

    @Test
    @DisplayName("PdfController: Thiếu chương -> báo lỗi 404 ResourceNotFoundException (không tự sinh PDF)")
    void testViewPdf_MissingChapter_Throws404() {
        when(chapterRepository.findById(99999L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> pdfController.viewPdf(99999L));
        assertThrows(ResourceNotFoundException.class, () -> pdfController.checkPdf(99999L));
    }

    @Test
    @DisplayName("PdfController: Chương không có tệp PDF thật -> báo lỗi 404 (không tự sinh PDF)")
    void testViewPdf_MissingFile_Throws404() {
        Chapter chNoUrl = Chapter.builder().chapterId(10L).title("Chương 1").pdfFileUrl("").build();
        when(chapterRepository.findById(10L)).thenReturn(Optional.of(chNoUrl));
        assertThrows(ResourceNotFoundException.class, () -> pdfController.viewPdf(10L));

        Chapter chMissingFile = Chapter.builder().chapterId(11L).title("Chương 2").pdfFileUrl("/pdfs/khong-ton-tai-12345.pdf").build();
        when(chapterRepository.findById(11L)).thenReturn(Optional.of(chMissingFile));
        assertThrows(ResourceNotFoundException.class, () -> pdfController.viewPdf(11L));
        assertThrows(ResourceNotFoundException.class, () -> pdfController.checkPdf(11L));
    }

    @Test
    @DisplayName("PdfController: Đường dẫn tệp không tồn tại hoặc path traversal -> báo lỗi 404")
    void testStreamPdfFile_MissingOrTraversal_Throws404() {
        MockHttpServletRequest req1 = new MockHttpServletRequest("GET", "/api/pdf/file/does-not-exist-xyz.pdf");
        assertThrows(ResourceNotFoundException.class, () -> pdfController.streamPdfFile("does-not-exist-xyz.pdf", req1));

        MockHttpServletRequest req2 = new MockHttpServletRequest("GET", "/api/pdf/file/..%2Fapplication.properties");
        assertThrows(ResourceNotFoundException.class, () -> pdfController.streamPdfFile("../application.properties", req2));
    }
}
