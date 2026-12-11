package com.docquang.docsach.repository;

import com.docquang.docsach.entity.Chapter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ChapterRepository extends JpaRepository<Chapter, Long> {
    List<Chapter> findByBookIdOrderByChapterNumberAsc(Long bookId);
    List<Chapter> findByBookIdAndStatusOrderByChapterNumberAsc(Long bookId, String status);
    List<Chapter> findByStatusOrderByCreatedAtDesc(String status);
    long countByStatus(String status);
    Optional<Chapter> findByBookIdAndChapterNumber(Long bookId, Integer chapterNumber);
    Optional<Chapter> findFirstByBookIdAndChapterIdNotOrderByChapterNumberAsc(Long bookId, Long chapterId);
    long countByBookId(Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Chapter c WHERE c.bookId = :bookId")
    void deleteByBookId(@Param("bookId") Long bookId);
    long countByPdfFileUrlAndChapterIdNot(String pdfFileUrl, Long chapterId);
    long countByPdfFileUrlAndBookIdNot(String pdfFileUrl, Long bookId);
}
