package com.docquang.docsach.service;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.File;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.util.UUID;

@Service
@Slf4j
public class CloudflareR2Service {

    @Value("${cloudflare.r2.endpoint:}")
    private String endpoint;

    @Value("${cloudflare.r2.access-key:}")
    private String accessKey;

    @Value("${cloudflare.r2.secret-key:}")
    private String secretKey;

    @Value("${cloudflare.r2.bucket-name:docsach-storage}")
    private String bucketName;

    @Value("${cloudflare.r2.public-url:}")
    private String publicUrl;

    private S3Client s3Client;

    @PostConstruct
    public void init() {
        if (endpoint != null && !endpoint.isBlank() && accessKey != null && !accessKey.isBlank()) {
            try {
                this.s3Client = S3Client.builder()
                        .endpointOverride(URI.create(endpoint))
                        .credentialsProvider(StaticCredentialsProvider.create(
                                AwsBasicCredentials.create(accessKey, secretKey)
                        ))
                        .region(Region.of("auto"))
                        .build();
                log.info("Khởi tạo kết nối Cloudflare R2 S3 Client thành công cho bucket: {}", bucketName);
            } catch (Exception e) {
                log.error("Không thể khởi tạo S3 Client cho Cloudflare R2: {}", e.getMessage());
            }
        }
    }

    public boolean isConfigured() {
        return s3Client != null && publicUrl != null && !publicUrl.isBlank();
    }

    /**
     * Upload tệp từ MultipartFile lên Cloudflare R2
     * @param file Tệp người dùng upload từ trình duyệt
     * @param folder Thư mục trên R2 ('covers' hoặc 'pdfs')
     * @return Đường link công khai CDN truy cập file
     */
    public String uploadFile(MultipartFile file, String folder) throws IOException {
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        String key = folder + "/" + UUID.randomUUID() + extension;
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .contentType(contentType)
                .build();

        s3Client.putObject(request, RequestBody.fromInputStream(file.getInputStream(), file.getSize()));
        return buildPublicUrl(key);
    }

    /**
     * Upload trực tiếp tệp từ đĩa cứng lên Cloudflare R2 (phục vụ di chuyển dữ liệu)
     */
    public String uploadLocalFile(File file, String key, String contentType) throws IOException {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .contentType(contentType)
                .build();

        s3Client.putObject(request, RequestBody.fromFile(file));
        return buildPublicUrl(key);
    }

    /**
     * Xóa tệp trên R2 theo đường link công khai. Chỉ xóa tệp thuộc public-url của hệ thống
     * và nằm trong thư mục covers/ hoặc pdfs/. Lỗi chỉ được ghi log, không ném ra ngoài.
     * @return true nếu đã gửi lệnh xóa thành công
     */
    public boolean deleteByUrl(String url) {
        if (!isConfigured() || url == null || url.isBlank()) return false;
        String base = publicUrl.endsWith("/") ? publicUrl : publicUrl + "/";
        if (!url.startsWith(base)) return false;
        String key = url.substring(base.length());
        if (key.contains("..") || !(key.startsWith("covers/") || key.startsWith("pdfs/"))) return false;
        try {
            s3Client.deleteObject(DeleteObjectRequest.builder().bucket(bucketName).key(key).build());
            log.info("Đã xóa tệp R2: {}", key);
            return true;
        } catch (Exception e) {
            log.warn("Không xóa được tệp R2 {}: {}", key, e.getMessage());
            return false;
        }
    }

    /** Xóa các tệp sau khi giao dịch CSDL commit thành công (hoặc xóa ngay nếu không có giao dịch). */
    public void deleteAfterCommit(java.util.Collection<String> urls) {
        if (urls == null || urls.isEmpty()) return;
        java.util.List<String> copy = new java.util.ArrayList<>(urls);
        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            copy.forEach(CloudflareR2Service.this::deleteByUrl);
                        }
                    });
        } else {
            copy.forEach(this::deleteByUrl);
        }
    }

    private String buildPublicUrl(String key) {
        String base = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
        return base + "/" + key;
    }
}