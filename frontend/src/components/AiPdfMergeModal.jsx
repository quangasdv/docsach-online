import React, { useState } from 'react';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return '';
  const n = Number(bytes);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AiPdfMergeModal({ isOpen, onClose, onExportComplete }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookTitle, setBookTitle] = useState('Tài liệu Sách Scan PDF 2026');
  const [images, setImages] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl text-center space-y-4">
          <div className="font-bold text-lg text-slate-900">
            Yêu Cầu Đăng Nhập
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Chức năng <strong>Ghép ảnh sang PDF</strong> chỉ dành cho thành viên đã đăng nhập (Độc giả, Tác giả, Quản trị viên).
          </p>
          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
            >
              Đóng lại
            </button>
            <button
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

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length < files.length) {
      setError('Một số tệp không phải hình ảnh đã bị bỏ qua.');
    } else {
      setError(null);
    }

    Promise.all(
      validFiles.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target.result);
            reader.onerror = () => reject(new Error(`Không thể đọc tệp ${file.name}`));
            reader.readAsDataURL(file);
          })
      )
    )
      .then((dataUrls) => {
        setImages((prev) => [...prev, ...dataUrls]);
        setResult(null);
      })
      .catch((readErr) => {
        setError(readErr.message || 'Không thể đọc tệp ảnh.');
      });

    e.target.value = '';
  };

  const handleAddImage = (e) => {
    e.preventDefault();
    if (newUrl.trim()) {
      setImages((prev) => [...prev, newUrl.trim()]);
      setNewUrl('');
      setError(null);
      setResult(null);
    }
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
  };

  const handleMove = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
    setResult(null);
  };

  const handleMerge = async () => {
    if (images.length === 0) {
      setError('Vui lòng chọn ảnh từ máy tính hoặc thêm ít nhất 1 URL ảnh trang sách.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await aiApi.mergePdf(images, bookTitle);
      if (res.success && res.data) {
        setResult(res.data);
        if (onExportComplete) {
          onExportComplete(res.data);
        }
      } else {
        setError(res.message || 'Không thể ghép file PDF.');
      }
    } catch (err) {
      console.error('Lỗi ghép PDF:', err);
      setError(err.detail || err.response?.data?.detail || err.message || 'Không thể ghép file PDF.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Ghép Ảnh Scan Sang File PDF (Sách giấy PDF)
            </h3>
            <p className="text-xs text-slate-500">
              Tải ảnh từ máy tính hoặc thêm URL, sắp thứ tự và ghép thành một tệp PDF hoàn chỉnh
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
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {/* Tên sách & Form thêm ảnh */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tiêu đề tài liệu / Sách:</label>
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
              />
            </div>

            <form onSubmit={handleAddImage} className="md:col-span-2 flex items-end gap-2">
              <div className="flex-1">
                <label className="block font-bold text-slate-700 mb-1">Thêm URL ảnh trang sách:</label>
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg transition whitespace-nowrap"
              >
                + Thêm URL
              </button>
            </form>
          </div>

          {/* Chọn tệp ảnh từ máy */}
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center bg-slate-50 hover:bg-slate-100/70 transition space-y-1.5">
            <input
              type="file"
              id="mergeModalFilesInput"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <label
              htmlFor="mergeModalFilesInput"
              className="inline-block px-3.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-800 hover:bg-slate-50 cursor-pointer shadow-xs transition"
            >
              Chọn ảnh từ máy tính (có thể chọn nhiều ảnh)
            </label>
            <div className="text-[11px] text-slate-500">Hỗ trợ JPG, PNG, WEBP, BMP, GIF</div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 font-medium">
              {error}
            </div>
          )}

          {/* Danh sách các trang dạng Thumbnail */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">
                Danh sách thứ tự các trang scan ({images.length} trang):
              </span>
              <span className="text-slate-500 italic">
                Dùng nút Lên/Xuống để sắp xếp thứ tự trang
              </span>
            </div>

            {images.length === 0 ? (
              <div className="py-8 text-center text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                Chưa có trang ảnh nào được thêm.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-1">
                {images.map((img, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-2 flex flex-col justify-between space-y-2">
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <img src={img} alt={`Page ${idx + 1}`} className="w-full h-full object-contain" />
                    </div>

                    <div className="text-center font-bold text-slate-700 text-[11px]">
                      Trang {idx + 1}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 pt-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 disabled:opacity-30 rounded font-bold"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="text-red-600 hover:text-red-800 font-bold"
                      >
                        Xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === images.length - 1}
                        className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 disabled:opacity-30 rounded font-bold"
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kết quả sau khi ghép PDF thật */}
          {result && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-xl space-y-2 text-xs">
              <div className="font-bold text-green-800 text-sm">
                Đã ghép thành công tệp PDF hoàn chỉnh!
              </div>
              <div className="text-slate-700 space-y-1">
                <div>Tổng số trang: <strong>{result.totalImages ?? result.totalPages ?? images.length}</strong> trang</div>
                {result.bookTitle && <div>Tên sách: <strong>{result.bookTitle}</strong></div>}
                {result.fileSizeBytes && <div>Dung lượng: <strong>{formatBytes(result.fileSizeBytes)}</strong></div>}
                {result.message && <div>Thông báo: <span>{result.message}</span></div>}
              </div>
              {(result.pdfDownloadUrl || result.pdfPreviewUrl) && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <a
                    href={result.pdfPreviewUrl || result.pdfDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white font-bold rounded-lg transition"
                  >
                    Mở Xem File PDF ↗
                  </a>
                  <a
                    href={result.pdfDownloadUrl || result.pdfPreviewUrl}
                    download={result.fileName || 'merged.pdf'}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition"
                  >
                    Tải Xuống PDF
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
          >
            Đóng
          </button>

          <button
            type="button"
            onClick={handleMerge}
            disabled={loading || images.length === 0}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'Đang ghép tệp PDF...' : 'Tiến Hành Ghép File PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}
