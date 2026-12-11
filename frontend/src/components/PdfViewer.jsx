import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function PdfViewer({
  chapter,
  bookTitle,
  allowDownload,
  prevChapterId,
  nextChapterId,
  onNavigateChapter,
  onSaveProgress,
  isLoggedIn,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [checkingPdf, setCheckingPdf] = useState(true);
  const [verifiedPdfUrl, setVerifiedPdfUrl] = useState('');
  const [pdfError, setPdfError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [pageNumber, setPageNumber] = useState('1');
  const [savedNotice, setSavedNotice] = useState('');
  const autoSavedChapterRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const verifyPdfAvailability = async () => {
      if (!chapter?.chapterId) {
        setVerifiedPdfUrl('');
        setPdfError('Không tìm thấy thông tin chương sách để mở tệp PDF.');
        setCheckingPdf(false);
        return;
      }

      setCheckingPdf(true);
      setPdfError(null);
      setVerifiedPdfUrl('');
      setSavedNotice('');

      try {
        const res = await api.get(`/pdf/check/${chapter.chapterId}`);
        if (cancelled) return;

        if (res?.success && res?.data?.available && res?.data?.pdfUrl) {
          setVerifiedPdfUrl(res.data.pdfUrl);
        } else {
          setPdfError(res?.message || 'Không tìm thấy tệp PDF hợp lệ cho chương sách này.');
        }
      } catch (err) {
        if (cancelled) return;
        setPdfError(
          err?.detail ||
          err?.message ||
          'Không tìm thấy tệp PDF cho chương sách này trên máy chủ lưu trữ.'
        );
      } finally {
        if (!cancelled) {
          setCheckingPdf(false);
        }
      }
    };

    verifyPdfAvailability();
    return () => {
      cancelled = true;
    };
  }, [chapter?.chapterId, retryCount]);

  // Tự động lưu lịch sử đọc PDF ngay khi chương PDF thật được nạp thành công
  useEffect(() => {
    if (
      verifiedPdfUrl &&
      isLoggedIn &&
      onSaveProgress &&
      chapter?.chapterId &&
      autoSavedChapterRef.current !== chapter.chapterId
    ) {
      autoSavedChapterRef.current = chapter.chapterId;
      const parsed = Math.max(1, parseInt(pageNumber, 10) || 1);
      onSaveProgress({ lastPageNumber: parsed, readingProgressPercent: parsed });
    }
  }, [verifiedPdfUrl, isLoggedIn, onSaveProgress, chapter?.chapterId]);

  const handleBookmarkPage = async (e) => {
    e.preventDefault();
    if (!onSaveProgress || !isLoggedIn) return;
    const parsed = Math.max(1, parseInt(pageNumber, 10) || 1);
    setPageNumber(String(parsed));
    await onSaveProgress({ lastPageNumber: parsed, readingProgressPercent: parsed });
    setSavedNotice(`Đã lưu trang ${parsed}`);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col">
      {/* Thanh công cụ điều khiển PDF */}
      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 py-3 shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 truncate">
            <Link to="/" className="text-blue-600 hover:underline font-bold">
              Trang chủ
            </Link>
            <span className="text-slate-400">/</span>
            <span className="font-bold text-slate-800 truncate">{bookTitle}</span>
            <span className="text-slate-400">/</span>
            <span className="text-amber-600 font-bold truncate">
              {chapter?.title || `Chương ${chapter?.chapterNumber}`} (Sách giấy PDF)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Đánh dấu trang PDF đang đọc vào lịch sử đọc */}
            {isLoggedIn && verifiedPdfUrl && (
              <form onSubmit={handleBookmarkPage} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                <label htmlFor="pdfBookmarkPage" className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                  Trang:
                </label>
                <input
                  id="pdfBookmarkPage"
                  type="number"
                  min="1"
                  max="9999"
                  value={pageNumber}
                  onChange={(e) => setPageNumber(e.target.value)}
                  className="w-14 px-1.5 py-0.5 text-xs bg-white border border-slate-300 rounded text-slate-800 text-center"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-[11px] font-semibold transition whitespace-nowrap"
                >
                  Lưu vị trí
                </button>
                {savedNotice && (
                  <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                    {savedNotice}
                  </span>
                )}
              </form>
            )}

            {verifiedPdfUrl && (
              <a
                href={verifiedPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-semibold text-slate-700 transition"
                title="Mở tài liệu PDF trong tab mới của trình duyệt"
              >
                Mở Tab Mới ↗
              </a>
            )}

            {allowDownload && verifiedPdfUrl && (
              <a
                href={verifiedPdfUrl}
                download={`book_${chapter?.chapterId}.pdf`}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold transition"
              >
                Tải Xuống PDF
              </a>
            )}

            <button
              onClick={toggleFullscreen}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-semibold text-slate-700 transition"
            >
              {isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            </button>
          </div>
        </div>
      </div>

      {/* Vùng hiển thị PDF hoặc thông báo lỗi thực tế khi thiếu tệp */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 flex flex-col">
        {checkingPdf ? (
          <div className="flex-1 bg-white border border-slate-300 rounded-xl shadow-sm flex flex-col items-center justify-center min-h-[520px] p-8 space-y-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-600">
              Đang kiểm tra và nạp tệp PDF thật từ máy chủ lưu trữ...
            </p>
          </div>
        ) : pdfError || !verifiedPdfUrl ? (
          <div className="flex-1 bg-white border border-rose-200 rounded-xl shadow-sm flex flex-col items-center justify-center min-h-[520px] p-8 text-center space-y-4">
            <div className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              Lỗi 404 · Không tìm thấy tệp PDF
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Không thể mở tài liệu PDF của chương này
            </h2>
            <p className="text-xs text-slate-600 max-w-lg leading-relaxed">
              {pdfError || 'Tệp PDF của chương sách này không tồn tại trên hệ thống lưu trữ hoặc chưa được tải lên.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"
              >
                Kiểm tra lại
              </button>
              <Link
                to="/"
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition"
              >
                Quay về Trang chủ
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex-1 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm flex flex-col min-h-[750px]">
            <object
              data={verifiedPdfUrl}
              type="application/pdf"
              className="w-full flex-1 min-h-[750px]"
            >
              <iframe
                src={verifiedPdfUrl}
                title="PDF Reader"
                className="w-full flex-1 min-h-[750px] border-none"
              >
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-700">
                    Trình duyệt của bạn không hỗ trợ xem PDF nhúng trực tiếp.
                  </p>
                  <a
                    href={verifiedPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-4 py-2 bg-blue-600 text-white font-bold rounded-lg text-xs"
                  >
                    Nhấn vào đây để mở và đọc file PDF
                  </a>
                </div>
              </iframe>
            </object>
          </div>
        )}

        {/* Thanh chuyển chương phía dưới */}
        <div className="mt-4 flex items-center justify-between text-xs py-3 px-4 bg-white border border-slate-200 rounded-xl">
          {prevChapterId ? (
            <button
              onClick={() => onNavigateChapter(prevChapterId)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg transition"
            >
              ← Chương trước
            </button>
          ) : (
            <span className="text-slate-400 font-medium">Đây là chương đầu tiên</span>
          )}

          <span className="text-slate-500 font-semibold">
            {chapter?.title}
          </span>

          {nextChapterId ? (
            <button
              onClick={() => onNavigateChapter(nextChapterId)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
            >
              Chương tiếp theo →
            </button>
          ) : (
            <span className="text-slate-400 font-medium">Đã hết sách</span>
          )}
        </div>
      </div>
    </div>
  );
}
