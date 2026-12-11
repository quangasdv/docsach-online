package com.docquang.docsach.repository;

import com.docquang.docsach.entity.Book;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BookRepository extends JpaRepository<Book, Long> {
    Optional<Book> findBySlug(String slug);
    List<Book> findByStatus(String status);
    Page<Book> findByStatus(String status, Pageable pageable);
    List<Book> findByCreatedBy(Long userId);
    List<Book> findByCreatedByAndIsPersonal(Long userId, Boolean isPersonal);

    // Tìm kiếm tổng hợp theo từ khóa, thể loại và định dạng sách
    @Query("SELECT DISTINCT b FROM Book b LEFT JOIN b.categories c " +
           "WHERE b.status = 'PUBLISHED' " +
           "AND (:keyword IS NULL OR LOWER(b.title) LIKE :keyword OR LOWER(b.originalAuthorName) LIKE :keyword) " +
           "AND (:bookType IS NULL OR b.bookType = :bookType) " +
           "AND (:categorySlug IS NULL OR c.slug = :categorySlug)")
    Page<Book> searchBooks(
        @Param("keyword") String keyword,
        @Param("bookType") String bookType,
        @Param("categorySlug") String categorySlug,
        Pageable pageable
    );

    // Dành cho Quản trị viên: Tìm kiếm toàn bộ sách trong hệ thống kèm trạng thái
    @Query("SELECT DISTINCT b FROM Book b LEFT JOIN b.categories c " +
           "WHERE (:keyword IS NULL OR LOWER(b.title) LIKE :keyword OR LOWER(b.originalAuthorName) LIKE :keyword) " +
           "AND (:bookType IS NULL OR b.bookType = :bookType) " +
           "AND (:status IS NULL OR b.status = :status) " +
           "AND (:categorySlug IS NULL OR c.slug = :categorySlug)")
    Page<Book> adminSearchBooks(
        @Param("keyword") String keyword,
        @Param("bookType") String bookType,
        @Param("status") String status,
        @Param("categorySlug") String categorySlug,
        Pageable pageable
    );
    long countByCoverImageAndBookIdNot(String coverImage, Long bookId);
}
