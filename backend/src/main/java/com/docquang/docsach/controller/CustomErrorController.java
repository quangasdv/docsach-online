package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ErrorResponse;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

@RestController
public class CustomErrorController implements ErrorController {

    @RequestMapping(value = "/error", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> handleErrorHtml(HttpServletRequest request) {
        Object statusObj = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        Object messageObj = request.getAttribute(RequestDispatcher.ERROR_MESSAGE);
        Object requestUriObj = request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI);
        Object exceptionObj = request.getAttribute(RequestDispatcher.ERROR_EXCEPTION);

        int statusCode = (statusObj != null) ? Integer.parseInt(statusObj.toString()) : HttpStatus.NOT_FOUND.value();
        String path = (requestUriObj != null) ? requestUriObj.toString() : request.getRequestURI();
        String message = (messageObj != null && !messageObj.toString().isEmpty()) 
                ? messageObj.toString() 
                : (statusCode == 404 ? "Đường dẫn (URL) bạn vừa nhập không tồn tại hoặc đã bị xóa." : "Đã xảy ra sự cố khi xử lý yêu cầu.");
        String exceptionDetails = (exceptionObj != null) ? exceptionObj.toString() : "Không có thông tin ngoại lệ bổ sung.";

        String statusTitle = (statusCode == 404) ? "404 - KHÔNG TÌM THẤY TRANG" : (statusCode + " - LỖI HỆ THỐNG");
        String badgeColor = (statusCode == 404) ? "#f59e0b" : "#ef4444";

        String html = """
            <!DOCTYPE html>
            <html lang="vi">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>%s | Website Đọc Sách Online</title>
                <style>
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                        background: linear-gradient(135deg, #0f172a 0%%, #1e293b 100%%);
                        color: #f1f5f9;
                        min-height: 100vh;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 20px;
                    }
                    .container {
                        background: #1e293b;
                        border: 1px solid #334155;
                        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                        border-radius: 16px;
                        max-width: 650px;
                        width: 100%%;
                        padding: 40px;
                        text-align: center;
                    }
                    .badge {
                        display: inline-block;
                        background: %s;
                        color: #0f172a;
                        font-weight: 800;
                        font-size: 14px;
                        padding: 6px 16px;
                        border-radius: 9999px;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                        margin-bottom: 20px;
                    }
                    h1 {
                        font-size: 32px;
                        font-weight: 800;
                        color: #f8fafc;
                        margin-bottom: 12px;
                    }
                    p.desc {
                        color: #94a3b8;
                        font-size: 16px;
                        line-height: 1.6;
                        margin-bottom: 25px;
                    }
                    .details-box {
                        background: #0f172a;
                        border: 1px solid #334155;
                        border-radius: 10px;
                        padding: 16px 20px;
                        text-align: left;
                        margin-bottom: 30px;
                    }
                    .detail-row {
                        margin-bottom: 8px;
                        font-size: 14px;
                    }
                    .detail-row:last-child { margin-bottom: 0; }
                    .detail-label {
                        color: #64748b;
                        font-weight: 600;
                        display: inline-block;
                        width: 140px;
                    }
                    .detail-val {
                        color: #38bdf8;
                        font-family: monospace;
                        word-break: break-all;
                    }
                    .btn-group {
                        display: flex;
                        gap: 12px;
                        justify-content: center;
                        flex-wrap: wrap;
                    }
                    .btn {
                        display: inline-block;
                        padding: 12px 24px;
                        border-radius: 8px;
                        font-size: 14px;
                        font-weight: 600;
                        text-decoration: none;
                        transition: all 0.2s;
                    }
                    .btn-primary {
                        background: #3b82f6;
                        color: white;
                    }
                    .btn-primary:hover {
                        background: #2563eb;
                    }
                    .btn-secondary {
                        background: #334155;
                        color: #cbd5e1;
                    }
                    .btn-secondary:hover {
                        background: #475569;
                    }
                    .footer-note {
                        margin-top: 30px;
                        font-size: 13px;
                        color: #64748b;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="badge">Mã phản hồi: %d</div>
                    <h1>%s</h1>
                    <p class="desc">%s</p>
                    
                    <div class="details-box">
                        <div class="detail-row">
                            <span class="detail-label">Đường dẫn bị lỗi:</span>
                            <span class="detail-val">%s</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Mô tả cụ thể:</span>
                            <span class="detail-val" style="color: #fca5a5;">%s</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Chi tiết bổ sung:</span>
                            <span class="detail-val" style="color: #cbd5e1;">%s</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Thời điểm ghi nhận:</span>
                            <span class="detail-val" style="color: #94a3b8;">%s</span>
                        </div>
                    </div>

                    <div class="btn-group">
                        <a href="/" class="btn btn-primary">Trang chủ API</a>
                        <a href="/api/books" class="btn btn-secondary">Xem Danh mục Sách</a>
                        <a href="/api/categories" class="btn btn-secondary">Xem Thể loại</a>
                    </div>

                    <div class="footer-note">
                        Đồ án chuyên ngành: Xây dựng Website Đọc Sách Online — SV: Nguyễn Đăng Quang (1250080152)
                    </div>
                </div>
            </body>
            </html>
            """.formatted(
                statusTitle,
                badgeColor,
                statusCode,
                statusTitle,
                message,
                path,
                message,
                exceptionDetails,
                LocalDateTime.now()
            );

        return ResponseEntity.status(statusCode).contentType(MediaType.TEXT_HTML).body(html);
    }

    @RequestMapping(value = "/error", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ErrorResponse> handleErrorJson(HttpServletRequest request) {
        Object statusObj = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        Object messageObj = request.getAttribute(RequestDispatcher.ERROR_MESSAGE);
        Object requestUriObj = request.getAttribute(RequestDispatcher.ERROR_REQUEST_URI);
        Object exceptionObj = request.getAttribute(RequestDispatcher.ERROR_EXCEPTION);

        int statusCode = (statusObj != null) ? Integer.parseInt(statusObj.toString()) : HttpStatus.NOT_FOUND.value();
        String path = (requestUriObj != null) ? requestUriObj.toString() : request.getRequestURI();
        String message = (messageObj != null && !messageObj.toString().isEmpty()) 
                ? messageObj.toString() 
                : (statusCode == 404 ? "Đường dẫn yêu cầu không tồn tại trong hệ thống." : "Lỗi hệ thống khi xử lý yêu cầu.");
        String detail = (exceptionObj != null) ? exceptionObj.toString() : "Không tìm thấy tài nguyên xử lý đường dẫn tương ứng.";

        ErrorResponse errorResponse = ErrorResponse.builder()
                .success(false)
                .status(statusCode)
                .error(statusCode == 404 ? "PAGE_NOT_FOUND_404" : "HTTP_ERROR_" + statusCode)
                .message(message)
                .detail(detail)
                .path(path)
                .timestamp(LocalDateTime.now())
                .build();

        return ResponseEntity.status(statusCode).body(errorResponse);
    }
}
