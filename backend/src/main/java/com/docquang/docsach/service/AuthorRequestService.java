package com.docquang.docsach.service;

import com.docquang.docsach.dto.AuthorRequestDTO;
import com.docquang.docsach.entity.AuthorRequest;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.AuthorRequestRepository;
import com.docquang.docsach.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthorRequestService {

    private final AuthorRequestRepository authorRequestRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final NotificationService notificationService;

    @Transactional
    public AuthorRequest submitUpgradeRequest(AuthorRequestDTO.UpgradeRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn chưa đăng nhập!");

        if ("ROLE_AUTHOR".equals(user.getRole()) || "ROLE_ADMIN".equals(user.getRole())) {
            throw new BadRequestException("Tài khoản của bạn đã là Tác giả hoặc Quản trị viên!");
        }

        if (!Boolean.TRUE.equals(request.getCopyrightAgreed())) {
            throw new IllegalArgumentException("Bạn bắt buộc phải tích chọn cam kết bản quyền (BR05)!");
        }

        if (authorRequestRepository.existsByUserIdAndStatus(user.getUserId(), "PENDING")) {
            throw new IllegalArgumentException("Bạn đã có đơn xin nâng quyền đang chờ xét duyệt!");
        }

        AuthorRequest req = AuthorRequest.builder()
                .userId(user.getUserId())
                .penName(request.getPenName())
                .genres(request.getGenres())
                .introduction(request.getIntroduction())
                .copyrightAgreed(true)
                .status("PENDING")
                .build();

        return authorRequestRepository.save(req);
    }

    public List<AuthorRequest> getMyRequests() {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn chưa đăng nhập!");
        return authorRequestRepository.findByUserIdOrderByCreatedAtDesc(user.getUserId());
    }

    public List<AuthorRequest> getAllPendingRequests() {
        return authorRequestRepository.findByStatusOrderByCreatedAtDesc("PENDING");
    }

    @Transactional
    public AuthorRequest reviewRequest(Long requestId, AuthorRequestDTO.ReviewActionRequest request) {
        User admin = authService.getCurrentUser();
        if (admin == null || !"ROLE_ADMIN".equals(admin.getRole())) {
            throw new AccessDeniedException("Chỉ Quản trị viên mới có quyền duyệt đơn nâng cấp Tác giả!");
        }

        AuthorRequest req = authorRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn yêu cầu", "ID", requestId));

        if (!"PENDING".equals(req.getStatus())) {
            throw new BadRequestException("Đơn yêu cầu này đã được xử lý trước đó!");
        }

        req.setStatus(request.getStatus());
        req.setAdminNote(request.getAdminNote());
        req.setReviewedBy(admin.getUserId());
        req.setReviewedAt(LocalDateTime.now());

        if ("APPROVED".equals(request.getStatus())) {
            userRepository.findById(req.getUserId()).ifPresent(u -> {
                u.setRole("ROLE_AUTHOR");
                userRepository.save(u);
            });
            notificationService.sendNotification(
                    req.getUserId(),
                    "Đơn đăng ký Tác giả đã được phê duyệt",
                    "Chúc mừng! Tài khoản của bạn đã được nâng quyền thành Tác giả (ROLE_AUTHOR). Hãy mở Bàn sáng tác để đăng tải tác phẩm đầu tiên.",
                    "/author/studio"
            );
        } else if ("REJECTED".equals(request.getStatus())) {
            String noteText = (request.getAdminNote() != null && !request.getAdminNote().isBlank())
                    ? " Lý do: " + request.getAdminNote()
                    : "";
            notificationService.sendNotification(
                    req.getUserId(),
                    "Đơn đăng ký Tác giả chưa được duyệt",
                    "Yêu cầu nâng quyền Tác giả của bạn đã bị từ chối." + noteText,
                    "/profile"
            );
        }

        return authorRequestRepository.save(req);
    }
}
