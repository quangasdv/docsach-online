package com.docquang.docsach.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "Books")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "book_id")
    private Long bookId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "slug", nullable = false, unique = true)
    private String slug;

    @Column(name = "cover_image")
    private String coverImage;

    @Column(name = "summary", columnDefinition = "NVARCHAR(MAX)")
    private String summary;

    @Column(name = "book_type", nullable = false)
    private String bookType; // 'TEXT_BOOK' hoặc 'PAPER_SCANNED'

    @Column(name = "status", nullable = false)
    @Builder.Default
    private String status = "PUBLISHED"; // 'DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'HIDDEN'

    @Column(name = "is_personal")
    @Builder.Default
    private Boolean isPersonal = false;

    @Column(name = "allow_download")
    @Builder.Default
    private Boolean allowDownload = true;

    @Column(name = "is_scanned_copyright")
    @Builder.Default
    private Boolean isScannedCopyright = false;

    @Column(name = "original_author_id")
    private Integer originalAuthorId;

    @Column(name = "original_author_name")
    private String originalAuthorName;

    @Column(name = "original_publisher_id")
    private Integer originalPublisherId;

    @Column(name = "original_publisher_name")
    private String originalPublisherName;

    @Column(name = "created_by")
    private Long createdBy;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "created_by", insertable = false, updatable = false)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"passwordHash", "email"})
    private User creator;

    @Column(name = "view_count")
    @Builder.Default
    private Long viewCount = 0L;

    @Column(name = "rating_avg")
    @Builder.Default
    private BigDecimal ratingAvg = BigDecimal.ZERO;

    @Column(name = "rating_count")
    @Builder.Default
    private Integer ratingCount = 0;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "BookCategories",
        joinColumns = @JoinColumn(name = "book_id"),
        inverseJoinColumns = @JoinColumn(name = "category_id")
    )
    @Builder.Default
    private Set<Category> categories = new HashSet<>();

    @Transient
    private String aiReason;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.viewCount == null) this.viewCount = 0L;
        if (this.ratingAvg == null) this.ratingAvg = BigDecimal.ZERO;
        if (this.ratingCount == null) this.ratingCount = 0;
        if (this.isPersonal == null) this.isPersonal = false;
        if (this.allowDownload == null) this.allowDownload = true;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
