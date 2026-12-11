package com.docquang.docsach.repository;

import com.docquang.docsach.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    // Bình luận cấp 1 của cuốn sách
    List<Comment> findByBookIdAndParentCommentIdIsNullOrderByCreatedAtDesc(Long bookId);
    
    // Bình luận cấp 1 của chương cụ thể
    List<Comment> findByChapterIdAndParentCommentIdIsNullOrderByCreatedAtDesc(Long chapterId);

    // Danh sách trả lời (Reply - cấp 2)
    List<Comment> findByParentCommentIdOrderByCreatedAtAsc(Long parentCommentId);

    @Query("SELECT c.commentId FROM Comment c WHERE c.chapterId = :chapterId")
    List<Long> findCommentIdsByChapterId(@Param("chapterId") Long chapterId);

    @Query("SELECT c.commentId FROM Comment c WHERE c.parentCommentId IN :parentIds")
    List<Long> findCommentIdsByParentCommentIdIn(@Param("parentIds") List<Long> parentIds);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE Comment c SET c.parentCommentId = null WHERE c.bookId = :bookId AND c.parentCommentId IS NOT NULL")
    void clearParentByBookId(@Param("bookId") Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Comment c WHERE c.bookId = :bookId")
    void deleteByBookId(@Param("bookId") Long bookId);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE Comment c SET c.parentCommentId = null WHERE c.commentId IN :ids OR c.parentCommentId IN :ids")
    void clearParentByCommentIds(@Param("ids") List<Long> ids);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Comment c WHERE c.commentId IN :ids")
    void deleteByCommentIdIn(@Param("ids") List<Long> ids);
}
