package com.docquang.docsach.config;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Component
public class JwtTokenProvider {

    // Khóa bí mật tối thiểu 256 bits (32 ký tự) cho HS256, đọc từ biến môi trường JWT_SECRET
    @org.springframework.beans.factory.annotation.Value("${app.jwt.secret:}")
    private String jwtSecret;
    // Thời hạn token: 7 ngày (tính theo milliseconds)
    private static final long JWT_EXPIRATION = 7 * 24 * 60 * 60 * 1000L;

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(requireSecret().getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String requireSecret() {
        if (jwtSecret == null || jwtSecret.length() < 32) {
            throw new IllegalStateException("Chưa cấu hình JWT_SECRET (tối thiểu 32 ký tự) trong backend/.env hoặc biến môi trường");
        }
        return jwtSecret;
    }

    public String generateToken(Long userId, String username, String role) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + JWT_EXPIRATION);

        return Jwts.builder()
                .setSubject(Long.toString(userId))
                .claim("username", username)
                .claim("role", role)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public Long getUserIdFromJWT(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();

        return Long.parseLong(claims.getSubject());
    }

    public boolean validateToken(String authToken) {
        try {
            Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(authToken);
            return true;
        } catch (Exception ex) {
            return false;
        }
    }
}
