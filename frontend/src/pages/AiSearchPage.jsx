import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';

export default function AiSearchPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('query') || '';
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQuery(initialQuery);
      executeSearch(initialQuery.trim());
    }
  }, [initialQuery]);

  const executeSearch = async (searchQuery) => {
    const q = searchQuery !== undefined ? searchQuery : query;
    if (!q || !q.trim()) return;

    if (!user) {
      setHasSearched(true);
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

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ query: query.trim() });
      executeSearch(query.trim());
    }
  };

  const handleQuickPrompt = (promptText) => {
    setQuery(promptText);
    setSearchParams({ query: promptText });
    executeSearch(promptText);
  };

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      {/* Sub Navigation Bar - Điều hướng các phân hệ AI */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-xs font-semibold">
        <Link
          to="/ai/search"
          className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold"
        >
          Tìm Kiếm Ngữ Nghĩa (Gemini AI)
        </Link>
        <Link
          to="/ai/ocr"
          className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
        >
          Bóc Tách Chữ Scan OCR
        </Link>
        <Link
          to="/ai/merge-pdf"
          className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
        >
          Ghép Ảnh Sang PDF
        </Link>
      </div>

      {/* Header Giới thiệu Chức năng */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-3 uppercase tracking-wider">
            Dịch vụ AI - Gemini AI
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tìm Kiếm Sách Bằng Ngôn Ngữ Tự Nhiên
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Hệ thống ứng dụng mô hình AI để đọc hiểu câu hỏi của bạn theo ngữ nghĩa tự nhiên, 
            trích xuất chủ đề và xếp hạng các đầu sách phù hợp nhất trong kho dữ liệu kèm lời giải thích chi tiết.
          </p>
        </div>
      </div>

      {/* Kiểm tra Đăng nhập */}
      {!user ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center space-y-4">
          <div className="font-bold text-base text-amber-900">
            Yêu Cầu Đăng Nhập Tài Khoản
          </div>
          <p className="text-xs text-amber-800 max-w-md mx-auto leading-relaxed">
            Toàn bộ các chức năng AI (Tìm kiếm ngữ nghĩa, OCR Scan, Ghép PDF) bắt buộc người dùng 
            phải đăng nhập tài khoản Độc giả hoặc Tác giả trước khi sử dụng.
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/login')}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              Chuyển đến trang Đăng nhập
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Hộp Tìm kiếm */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nhập yêu cầu tìm kiếm tự nhiên (ví dụ: gợi các sách có nội dung về y tế và triết học)..."
                className="flex-1 px-4 py-3 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-sm whitespace-nowrap"
              >
                {loading ? 'Đang phân tích...' : 'Tìm kiếm AI'}
              </button>
            </form>

            {/* Các prompt gợi ý mẫu */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-semibold">Gợi ý mẫu:</span>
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
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs transition"
                >
                  {p}
                </button>
              ))}
            </div>
          </section>

          {/* Khu vực Hiển thị Kết quả */}
          {loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-sm">
              <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <div className="text-sm font-bold text-slate-800">
                Hệ thống AI đang phân tích ngữ nghĩa câu hỏi...
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Đang đối chiếu dữ liệu ngữ nghĩa và phân tích nội dung trên kho sách hệ thống.
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              Lỗi: {error}
            </div>
          )}

          {!loading && hasSearched && results.length === 0 && !error && (
            <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-2 shadow-sm">
              <div className="text-base font-bold text-slate-800">
                Không tìm thấy cuốn sách nào phù hợp với yêu cầu
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Vui lòng thử diễn đạt lại câu hỏi tự nhiên hoặc chọn các gợi ý tìm kiếm mẫu bên trên.
              </p>
            </div>
          )}

          {!loading && results.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
                    Kết Quả Gợi Ý Từ AI
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Đã tìm thấy {results.length} tác phẩm phù hợp nhất, được sắp xếp theo độ tương quan ngữ nghĩa
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {results.length} kết quả
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.map((book) => {
                  const isScanned = book.bookType === 'PAPER_SCANNED';
                  const bgGradient = isScanned
                    ? 'from-amber-700 via-yellow-800 to-amber-900'
                    : 'from-blue-700 via-indigo-800 to-slate-900';

                  return (
                    <div
                      key={book.bookId}
                      className="flex gap-4 p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition"
                    >
                      {/* Ảnh bìa sách (Tự động tải từ /covers/... kèm fallback Typography nếu lỗi) */}
                      <Link
                        to={`/book/${book.slug}`}
                        className="w-24 h-34 flex-shrink-0 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 block relative group"
                      >
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                            onError={(e) => {
                              // Nếu tải ảnh file ngoài lỗi, ẩn thẻ img để hiển thị khung typography fallback bên dưới
                              e.currentTarget.style.display = 'none';
                              const fallback = e.currentTarget.nextElementSibling;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                        ) : null}

                        {/* Typography Fallback */}
                        <div
                          style={{ display: book.coverImage ? 'none' : 'flex' }}
                          className={`w-full h-full bg-gradient-to-br ${bgGradient} p-2 flex flex-col justify-between text-white text-center select-none`}
                        >
                          <div className="text-[9px] uppercase tracking-wider text-white/70">
                            {isScanned ? 'Bản Scan' : 'Sách Chữ'}
                          </div>
                          <div className="font-bold text-[11px] leading-tight line-clamp-3 text-white">
                            {book.title}
                          </div>
                          <div className="text-[9px] text-white/70 truncate">
                            {book.originalAuthorName || 'Khuyết danh'}
                          </div>
                        </div>
                      </Link>

                      {/* Thông tin chi tiết */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              book.bookType === 'TEXT_BOOK'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {book.bookType === 'TEXT_BOOK' ? 'Sách Chữ' : 'Sách Giấy PDF'}
                            </span>
                            {book.categories && book.categories.length > 0 && (
                              <span className="text-[10px] text-slate-500 truncate">
                                {book.categories.map((c) => c.name).join(', ')}
                              </span>
                            )}
                          </div>

                          <Link
                            to={`/book/${book.slug}`}
                            className="font-bold text-sm text-slate-900 hover:text-blue-700 line-clamp-2 leading-snug"
                            title={book.title}
                          >
                            {book.title}
                          </Link>

                          <p className="text-xs text-slate-500 truncate">
                            Tác giả: <span className="text-slate-700 font-medium">{book.originalAuthorName || 'Khuyết danh'}</span>
                          </p>
                        </div>

                        {/* Thẻ AI Lý do gợi ý */}
                        {book.aiReason && (
                          <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                            <span className="font-bold text-slate-900 mr-1">Lý do AI đề xuất:</span>
                            {book.aiReason.replace(/^Gợi ý bởi AI:\s*/i, '')}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
