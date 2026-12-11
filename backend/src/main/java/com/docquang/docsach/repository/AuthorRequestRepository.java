package com.docquang.docsach.repository;

import com.docquang.docsach.entity.AuthorRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AuthorRequestRepository extends JpaRepository<AuthorRequest, Long> {
    List<AuthorRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<AuthorRequest> findFirstByUserIdOrderByCreatedAtDesc(Long userId);
    List<AuthorRequest> findByStatusOrderByCreatedAtDesc(String status);
    boolean existsByUserIdAndStatus(Long userId, String status);
}
