import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import BookCard from './BookCard';

export default function BookCarousel({ books = [], accentColor = 'blue', emptyMessage = 'Chưa có tác phẩm nào' }) {
  const scrollRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Kiểm tra khả năng cuộn
  const checkScrollability = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScrollability();
    window.addEventListener('resize', checkScrollability);
    return () => window.removeEventListener('resize', checkScrollability);
  }, [books, checkScrollability]);

  // Tự động trượt (Auto-slide)
  useEffect(() => {
    if (isPaused || books.length <= 1) return;

    // Tôn trọng thiết lập prefers-reduced-motion của người dùng (Hallmark Floor)
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const interval = setInterval(() => {
      if (!scrollRef.current) return;
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      
      // Độ rộng dịch chuyển mỗi bước trượt (~ 1 thẻ + gap)
      const scrollStep = 210;

      if (scrollLeft + clientWidth >= scrollWidth - 12) {
        // Cuộn về đầu khi đã trượt đến cuối
        scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        scrollRef.current.scrollBy({ left: scrollStep, behavior: 'smooth' });
      }
    }, 3200);

    return () => clearInterval(interval);
  }, [isPaused, books.length]);

  const handleScroll = (direction) => {
    if (!scrollRef.current) return;
    const scrollStep = 240;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollStep : scrollStep,
      behavior: 'smooth'
    });
    setTimeout(checkScrollability, 300);
  };

  if (!books || books.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-slate-400 italic">
        {emptyMessage}
      </div>
    );
  }

  const arrowHoverClass = accentColor === 'amber'
    ? 'hover:bg-amber-600 hover:text-white hover:border-amber-600'
    : 'hover:bg-blue-600 hover:text-white hover:border-blue-600';

  return (
    <div
      className="relative group/carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Nút lùi slide bên trái */}
      <button
        type="button"
        onClick={() => handleScroll('left')}
        disabled={!canScrollLeft}
        aria-label="Xem sách trước"
        className={`absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center justify-center text-slate-700 transition-all duration-200 disabled:opacity-0 disabled:pointer-events-none ${arrowHoverClass}`}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Dãy thẻ sách cuộn ngang trượt mượt mà */}
      <div
        ref={scrollRef}
        onScroll={checkScrollability}
        className="flex gap-3 sm:gap-3.5 overflow-x-auto scroll-smooth scrollbar-none py-1 px-0.5 snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {books.map((book) => (
          <div
            key={book.bookId}
            className="w-[145px] sm:w-[165px] md:w-[180px] lg:w-[195px] flex-shrink-0 snap-start"
          >
            <BookCard book={book} />
          </div>
        ))}
      </div>

      {/* Nút tiến slide bên phải */}
      <button
        type="button"
        onClick={() => handleScroll('right')}
        disabled={!canScrollRight}
        aria-label="Xem sách tiếp theo"
        className={`absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 border border-slate-200 shadow-md flex items-center justify-center text-slate-700 transition-all duration-200 disabled:opacity-0 disabled:pointer-events-none ${arrowHoverClass}`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
