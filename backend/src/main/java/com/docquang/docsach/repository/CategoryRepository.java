package com.docquang.docsach.repository;

import com.docquang.docsach.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    Optional<Category> findBySlug(String slug);
    List<Category> findAllByOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
    boolean existsBySlug(String slug);

    @Query(value = "SELECT category_id, COUNT(*) FROM BookCategories GROUP BY category_id", nativeQuery = true)
    java.util.List<Object[]> countBooksPerCategory();

    @Query(value = "SELECT COUNT(*) FROM BookCategories WHERE category_id = :id", nativeQuery = true)
    long countBooksByCategoryId(@Param("id") Integer id);
}
