import React, { useState, useEffect } from 'react';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import { useNavigate } from 'react-router-dom';

export default function ReviewSection({ bookId }) {
  const { user } = useAuth();
  const { showConfirm } = useDialog();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [ratingStar, setRatingStar] = useState(5);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchReviews = () => {
    interactionApi.getBookReviews(bookId)
      .then((res) => {
        if (res.success && res.data) setReviews(res.data);
      })
      .catch((err) => console.error('Lỗi lấy reviews:', err));
  };

  useEffect(() => {
    if (bookId) fetchReviews();
  }, [bookId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để gửi bài nhận xét cho tác phẩm.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info'
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    if (!content.trim()) {
      setError('Vui lòng nhập nội dung nhận xét trước khi gửi.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await interactionApi.submitReview(bookId, {
        ratingStar,
        content: content.trim(),
      });
      if (res.success) {
        setContent('');
        setSuccessMsg('Gửi nhận xét thành công!');
        fetchReviews();
      }
    } catch (err) {
      console.error('Lỗi gửi review:', err);
      setError(err.message || 'Không thể gửi nhận xét.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
      {/* Tiêu đề mục tách riêng */}
      <div className="pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide">
          2. Nhận Xét & Bình Luận Chi Tiết (Reviews)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Chia sẻ cảm nghĩ, phân tích nội dung tác phẩm từ độc giả ({reviews.length} bài nhận xét)
        </p>
      </div>

      {/* Form viết nhận xét mới */}
      <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
        <div className="font-bold text-slate-800 mb-2">
          Viết nhận xét của bạn về cuốn sách này:
        </div>

        <div className="flex items-center space-x-2 mb-3">
          <span className="text-slate-600">Đánh giá kèm theo:</span>
          {[5, 4, 3, 2, 1].map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setRatingStar(s)}
              className={`px-2 py-0.5 rounded font-bold transition ${
                ratingStar === s
                  ? 'bg-amber-500 text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}
            >
              {s} ★
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={user ? "Nhập bài nhận xét, suy nghĩ của bạn về cốt truyện, nhân vật..." : "Vui lòng đăng nhập để gửi bài nhận xét..."}
          disabled={!user}
          className="w-full p-3 bg-white border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
        />

        <div className="flex items-center justify-between mt-3">
          <div>
            {error && <span className="text-red-600 font-semibold">{error}</span>}
            {successMsg && <span className="text-green-600 font-semibold">{successMsg}</span>}
            {!user && (
              <span className="text-slate-500 italic">
                * Khách có thể xem danh sách nhận xét bên dưới; đăng nhập để gửi bài.
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !user}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-40"
          >
            {loading ? 'Đang gửi...' : 'Gửi Nhận Xét'}
          </button>
        </div>
      </form>

      {/* Danh sách các bài nhận xét */}
      <div className="space-y-4 pt-2">
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs italic">
            Chưa có bài nhận xét chi tiết nào cho cuốn sách này. Hãy là người đầu tiên chia sẻ cảm nghĩ!
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.reviewId}
              className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-800">
                    {r.userFullName || r.username || 'Độc giả'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded font-bold bg-amber-100 text-amber-700 text-[10px]">
                    {r.ratingStar} ★
                  </span>
                </div>
                <span className="text-slate-400 text-[11px]">
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : ''}
                </span>
              </div>

              <p className="text-slate-700 leading-relaxed pt-1">
                {r.content}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
