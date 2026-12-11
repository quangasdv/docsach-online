package com.docquang.docsach.repository;

import com.docquang.docsach.entity.OriginalPublisher;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OriginalPublisherRepository extends JpaRepository<OriginalPublisher, Integer> {
    Optional<OriginalPublisher> findByName(String name);
    Optional<OriginalPublisher> findByNameIgnoreCase(String name);
    List<OriginalPublisher> findAllByOrderByNameAsc();
    List<OriginalPublisher> findByNameContainingIgnoreCaseOrderByNameAsc(String keyword);
}
