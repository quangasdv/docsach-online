import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';

export default function ReportModal({ isOpen = true, onClose, targetType = 'BOOK', targetId, bookId, targetTitle }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reasonType, setReasonType] = useState('COPYRIGHT_VIOLATION');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-center space-y-4">
          <h3 className="text-base font-bold text-slate-900">Yêu Cầu Đăng Nhập</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Bạn cần đăng nhập tài khoản để gửi báo cáo vi phạm cho Quản trị viên.
          </p>
          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={() => { onClose(); navigate('/login'); }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
            >
              Đăng nhập ngay
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await interactionApi.submitReport({
        targetType,
        targetId: targetId || bookId || 1,
        reasonType,
        description: description.trim(),
      });
      if (res.success) {
        setSuccess(true);
      }
    } catch (err) {
      console.error('Lỗi gửi báo cáo:', err);
      setError(err.detail || err.message || 'Không thể gửi báo cáo vi phạm. Bạn cần đăng nhập tài khoản.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Báo Cáo Vi Phạm</h3>
            <p className="text-xs text-slate-500">Gửi thông tin sai phạm tới Quản trị viên</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2">
            ✕
          </button>
        </div>

        {/* Body */}
        {success ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xl font-bold">
              ✓
            </div>
            <h4 className="text-base font-bold text-slate-900">Đã Gửi Báo Cáo!</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Cảm ơn đóng góp của bạn. Quản trị viên sẽ tiến hành rà soát nội dung và xử lý theo quy định của hệ thống.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg text-xs"
            >
              Đóng lại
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
              <label className="block font-bold text-slate-700 mb-1">Lý Do Vi Phạm:</label>
              <select
                value={reasonType}
                onChange={(e) => setReasonType(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
              >
                <option value="COPYRIGHT_VIOLATION">Xâm phạm bản quyền tác giả / NXB</option>
                <option value="INAPPROPRIATE_CONTENT">Nội dung đồi trụy, phản cảm, bạo lực</option>
                <option value="SPAM_SCAM">Spam, quảng cáo trái phép hoặc lừa đảo</option>
                <option value="OTHER">Lý do khác</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Mô Tả Chi Tiết Vấn Đề:</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cung cấp thêm bằng chứng hoặc đường link vi phạm..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
                required
              />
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
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition disabled:opacity-50"
              >
                {loading ? 'Đang gửi...' : 'Gửi Báo Cáo'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
