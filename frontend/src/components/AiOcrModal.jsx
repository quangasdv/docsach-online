import React, { useState } from 'react';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AiOcrModal({ isOpen, onClose, onInsertText }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Khởi tạo trạng thái hoàn toàn rỗng - không lưu bất kỳ ảnh cũ nào trong bộ nhớ
  const [imagePreview, setImagePreview] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadMode, setUploadMode] = useState('file'); // 'file' hoặc 'url'
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [editedText, setEditedText] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  // Xử lý đóng modal và dọn sạch bộ nhớ
  const handleClose = () => {
    setImagePreview('');
    setImageUrlInput('');
    setExtractedText('');
    setEditedText('');
    setConfidence(null);
    setError(null);
    onClose();
  };

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl text-center space-y-4">
          <div className="font-bold text-lg text-slate-900">
            Yêu Cầu Đăng Nhập
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Chức năng <strong>AI OCR Scan Text</strong> chỉ dành cho thành viên đã đăng nhập (Độc giả, Tác giả, Quản trị viên).
          </p>
          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
            >
              Đóng lại
            </button>
            <button
              onClick={() => { handleClose(); navigate('/login'); }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
            >
              Đăng nhập ngay
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Xử lý khi người dùng chọn file ảnh từ máy tính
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

  // Xử lý khi người dùng nhập URL ảnh trực tiếp
  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (imageUrlInput.trim()) {
      setImagePreview(imageUrlInput.trim());
      setError(null);
    }
  };

  // Chỉ khi người dùng bấm nút Quét thì mới tiến hành quét đúng ảnh này
  const handleScan = async () => {
    if (!imagePreview) {
      setError('Vui lòng tải ảnh lên từ máy tính hoặc nhập đường dẫn ảnh trước khi quét!');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await aiApi.ocrScan(imagePreview);
      if (res.success && res.data) {
        setExtractedText(res.data.extractedText);
        setEditedText(res.data.extractedText);
        const rawConf = res.data.confidence ?? res.data.confidenceScore ?? null;
        if (rawConf !== null && !Number.isNaN(Number(rawConf))) {
          const num = Number(rawConf);
          setConfidence(num <= 1 ? Math.round(num * 100) : Math.round(num));
        } else {
          setConfidence(null);
        }
      }
    } catch (err) {
      console.error('Lỗi OCR:', err);
      setError(err.detail || err.response?.data?.detail || err.response?.data?.message || err.message || 'Không thể quét chữ từ ảnh này. Vui lòng thử lại với ảnh chụp rõ nét hơn.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirm = () => {
    if (onInsertText) {
      onInsertText(editedText);
    }
    handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              AI OCR Scan Text (Bóc tách chữ tiếng Việt từ ảnh)
            </h3>
            <p className="text-xs text-slate-500">
              Tải ảnh trang sách từ máy tính hoặc dán URL để bóc tách chữ số hóa sang văn bản
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {/* Chọn phương thức đưa ảnh vào */}
          <div className="flex items-center space-x-2 border-b border-slate-200 pb-3">
            <span className="font-bold text-slate-700">Nguồn ảnh:</span>
            <button
              onClick={() => { setUploadMode('file'); }}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                uploadMode === 'file' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tải ảnh từ máy tính
            </button>
            <button
              onClick={() => { setUploadMode('url'); }}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                uploadMode === 'url' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Nhập link URL ảnh
            </button>

            {imagePreview && (
              <button
                onClick={() => { setImagePreview(''); setImageUrlInput(''); setExtractedText(''); setEditedText(''); }}
                className="ml-auto px-2.5 py-1 text-red-600 hover:bg-red-50 rounded font-semibold border border-red-200"
              >
                Xóa ảnh đã chọn
              </button>
            )}
          </div>

          {/* Vùng chọn file hoặc nhập URL */}
          {uploadMode === 'file' ? (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center bg-slate-50 hover:bg-slate-100 transition">
              <input
                type="file"
                accept="image/*"
                id="file-upload"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer block">
                <div className="font-bold text-blue-600 hover:text-blue-800 text-sm mb-1">
                  Nhấn vào đây để chọn tệp ảnh từ máy tính của bạn
                </div>
                <div className="text-slate-500 text-[11px]">
                  Hỗ trợ định dạng JPG, PNG, WEBP, ảnh chụp trang sách tài liệu rõ nét
                </div>
              </label>
            </div>
          ) : (
            <form onSubmit={handleUrlSubmit} className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Dán đường dẫn URL ảnh trang sách..."
                className="flex-1 p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg whitespace-nowrap"
              >
                Tải Xem Trước
              </button>
            </form>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 font-medium">
              {error}
            </div>
          )}

          {/* Nút hành động quét (chỉ quét khi người dùng bấm) */}
          {imagePreview && (
            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 p-3 rounded-xl">
              <span className="font-semibold text-blue-900">
                Đã nạp ảnh thành công. Nhấn nút bên cạnh để bắt đầu bóc tách văn bản:
              </span>
              <button
                onClick={handleScan}
                disabled={loading}
                className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-lg transition disabled:opacity-50 whitespace-nowrap text-xs shadow-sm"
              >
                {loading ? 'Đang phân tích nhận dạng ký tự...' : 'Bắt Đầu Quét Chữ Bằng AI'}
              </button>
            </div>
          )}

          {/* Vùng so sánh Preview ảnh và Chỉnh sửa chữ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cột trái: Ảnh người dùng tải lên */}
            <div className="space-y-1.5">
              <span className="font-bold text-slate-700">1. Ảnh Trang Sách Đã Chọn:</span>
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center p-2">
                {imagePreview ? (
                  <img src={imagePreview} alt="Trang sách cần quét" className="max-w-full max-h-full object-contain" />
                ) : (
                  <div className="text-center text-slate-400 p-4">
                    Chưa có ảnh nào được tải lên.<br/>Vui lòng chọn ảnh từ máy tính hoặc nhập link ở trên.
                  </div>
                )}
              </div>
            </div>

            {/* Cột phải: Văn bản trích xuất được */}
            <div className="space-y-1.5 flex flex-col">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">
                  2. Văn Bản Bóc Tách Được:
                  {confidence && (
                    <span className="ml-2 font-semibold text-green-600">
                      (Độ chính xác: {confidence}%)
                    </span>
                  )}
                </span>
                {editedText && (
                  <button
                    onClick={handleCopy}
                    className="font-bold text-blue-600 hover:text-blue-800"
                  >
                    {copied ? '✓ Đã sao chép' : 'Sao chép'}
                  </button>
                )}
              </div>

              <textarea
                rows={10}
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                placeholder="Khi bạn bấm 'Bắt Đầu Quét Chữ Bằng AI', nội dung văn bản tiếng Việt bóc tách được sẽ hiển thị tại đây. Bạn có thể tự do chỉnh sửa lỗi chính tả trước khi lưu."
                className="flex-1 w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 text-xs">
          <span className="text-slate-500 italic">
            * Hệ thống chỉ xử lý hình ảnh hiện tại bạn vừa gửi, không lưu giữ ảnh cũ.
          </span>
          <div className="flex space-x-2">
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
            >
              Đóng lại
            </button>
            {editedText && onInsertText && (
              <button
                onClick={handleConfirm}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
              >
                Chèn Vào Chương Sách
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
