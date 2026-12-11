import React, { useState } from 'react';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import { useNavigate } from 'react-router-dom';

export default function RatingOverviewSection({ book, onRatingSubmitted }) {
  const { user } = useAuth();
  const { showConfirm } = useDialog();
  const navigate = useNavigate();
  const [selectedStar, setSelectedStar] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState(null);

  const ratingAvg = Number(book?.ratingAvg || 5.0).toFixed(1);
  const ratingCount = book?.ratingCount || 0;

  const handleRate = async () => {
    if (!user) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để thực hiện đánh giá sao cho tác phẩm.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info'
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    setSubmitting(true);
    setMsg(null);
    try {
      const res = await interactionApi.submitReview(book.bookId, {
        ratingStar: selectedStar,
        content: `Đánh giá ${selectedStar} sao cho tác phẩm.`
      });
      if (res.success) {
        setMsg(`Cảm ơn bạn đã chấm ${selectedStar} sao cho tác phẩm!`);
        if (onRatingSubmitted) onRatingSubmitted();
      }
    } catch (err) {
      setMsg(err.message || 'Không thể gửi đánh giá.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="pb-3 border-b border-slate-100 mb-5">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide">
          1. Đánh Giá Điểm Số (Rating)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Điểm số trung bình và thống kê đánh giá sao từ cộng đồng độc giả
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Điểm trung bình */}
        <div className="text-center md:border-r border-slate-100 pr-4">
          <div className="text-5xl font-extrabold text-amber-500">
            {ratingAvg}
          </div>
          <div className="text-amber-500 font-bold text-lg my-1">
            {'★'.repeat(Math.round(Number(ratingAvg)))}
            {'☆'.repeat(5 - Math.round(Number(ratingAvg)))}
          </div>
          <div className="text-xs text-slate-500">
            Tổng cộng: <strong className="text-slate-800">{ratingCount.toLocaleString()}</strong> lượt đánh giá
          </div>
        </div>

        {/* Bảng phân bố sao */}
        <div className="space-y-1.5 text-xs text-slate-600">
          {[5, 4, 3, 2, 1].map((s) => (
            <div key={s} className="flex items-center space-x-2">
              <span className="w-12 text-slate-700 font-medium">{s} sao</span>
              <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-400 h-full rounded-full"
                  style={{
                    width: s === 5 ? '75%' : s === 4 ? '18%' : s === 3 ? '5%' : '2%',
                  }}
                ></div>
              </div>
              <span className="w-8 text-right text-slate-400">
                {s === 5 ? '75%' : s === 4 ? '18%' : s === 3 ? '5%' : '2%'}
              </span>
            </div>
          ))}
        </div>

        {/* Khung gửi đánh giá sao */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <div className="font-bold text-slate-800 mb-2">Chấm điểm cho tác phẩm:</div>
          <div className="flex items-center space-x-2 mb-3">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setSelectedStar(s)}
                className={`px-2.5 py-1 rounded font-bold transition ${
                  selectedStar === s
                    ? 'bg-amber-500 text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {s} ★
              </button>
            ))}
          </div>

          <button
            onClick={handleRate}
            disabled={submitting}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50"
          >
            {submitting ? 'Đang gửi...' : 'Gửi Đánh Giá Sao'}
          </button>

          {msg && (
            <div className="mt-2 text-[11px] font-semibold text-blue-700">
              {msg}
            </div>
          )}

          {!user && (
            <div className="mt-2 text-[11px] text-slate-500 italic">
              * Khách có thể xem đánh giá; đăng nhập để gửi chấm điểm.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
