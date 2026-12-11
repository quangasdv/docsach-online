package com.docquang.docsach.service;

import com.docquang.docsach.entity.User;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Properties;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PasswordResetServiceTest {

    private JavaMailSender mailSender;
    private PasswordResetService service;
    private User user;

    @BeforeEach
    void setUp() {
        mailSender = mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenAnswer(i -> new MimeMessage(Session.getInstance(new Properties())));
        service = new PasswordResetService(mailSender, new BCryptPasswordEncoder());
        org.springframework.test.util.ReflectionTestUtils.setField(service, "mailFrom", "no-reply@docsachonline.local");
        user = new User();
        user.setUserId(1L);
        user.setUsername("tester");
        user.setEmail("tester@example.com");
    }

    private String sentCode() throws Exception {
        ArgumentCaptor<MimeMessage> cap = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, atLeastOnce()).send(cap.capture());
        Matcher m = Pattern.compile("(\\d{6})").matcher((String) cap.getValue().getContent());
        assertTrue(m.find(), "Email phải chứa mã 6 số");
        return m.group(1);
    }

    @Test
    void correctCodeWorksOnlyOnce() throws Exception {
        assertTrue(service.sendResetCode(user));
        String code = sentCode();
        service.verifyAndConsume(user, code);
        assertThrows(IllegalArgumentException.class, () -> service.verifyAndConsume(user, code));
    }

    @Test
    void wrongCodeRejectedAndCorrectCodeStillWorksBeforeLimit() throws Exception {
        service.sendResetCode(user);
        String code = sentCode();
        String wrong = code.equals("000000") ? "111111" : "000000";
        assertThrows(IllegalArgumentException.class, () -> service.verifyAndConsume(user, wrong));
        service.verifyAndConsume(user, code);
    }

    @Test
    void lockedAfterFiveWrongAttempts() throws Exception {
        service.sendResetCode(user);
        String code = sentCode();
        String wrong = code.equals("000000") ? "111111" : "000000";
        for (int i = 0; i < 5; i++) {
            assertThrows(IllegalArgumentException.class, () -> service.verifyAndConsume(user, wrong));
        }
        assertThrows(IllegalArgumentException.class, () -> service.verifyAndConsume(user, code));
    }

    @Test
    void resendWithinCooldownIsSkipped() {
        assertTrue(service.sendResetCode(user));
        assertFalse(service.sendResetCode(user));
    }

    @Test
    void mailFailureThrowsAndStoresNoCode() {
        doThrow(new org.springframework.mail.MailSendException("smtp down")).when(mailSender).send(any(MimeMessage.class));
        assertThrows(IllegalStateException.class, () -> service.sendResetCode(user));
        assertThrows(IllegalArgumentException.class, () -> service.verifyAndConsume(user, "123456"));
    }
}
