package com.docquang.docsach.service;

import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Category;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.repository.BookRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDDocumentInformation;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.JPEGFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIService {

    private static final long MAX_IMAGE_BYTES = 15L * 1024 * 1024; // 15MB / ảnh
    private static final int MAX_MERGE_PAGES = 100;
    private static final float PDF_PAGE_MARGIN = 18f;
    private static final Pattern DATA_URL_PATTERN = Pattern.compile("^data:(image/[a-zA-Z0-9.+-]+);base64,(.+)$", Pattern.DOTALL);
    private static final List<String> FALLBACK_GEMINI_MODELS = List.of(
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-flash-latest",
            "gemini-3-flash-preview"
    );

    private final BookRepository bookRepository;
    private final CloudflareR2Service cloudflareR2Service;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.model:gemini-3.5-flash-lite}")
    private String geminiModel;

    @Value("${server.port:8080}")
    private int serverPort;

    private record LoadedImage(byte[] bytes, String mimeType, String sourceType) {}
    private record GeminiCallResult(String text, String model) {}

    public boolean isGeminiConfigured() {
        String key = resolveGeminiApiKey();
        return key != null && !key.isBlank();
    }

    public String getConfiguredModel() {
        return (geminiModel != null && !geminiModel.isBlank()) ? geminiModel.trim() : "gemini-3.5-flash-lite";
    }

    // =========================================================================
    // 1. BR09: BÓC TÁCH VĂN BẢN TỪ ẢNH CHỤP TRANG SÁCH (GOOGLE GEMINI VISION OCR)
    // =========================================================================
    public Map<String, Object> ocrExtractText(String imageSource, String rawBase64, String rawMimeType) {
        LoadedImage image = resolveOcrImage(imageSource, rawBase64, rawMimeType);

        String ocrPrompt = "Bạn là hệ thống OCR chuyên bóc tách văn bản tiếng Việt từ ảnh chụp trang sách in hoặc tài liệu scan. " +
                "Hãy đọc và trích xuất CHÍNH XÁC toàn bộ nội dung văn bản nhìn thấy trong hình ảnh này " +
                "(giữ nguyên dấu tiếng Việt, xuống dòng đúng theo đoạn văn gốc, không tự bịa thêm nội dung không có trong ảnh). " +
                "Trả về DUY NHẤT một đối tượng JSON hợp lệ theo cấu trúc: " +
                "{\"extractedText\": \"nội dung văn bản bóc tách được\", \"confidence\": 0.95, \"language\": \"vi\"}. " +
                "Nếu ảnh không chứa văn bản nào, đặt extractedText là chuỗi rỗng và confidence là 0.0.";

        Map<String, Object> inlineData = Map.of(
                "mime_type", image.mimeType(),
                "data", Base64.getEncoder().encodeToString(image.bytes())
        );
        List<Map<String, Object>> parts = List.of(
                Map.of("inline_data", inlineData),
                Map.of("text", ocrPrompt)
        );
        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", Map.of(
                        "temperature", 0.1,
                        "responseMimeType", "application/json"
                )
        );

        GeminiCallResult geminiResult = callGeminiGenerateContent(requestBody, Duration.ofSeconds(45));

        String extractedText;
        double confidence = 0.9;
        String language = "vi";

        try {
            JsonNode json = objectMapper.readTree(cleanJsonFence(geminiResult.text()));
            if (json.isObject() && json.has("extractedText")) {
                extractedText = json.path("extractedText").asText("");
                if (json.has("confidence") && json.path("confidence").isNumber()) {
                    double rawConf = json.path("confidence").asDouble(0.9);
                    confidence = rawConf > 1.0 ? Math.min(1.0, rawConf / 100.0) : Math.max(0.0, Math.min(1.0, rawConf));
                }
                language = json.path("language").asText("vi");
            } else {
                extractedText = geminiResult.text().trim();
                confidence = extractedText.isBlank() ? 0.0 : 0.85;
            }
        } catch (Exception parseEx) {
            log.warn("Phản hồi OCR từ Gemini không phải JSON chuẩn, dùng trực tiếp nội dung văn bản trả về.");
            extractedText = geminiResult.text().trim();
            confidence = extractedText.isBlank() ? 0.0 : 0.85;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("extractedText", extractedText);
        result.put("confidence", Math.round(confidence * 100.0) / 100.0);
        result.put("language", language);
        result.put("model", geminiResult.model());
        result.put("sourceType", image.sourceType());
        result.put("imageSizeBytes", image.bytes().length);
        return result;
    }

    // =========================================================================
    // 2. BR10: GHÉP NHIỀU ẢNH SCAN THÀNH FILE PDF THẬT (APACHE PDFBOX + R2/LOCAL)
    // =========================================================================
    public Map<String, Object> mergeImagesToPdf(List<String> imageSources, String bookTitle) {
        if (imageSources == null || imageSources.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn ít nhất 1 ảnh trang sách trước khi ghép PDF.");
        }
        if (imageSources.size() > MAX_MERGE_PAGES) {
            throw new BadRequestException("Mỗi lần ghép hỗ trợ tối đa " + MAX_MERGE_PAGES + " trang ảnh.");
        }

        String safeTitle = (bookTitle != null && !bookTitle.isBlank())
                ? bookTitle.trim()
                : "Tai lieu Sach Scan PDF";
        String slug = toSlug(safeTitle);
        if (slug.isBlank()) {
            slug = "merged-book";
        }
        String fileName = slug + "-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6) + ".pdf";

        Path outputDir = resolveMergedPdfDirectory();
        File outputFile = outputDir.resolve(fileName).toFile();

        try (PDDocument document = new PDDocument()) {
            PDDocumentInformation info = document.getDocumentInformation();
            info.setTitle(safeTitle);
            info.setCreator("DocSachOnline PDF Builder");
            info.setCreationDate(Calendar.getInstance());

            for (int i = 0; i < imageSources.size(); i++) {
                int pageNum = i + 1;
                String source = imageSources.get(i);
                LoadedImage loaded = loadImageSource(source, pageNum);

                BufferedImage decoded;
                try {
                    decoded = ImageIO.read(new ByteArrayInputStream(loaded.bytes()));
                } catch (IOException ioEx) {
                    throw new BadRequestException("Không thể giải mã hình ảnh ở trang " + pageNum + ": " + ioEx.getMessage());
                }

                if (decoded == null || decoded.getWidth() <= 0 || decoded.getHeight() <= 0) {
                    throw new BadRequestException("Ảnh ở trang " + pageNum + " bị hỏng hoặc định dạng không được hỗ trợ (hỗ trợ JPG, PNG, WEBP, BMP, GIF).");
                }

                BufferedImage rgbImage = toRgbWhiteBackground(decoded);

                // Chọn khổ A4 dọc hoặc ngang tương ứng tỉ lệ ảnh
                PDRectangle pageRect = (rgbImage.getWidth() > rgbImage.getHeight())
                        ? new PDRectangle(PDRectangle.A4.getHeight(), PDRectangle.A4.getWidth())
                        : PDRectangle.A4;

                PDPage page = new PDPage(pageRect);
                document.addPage(page);

                PDImageXObject pdImage = JPEGFactory.createFromImage(document, rgbImage, 0.85f);

                float availW = pageRect.getWidth() - (PDF_PAGE_MARGIN * 2);
                float availH = pageRect.getHeight() - (PDF_PAGE_MARGIN * 2);
                float scale = Math.min(availW / rgbImage.getWidth(), availH / rgbImage.getHeight());
                float drawW = rgbImage.getWidth() * scale;
                float drawH = rgbImage.getHeight() * scale;
                float x = (pageRect.getWidth() - drawW) / 2f;
                float y = (pageRect.getHeight() - drawH) / 2f;

                try (PDPageContentStream contentStream = new PDPageContentStream(document, page)) {
                    contentStream.drawImage(pdImage, x, y, drawW, drawH);
                }
            }

            document.save(outputFile);
        } catch (BadRequestException e) {
            deleteQuietly(outputFile);
            throw e;
        } catch (Exception e) {
            deleteQuietly(outputFile);
            log.error("Lỗi tạo tệp PDF bằng PDFBox: {}", e.getMessage(), e);
            throw new BadRequestException("Không thể ghép tệp PDF: " + e.getMessage());
        }

        long fileSizeBytes = outputFile.length();
        String pdfUrl;
        String storage;

        if (cloudflareR2Service.isConfigured()) {
            try {
                pdfUrl = cloudflareR2Service.uploadLocalFile(outputFile, "pdfs/" + fileName, "application/pdf");
                storage = "CLOUDFLARE_R2";
                log.info("Đã ghép và tải tệp PDF thật lên Cloudflare R2: {} ({} bytes)", pdfUrl, fileSizeBytes);
            } catch (Exception r2Ex) {
                log.warn("Tải tệp PDF đã ghép lên Cloudflare R2 thất bại ({}), chuyển sang phục vụ tệp cục bộ.", r2Ex.getMessage());
                pdfUrl = "http://localhost:" + serverPort + "/api/pdf/file/" + fileName;
                storage = "LOCAL";
            }
        } else {
            pdfUrl = "http://localhost:" + serverPort + "/api/pdf/file/" + fileName;
            storage = "LOCAL";
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalImages", imageSources.size());
        result.put("totalPages", imageSources.size());
        result.put("bookTitle", safeTitle);
        result.put("fileName", fileName);
        result.put("fileSizeBytes", fileSizeBytes);
        result.put("pdfPreviewUrl", pdfUrl);
        result.put("pdfDownloadUrl", pdfUrl);
        result.put("storage", storage);
        result.put("status", "SUCCESS");
        result.put("message", String.format("Đã ghép thành công %d trang ảnh thành tệp PDF (%.1f KB).", imageSources.size(), fileSizeBytes / 1024.0));
        return result;
    }

    // =========================================================================
    // 3. TÌM KIẾM SÁCH THEO NGỮ NGHĨA (GOOGLE GEMINI AI THẬT)
    // =========================================================================
    public List<Book> semanticSearch(String naturalQuery) {
        if (naturalQuery == null || naturalQuery.isBlank()) {
            throw new BadRequestException("Vui lòng nhập câu hỏi hoặc mô tả nội dung sách cần tìm.");
        }

        List<Book> publishedBooks = bookRepository.findByStatus("PUBLISHED");
        if (publishedBooks.isEmpty()) {
            return Collections.emptyList();
        }

        StringBuilder catalogBuilder = new StringBuilder();
        for (Book b : publishedBooks) {
            String catNames = b.getCategories() != null
                    ? b.getCategories().stream().map(Category::getName).collect(Collectors.joining(", "))
                    : "";
            String summarySnippet = stripHtmlAndTruncate(b.getSummary(), 160);
            catalogBuilder.append(String.format(
                    "- ID: %d | Tên: \"%s\" | Loại: %s | Tác giả: \"%s\" | Thể loại: [%s] | Tóm tắt: \"%s\"\n",
                    b.getBookId(),
                    b.getTitle(),
                    b.getBookType() != null ? b.getBookType() : "TEXT_BOOK",
                    b.getOriginalAuthorName() != null ? b.getOriginalAuthorName() : "Khuyết danh",
                    catNames,
                    summarySnippet
            ));
        }

        String prompt = "Bạn là chuyên gia gợi ý sách AI của hệ thống 'Đọc Sách Online'.\n" +
                "Câu hỏi của độc giả: \"" + naturalQuery.trim() + "\"\n\n" +
                "Danh mục sách hiện có trong hệ thống:\n" + catalogBuilder + "\n" +
                "Nhiệm vụ: Hiểu đúng ý định và ngữ nghĩa câu hỏi của độc giả, chọn ra tối đa 8 cuốn sách phù hợp nhất TỪ DANH MỤC TRÊN (tuyệt đối không bịa bookId ngoài danh sách) và giải thích ngắn gọn (1-2 câu tiếng Việt tự nhiên) vì sao cuốn sách đó phù hợp.\n" +
                "Nếu không có cuốn nào trong danh mục phù hợp với yêu cầu, trả về mảng rỗng [].\n" +
                "Định dạng bắt buộc: Trả về DUY NHẤT một mảng JSON thuần túy theo cấu trúc:\n" +
                "[{\"bookId\": 123, \"reason\": \"Lý do gợi ý sách này\"}]";

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json"
                )
        );

        GeminiCallResult geminiResult = callGeminiGenerateContent(requestBody, Duration.ofSeconds(25));

        JsonNode jsonArray;
        try {
            jsonArray = objectMapper.readTree(cleanJsonFence(geminiResult.text()));
        } catch (Exception e) {
            log.error("Không thể đọc JSON trả về từ Gemini Semantic Search (model {}): {}", geminiResult.model(), geminiResult.text());
            throw new BadRequestException("Phản hồi từ Gemini AI không đúng định dạng JSON. Vui lòng thử lại.");
        }

        if (!jsonArray.isArray()) {
            return Collections.emptyList();
        }

        Map<Long, Book> bookMap = publishedBooks.stream()
                .collect(Collectors.toMap(Book::getBookId, b -> b, (b1, b2) -> b1));
        Set<Long> seenIds = new HashSet<>();
        List<Book> resultList = new ArrayList<>();

        for (JsonNode item : jsonArray) {
            long bookId = item.path("bookId").asLong(-1L);
            if (bookId <= 0 || !seenIds.add(bookId)) {
                continue;
            }
            Book book = bookMap.get(bookId);
            if (book != null) {
                String reason = item.path("reason").asText("").trim();
                book.setAiReason(reason.isBlank()
                        ? "Gợi ý bởi Gemini AI (" + geminiResult.model() + ")."
                        : "Gợi ý bởi Gemini AI: " + reason);
                resultList.add(book);
                if (resultList.size() >= 8) {
                    break;
                }
            }
        }

        return resultList;
    }

    // =========================================================================
    // CÁC HÀM HỖ TRỢ GỌI GOOGLE GEMINI API & TẢI / XỬ LÝ ẢNH
    // =========================================================================
    private GeminiCallResult callGeminiGenerateContent(Map<String, Object> requestBodyMap, Duration timeout) {
        String apiKey = resolveGeminiApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new BadRequestException(
                    "Chưa cấu hình GEMINI_API_KEY trên máy chủ. " +
                    "Vui lòng tạo tệp backend/.env (xem mẫu backend/.env.example) hoặc đặt biến môi trường GEMINI_API_KEY rồi khởi động lại backend."
            );
        }

        String requestJson;
        try {
            requestJson = objectMapper.writeValueAsString(requestBodyMap);
        } catch (Exception e) {
            throw new BadRequestException("Không thể tạo dữ liệu yêu cầu gửi lên Gemini AI: " + e.getMessage());
        }

        LinkedHashSet<String> modelsToTry = new LinkedHashSet<>();
        modelsToTry.add(getConfiguredModel());
        modelsToTry.addAll(FALLBACK_GEMINI_MODELS);

        String lastError = null;

        for (String modelName : modelsToTry) {
            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + modelName + ":generateContent";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .timeout(timeout)
                    .build();

            HttpResponse<String> response;
            try {
                response = sendWithRetry(request, modelName);
            } catch (Exception netEx) {
                lastError = "Model " + modelName + " lỗi kết nối (" + netEx.getMessage() + ")";
                log.warn("{}; thử model dự phòng tiếp theo...", lastError);
                continue;
            }

            int status = response.statusCode();
            if (status == 200) {
                String text = extractTextFromGeminiResponse(response.body());
                return new GeminiCallResult(text, modelName);
            }

            String apiErrMsg = extractGeminiErrorMessage(response.body());
            log.warn("Gemini API model {} trả HTTP {}: {}", modelName, status, apiErrMsg);

            // Lỗi do khóa/yêu cầu sai: đổi model cũng không khắc phục được -> báo ngay
            if (status == 400 || status == 401 || status == 403) {
                throw new BadRequestException("Google Gemini API từ chối yêu cầu (HTTP " + status + "): " + apiErrMsg);
            }

            // 404 (model không tồn tại), 429 (hết hạn mức), 5xx (quá tải) và lỗi khác -> thử model dự phòng
            lastError = "Model " + modelName + " lỗi HTTP " + status + " (" + apiErrMsg + ")";
            log.warn("{}; thử model dự phòng tiếp theo...", lastError);
        }

        throw new BadRequestException("Tất cả model Gemini đều không phản hồi được lúc này, vui lòng thử lại sau. Chi tiết: " + lastError);
    }

    // Thử lại 1 lần khi Gemini lỗi tạm thời (5xx) hoặc lỗi mạng
    private HttpResponse<String> sendWithRetry(HttpRequest request, String modelName) throws Exception {
        HttpResponse<String> response = null;
        Exception lastEx = null;
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                lastEx = null;
                if (response.statusCode() < 500) {
                    return response;
                }
                log.warn("Gemini model {} lỗi tạm thời HTTP {} (lần {}/2)", modelName, response.statusCode(), attempt);
            } catch (Exception e) {
                lastEx = e;
                log.warn("Gemini model {} lỗi kết nối (lần {}/2): {}", modelName, attempt, e.getMessage());
            }
            if (attempt < 2) {
                Thread.sleep(800);
            }
        }
        if (lastEx != null) throw lastEx;
        return response;
    }

    private String extractTextFromGeminiResponse(String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode candidates = root.path("candidates");
            if (candidates.isMissingNode() || candidates.isEmpty()) {
                String blockReason = root.path("promptFeedback").path("blockReason").asText("");
                if (!blockReason.isBlank()) {
                    throw new BadRequestException("Yêu cầu bị bộ lọc an toàn Gemini chặn (" + blockReason + ").");
                }
                throw new BadRequestException("Gemini AI không trả về nội dung phản hồi.");
            }
            JsonNode parts = candidates.get(0).path("content").path("parts");
            StringBuilder sb = new StringBuilder();
            if (parts.isArray()) {
                for (JsonNode part : parts) {
                    if (part.path("thought").asBoolean(false)) {
                        continue;
                    }
                    String t = part.path("text").asText("");
                    if (!t.isEmpty()) {
                        sb.append(t);
                    }
                }
            }
            return sb.toString();
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Không thể đọc dữ liệu phản hồi từ Gemini AI: " + e.getMessage());
        }
    }

    private String extractGeminiErrorMessage(String body) {
        if (body == null || body.isBlank()) return "Không có chi tiết lỗi";
        try {
            JsonNode root = objectMapper.readTree(body);
            String msg = root.path("error").path("message").asText("");
            if (!msg.isBlank()) return msg;
        } catch (Exception ignored) {}
        return body.length() > 200 ? body.substring(0, 200) : body;
    }

    private String resolveGeminiApiKey() {
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            return geminiApiKey.trim();
        }
        String envKey = System.getenv("GEMINI_API_KEY");
        return (envKey != null && !envKey.isBlank()) ? envKey.trim() : null;
    }

    private LoadedImage resolveOcrImage(String imageUrl, String rawBase64, String rawMimeType) {
        if (rawBase64 != null && !rawBase64.isBlank()) {
            String trimmed = rawBase64.trim();
            if (trimmed.startsWith("data:")) {
                return loadImageSource(trimmed, 1);
            }
            String mime = (rawMimeType != null && rawMimeType.startsWith("image/")) ? rawMimeType.trim() : "image/jpeg";
            byte[] decoded = decodeBase64Bytes(trimmed, 1);
            return new LoadedImage(decoded, normalizeMimeType(mime, decoded), "UPLOAD");
        }
        if (imageUrl != null && !imageUrl.isBlank()) {
            return loadImageSource(imageUrl.trim(), 1);
        }
        throw new BadRequestException("Vui lòng tải ảnh lên từ máy tính hoặc nhập đường dẫn URL ảnh hợp lệ.");
    }

    private LoadedImage loadImageSource(String source, int pageNum) {
        if (source == null || source.isBlank()) {
            throw new BadRequestException("Ảnh ở trang " + pageNum + " đang trống.");
        }
        String trimmed = source.trim();

        // 1. Ảnh tải lên từ trình duyệt dạng Data URL (data:image/...;base64,...)
        if (trimmed.startsWith("data:")) {
            Matcher m = DATA_URL_PATTERN.matcher(trimmed);
            if (!m.matches()) {
                throw new BadRequestException("Dữ liệu ảnh tải lên ở trang " + pageNum + " không đúng định dạng ảnh base64.");
            }
            String mimeType = m.group(1).toLowerCase(Locale.ROOT);
            byte[] bytes = decodeBase64Bytes(m.group(2), pageNum);
            return new LoadedImage(bytes, normalizeMimeType(mimeType, bytes), "UPLOAD");
        }

        // 2. Đường dẫn ảnh HTTP/HTTPS công khai
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            URI uri;
            try {
                uri = URI.create(trimmed);
            } catch (Exception e) {
                throw new BadRequestException("Đường dẫn ảnh ở trang " + pageNum + " không hợp lệ.");
            }

            validatePublicHttpUri(uri, pageNum);

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(uri)
                    .header("User-Agent", "DocSachOnline/1.0")
                    .GET()
                    .timeout(Duration.ofSeconds(20))
                    .build();

            HttpResponse<byte[]> resp;
            try {
                resp = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            } catch (Exception e) {
                throw new BadRequestException("Không thể tải ảnh từ URL ở trang " + pageNum + ": " + e.getMessage());
            }

            if (resp.statusCode() != 200) {
                throw new BadRequestException("Không tải được ảnh ở trang " + pageNum + " (máy chủ ảnh trả về HTTP " + resp.statusCode() + ").");
            }

            byte[] bytes = resp.body();
            if (bytes == null || bytes.length == 0) {
                throw new BadRequestException("Tệp ảnh tải về ở trang " + pageNum + " bị rỗng.");
            }
            if (bytes.length > MAX_IMAGE_BYTES) {
                throw new BadRequestException("Ảnh ở trang " + pageNum + " vượt quá giới hạn 15MB.");
            }

            String headerContentType = resp.headers().firstValue("Content-Type").orElse("");
            if (headerContentType.contains(";")) {
                headerContentType = headerContentType.substring(0, headerContentType.indexOf(';'));
            }
            String detectedMime = normalizeMimeType(headerContentType.trim().toLowerCase(Locale.ROOT), bytes);
            if (detectedMime == null) {
                throw new BadRequestException("Đường dẫn ở trang " + pageNum + " không phải là tệp hình ảnh hợp lệ.");
            }

            return new LoadedImage(bytes, detectedMime, "URL");
        }

        throw new BadRequestException("Nguồn ảnh ở trang " + pageNum + " không hợp lệ. Chỉ hỗ trợ tải tệp ảnh hoặc đường dẫn http(s)://.");
    }

    private void validatePublicHttpUri(URI uri, int pageNum) {
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new BadRequestException("URL ảnh ở trang " + pageNum + " thiếu tên miền hợp lệ.");
        }
        String lowerHost = host.toLowerCase(Locale.ROOT);
        if ("localhost".equals(lowerHost) || lowerHost.endsWith(".local")) {
            throw new BadRequestException("Không cho phép tải ảnh từ địa chỉ nội bộ (" + host + ").");
        }
        try {
            InetAddress address = InetAddress.getByName(host);
            if (address.isAnyLocalAddress()
                    || address.isLoopbackAddress()
                    || address.isLinkLocalAddress()
                    || address.isSiteLocalAddress()) {
                throw new BadRequestException("Không cho phép tải ảnh từ dải địa chỉ mạng nội bộ (" + host + ").");
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new BadRequestException("Không thể phân giải tên miền ảnh ở trang " + pageNum + ": " + host);
        }
    }

    private byte[] decodeBase64Bytes(String base64Payload, int pageNum) {
        try {
            byte[] decoded = Base64.getMimeDecoder().decode(base64Payload);
            if (decoded.length == 0) {
                throw new BadRequestException("Dữ liệu ảnh ở trang " + pageNum + " bị rỗng.");
            }
            if (decoded.length > MAX_IMAGE_BYTES) {
                throw new BadRequestException("Ảnh ở trang " + pageNum + " vượt quá giới hạn 15MB.");
            }
            return decoded;
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Chuỗi dữ liệu ảnh base64 ở trang " + pageNum + " không hợp lệ.");
        }
    }

    private String normalizeMimeType(String declaredMime, byte[] bytes) {
        String sniffed = sniffImageMime(bytes);
        if (sniffed != null) {
            return sniffed;
        }
        if (declaredMime != null && declaredMime.startsWith("image/")) {
            return "image/jpg".equals(declaredMime) ? "image/jpeg" : declaredMime;
        }
        return null;
    }

    private String sniffImageMime(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') return "image/gif";
        if (b[0] == 'B' && b[1] == 'M') return "image/bmp";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }

    private BufferedImage toRgbWhiteBackground(BufferedImage source) {
        if (source.getType() == BufferedImage.TYPE_INT_RGB) {
            return source;
        }
        BufferedImage rgb = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        try {
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
            g.drawImage(source, 0, 0, null);
        } finally {
            g.dispose();
        }
        return rgb;
    }

    private Path resolveMergedPdfDirectory() {
        Path base = Files.exists(Paths.get("backend"))
                ? Paths.get("backend", "uploads", "merged-pdfs")
                : Paths.get("uploads", "merged-pdfs");
        try {
            Files.createDirectories(base);
        } catch (IOException e) {
            throw new BadRequestException("Không thể tạo thư mục lưu tệp PDF tạm: " + e.getMessage());
        }
        return base;
    }

    private void deleteQuietly(File f) {
        if (f != null && f.exists()) {
            try {
                Files.deleteIfExists(f.toPath());
            } catch (IOException ignored) {}
        }
    }

    private String cleanJsonFence(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("(?s)^\\s*```(?:json)?\\s*", "")
                .replaceAll("(?s)\\s*```\\s*$", "")
                .trim();
    }

    private String stripHtmlAndTruncate(String html, int maxLen) {
        if (html == null || html.isBlank()) return "";
        String plain = html.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim();
        return plain.length() <= maxLen ? plain : plain.substring(0, maxLen) + "...";
    }

    private String toSlug(String input) {
        if (input == null) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        String noAccent = Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("")
                .replace("đ", "d").replace("Đ", "D");
        return noAccent.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
    }
}
