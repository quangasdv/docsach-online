package com.docquang.docsach.service;

import com.docquang.docsach.config.CustomUserPrincipal;
import com.docquang.docsach.config.JwtTokenProvider;
import com.docquang.docsach.dto.AuthDTO;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final PasswordResetService passwordResetService;

    public AuthDTO.AuthResponse login(AuthDTO.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsernameOrEmail(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        CustomUserPrincipal userPrincipal = (CustomUserPrincipal) authentication.getPrincipal();

        String token = tokenProvider.generateToken(userPrincipal.getUserId(), userPrincipal.getUsername(), userPrincipal.getRole());

        User user = userRepository.findById(userPrincipal.getUserId()).orElseThrow();

        return AuthDTO.AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    @Transactional
    public AuthDTO.AuthResponse register(AuthDTO.RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Tên đăng nhập '" + request.getUsername() + "' đã được sử dụng!");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email '" + request.getEmail() + "' đã được đăng ký!");
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role("ROLE_READER")
                .status("ACTIVE")
                .build();

        user = userRepository.save(user);

        String token = tokenProvider.generateToken(user.getUserId(), user.getUsername(), user.getRole());

        return AuthDTO.AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal().equals("anonymousUser")) {
            return null;
        }
        CustomUserPrincipal principal = (CustomUserPrincipal) auth.getPrincipal();
        return userRepository.findById(principal.getUserId()).orElse(null);
    }

    @Transactional
    public User updateProfile(AuthDTO.UpdateProfileRequest request) {
        User currentUser = getCurrentUser();
        if (currentUser == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        if (request.getFullName() != null) currentUser.setFullName(request.getFullName());
        if (request.getAvatarUrl() != null) {
            currentUser.setAvatarUrl(request.getAvatarUrl().isBlank() ? null : request.getAvatarUrl().trim());
        }
        if (request.getBio() != null) currentUser.setBio(request.getBio());

        return userRepository.save(currentUser);
    }

    @Transactional
    public void changePassword(AuthDTO.ChangePasswordRequest request) {
        User currentUser = getCurrentUser();
        if (currentUser == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        if (!passwordEncoder.matches(request.getOldPassword(), currentUser.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu cũ không chính xác!");
        }

        currentUser.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(currentUser);
    }

    // Bước 1: gửi mã xác nhận tới email. Không báo lỗi khi tài khoản không tồn tại / bị khóa (chống dò tài khoản).
    public void requestPasswordReset(AuthDTO.ForgotPasswordRequest request) {
        String input = request.getEmailOrUsername().trim();
        userRepository.findByEmail(input)
                .or(() -> userRepository.findByUsername(input))
                .filter(u -> !"BANNED".equalsIgnoreCase(u.getStatus()))
                .ifPresentOrElse(
                        passwordResetService::sendResetCode,
                        () -> log.info("[RESET PASSWORD] Yêu cầu cho tài khoản không tồn tại hoặc bị khóa, bỏ qua."));
    }

    // Bước 2: kiểm tra mã xác nhận rồi mới đổi mật khẩu
    @Transactional
    public void resetPassword(AuthDTO.ResetPasswordRequest request) {
        String input = request.getEmailOrUsername().trim();

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Mật khẩu mới và xác nhận mật khẩu không trùng khớp!");
        }

        final String invalidMsg = "Mã xác nhận không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới.";
        User user = userRepository.findByEmail(input)
                .or(() -> userRepository.findByUsername(input))
                .filter(u -> !"BANNED".equalsIgnoreCase(u.getStatus()))
                .orElseThrow(() -> new IllegalArgumentException(invalidMsg));

        passwordResetService.verifyAndConsume(user, request.getCode());

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(java.time.LocalDateTime.now());
        userRepository.save(user);

        log.info("[RESET PASSWORD] Đặt lại mật khẩu thành công cho tài khoản '{}'", user.getUsername());
    }
}
