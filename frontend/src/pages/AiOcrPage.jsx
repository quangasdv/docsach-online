import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';

export default function AiOcrPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [imagePreview, setImagePreview] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadMode, setUploadMode] = useState('file'); // 'file' hoặc 'url'
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [editedText, setEditedText] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Vui lòng chỉ chọn tệp hình ảnh (PNG, JPG, JPEG, WEBP)');
        return;
      }
      setError(null);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (imageUrlInput.trim()) {
      setImagePreview(imageUrlInput.trim());
      setError(null);
    }
  };

  const handleScan = async () => {
    if (!imagePreview) {
      setError('Vui lòng tải ảnh lên hoặc nhập đường dẫn ảnh trước khi thực hiện quét.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await aiApi.ocrScan(imagePreview);
      if (res.success && res.data) {
        setExtractedText(res.data.extractedText);
        setEditedText(res.data.extractedText);
        setConfidence(res.data.confidence);
      }
    } catch (err) {
      console.error('Lỗi OCR:', err);
      setError(err.detail || err.response?.data?.detail || err.response?.data?.message || err.message || 'Có lỗi xảy ra khi thực hiện OCR.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setImagePreview('');
    setImageUrlInput('');
    setExtractedText('');
    setEditedText('');
    setConfidence(null);
    setError(null);
  };

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      {/* Sub Navigation Bar - Điều hướng các phân hệ AI */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-xs font-semibold">
        <Link
          to="/ai/search"
          className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
        >
          Tìm Kiếm Ngữ Nghĩa (Gemini AI)
        </Link>
        <Link
          to="/ai/ocr"
          className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold"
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
            Bóc tách văn bản ảnh scan
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            AI OCR - Bóc Tách Văn Bản Tiếng Việt
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Hỗ trợ tác giả và quản trị viên quét ảnh chụp các trang sách giấy, tự động nhận diện chữ tiếng Việt 
            và cho phép xem trước, hiệu đính trực tiếp trước khi nhập vào nội dung chương của Sách chữ.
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
            Chức năng AI OCR chỉ dành cho thành viên đã đăng nhập (Độc giả, Tác giả, Quản trị viên).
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cột Trái: Chọn và Tải ảnh lên */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-3">
              1. Tải Lên Trang Sách Cần Quét
            </h2>

            {/* Chuyển chế độ File / URL */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUploadMode('file')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition ${
                  uploadMode === 'file'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Chọn tệp từ thiết bị
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('url')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition ${
                  uploadMode === 'url'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Nhập đường dẫn URL
              </button>
            </div>

            {uploadMode === 'file' ? (
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center space-y-3 bg-slate-50 hover:bg-slate-100/60 transition">
                <input
                  type="file"
                  id="ocrFileInput"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="ocrFileInput"
                  className="inline-block px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-sm transition"
                >
                  Duyệt tệp hình ảnh
                </label>
                <p className="text-[11px] text-slate-500">
                  Hỗ trợ định dạng PNG, JPG, JPEG, WEBP (tối đa 10MB)
                </p>
              </div>
            ) : (
              <form onSubmit={handleUrlSubmit} className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/trang-sach-chup.jpg"
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900"
                >
                  Áp dụng
                </button>
              </form>
            )}

            {/* Khung Xem Trước Ảnh Trang Sách */}
            {imagePreview ? (
              <div className="space-y-3">
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-100 max-h-72 flex items-center justify-center">
                  <img
                    src={imagePreview}
                    alt="Trang sách chụp"
                    className="max-h-72 w-auto object-contain"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleScan}
                    disabled={loading}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm transition"
                  >
                    {loading ? 'Đang bóc tách văn bản...' : 'Tiến hành Quét OCR'}
                  </button>
                  <button
                    onClick={handleClear}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                  >
                    Xóa ảnh
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 border border-slate-200 rounded-xl bg-slate-50 text-center text-xs text-slate-500">
                Chưa có ảnh nào được tải lên.
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                Lỗi: {error}
              </div>
            )}
          </div>

          {/* Cột Phải: Kết quả Nhận diện & Biên tập (Preview & Edit) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                2. Xem Trước & Hiệu Đính Văn Bản
              </h2>
              {confidence !== null && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Độ tin cậy: {(confidence * 100).toFixed(0)}%
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500">
              Bạn có thể chỉnh sửa lỗi chính tả trực tiếp trong khung văn bản bên dưới trước khi sao chép hoặc áp dụng vào chương sách.
            </p>

            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              placeholder="Văn bản sau khi quét bằng AI OCR sẽ hiển thị tại đây để bạn kiểm tra và sửa đổi..."
              rows={12}
              className="flex-1 w-full p-4 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 leading-relaxed resize-none"
            />

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCopy}
                disabled={!editedText}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-sm"
              >
                {copied ? 'Đã sao chép vào bộ nhớ tạm' : 'Sao chép văn bản'}
              </button>
              {user && (user.role === 'ROLE_AUTHOR' || user.role === 'ROLE_ADMIN') && (
                <button
                  onClick={() => navigate('/author/studio')}
                  className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 transition"
                >
                  Đưa vào Bàn sáng tác
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
