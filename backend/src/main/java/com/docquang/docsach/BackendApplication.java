package com.docquang.docsach;

import com.docquang.docsach.entity.User;
import com.docquang.docsach.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class BackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }

    @Bean
    public CommandLineRunner initAdminUser(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            userRepository.findByUsername("admin").ifPresent(admin -> {
                if (!passwordEncoder.matches("Admin@123", admin.getPasswordHash())) {
                    admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
                    userRepository.save(admin);
                    System.out.println("[✓] Đã khởi tạo và đồng bộ mật khẩu tài khoản Admin: Admin@123");
                }
            });
        };
    }
}
