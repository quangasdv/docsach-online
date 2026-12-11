import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { bookApi } from '../api/bookApi';
import { useAuth } from '../context/AuthContext';
import BookChaptersModal from '../components/BookChaptersModal';

// Lưu trong sessionStorage để quay lại từ trang Sửa vẫn giữ nguyên bộ lọc và trang đang xem
function usePersistedState(key, initial) {
  const storageKey = `authorStudio:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw !== null ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* bỏ qua nếu trình duyệt chặn storage */
    }
  }, [storageKey, value]);
  return [value, setValue];
}

export default function AuthorStudioPage({ onOpenOcr, onOpenMergePdf }) {
  const { isAuthor } = useAuth();
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [managingChaptersBook, setManagingChaptersBook] = useState(null);

  // Bộ lọc và phân trang tác giả
  const [filterType, setFilterType] = usePersistedState('type', 'ALL');
  const [filterStatus, setFilterStatus] = usePersistedState('status', 'ALL');
  const [searchKeyword, setSearchKeyword] = usePersistedState('search', '');
  const [page, setPage] = usePersistedState('page', 0);
  const pageSize = 6;
  useEffect(() => {
    if (!isAuthor) {
      navigate('/');
      return;
    }
    loadBooks();
  }, [isAuthor]);

  const loadBooks = async () => {
    setLoading(true);
    try {
      const res = await bookApi.getMyAuthoredBooks();
      if (res.success && res.data) setBooks(res.data);
    } catch (err) {
      console.error('Lỗi tải sách tác giả:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredBooks = books.filter((b) => {
    const matchType = filterType === 'ALL' || b.bookType === filterType;
    const matchStatus = filterStatus === 'ALL' || b.status === filterStatus;
    const matchKw = !searchKeyword.trim() || 
      b.title.toLowerCase().includes(searchKeyword.toLowerCase()) || 
      (b.originalAuthorName && b.originalAuthorName.toLowerCase().includes(searchKeyword.toLowerCase()));
    return matchType && matchStatus && matchKw;
  });

  const totalPages = Math.ceil(filteredBooks.length / pageSize) || 1;
  const pagedBooks = filteredBooks.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="space-y-8 pb-16 text-slate-800">
      {/* Header Studio */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Bàn Sáng Tác Tác Giả
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Đăng tải tác phẩm xuất bản, thêm chương mới và sử dụng công cụ AI hỗ trợ sáng tác
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenOcr}
            className="px-3 py-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 font-bold rounded-lg text-xs transition"
          >
            AI Scan Text
          </button>
          <button
            onClick={onOpenMergePdf}
            className="px-3 py-2 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 font-bold rounded-lg text-xs transition"
          >
            AI Ghép PDF
          </button>
          <button
            onClick={() => navigate('/author/books/create')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition shadow-sm"
          >
            + Đăng Tác Phẩm Mới
          </button>
        </div>
      </div>

      {/* Bộ lọc tác phẩm tác giả */}
      <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-3 text-xs">
        <div className="font-bold text-slate-800 text-xs">Bộ Lọc Tác Phẩm Của Tôi</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => { setSearchKeyword(e.target.value); setPage(0); }}
            placeholder="Tìm theo tên tác phẩm hoặc tác giả..."
            className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
          <select
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setPage(0); }}
            className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          >
            <option value="ALL">Tất cả hình thức</option>
            <option value="TEXT_BOOK">Sách chữ</option>
            <option value="PAPER_SCANNED">Sách giấy scan PDF</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setPage(0); }}
            className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PUBLISHED">Đã xuất bản (Công khai)</option>
            <option value="PENDING_APPROVAL">Chờ duyệt</option>
            <option value="REJECTED">Bị từ chối</option>
            <option value="HIDDEN">Đã ẩn</option>
            <option value="DRAFT">Bản nháp</option>
          </select>
        </div>
      </div>

      {/* Danh sách sách của tác giả */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Đang tải danh sách tác phẩm của bạn...
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
          <h3 className="font-bold text-slate-800 text-base">
            Không tìm thấy tác phẩm nào phù hợp với bộ lọc
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Hãy điều chỉnh lại từ khóa hoặc bộ lọc, hoặc đăng tải thêm tác phẩm mới.
          </p>
          <button
            onClick={() => navigate('/author/books/create')}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs shadow-sm"
          >
            + Đăng Tác Phẩm Mới
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pagedBooks.map((b) => (
              <div
                key={b.bookId}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {b.bookType === 'PAPER_SCANNED' ? 'Sách giấy scan PDF' : 'Sách chữ'}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      b.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : b.status === 'PENDING_APPROVAL'
                        ? 'bg-amber-100 text-amber-700'
                        : b.status === 'REJECTED' || b.status === 'HIDDEN'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {b.status === 'PUBLISHED'
                        ? 'Đã xuất bản'
                        : b.status === 'PENDING_APPROVAL'
                        ? 'Chờ duyệt'
                        : b.status === 'REJECTED'
                        ? 'Bị từ chối'
                        : b.status === 'HIDDEN'
                        ? 'Đã ẩn'
                        : 'Bản nháp'}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base mt-2 line-clamp-1">
                    {b.title}
                  </h3>
                  <div 
                    className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: b.summary || 'Chưa có thông tin tóm tắt.' }}
                  />

                  <div className="mt-2 text-[11px] text-slate-500">
                    Tác giả gốc: <strong>{b.originalAuthorName || 'Nhiều tác giả'}</strong>
                    {b.originalPublisherName && <span> • NXB: <strong>{b.originalPublisherName}</strong></span>}
                  </div>
                </div>

                {/* Bảng điều khiển thống kê */}
                <div className="grid grid-cols-3 gap-2 py-2.5 bg-slate-50 rounded-xl text-center text-xs">
                  <div>
                    <div className="text-slate-400 text-[10px]">Lượt đọc</div>
                    <div className="font-bold text-slate-800">{(b.viewCount || 0).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Đánh giá</div>
                    <div className="font-bold text-amber-500">★ {Number(b.ratingAvg || 5.0).toFixed(1)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Số lượt đánh giá</div>
                    <div className="font-bold text-slate-800">{b.ratingCount || 0}</div>
                  </div>
                </div>

                {/* Nút hành động */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => navigate(`/author/books/${b.bookId}/chapters/create`)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
                    >
                      + Thêm Chương
                    </button>
                    <button
                      onClick={() => setManagingChaptersBook(b)}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-semibold rounded-lg transition"
                    >
                      Quản lý chương
                    </button>
                    <button
                      onClick={() => navigate(`/author/books/edit/${b.bookId}`)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold rounded-lg transition"
                    >
                      Sửa Tác Phẩm
                    </button>
                  </div>

                  <a
                    href={`/book/${b.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-blue-600 hover:text-blue-800"
                  >
                    Xem trang sách ↗
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Thanh phân trang tác phẩm */}
          {totalPages > 1 && (
            <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Trang {page + 1} / {totalPages} ({filteredBooks.length} tác phẩm)
              </span>
              <div className="flex items-center space-x-2">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1 bg-slate-100 border border-slate-300 rounded font-medium disabled:opacity-40"
                >
                  Trang trước
                </button>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 bg-slate-100 border border-slate-300 rounded font-medium disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <BookChaptersModal
        isOpen={Boolean(managingChaptersBook)}
        book={managingChaptersBook}
        basePath="/author"
        onClose={() => setManagingChaptersBook(null)}
        onChanged={loadBooks}
      />
    </div>
  );
}
