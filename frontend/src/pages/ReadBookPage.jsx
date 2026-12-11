import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { chapterApi } from '../api/chapterApi';
import { bookApi } from '../api/bookApi';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';
import TextReader from '../components/TextReader';
import PdfViewer from '../components/PdfViewer';

export default function ReadBookPage() {
  const { chapterId } = useParams();
  const navigate = useNavigate();
  const { isReader } = useAuth();

  const [chapter, setChapter] = useState(null);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    chapterApi.readChapter(chapterId)
      .then((res) => {
        if (res.success && res.data) {
          setChapter(res.data);
          return bookApi.getBookById(res.data.bookId);
        }
        throw new Error('Không thể tải chương sách');
      })
      .then((bookRes) => {
        if (bookRes.success && bookRes.data) {
          setBook(bookRes.data);
        }
      })
      .catch((err) => {
        console.error('Lỗi đọc chương:', err);
        setError(err.detail || err.message || 'Không thể tải nội dung chương này.');
      })
      .finally(() => setLoading(false));
  }, [chapterId]);

  // Lưu tiến độ đọc sách (hỗ trợ cả phần trăm sách chữ lẫn số trang sách PDF)
  const handleSaveProgress = useCallback(
    (progressOrPayload) => {
      if (!isReader || !chapter) return Promise.resolve();

      const payload =
        typeof progressOrPayload === 'object' && progressOrPayload !== null
          ? {
              bookId: chapter.bookId,
              lastChapterId: chapter.chapterId,
              lastPageNumber: progressOrPayload.lastPageNumber,
              readingProgressPercent: progressOrPayload.readingProgressPercent,
            }
          : {
              bookId: chapter.bookId,
              lastChapterId: chapter.chapterId,
              readingProgressPercent: progressOrPayload,
            };

      return interactionApi
        .saveProgress(payload)
        .catch((err) => console.error('Lỗi lưu tiến độ:', err));
    },
    [isReader, chapter]
  );

  const handleNavigateChapter = (targetChapterId) => {
    if (targetChapterId) {
      navigate(`/read/${targetChapterId}`);
      window.scrollTo(0, 0);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-600">Đang chuẩn bị trang đọc...</p>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 p-8 rounded-2xl text-center space-y-4 max-w-md shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">Lỗi tải chương</h3>
          <p className="text-xs text-slate-600">{error || 'Chương sách không tồn tại.'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            Quay về Trang chủ
          </button>
        </div>
      </div>
    );
  }

  const isScanned = book?.bookType === 'PAPER_SCANNED';

  return isScanned ? (
    <PdfViewer
      chapter={chapter}
      bookTitle={book?.title || 'Sách giấy scan'}
      allowDownload={book?.allowDownload}
      prevChapterId={chapter.prevChapterId}
      nextChapterId={chapter.nextChapterId}
      onNavigateChapter={handleNavigateChapter}
      onSaveProgress={handleSaveProgress}
      isLoggedIn={isReader}
    />
  ) : (
    <TextReader
      chapter={chapter}
      bookTitle={book?.title || 'Sách chữ'}
      allowDownload={book?.allowDownload}
      prevChapterId={chapter.prevChapterId}
      nextChapterId={chapter.nextChapterId}
      onNavigateChapter={handleNavigateChapter}
      onSaveProgress={handleSaveProgress}
    />
  );
}
