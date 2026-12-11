package com.docquang.docsach.config;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final MaintenanceFilter maintenanceFilter;

    @org.springframework.beans.factory.annotation.Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .headers(headers -> headers.frameOptions(frame -> frame.disable()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setContentType("application/json;charset=UTF-8");
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    String json = String.format(
                        "{\"success\":false,\"status\":401,\"error\":\"UNAUTHORIZED\",\"message\":\"Yêu cầu cần xác thực (Token bị thiếu, không hợp lệ hoặc đã hết hạn).\",\"detail\":\"%s\",\"path\":\"%s\",\"timestamp\":\"%s\"}",
                        authException.getMessage() != null ? authException.getMessage().replace("\"", "\\\"") : "Chưa đăng nhập",
                        request.getRequestURI(),
                        LocalDateTime.now()
                    );
                    response.getWriter().write(json);
                })
                .accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setContentType("application/json;charset=UTF-8");
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    String json = String.format(
                        "{\"success\":false,\"status\":403,\"error\":\"FORBIDDEN\",\"message\":\"Bạn không có quyền truy cập chức năng này (Yêu cầu quyền Quản trị viên).\",\"detail\":\"%s\",\"path\":\"%s\",\"timestamp\":\"%s\"}",
                        accessDeniedException.getMessage() != null ? accessDeniedException.getMessage().replace("\"", "\\\"") : "Bị từ chối truy cập",
                        request.getRequestURI(),
                        LocalDateTime.now()
                    );
                    response.getWriter().write(json);
                })
            )
            .authorizeHttpRequests(auth -> auth
                // Công khai không cần đăng nhập
                .requestMatchers("/", "/error", "/error/**", "/covers/**", "/pdfs/**", "/api/system/status").permitAll()
                .requestMatchers("/api/auth/login", "/api/auth/register", "/api/auth/forgot-password", "/api/auth/reset-password").permitAll()

                // Endpoint thông tin tài khoản cá nhân
                .requestMatchers("/api/auth/me", "/api/auth/profile", "/api/auth/change-password").authenticated()

                // Sách cá nhân và Bàn làm việc tác giả yêu cầu đăng nhập
                .requestMatchers(HttpMethod.GET, "/api/books/my-personal", "/api/books/my-authored").authenticated()

                // Công khai cho mọi khách đọc
                .requestMatchers(HttpMethod.GET, 
                    "/api/books", "/api/books/**", 
                    "/api/categories", "/api/categories/**", 
                    "/api/chapters", "/api/chapters/**",
                    "/api/reviews/**", "/api/comments/**",
                    "/api/pdf/**",
                    "/api/original-authors", "/api/original-authors/**",
                    "/api/original-publishers", "/api/original-publishers/**"
                ).permitAll()
                
                // Yêu cầu xác thực đăng nhập đối với chức năng AI (Độc giả, Tác giả, Admin)
                .requestMatchers("/api/ai/**").authenticated()

                // Upload tệp lên Cloudflare R2 & Thông báo cá nhân yêu cầu đăng nhập
                .requestMatchers("/api/upload/**", "/api/notifications", "/api/notifications/**").authenticated()
                
                // Phân quyền Quản trị viên (bao gồm quản lý Danh mục Tác giả gốc / NXB gốc)
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/original-authors", "/api/original-publishers").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/original-authors/**", "/api/original-publishers/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/original-authors/**", "/api/original-publishers/**").hasRole("ADMIN")

                // Yêu cầu đăng nhập (Độc giả, Tác giả, Admin)
                .requestMatchers("/api/history", "/api/history/**", "/api/favorites", "/api/favorites/**", "/api/reports", "/api/reports/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/books", "/api/books/*/reviews", "/api/books/*/comments", "/api/chapters", "/api/chapters/**").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/books/**", "/api/chapters/**").authenticated()
                .requestMatchers(HttpMethod.DELETE, "/api/books/**", "/api/chapters/**").authenticated()
                .requestMatchers("/api/author-requests", "/api/author-requests/**").authenticated()

                // Mọi đường dẫn không khớp các quy tắc bảo mật trên được chuyển tiếp để xử lý 404
                .anyRequest().permitAll()
            );

        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterAfter(maintenanceFilter, JwtAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(",")).map(String::trim).filter(o -> !o.isEmpty()).toList());
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Collections.singletonList("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
