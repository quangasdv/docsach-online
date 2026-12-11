package com.docquang.docsach.service;

import com.docquang.docsach.config.JwtTokenProvider;
import com.docquang.docsach.dto.AuthDTO;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthServiceForgotPasswordTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenProvider tokenProvider;

    @Mock
    private PasswordResetService passwordResetService;

    @InjectMocks
    private AuthService authService;

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .userId(1L)
                .username("reader1")
                .email("reader1@gmail.com")
                .passwordHash("oldHashedPassword")
                .fullName("Độc Giả 1")
                .role("ROLE_READER")
                .status("ACTIVE")
                .build();
    }

    private static AuthDTO.ForgotPasswordRequest forgot(String input) {
        return AuthDTO.ForgotPasswordRequest.builder().emailOrUsername(input).build();
    }

    private static AuthDTO.ResetPasswordRequest reset(String input, String code, String pw, String confirm) {
        return AuthDTO.ResetPasswordRequest.builder()
                .emailOrUsername(input).code(code).newPassword(pw).confirmPassword(confirm).build();
    }

    @Test
    @DisplayName("Bước 1 - Quên mật khẩu: Nhập đúng Email -> Gửi mã xác nhận")
    void testRequestReset_WithEmail_SendsCode() {
        when(userRepository.findByEmail("reader1@gmail.com")).thenReturn(Optional.of(testUser));

        authService.requestPasswordReset(forgot("reader1@gmail.com"));

        verify(passwordResetService).sendResetCode(testUser);
    }

    @Test
    @DisplayName("Bước 1 - Quên mật khẩu: Nhập đúng Username -> Gửi mã xác nhận")
    void testRequestReset_WithUsername_SendsCode() {
        when(userRepository.findByEmail("reader1")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("reader1")).thenReturn(Optional.of(testUser));

        authService.requestPasswordReset(forgot("reader1"));

        verify(passwordResetService).sendResetCode(testUser);
    }

    @Test
    @DisplayName("Bước 1 - Quên mật khẩu: Tài khoản không tồn tại -> Không báo lỗi, không gửi mã (chống dò tài khoản)")
    void testRequestReset_NotFound_SilentlyIgnored() {
        when(userRepository.findByEmail("notfound@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("notfound@gmail.com")).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> authService.requestPasswordReset(forgot("notfound@gmail.com")));
        verifyNoInteractions(passwordResetService);
    }

    @Test
    @DisplayName("Bước 1 - Quên mật khẩu: Tài khoản bị khóa -> Không gửi mã")
    void testRequestReset_BannedUser_NoCodeSent() {
        testUser.setStatus("BANNED");
        when(userRepository.findByEmail("banned@gmail.com")).thenReturn(Optional.of(testUser));

        assertDoesNotThrow(() -> authService.requestPasswordReset(forgot("banned@gmail.com")));
        verifyNoInteractions(passwordResetService);
    }

    @Test
    @DisplayName("Bước 2 - Đặt lại mật khẩu: Mã đúng -> Đổi mật khẩu thành công")
    void testResetPassword_Success() {
        when(userRepository.findByEmail("reader1@gmail.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.encode("newPassword123")).thenReturn("newHashedPassword");

        assertDoesNotThrow(() -> authService.resetPassword(reset("reader1@gmail.com", "123456", "newPassword123", "newPassword123")));

        verify(passwordResetService).verifyAndConsume(testUser, "123456");
        verify(userRepository, times(1)).save(testUser);
        assertEquals("newHashedPassword", testUser.getPasswordHash());
    }

    @Test
    @DisplayName("Bước 2 - Đặt lại mật khẩu: Mã sai/hết hạn -> Báo lỗi và KHÔNG đổi mật khẩu")
    void testResetPassword_InvalidCode_DoesNotChangePassword() {
        when(userRepository.findByEmail("reader1@gmail.com")).thenReturn(Optional.of(testUser));
        doThrow(new IllegalArgumentException("Mã xác nhận không đúng hoặc đã hết hạn."))
                .when(passwordResetService).verifyAndConsume(testUser, "000000");

        assertThrows(IllegalArgumentException.class,
                () -> authService.resetPassword(reset("reader1@gmail.com", "000000", "newPassword123", "newPassword123")));

        verify(userRepository, never()).save(any());
        assertEquals("oldHashedPassword", testUser.getPasswordHash());
    }

    @Test
    @DisplayName("Bước 2 - Đặt lại mật khẩu: Tài khoản không tồn tại -> Cùng thông báo lỗi chung")
    void testResetPassword_UnknownUser_GenericError() {
        when(userRepository.findByEmail("nobody")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("nobody")).thenReturn(Optional.empty());

        Exception ex = assertThrows(IllegalArgumentException.class,
                () -> authService.resetPassword(reset("nobody", "123456", "newPassword123", "newPassword123")));
        assertTrue(ex.getMessage().contains("Mã xác nhận không đúng"));
        verifyNoInteractions(passwordResetService);
    }

    @Test
    @DisplayName("Bước 2 - Đặt lại mật khẩu: Xác nhận mật khẩu không khớp -> Báo lỗi IllegalArgumentException")
    void testResetPassword_PasswordMismatch_ThrowsException() {
        Exception ex = assertThrows(IllegalArgumentException.class,
                () -> authService.resetPassword(reset("reader1@gmail.com", "123456", "newPassword123", "mismatchPassword")));
        assertTrue(ex.getMessage().contains("không trùng khớp"));
    }
}
