package com.docquang.docsach.repository;

import com.docquang.docsach.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByBookIdOrderByCreatedAtDesc(Long bookId);
    Optional<Review> findByUserIdAndBookId(Long userId, Long bookId);
    long countByBookId(Long bookId);

    @Query("SELECT AVG(r.ratingStar) FROM Review r WHERE r.bookId = :bookId")
    Double calculateAvgRating(@Param("bookId") Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Review r WHERE r.bookId = :bookId")
    void deleteByBookId(@Param("bookId") Long bookId);
}
