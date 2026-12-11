package com.docquang.docsach.service;

import com.docquang.docsach.dto.ChapterDTO;
import com.docquang.docsach.entity.Book;
import com.docquang.docsach.entity.Chapter;
import com.docquang.docsach.entity.User;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.exception.ResourceNotFoundException;
import com.docquang.docsach.repository.BookRepository;
import com.docquang.docsach.repository.ChapterRepository;
import com.docquang.docsach.repository.CommentRepository;
import com.docquang.docsach.repository.ReadingHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ChapterService {

    private final ChapterRepository chapterRepository;
    private final BookRepository bookRepository;
    private final CommentRepository commentRepository;
    private final ReadingHistoryRepository readingHistoryRepository;
    private final AuthService authService;
    private final CloudflareR2Service cloudflareR2Service;

    @Transactional
    public ChapterDTO.ChapterDetailResponse readChapter(Long chapterId) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chương", "ID", chapterId));

        Book book = bookRepository.findById(chapter.getBookId()).orElse(null);
        boolean isPersonalBook = book != null && Boolean.TRUE.equals(book.getIsPersonal());
        boolean isPublishedChapter = "PUBLISHED".equals(chapter.getStatus());
        if (isPersonalBook || !isPublishedChapter) {
            User currentUser = authService.getCurrentUser();
            if (currentUser == null) {
                throw new ResourceNotFoundException("Chương", "ID", chapterId);
            }
            boolean isOwner = book != null && currentUser.getUserId().equals(book.getCreatedBy());
            boolean isAdmin = "ROLE_ADMIN".equals(currentUser.getRole());
            if (!isOwner && !isAdmin) {
                throw new ResourceNotFoundException("Chương", "ID", chapterId);
            }
        }

        // Chỉ tăng lượt xem khi chương đang ở trạng thái đã xuất bản công khai
        if (isPublishedChapter) {
            chapter.setViewCount(chapter.getViewCount() + 1);
            chapterRepository.save(chapter);

            bookRepository.findById(chapter.getBookId()).ifPresent(b -> {
                b.setViewCount(b.getViewCount() + 1);
                bookRepository.save(b);
            });
        }

        // Tìm ID chương trước và chương sau
        List<Chapter> chapters = chapterRepository.findByBookIdAndStatusOrderByChapterNumberAsc(chapter.getBookId(), "PUBLISHED");
        Long prevId = null;
        Long nextId = null;

        for (int i = 0; i < chapters.size(); i++) {
            if (chapters.get(i).getChapterId().equals(chapterId)) {
                if (i > 0) prevId = chapters.get(i - 1).getChapterId();
                if (i < chapters.size() - 1) nextId = chapters.get(i + 1).getChapterId();
                break;
            }
        }

        return ChapterDTO.ChapterDetailResponse.builder()
                .chapterId(chapter.getChapterId())
                .bookId(chapter.getBookId())
                .chapterNumber(chapter.getChapterNumber())
                .title(chapter.getTitle())
                .contentText(chapter.getContentText())
                .pdfFileUrl(chapter.getPdfFileUrl())
                .status(chapter.getStatus())
                .viewCount(chapter.getViewCount())
                .prevChapterId(prevId)
                .nextChapterId(nextId)
                .createdAt(chapter.getCreatedAt())
                .build();
    }

    @Transactional
    public Chapter createChapter(Long bookId, ChapterDTO.CreateChapterRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn chưa đăng nhập!");

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", bookId));

        // Kiểm tra quyền sở hữu
        if (!book.getCreatedBy().equals(user.getUserId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new AccessDeniedException("Bạn không có quyền thêm chương cho cuốn sách này!");
        }

        if (chapterRepository.findByBookIdAndChapterNumber(bookId, request.getChapterNumber()).isPresent()) {
            throw new BadRequestException("Số thứ tự chương " + request.getChapterNumber() + " đã tồn tại trong sách này. Vui lòng chọn số chương khác!");
        }

        // BR08: Thêm chương mới cho sách công khai bắt buộc phải chờ Admin duyệt
        String initialStatus = "PUBLISHED";
        if (!Boolean.TRUE.equals(book.getIsPersonal()) && !"ROLE_ADMIN".equals(user.getRole())) {
            initialStatus = "PENDING_APPROVAL";
        }

        Chapter chapter = Chapter.builder()
                .bookId(bookId)
                .chapterNumber(request.getChapterNumber())
                .title(request.getTitle())
                .contentText(request.getContentText())
                .pdfFileUrl(request.getPdfFileUrl())
                .status(initialStatus)
                .viewCount(0L)
                .build();

        return chapterRepository.save(chapter);
    }

    @Transactional
    public Chapter updateChapter(Long chapterId, ChapterDTO.CreateChapterRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn chưa đăng nhập!");

        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chương", "ID", chapterId));

        Book book = bookRepository.findById(chapter.getBookId())
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", chapter.getBookId()));

        boolean isAdmin = "ROLE_ADMIN".equals(user.getRole());
        if (!book.getCreatedBy().equals(user.getUserId()) && !isAdmin) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa chương này!");
        }

        chapterRepository.findByBookIdAndChapterNumber(chapter.getBookId(), request.getChapterNumber())
                .ifPresent(existing -> {
                    if (!existing.getChapterId().equals(chapterId)) {
                        throw new BadRequestException("Số thứ tự chương " + request.getChapterNumber() + " đã được sử dụng trong sách này!");
                    }
                });

        chapter.setChapterNumber(request.getChapterNumber());
        chapter.setTitle(request.getTitle());
        chapter.setContentText(request.getContentText());
        String oldPdf = chapter.getPdfFileUrl();
        chapter.setPdfFileUrl(request.getPdfFileUrl());
        if (oldPdf != null && !oldPdf.isBlank() && !oldPdf.equals(chapter.getPdfFileUrl())
                && chapterRepository.countByPdfFileUrlAndChapterIdNot(oldPdf, chapterId) == 0) {
            cloudflareR2Service.deleteAfterCommit(java.util.List.of(oldPdf));
        }
        if (!isAdmin && !Boolean.TRUE.equals(book.getIsPersonal()) && "REJECTED".equals(chapter.getStatus())) {
            chapter.setStatus("PENDING_APPROVAL");
        }

        return chapterRepository.save(chapter);
    }

    @Transactional
    public void deleteChapter(Long chapterId) {
        User user = authService.getCurrentUser();
        if (user == null) throw new AuthenticationCredentialsNotFoundException("Bạn chưa đăng nhập!");

        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new ResourceNotFoundException("Chương", "ID", chapterId));

        Book book = bookRepository.findById(chapter.getBookId())
                .orElseThrow(() -> new ResourceNotFoundException("Sách", "ID", chapter.getBookId()));

        if (!book.getCreatedBy().equals(user.getUserId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new AccessDeniedException("Bạn không có quyền xóa chương này!");
        }

        // Gỡ và xóa bình luận gắn với chương (kể cả cây reply lồng nhau) để tránh lỗi FK_Comments_Chapter / FK_Comments_Parent
        deleteCommentsForChapter(chapterId);

        // Chuyển lịch sử đọc sang chương còn lại gần nhất hoặc xóa nếu là chương cuối cùng để tránh lỗi FK_ReadingHistory_Chapter
        Optional<Chapter> fallbackChapter = chapterRepository
                .findFirstByBookIdAndChapterIdNotOrderByChapterNumberAsc(chapter.getBookId(), chapterId);
        if (fallbackChapter.isPresent()) {
            readingHistoryRepository.reassignChapter(chapterId, fallbackChapter.get().getChapterId());
        } else {
            readingHistoryRepository.deleteByLastChapterId(chapterId);
        }

        String pdfUrl = chapter.getPdfFileUrl();
        chapterRepository.delete(chapter);
        if (pdfUrl != null && !pdfUrl.isBlank() && chapterRepository.countByPdfFileUrlAndChapterIdNot(pdfUrl, chapterId) == 0) {
            cloudflareR2Service.deleteAfterCommit(java.util.List.of(pdfUrl));
        }
    }

    private void deleteCommentsForChapter(Long chapterId) {
        List<Long> frontier = commentRepository.findCommentIdsByChapterId(chapterId);
        if (frontier.isEmpty()) {
            return;
        }
        Set<Long> allIds = new LinkedHashSet<>(frontier);
        while (!frontier.isEmpty()) {
            List<Long> children = commentRepository.findCommentIdsByParentCommentIdIn(frontier);
            List<Long> next = new ArrayList<>();
            for (Long id : children) {
                if (allIds.add(id)) {
                    next.add(id);
                }
            }
            frontier = next;
        }
        List<Long> idsToDelete = new ArrayList<>(allIds);
        commentRepository.clearParentByCommentIds(idsToDelete);
        commentRepository.deleteByCommentIdIn(idsToDelete);
    }
}
