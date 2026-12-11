package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.dto.AuthDTO;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ApiResponse<AuthDTO.AuthResponse> login(@Valid @RequestBody AuthDTO.LoginRequest request) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(request));
    }

    @PostMapping("/register")
    public ApiResponse<AuthDTO.AuthResponse> register(@Valid @RequestBody AuthDTO.RegisterRequest request) {
        return ApiResponse.ok("Đăng ký tài khoản thành công", authService.register(request));
    }

    @GetMapping("/me")
    public ApiResponse<User> getCurrentUser() {
        User user = authService.getCurrentUser();
        if (user == null) {
            return ApiResponse.error("Chưa đăng nhập");
        }
        return ApiResponse.ok(user);
    }

    @PutMapping("/profile")
    public ApiResponse<User> updateProfile(@RequestBody AuthDTO.UpdateProfileRequest request) {
        return ApiResponse.ok("Cập nhật thông tin thành công", authService.updateProfile(request));
    }

    @PutMapping("/change-password")
    public ApiResponse<Void> changePassword(@Valid @RequestBody AuthDTO.ChangePasswordRequest request) {
        authService.changePassword(request);
        return ApiResponse.ok("Đổi mật khẩu thành công", null);
    }

    // Bước 1: gửi mã xác nhận 6 số tới email của tài khoản (luôn trả cùng một thông báo để không lộ tài khoản có tồn tại hay không)
    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody AuthDTO.ForgotPasswordRequest request) {
        authService.requestPasswordReset(request);
        return ApiResponse.ok("Nếu tài khoản tồn tại, mã xác nhận đã được gửi tới email đăng ký. Mã có hiệu lực 15 phút.", null);
    }

    // Bước 2: nhập mã xác nhận + mật khẩu mới

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody AuthDTO.ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ApiResponse.ok("Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.", null);
    }
}
