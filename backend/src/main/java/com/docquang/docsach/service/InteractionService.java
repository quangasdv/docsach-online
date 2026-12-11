package com.docquang.docsach.service;

import com.docquang.docsach.dto.InteractionDTO;
import com.docquang.docsach.entity.*;
import com.docquang.docsach.exception.BadRequestException;
import com.docquang.docsach.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InteractionService {

    private final ReadingHistoryRepository historyRepository;
    private final FavoriteRepository favoriteRepository;
    private final ReviewRepository reviewRepository;
    private final CommentRepository commentRepository;
    private final ReportRepository reportRepository;
    private final BookRepository bookRepository;
    private final ChapterRepository chapterRepository;
    private final AuthService authService;
    private final TransactionTemplate transactionTemplate;

    // --- LỊCH SỬ ĐỌC SÁCH ---
    public void saveReadingProgress(InteractionDTO.HistoryRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) return;

        synchronized (("READING_HISTORY_LOCK_" + user.getUserId()).intern()) {
            try {
                upsertReadingProgress(user.getUserId(), request);
            } catch (DataIntegrityViolationException ex) {
                upsertReadingProgress(user.getUserId(), request);
            }
        }
    }

    private void upsertReadingProgress(Long userId, InteractionDTO.HistoryRequest request) {
        transactionTemplate.executeWithoutResult(status -> {
            ReadingHistory history = historyRepository.findByUserIdAndBookId(userId, request.getBookId())
                    .orElse(ReadingHistory.builder()
                            .userId(userId)
                            .bookId(request.getBookId())
                            .build());

            history.setLastChapterId(request.getLastChapterId());
            if (request.getLastPageNumber() != null) {
                history.setLastPageNumber(request.getLastPageNumber());
            } else if (request.getReadingProgressPercent() != null) {
                history.setLastPageNumber(request.getReadingProgressPercent().intValue());
            }
            history.setUpdatedAt(LocalDateTime.now());
            historyRepository.saveAndFlush(history);
        });
    }

    public List<InteractionDTO.HistoryResponse> getMyReadingHistory() {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");
        List<ReadingHistory> histories = historyRepository.findByUserIdOrderByUpdatedAtDesc(user.getUserId());
        if (histories.isEmpty()) return Collections.emptyList();

        List<Long> bookIds = histories.stream().map(ReadingHistory::getBookId).distinct().toList();
        Map<Long, Book> bookMap = bookRepository.findAllById(bookIds).stream()
                .collect(Collectors.toMap(Book::getBookId, b -> b));

        List<Long> chapterIds = histories.stream()
                .map(ReadingHistory::getLastChapterId)
                .filter(Objects::nonNull)
                .distinct().toList();
        Map<Long, Chapter> chapterMap = chapterRepository.findAllById(chapterIds).stream()
                .collect(Collectors.toMap(Chapter::getChapterId, c -> c));

        return histories.stream().map(h -> {
            Book book = bookMap.get(h.getBookId());
            Chapter chapter = h.getLastChapterId() != null ? chapterMap.get(h.getLastChapterId()) : null;
            Integer progress = h.getLastPageNumber() != null ? h.getLastPageNumber() : 0;
            return InteractionDTO.HistoryResponse.builder()
                    .historyId(h.getHistoryId())
                    .userId(h.getUserId())
                    .bookId(h.getBookId())
                    .bookTitle(book != null ? book.getTitle() : "Tác phẩm #" + h.getBookId())
                    .bookSlug(book != null ? book.getSlug() : "")
                    .coverImage(book != null ? book.getCoverImage() : "")
                    .lastChapterId(h.getLastChapterId())
                    .chapterTitle(chapter != null ? chapter.getTitle() : "Chương đầu")
                    .lastPageNumber(h.getLastPageNumber())
                    .readingProgressPercent(progress)
                    .lastReadAt(h.getUpdatedAt())
                    .updatedAt(h.getUpdatedAt())
                    .build();
        }).toList();
    }

    // --- TỦ SÁCH YÊU THÍCH (FAVORITES / BOOKMARK) ---
    @Transactional
    public boolean toggleFavorite(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        Optional<Favorite> existing = favoriteRepository.findByUserIdAndBookId(user.getUserId(), bookId);
        if (existing.isPresent()) {
            favoriteRepository.delete(existing.get());
            return false; // Đã bỏ thích
        } else {
            favoriteRepository.save(Favorite.builder()
                    .userId(user.getUserId())
                    .bookId(bookId)
                    .build());
            return true; // Đã thêm vào yêu thích
        }
    }

    @Transactional
    public boolean addFavorite(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        if (!favoriteRepository.existsByUserIdAndBookId(user.getUserId(), bookId)) {
            favoriteRepository.save(Favorite.builder()
                    .userId(user.getUserId())
                    .bookId(bookId)
                    .build());
        }
        return true;
    }

    @Transactional
    public void removeFavorite(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        favoriteRepository.findByUserIdAndBookId(user.getUserId(), bookId)
                .ifPresent(favoriteRepository::delete);
    }

    public boolean isFavorite(Long bookId) {
        User user = authService.getCurrentUser();
        if (user == null) return false;
        return favoriteRepository.existsByUserIdAndBookId(user.getUserId(), bookId);
    }

    public List<InteractionDTO.FavoriteResponse> getMyFavorites() {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");
        List<Favorite> favorites = favoriteRepository.findByUserIdOrderByCreatedAtDesc(user.getUserId());
        if (favorites.isEmpty()) return Collections.emptyList();

        List<Long> bookIds = favorites.stream().map(Favorite::getBookId).distinct().toList();
        Map<Long, Book> bookMap = bookRepository.findAllById(bookIds).stream()
                .collect(Collectors.toMap(Book::getBookId, b -> b));

        return favorites.stream().map(f -> {
            Book book = bookMap.get(f.getBookId());
            return InteractionDTO.FavoriteResponse.builder()
                    .userId(f.getUserId())
                    .bookId(f.getBookId())
                    .favoriteId(f.getBookId())
                    .bookTitle(book != null ? book.getTitle() : "Tác phẩm #" + f.getBookId())
                    .bookSlug(book != null ? book.getSlug() : "")
                    .coverImage(book != null ? book.getCoverImage() : "")
                    .bookType(book != null ? book.getBookType() : "")
                    .originalAuthorName(book != null ? book.getOriginalAuthorName() : "")
                    .createdAt(f.getCreatedAt())
                    .build();
        }).toList();
    }

    // --- ĐÁNH GIÁ SAO (BR13) ---
    @Transactional
    public Review submitReview(Long bookId, InteractionDTO.ReviewRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        Review review = reviewRepository.findByUserIdAndBookId(user.getUserId(), bookId)
                .orElse(Review.builder()
                        .userId(user.getUserId())
                        .bookId(bookId)
                        .build());

        review.setRatingStar(request.getRatingStar());
        review.setContent(request.getContent());
        review = reviewRepository.save(review);

        // BR13: Tự động tính toán lại điểm rating_avg và rating_count trong bảng Books
        Double avg = reviewRepository.calculateAvgRating(bookId);
        long count = reviewRepository.countByBookId(bookId);

        bookRepository.findById(bookId).ifPresent(book -> {
            if (avg != null) {
                book.setRatingAvg(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
            }
            book.setRatingCount((int) count);
            bookRepository.save(book);
        });

        return review;
    }

    public List<Review> getBookReviews(Long bookId) {
        return reviewRepository.findByBookIdOrderByCreatedAtDesc(bookId);
    }

    // --- BÌNH LUẬN PHÂN CẤP (BR14) ---
    @Transactional
    public Comment addComment(Long bookId, InteractionDTO.CommentRequest request) {
        User user = authService.getCurrentUser();
        if (user == null) throw new IllegalStateException("Bạn chưa đăng nhập!");

        Comment comment = Comment.builder()
                .userId(user.getUserId())
                .bookId(bookId)
                .chapterId(request.getChapterId())
                .parentCommentId(request.getParentCommentId())
                .content(request.getContent())
                .isHidden(false)
                .build();

        return commentRepository.save(comment);
    }

    public List<Comment> getBookComments(Long bookId) {
        return commentRepository.findByBookIdAndParentCommentIdIsNullOrderByCreatedAtDesc(bookId);
    }

    public List<Comment> getChapterComments(Long chapterId) {
        return commentRepository.findByChapterIdAndParentCommentIdIsNullOrderByCreatedAtDesc(chapterId);
    }

    public List<Comment> getCommentReplies(Long parentCommentId) {
        return commentRepository.findByParentCommentIdOrderByCreatedAtAsc(parentCommentId);
    }

    // --- BÁO CÁO VI PHẠM (REPORTS - BR15) ---
    @Transactional
    public Report submitReport(InteractionDTO.ReportRequest request) {
        User user = authService.getCurrentUser();
        Long reporterId = (user != null) ? user.getUserId() : 1L;

        // Chuẩn hóa targetType phù hợp CK_Reports_TargetType ('BOOK', 'CHAPTER', 'COMMENT', 'REVIEW')
        String targetType = request.getTargetType() != null ? request.getTargetType().trim().toUpperCase() : "BOOK";
        if (!Set.of("BOOK", "CHAPTER", "COMMENT", "REVIEW").contains(targetType)) {
            throw new BadRequestException("Loại đối tượng báo cáo không hợp lệ. Chỉ chấp nhận: BOOK, CHAPTER, COMMENT, REVIEW");
        }

        // Chuẩn hóa reasonType phù hợp CK_Reports_ReasonType ('OTHER', 'SPAM', 'OFFENSIVE_CONTENT', 'WRONG_ORIGINAL_INFO', 'COPYRIGHT_VIOLATION')
        String rawReason = request.getReasonType() != null ? request.getReasonType().trim() : "";
        String normalizedReason = normalizeReasonType(rawReason);

        Report report = Report.builder()
                .reporterId(reporterId)
                .targetType(targetType)
                .targetId(request.getTargetId())
                .reasonType(normalizedReason)
                .description(request.getDescription())
                .status("PENDING_REVIEW")
                .createdAt(LocalDateTime.now())
                .build();

        return reportRepository.save(report);
    }

    private String normalizeReasonType(String input) {
        if (input == null || input.isBlank()) {
            return "OTHER";
        }
        String upper = input.toUpperCase().replace("-", "_").trim();
        if (Set.of("OTHER", "SPAM", "OFFENSIVE_CONTENT", "WRONG_ORIGINAL_INFO", "COPYRIGHT_VIOLATION").contains(upper)) {
            return upper;
        }
        String lower = input.toLowerCase();
        if (lower.contains("bản quyền") || lower.contains("copyright")) {
            return "COPYRIGHT_VIOLATION";
        }
        if (lower.contains("spam") || lower.contains("quảng cáo")) {
            return "SPAM";
        }
        if (lower.contains("xúc phạm") || lower.contains("thô tục") || lower.contains("offensive") || lower.contains("phản cảm") || lower.contains("nội dung")) {
            return "OFFENSIVE_CONTENT";
        }
        if (lower.contains("nguồn gốc") || lower.contains("tác giả gốc") || lower.contains("nxb gốc") || lower.contains("thông tin gốc") || lower.contains("wrong")) {
            return "WRONG_ORIGINAL_INFO";
        }
        return "OTHER";
    }
}
