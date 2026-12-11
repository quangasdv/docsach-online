package com.docquang.docsach.repository;

import com.docquang.docsach.entity.ReadingHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ReadingHistoryRepository extends JpaRepository<ReadingHistory, Long> {
    List<ReadingHistory> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<ReadingHistory> findByUserIdAndBookId(Long userId, Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM ReadingHistory r WHERE r.bookId = :bookId")
    void deleteByBookId(@Param("bookId") Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE ReadingHistory r SET r.lastChapterId = :fallbackChapterId WHERE r.lastChapterId = :chapterId")
    void reassignChapter(@Param("chapterId") Long chapterId, @Param("fallbackChapterId") Long fallbackChapterId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM ReadingHistory r WHERE r.lastChapterId = :chapterId")
    void deleteByLastChapterId(@Param("chapterId") Long chapterId);
}
