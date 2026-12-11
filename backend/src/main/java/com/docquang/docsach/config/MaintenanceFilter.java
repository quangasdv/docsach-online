package com.docquang.docsach.config;

import com.docquang.docsach.repository.SystemConfigRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class MaintenanceFilter extends OncePerRequestFilter {

    private final SystemConfigRepository systemConfigRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        // Kiểm tra xem hệ thống có đang bật chế độ bảo trì hay không
        boolean isMaintenance = systemConfigRepository.findById("MAINTENANCE_MODE")
                .map(c -> "true".equalsIgnoreCase(c.getConfigValue()))
                .orElse(false);

        if (isMaintenance) {
            String uri = request.getRequestURI();

            // Các đường dẫn bắt buộc mở để Admin có thể đăng nhập/tắt bảo trì và Frontend kiểm tra trạng thái bảo trì
            if (uri.startsWith("/api/auth/login") || uri.startsWith("/api/admin/") || uri.equals("/api/system/status") || uri.equals("/error")) {
                filterChain.doFilter(request, response);
                return;
            }

            // Kiểm tra xem người dùng hiện tại có phải là Admin (ROLE_ADMIN) hay không
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            boolean isAdmin = auth != null && auth.getAuthorities() != null &&
                    auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equalsIgnoreCase(a.getAuthority()));

            if (isAdmin) {
                // Admin được phép truy cập toàn bộ hệ thống để kiểm thử và sửa lỗi (BR19)
                filterChain.doFilter(request, response);
                return;
            }

            // Tất cả người dùng khác (Guest, Reader, Author) bị chặn với HTTP 503
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            response.setContentType("application/json;charset=UTF-8");
            String json = String.format(
                    "{\"success\":false,\"status\":503,\"error\":\"SERVICE_UNAVAILABLE\",\"message\":\"Hệ thống đang trong chế độ bảo trì nâng cấp theo quy định BR19. Vui lòng quay lại sau ít phút!\",\"path\":\"%s\",\"timestamp\":\"%s\"}",
                    uri,
                    LocalDateTime.now()
            );
            response.getWriter().write(json);
            return;
        }

        filterChain.doFilter(request, response);
    }
}
