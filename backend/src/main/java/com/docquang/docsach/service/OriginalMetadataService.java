package com.docquang.docsach.service;

import com.docquang.docsach.entity.OriginalAuthor;
import com.docquang.docsach.entity.OriginalPublisher;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.OriginalAuthorRepository;
import com.docquang.docsach.repository.OriginalPublisherRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OriginalMetadataService {

    private final OriginalAuthorRepository originalAuthorRepository;
    private final OriginalPublisherRepository originalPublisherRepository;

    // --- TÁC GIẢ GỐC (OriginalAuthors) ---

    public List<OriginalAuthor> getAuthors(String keyword) {
        if (keyword != null && !keyword.isBlank()) {
            return originalAuthorRepository.findByNameContainingIgnoreCaseOrderByNameAsc(keyword.trim());
        }
        return originalAuthorRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public OriginalAuthor createAuthor(String name, String bio) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Tên tác giả gốc không được để trống.");
        }
        String trimmed = name.trim();
        if (originalAuthorRepository.findByNameIgnoreCase(trimmed).isPresent()) {
            throw new BadRequestException("Tác giả gốc '" + trimmed + "' đã tồn tại trong danh mục.");
        }
        OriginalAuthor author = OriginalAuthor.builder()
                .name(trimmed)
                .bio(bio != null ? bio.trim() : null)
                .build();
        return originalAuthorRepository.save(author);
    }

    @Transactional
    public OriginalAuthor updateAuthor(Integer id, String name, String bio) {
        OriginalAuthor author = originalAuthorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tác giả gốc", "ID", id));
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Tên tác giả gốc không được để trống.");
        }
        String trimmed = name.trim();
        originalAuthorRepository.findByNameIgnoreCase(trimmed).ifPresent(existing -> {
            if (!existing.getOriginalAuthorId().equals(id)) {
                throw new BadRequestException("Tác giả gốc '" + trimmed + "' đã tồn tại trong danh mục.");
            }
        });
        author.setName(trimmed);
        author.setBio(bio != null ? bio.trim() : null);
        return originalAuthorRepository.save(author);
    }

    @Transactional
    public void deleteAuthor(Integer id) {
        OriginalAuthor author = originalAuthorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tác giả gốc", "ID", id));
        originalAuthorRepository.delete(author);
    }

    @Transactional
    public Integer resolveOrCreateAuthorId(String name) {
        if (name == null || name.isBlank()) return null;
        String trimmed = name.trim();
        return originalAuthorRepository.findByNameIgnoreCase(trimmed)
                .map(OriginalAuthor::getOriginalAuthorId)
                .orElseGet(() -> originalAuthorRepository.save(
                        OriginalAuthor.builder().name(trimmed).build()
                ).getOriginalAuthorId());
    }

    // --- NHÀ XUẤT BẢN GỐC (OriginalPublishers) ---

    public List<OriginalPublisher> getPublishers(String keyword) {
        if (keyword != null && !keyword.isBlank()) {
            return originalPublisherRepository.findByNameContainingIgnoreCaseOrderByNameAsc(keyword.trim());
        }
        return originalPublisherRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public OriginalPublisher createPublisher(String name, String description) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Tên nhà xuất bản gốc không được để trống.");
        }
        String trimmed = name.trim();
        if (originalPublisherRepository.findByNameIgnoreCase(trimmed).isPresent()) {
            throw new BadRequestException("Nhà xuất bản '" + trimmed + "' đã tồn tại trong danh mục.");
        }
        OriginalPublisher publisher = OriginalPublisher.builder()
                .name(trimmed)
                .description(description != null ? description.trim() : null)
                .build();
        return originalPublisherRepository.save(publisher);
    }

    @Transactional
    public OriginalPublisher updatePublisher(Integer id, String name, String description) {
        OriginalPublisher publisher = originalPublisherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nhà xuất bản gốc", "ID", id));
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Tên nhà xuất bản gốc không được để trống.");
        }
        String trimmed = name.trim();
        originalPublisherRepository.findByNameIgnoreCase(trimmed).ifPresent(existing -> {
            if (!existing.getPublisherId().equals(id)) {
                throw new BadRequestException("Nhà xuất bản '" + trimmed + "' đã tồn tại trong danh mục.");
            }
        });
        publisher.setName(trimmed);
        publisher.setDescription(description != null ? description.trim() : null);
        return originalPublisherRepository.save(publisher);
    }

    @Transactional
    public void deletePublisher(Integer id) {
        OriginalPublisher publisher = originalPublisherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nhà xuất bản gốc", "ID", id));
        originalPublisherRepository.delete(publisher);
    }

    @Transactional
    public Integer resolveOrCreatePublisherId(String name) {
        if (name == null || name.isBlank()) return null;
        String trimmed = name.trim();
        return originalPublisherRepository.findByNameIgnoreCase(trimmed)
                .map(OriginalPublisher::getPublisherId)
                .orElseGet(() -> originalPublisherRepository.save(
                        OriginalPublisher.builder().name(trimmed).build()
                ).getPublisherId());
    }
}
