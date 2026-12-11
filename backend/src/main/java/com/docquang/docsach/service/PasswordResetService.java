package com.docquang.docsach.service;

import com.docquang.docsach.entity.User;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Quản lý mã xác nhận đặt lại mật khẩu: sinh mã 6 số, gửi qua email, kiểm tra mã.
 * Mã được băm (BCrypt), có hạn 15 phút, dùng một lần, tối đa 5 lần nhập sai.
 * Mã lưu trong bộ nhớ nên sẽ mất khi khởi động lại backend (người dùng chỉ cần yêu cầu mã mới).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PasswordResetService {

    private static final Duration CODE_TTL = Duration.ofMinutes(15);
    private static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    private static final int MAX_ATTEMPTS = 5;

    private record ResetEntry(String codeHash, Instant expiresAt, Instant createdAt, int attempts) {}

    private final ConcurrentHashMap<Long, ResetEntry> entries = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    private final JavaMailSender mailSender;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.mail.from:no-reply@docsachonline.local}")
    private String mailFrom;

    /** Tạo mã mới và gửi email. Trả false nếu bị chặn do gửi quá dày (không gửi lại). */
    public boolean sendResetCode(User user) {
        ResetEntry old = entries.get(user.getUserId());
        if (old != null && Instant.now().isBefore(old.createdAt().plus(RESEND_COOLDOWN))) {
            log.info("[RESET PASSWORD] Bỏ qua yêu cầu gửi lại mã quá nhanh cho '{}'", user.getUsername());
            return false;
        }

        String code = String.format("%06d", random.nextInt(1_000_000));
        sendEmail(user, code);

        // Chỉ lưu mã sau khi gửi mail thành công
        Instant now = Instant.now();
        entries.put(user.getUserId(), new ResetEntry(passwordEncoder.encode(code), now.plus(CODE_TTL), now, 0));
        log.info("[RESET PASSWORD] Đã gửi mã xác nhận tới email của '{}'", user.getUsername());
        return true;
    }

    /** Kiểm tra mã; đúng thì xóa mã (dùng một lần). */
    public void verifyAndConsume(User user, String code) {
        ResetEntry entry = entries.get(user.getUserId());
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            entries.remove(user.getUserId());
            throw new IllegalArgumentException("Mã xác nhận không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới.");
        }
        if (entry.attempts() >= MAX_ATTEMPTS) {
            entries.remove(user.getUserId());
            throw new IllegalArgumentException("Bạn đã nhập sai mã quá nhiều lần. Vui lòng yêu cầu mã mới.");
        }
        if (code == null || !passwordEncoder.matches(code.trim(), entry.codeHash())) {
            entries.put(user.getUserId(),
                    new ResetEntry(entry.codeHash(), entry.expiresAt(), entry.createdAt(), entry.attempts() + 1));
            throw new IllegalArgumentException("Mã xác nhận không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới.");
        }
        entries.remove(user.getUserId());
    }

    private void sendEmail(User user, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(user.getEmail());
            helper.setSubject("Mã đặt lại mật khẩu - Đọc Sách Online");
            String name = (user.getFullName() != null && !user.getFullName().isBlank()) ? user.getFullName() : user.getUsername();
            helper.setText(
                    "Xin chào " + name + ",\n\n" +
                    "Mã xác nhận đặt lại mật khẩu của bạn là: " + code + "\n\n" +
                    "Mã có hiệu lực trong 15 phút và chỉ dùng được một lần.\n" +
                    "Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này, tài khoản của bạn vẫn an toàn.\n\n" +
                    "Đọc Sách Online");
            mailSender.send(message);
        } catch (Exception e) {
            log.error("[RESET PASSWORD] Gửi email thất bại: {}", e.getMessage());
            throw new IllegalStateException("Không thể gửi email xác nhận lúc này. Vui lòng thử lại sau.");
        }
    }
}
