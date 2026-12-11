package com.docquang.docsach.repository;

import com.docquang.docsach.entity.OriginalAuthor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OriginalAuthorRepository extends JpaRepository<OriginalAuthor, Integer> {
    Optional<OriginalAuthor> findByName(String name);
    Optional<OriginalAuthor> findByNameIgnoreCase(String name);
    List<OriginalAuthor> findAllByOrderByNameAsc();
    List<OriginalAuthor> findByNameContainingIgnoreCaseOrderByNameAsc(String keyword);
}
