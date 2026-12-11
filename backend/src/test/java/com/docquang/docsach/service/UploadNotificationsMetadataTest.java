package com.docquang.docsach.service;

import com.docquang.docsach.controller.FileUploadController;
import com.docquang.docsach.dto.ApiResponse;
import com.docquang.docsach.entity.Notification;
import com.docquang.docsach.entity.OriginalAuthor;
import com.docquang.docsach.entity.OriginalPublisher;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.repository.NotificationRepository;
import com.docquang.docsach.repository.OriginalAuthorRepository;
import com.docquang.docsach.repository.OriginalPublisherRepository;
import com.docquang.docsach.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class UploadNotificationsMetadataTest {

    @Mock
    private CloudflareR2Service cloudflareR2Service;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthService authService;

    @Mock
    private OriginalAuthorRepository originalAuthorRepository;

    @Mock
    private OriginalPublisherRepository originalPublisherRepository;

    private FileUploadController fileUploadController;
    private NotificationService notificationService;
    private OriginalMetadataService originalMetadataService;

    @BeforeEach
    void setUp() {
        fileUploadController = new FileUploadController(cloudflareR2Service);
        ReflectionTestUtils.setField(fileUploadController, "serverPort", 8080);

        notificationService = new NotificationService(notificationRepository, userRepository, authService);
        originalMetadataService = new OriginalMetadataService(originalAuthorRepository, originalPublisherRepository);
    }

    private byte[] makePngBytes() throws Exception {
        BufferedImage img = new BufferedImage(32, 32, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 32, 32);
        g.dispose();
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(img, "png", baos);
        return baos.toByteArray();
    }

    @Test
    @DisplayName("Upload Avatar: Ảnh PNG hợp lệ đẩy thẳng lên Cloudflare R2 thư mục avatars")
    void testUploadAvatar_UploadsToR2() throws Exception {
        when(cloudflareR2Service.isConfigured()).thenReturn(true);
        when(cloudflareR2Service.uploadFile(any(), eq("avatars")))
                .thenReturn("https://pub-demo.r2.dev/avatars/user1.png");

        MockMultipartFile file = new MockMultipartFile("file", "avatar.png", "image/png", makePngBytes());
        ApiResponse<Map<String, Object>> res = fileUploadController.uploadAvatar(file);

        assertTrue(res.isSuccess());
        assertEquals("CLOUDFLARE_R2", res.getData().get("storage"));
        assertEquals("https://pub-demo.r2.dev/avatars/user1.png", res.getData().get("url"));
    }

    @Test
    @DisplayName("Upload Cover: Ảnh PNG hợp lệ đẩy thẳng lên Cloudflare R2")
    void testUploadCover_UploadsToR2() throws Exception {
        when(cloudflareR2Service.isConfigured()).thenReturn(true);
        when(cloudflareR2Service.uploadFile(any(), eq("covers")))
                .thenReturn("https://pub-demo.r2.dev/covers/test.png");

        MockMultipartFile file = new MockMultipartFile("file", "cover.png", "image/png", makePngBytes());
        ApiResponse<Map<String, Object>> res = fileUploadController.uploadCover(file);

        assertTrue(res.isSuccess());
        assertEquals("CLOUDFLARE_R2", res.getData().get("storage"));
        assertEquals("https://pub-demo.r2.dev/covers/test.png", res.getData().get("url"));
    }

    @Test
    @DisplayName("Upload Cover & PDF: Từ chối tệp sai chữ ký định dạng")
    void testUpload_InvalidMagicBytes_ThrowsBadRequest() {
        MockMultipartFile fakeImg = new MockMultipartFile(
                "file", "fake.png", "image/png", "not-an-image".getBytes(StandardCharsets.UTF_8)
        );
        assertThrows(BadRequestException.class, () -> fileUploadController.uploadCover(fakeImg));

        MockMultipartFile fakePdf = new MockMultipartFile(
                "file", "fake.pdf", "application/pdf", "not-a-pdf".getBytes(StandardCharsets.UTF_8)
        );
        assertThrows(BadRequestException.class, () -> fileUploadController.uploadPdf(fakePdf));
    }

    @Test
    @DisplayName("Upload PDF: Tệp %PDF- hợp lệ đẩy lên Cloudflare R2")
    void testUploadPdf_ValidPdfUploadsToR2() throws Exception {
        when(cloudflareR2Service.isConfigured()).thenReturn(true);
        when(cloudflareR2Service.uploadFile(any(), eq("pdfs")))
                .thenReturn("https://pub-demo.r2.dev/pdfs/chapter1.pdf");

        MockMultipartFile pdfFile = new MockMultipartFile(
                "file", "chapter1.pdf", "application/pdf", "%PDF-1.4\n%%EOF".getBytes(StandardCharsets.ISO_8859_1)
        );
        ApiResponse<Map<String, Object>> res = fileUploadController.uploadPdf(pdfFile);

        assertTrue(res.isSuccess());
        assertEquals("CLOUDFLARE_R2", res.getData().get("storage"));
        assertEquals("https://pub-demo.r2.dev/pdfs/chapter1.pdf", res.getData().get("url"));
    }

    @Test
    @DisplayName("Notifications: Đánh dấu đã đọc kiểm tra đúng chủ sở hữu & broadcast bỏ qua tài khoản BANNED")
    void testNotifications_OwnershipAndBroadcast() {
        User owner = User.builder().userId(10L).username("reader").status("ACTIVE").build();
        User banned = User.builder().userId(11L).username("baduser").status("BANNED").build();

        Notification notifOfOther = Notification.builder()
                .notificationId(50L).userId(99L).title("T").content("C").isRead(false).build();
        when(authService.getCurrentUser()).thenReturn(owner);
        when(notificationRepository.findById(50L)).thenReturn(Optional.of(notifOfOther));

        assertThrows(AccessDeniedException.class, () -> notificationService.markAsRead(50L));

        when(userRepository.findAll()).thenReturn(List.of(owner, banned));
        when(notificationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        int sent = notificationService.broadcastToAllUsers("Bảo trì", "Hệ thống cập nhật", "/about");

        assertEquals(1, sent);
        verify(notificationRepository, times(1)).save(any(Notification.class));
    }

    @Test
    @DisplayName("OriginalMetadata: Tạo mới, chống trùng tên và tự động resolve FK cho sách")
    void testOriginalMetadata_CrudAndResolve() {
        when(originalAuthorRepository.findByNameIgnoreCase("Nam Cao")).thenReturn(Optional.empty());
        when(originalAuthorRepository.save(any())).thenAnswer(inv -> {
            OriginalAuthor a = inv.getArgument(0);
            a.setOriginalAuthorId(7);
            return a;
        });

        Integer resolvedAuthorId = originalMetadataService.resolveOrCreateAuthorId("Nam Cao");
        assertEquals(7, resolvedAuthorId);

        OriginalPublisher existingPub = OriginalPublisher.builder().publisherId(3).name("NXB Trẻ").build();
        when(originalPublisherRepository.findByNameIgnoreCase("NXB Trẻ")).thenReturn(Optional.of(existingPub));
        assertThrows(BadRequestException.class, () -> originalMetadataService.createPublisher("NXB Trẻ", "desc"));
        assertEquals(3, originalMetadataService.resolveOrCreatePublisherId("NXB Trẻ"));
    }
}
