import React, { useState } from 'react';
import { authorRequestApi } from '../api/authorRequestApi';

export default function AuthorUpgradeModal({ isOpen, onClose }) {
  const [penName, setPenName] = useState('');
  const [genres, setGenres] = useState('Tiểu thuyết, Trinh thám, Kỹ năng sống');
  const [introduction, setIntroduction] = useState('');
  const [copyrightAgreed, setCopyrightAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!copyrightAgreed) {
      setError('Bạn bắt buộc phải cam kết tuân thủ chính sách bản quyền và tác quyền tác giả');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authorRequestApi.submitRequest({
        penName: penName.trim(),
        genres: genres.trim(),
        introduction: introduction.trim(),
        copyrightAgreed: true,
      });

      if (res.success) {
        setSuccess(true);
      }
    } catch (err) {
      console.error('Lỗi gửi đơn:', err);
      setError(err.message || 'Không thể gửi đơn đăng ký. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Đăng Ký Nâng Quyền Tác Giả
            </h3>
            <p className="text-xs text-slate-500">
              Mở khóa đặc quyền xuất bản tác phẩm và bảng theo dõi thống kê đọc giả
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        {success ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xl font-bold">
              ✓
            </div>
            <h4 className="text-base font-bold text-slate-900">
              Gửi Đơn Thành Công!
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Hệ thống đã tiếp nhận đơn đăng ký tác giả của bạn. Quản trị viên (Admin) sẽ tiến hành kiểm duyệt và phê duyệt trong vòng 24 giờ làm việc.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg text-xs"
            >
              Hoàn Tất & Đóng Lại
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Bút Danh / Nghệ Danh Sáng Tác:
              </label>
              <input
                type="text"
                value={penName}
                onChange={(e) => setPenName(e.target.value)}
                placeholder="Ví dụ: Nam Cao, Thạch Lam, Nguyễn Nhật Ánh..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Thể Loại Sở Trường:
              </label>
              <input
                type="text"
                value={genres}
                onChange={(e) => setGenres(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Giới Thiệu Bản Thân & Kinh Nghiệm:
              </label>
              <textarea
                rows={3}
                value={introduction}
                onChange={(e) => setIntroduction(e.target.value)}
                placeholder="Giới thiệu đôi nét về đam mê viết lách, các tác phẩm tiêu biểu đã từng sáng tác..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
                required
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <label className="flex items-start space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={copyrightAgreed}
                  onChange={(e) => setCopyrightAgreed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600"
                />
                <span className="text-[11px] text-slate-600 leading-relaxed">
                  Tôi cam kết nội dung đăng tải không vi phạm thuần phong mỹ tục, tôn trọng luật sở hữu trí tuệ và khai báo đầy đủ Tác giả gốc / NXB gốc nếu là sách scan bản quyền.
                </span>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50"
              >
                {loading ? 'Đang gửi...' : 'Gửi Đơn Xét Duyệt'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
