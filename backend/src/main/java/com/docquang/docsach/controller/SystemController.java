package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/system")
@RequiredArgsConstructor
public class SystemController {

    private final AdminService adminService;

    @GetMapping("/status")
    public ApiResponse<Map<String, Object>> getSystemStatus() {
        boolean maintenance = adminService.isMaintenanceMode();
        String message = maintenance
                ? "Hệ thống đang trong chế độ bảo trì nâng cấp theo quy định BR19. Vui lòng quay lại sau ít phút!"
                : "Hệ thống đang hoạt động bình thường.";
        return ApiResponse.ok(Map.of(
                "maintenanceMode", maintenance,
                "message", message
        ));
    }
}
