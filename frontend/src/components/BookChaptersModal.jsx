import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookApi } from '../api/bookApi';
import { chapterApi } from '../api/chapterApi';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Đã xuất bản', cls: 'bg-emerald-100 text-emerald-700' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', cls: 'bg-amber-100 text-amber-700' },
  REJECTED: { label: 'Bị từ chối', cls: 'bg-rose-100 text-rose-700' },
  DRAFT: { label: 'Bản nháp', cls: 'bg-slate-100 text-slate-600' },
};

export default function BookChaptersModal({ isOpen, book, basePath = '/author', onClose, onChanged }) {
  const navigate = useNavigate();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && book?.bookId) {
      loadChapters();
    }
  }, [isOpen, book?.bookId]);

  const loadChapters = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookApi.getManageableChapters(book.bookId);
      if (res.success && res.data) {
        setChapters(res.data);
      }
    } catch (err) {
      setError(err.detail || err.message || 'Không thể tải danh sách chương.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChapter = async (ch) => {
    if (!window.confirm(`Bạn có chắc muốn xóa "Chương ${ch.chapterNumber}: ${ch.title}"?`)) return;
    try {
      const res = await chapterApi.deleteChapter(ch.chapterId);
      if (res.success) {
        setChapters((prev) => prev.filter((item) => item.chapterId !== ch.chapterId));
        if (onChanged) onChanged();
      }
    } catch (err) {
      alert(err.detail || err.message || 'Không thể xóa chương.');
    }
  };

  if (!isOpen || !book) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-800">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Quản Lý Danh Sách Chương
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tác phẩm: <strong className="text-slate-800">{book.title}</strong> ({chapters.length} chương)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`${basePath}/books/${book.bookId}/chapters/create`);
              }}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition"
            >
              + Thêm Chương Mới
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-3 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-slate-500">Đang tải danh sách chương...</div>
          ) : chapters.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
              <p className="text-slate-500">Cuốn sách này chưa có chương nào.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`${basePath}/books/${book.bookId}/chapters/create`);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
              >
                + Soạn Chương Đầu Tiên
              </button>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3 w-20">Chương</th>
                    <th className="p-3">Tiêu đề chương</th>
                    <th className="p-3 w-28">Trạng thái</th>
                    <th className="p-3 text-right w-20">Lượt xem</th>
                    <th className="p-3 text-center w-44">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chapters.map((ch) => {
                    const badge = STATUS_BADGE[ch.status] || { label: ch.status, cls: 'bg-slate-100 text-slate-600' };
                    return (
                      <tr key={ch.chapterId} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-700">#{ch.chapterNumber}</td>
                        <td className="p-3 font-semibold text-slate-900">{ch.title}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono text-slate-500">
                          {Number(ch.viewCount || 0).toLocaleString()}
                        </td>
                        <td className="p-3 text-center space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              navigate(`/read/${ch.chapterId}`);
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold text-[11px]"
                          >
                            Đọc
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              navigate(`${basePath}/books/${book.bookId}/chapters/edit/${ch.chapterId}`);
                            }}
                            className="px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded font-semibold text-[11px]"
                          >
                            Sửa chương
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChapter(ch)}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded font-semibold text-[11px]"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg text-xs"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
