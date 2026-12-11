import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';

export default function AiSearchModal({ isOpen, initialQuery = '', onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) {
        setQuery(initialQuery);
        handleSearch(initialQuery);
      } else {
        setQuery('');
        setResults([]);
        setHasSearched(false);
        setError(null);
      }
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const handleSearch = async (searchQuery) => {
    const q = searchQuery !== undefined ? searchQuery : query;
    if (!q || !q.trim()) return;

    if (!user) {
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const res = await aiApi.semanticSearch(q.trim());
      if (res.success && res.data) {
        setResults(res.data);
      } else {
        setResults([]);
        setError(res.message || 'Không thể lấy kết quả tìm kiếm.');
      }
    } catch (err) {
      console.error('Lỗi tìm kiếm AI:', err);
      setError(err.detail || err.response?.data?.detail || err.response?.data?.message || err.message || 'Có lỗi xảy ra khi gọi dịch vụ AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPrompt = (promptText) => {
    setQuery(promptText);
    handleSearch(promptText);
  };

  const handleClose = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    setError(null);
    onClose();
  };

  // Nếu chưa đăng nhập
  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
        <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mx-auto text-base font-bold">
            AI
          </div>
          <div className="font-bold text-lg text-slate-900">
            Yêu Cầu Đăng Nhập
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Chức năng <strong>Tìm kiếm Ngữ nghĩa bằng AI (Gemini AI)</strong> chỉ dành cho thành viên đã đăng nhập tài khoản.
          </p>
          <div className="flex items-center justify-center space-x-3 pt-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              Đóng lại
            </button>
            <button
              onClick={() => {
                handleClose();
                navigate('/login');
              }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              Đăng nhập ngay
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md text-sm font-bold">
              AI
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Tìm Kiếm Sách Bằng AI</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-purple-200 text-purple-800">
                  Gemini AI
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Hiểu ngữ nghĩa câu hỏi tự nhiên và đề xuất sách phù hợp kèm lý do chi tiết
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-white/80 transition text-lg"
          >
            ✕
          </button>
        </div>

        {/* Search Input Box */}
        <div className="p-5 border-b border-slate-100 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ví dụ: gợi các sách có nội dung về y tế và triết học..."
                className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white text-slate-900"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <span className="animate-spin text-sm">⏳</span>
                  <span>Đang tìm...</span>
                </>
              ) : (
                <>
                  <span>Tìm bằng AI</span>
                </>
              )}
            </button>
          </form>

          {/* Prompt Gợi ý nhanh */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-medium text-[11px]">Gợi ý mẫu:</span>
            {[
              'gợi các sách có nội dung về y tế và triết học',
              'tìm sách về thuốc chữa bệnh và thần y',
              'sách khoa học công nghệ và toán học',
              'tác phẩm lịch sử việt nam'
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleQuickPrompt(p)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-slate-600 text-[11px] transition truncate max-w-xs"
              >
                "{p}"
              </button>
            ))}
          </div>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="inline-block w-12 h-12 rounded-full bg-purple-100 animate-pulse"></div>
              <div className="text-sm font-bold text-slate-800">
                AI đang phân tích ngữ nghĩa câu hỏi...
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Hệ thống đang trích xuất chủ đề và đối chiếu nội dung với kho tàng 100 đầu sách.
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              <strong>Lỗi:</strong> {error}
            </div>
          )}

          {!loading && hasSearched && results.length === 0 && !error && (
            <div className="py-16 text-center space-y-2">
              <div className="text-sm font-bold text-slate-700">
                Không tìm thấy cuốn sách nào phù hợp
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Hãy thử diễn đạt lại câu hỏi tự nhiên hoặc chọn các gợi ý mẫu phía trên.
              </p>
            </div>
          )}

          {!loading && results.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Đã tìm thấy {results.length} cuốn sách phù hợp nhất
                </span>
                <span className="text-[11px] text-purple-600 font-semibold">
                  Sắp xếp theo độ tương quan ngữ nghĩa
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {results.map((book) => {
                  const coverUrl = book.coverImage
                    ? book.coverImage.startsWith('http')
                      ? book.coverImage
                      : `${(import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '')}${book.coverImage}`
                    : '/covers/default-book.png';

                  return (
                    <div
                      key={book.bookId}
                      className="flex gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:border-purple-300 hover:shadow-md transition group"
                    >
                      {/* Ảnh bìa */}
                      <Link
                        to={`/book/${book.slug}`}
                        onClick={handleClose}
                        className="w-20 h-28 flex-shrink-0 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 block"
                      >
                        <img
                          src={coverUrl}
                          alt={book.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                          onError={(e) => {
                            e.target.src = 'https://placehold.co/100x140?text=Book';
                          }}
                        />
                      </Link>

                      {/* Nội dung thông tin sách */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              book.bookType === 'TEXT_BOOK'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {book.bookType === 'TEXT_BOOK' ? 'Sách Chữ' : 'Sách Giấy PDF'}
                            </span>
                            {book.categories && book.categories.length > 0 && (
                              <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                                {book.categories.map((c) => c.name).join(', ')}
                              </span>
                            )}
                          </div>

                          <Link
                            to={`/book/${book.slug}`}
                            onClick={handleClose}
                            className="font-bold text-xs sm:text-sm text-slate-900 hover:text-purple-700 line-clamp-2 leading-snug"
                            title={book.title}
                          >
                            {book.title}
                          </Link>

                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            Tác giả: {book.originalAuthorName || 'Khuyết danh'}
                          </p>
                        </div>

                        {/* Thẻ AI Lý do gợi ý */}
                        {book.aiReason && (
                          <div className="mt-2 p-2 rounded-lg bg-purple-50/80 border border-purple-100 text-[11px] text-purple-900 leading-relaxed">
                            <span className="font-bold text-purple-700 mr-1">AI:</span>
                            {book.aiReason}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>AI Gemini trực tuyến</span>
          </div>
          <button
            onClick={handleClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-semibold text-slate-700 transition"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
