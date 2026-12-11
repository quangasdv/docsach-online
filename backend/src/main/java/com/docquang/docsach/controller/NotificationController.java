package com.docquang.docsach.controller;

import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.entity.Notification;
import com.docquang.docsach.service.NotificationService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Map<String, Object>> getMyNotifications() {
        return ApiResponse.ok(notificationService.getMyNotifications());
    }

    @GetMapping("/unread-count")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Map<String, Long>> getUnreadCount() {
        return ApiResponse.ok(Map.of("unreadCount", notificationService.getUnreadCount()));
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Notification> markAsRead(@PathVariable Long id) {
        return ApiResponse.ok("Đã đánh dấu thông báo là đã đọc", notificationService.markAsRead(id));
    }

    @PutMapping("/read-all")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Map<String, Integer>> markAllAsRead() {
        int updated = notificationService.markAllAsRead();
        return ApiResponse.ok("Đã đánh dấu tất cả thông báo là đã đọc", Map.of("updated", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> deleteNotification(@PathVariable Long id) {
        notificationService.deleteNotification(id);
        return ApiResponse.ok("Đã xóa thông báo", null);
    }

    @PostMapping("/broadcast")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String, Integer>> broadcast(@RequestBody BroadcastRequest request) {
        int sent = notificationService.broadcastToAllUsers(
                request != null ? request.getTitle() : null,
                request != null ? request.getContent() : null,
                request != null ? request.getLinkUrl() : null
        );
        return ApiResponse.ok("Đã gửi thông báo hệ thống tới " + sent + " tài khoản", Map.of("sentCount", sent));
    }

    @Data
    public static class BroadcastRequest {
        private String title;
        private String content;
        private String linkUrl;
    }
}
