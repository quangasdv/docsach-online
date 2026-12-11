package com.docquang.docsach.service;

import com.docquang.docsach.entity.Category;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.text.Normalizer;
import java.util.regex.Pattern;
import org.springframework.transaction.annotation.Transactional;
import com.docquang.docsach.exception.BadRequestException;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<Category> getAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc();
    }

    public Category getCategoryBySlug(String slug) {
        return categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Thể loại", "slug", slug));
    }

    // --- ADMIN: QUẢN LÝ THỂ LOẠI ---
    public List<Map<String, Object>> getAllWithBookCount() {
        Map<Integer, Long> counts = new java.util.HashMap<>();
        for (Object[] row : categoryRepository.countBooksPerCategory()) {
            counts.put(((Number) row[0]).intValue(), ((Number) row[1]).longValue());
        }
        List<Map<String, Object>> result = new java.util.ArrayList<>();
        for (Category c : categoryRepository.findAllByOrderByNameAsc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("categoryId", c.getCategoryId());
            m.put("name", c.getName());
            m.put("slug", c.getSlug());
            m.put("description", c.getDescription());
            m.put("bookCount", counts.getOrDefault(c.getCategoryId(), 0L));
            result.add(m);
        }
        return result;
    }

    @Transactional
    public Category create(String name, String description) {
        String cleanName = requireName(name);
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new BadRequestException("Thể loại \"" + cleanName + "\" đã tồn tại!");
        }
        Category c = Category.builder()
                .name(cleanName)
                .slug(uniqueSlug(cleanName, null))
                .description(blankToNull(description))
                .build();
        return categoryRepository.save(c);
    }

    @Transactional
    public Category update(Integer id, String name, String description) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Thể loại", "ID", id));
        String cleanName = requireName(name);
        categoryRepository.findAll().stream()
                .filter(o -> !o.getCategoryId().equals(id) && o.getName().equalsIgnoreCase(cleanName))
                .findAny()
                .ifPresent(o -> { throw new BadRequestException("Thể loại \"" + cleanName + "\" đã tồn tại!"); });
        if (!c.getName().equals(cleanName)) {
            c.setName(cleanName);
            c.setSlug(uniqueSlug(cleanName, id));
        }
        c.setDescription(blankToNull(description));
        return categoryRepository.save(c);
    }

    @Transactional
    public void delete(Integer id) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Thể loại", "ID", id));
        long used = categoryRepository.countBooksByCategoryId(id);
        if (used > 0) {
            throw new BadRequestException("Không thể xóa thể loại \"" + c.getName() + "\" vì đang có " + used
                    + " sách thuộc thể loại này. Hãy chuyển các sách sang thể loại khác trước.");
        }
        categoryRepository.delete(c);
    }

    private String requireName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new BadRequestException("Tên thể loại không được để trống!");
        }
        String n = name.trim();
        if (n.length() > 100) throw new BadRequestException("Tên thể loại tối đa 100 ký tự!");
        return n;
    }

    private String blankToNull(String s) {
        if (s == null || s.trim().isEmpty()) return null;
        String t = s.trim();
        return t.length() > 500 ? t.substring(0, 500) : t;
    }

    private String uniqueSlug(String name, Integer selfId) {
        String base = toSlug(name);
        if (base.isEmpty()) base = "the-loai";
        String slug = base;
        int i = 2;
        while (true) {
            final String candidate = slug;
            boolean taken = categoryRepository.findBySlug(candidate)
                    .filter(o -> selfId == null || !o.getCategoryId().equals(selfId)).isPresent();
            if (!taken) return slug;
            slug = base + "-" + i++;
        }
    }

    private String toSlug(String input) {
        String normalized = Normalizer.normalize(input.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD);
        String slug = Pattern.compile("\\p{InCombiningDiacriticalMarks}+").matcher(normalized).replaceAll("");
        slug = slug.toLowerCase().replaceAll("\\s+", "-").replaceAll("[^a-z0-9-]", "").replaceAll("-+", "-");
        return slug.replaceAll("^-|-$", "");
    }
}
