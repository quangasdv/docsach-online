package com.docquang.docsach.service;

import com.docquang.docsach.entity.Notification;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.NotificationRepository;
import com.docquang.docsach.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AuthService authService;

    @Transactional
    public Notification sendNotification(Long userId, String title, String content, String linkUrl) {
        if (userId == null) return null;
        String safeTitle = truncate(title, 200);
        String safeContent = truncate(content, 500);
        String safeLink = (linkUrl != null && !linkUrl.isBlank()) ? truncate(linkUrl.trim(), 255) : null;

        Notification notification = Notification.builder()
                .userId(userId)
                .title(safeTitle.isBlank() ? "Thông báo từ hệ thống" : safeTitle)
                .content(safeContent.isBlank() ? "Bạn có một cập nhật mới." : safeContent)
                .linkUrl(safeLink)
                .isRead(false)
                .build();
        return notificationRepository.save(notification);
    }

    public Map<String, Object> getMyNotifications() {
        User currentUser = requireCurrentUser();
        List<Notification> list = notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(currentUser.getUserId());
        long unreadCount = notificationRepository.countByUserIdAndIsReadFalse(currentUser.getUserId());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("notifications", list);
        res.put("unreadCount", unreadCount);
        return res;
    }

    public long getUnreadCount() {
        User currentUser = requireCurrentUser();
        return notificationRepository.countByUserIdAndIsReadFalse(currentUser.getUserId());
    }

    @Transactional
    public Notification markAsRead(Long notificationId) {
        User currentUser = requireCurrentUser();
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Thông báo", "ID", notificationId));

        if (!notification.getUserId().equals(currentUser.getUserId())) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên thông báo này.");
        }

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification = notificationRepository.save(notification);
        }
        return notification;
    }

    @Transactional
    public int markAllAsRead() {
        User currentUser = requireCurrentUser();
        return notificationRepository.markAllReadByUserId(currentUser.getUserId());
    }

    @Transactional
    public void deleteNotification(Long notificationId) {
        User currentUser = requireCurrentUser();
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Thông báo", "ID", notificationId));

        if (!notification.getUserId().equals(currentUser.getUserId())) {
            throw new AccessDeniedException("Bạn không có quyền xóa thông báo này.");
        }

        notificationRepository.delete(notification);
    }

    @Transactional
    public int broadcastToAllUsers(String title, String content, String linkUrl) {
        if (title == null || title.isBlank()) {
            throw new BadRequestException("Tiêu đề thông báo không được để trống.");
        }
        if (content == null || content.isBlank()) {
            throw new BadRequestException("Nội dung thông báo không được để trống.");
        }

        List<User> users = userRepository.findAll();
        int sent = 0;
        for (User u : users) {
            if (!"BANNED".equalsIgnoreCase(u.getStatus())) {
                sendNotification(u.getUserId(), title, content, linkUrl);
                sent++;
            }
        }
        log.info("Admin đã gửi thông báo hệ thống '{}' tới {} người dùng.", title, sent);
        return sent;
    }

    private User requireCurrentUser() {
        User user = authService.getCurrentUser();
        if (user == null) {
            throw new AuthenticationCredentialsNotFoundException("Bạn cần đăng nhập để xem thông báo.");
        }
        return user;
    }

    private String truncate(String s, int maxLen) {
        if (s == null) return "";
        String t = s.trim();
        return t.length() <= maxLen ? t : t.substring(0, maxLen);
    }
}
