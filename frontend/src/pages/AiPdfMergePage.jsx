import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { aiApi } from '../api/aiApi';
import { useAuth } from '../context/AuthContext';

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return '';
  const n = Number(bytes);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AiPdfMergePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [bookTitle, setBookTitle] = useState('Tài liệu Sách Scan PDF 2026');
  const [images, setImages] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length < files.length) {
      setError('Một số tệp không phải hình ảnh (PNG, JPG, WEBP) đã bị bỏ qua.');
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
        setError(readErr.message || 'Không thể đọc tệp ảnh từ thiết bị.');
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
      setError('Vui lòng tải ảnh từ máy tính hoặc thêm ít nhất 1 URL ảnh trước khi ghép.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await aiApi.mergePdf(images, bookTitle);
      if (res.success && res.data) {
        setResult(res.data);
      } else {
        setError(res.message || 'Không thể ghép tệp PDF.');
      }
    } catch (err) {
      console.error('Lỗi ghép PDF:', err);
      setError(err.detail || err.response?.data?.detail || err.message || 'Không thể ghép file PDF.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-5xl mx-auto">
      {/* Sub Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-xs font-semibold">
        <Link
          to="/ai/search"
          className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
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
          className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold"
        >
          Ghép Ảnh Sang PDF
        </Link>
      </div>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-3 uppercase tracking-wider">
            Ghép nhiều ảnh scan thành PDF thật
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Công Cụ Hợp Nhất & Ghép Ảnh Sách Scan Sang PDF
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Chọn nhiều ảnh trang sách từ máy tính hoặc nhập đường dẫn URL, sắp xếp lại thứ tự trang rồi ghép thành một tệp PDF hoàn chỉnh sẵn sàng tải về hoặc xuất bản.
          </p>
        </div>
      </div>

      {!user ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center space-y-4">
          <div className="font-bold text-base text-amber-900">
            Yêu Cầu Đăng Nhập Tài Khoản
          </div>
          <p className="text-xs text-amber-800 max-w-md mx-auto leading-relaxed">
            Chức năng Ghép ảnh sang PDF chỉ dành cho thành viên đã đăng nhập (Độc giả, Tác giả, Quản trị viên).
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
        <div className="space-y-6">
          {/* Cấu hình Tiêu đề, Tải tệp từ máy & Thêm URL */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Tên Sách / Tài Liệu PDF Xuất Ra
                </label>
                <input
                  type="text"
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  placeholder="Nhập tên tài liệu..."
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                  Thêm Trang Ảnh Từ URL
                </label>
                <form onSubmit={handleAddImage} className="flex gap-2">
                  <input
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://example.com/trang-sach-scan.jpg"
                    className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition whitespace-nowrap"
                  >
                    Thêm URL
                  </button>
                </form>
              </div>
            </div>

            {/* Vùng tải nhiều ảnh từ máy tính */}
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center bg-slate-50 hover:bg-slate-100/70 transition space-y-2">
              <input
                type="file"
                id="mergePdfFilesInput"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
              <label
                htmlFor="mergePdfFilesInput"
                className="inline-block px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer shadow-sm transition"
              >
                Chọn nhiều ảnh trang sách từ máy tính
              </label>
              <p className="text-[11px] text-slate-500">
                Hỗ trợ JPG, PNG, WEBP, BMP, GIF (có thể chọn nhiều ảnh cùng lúc, tối đa 100 trang)
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
                Lỗi: {error}
              </div>
            )}
          </div>

          {/* Danh sách trang ảnh & Xem trước thứ tự */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Danh Sách Trang Sách ({images.length} trang)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sắp xếp thứ tự từng trang lên/xuống trước khi tiến hành ghép thành file PDF thật
                </p>
              </div>
              <div className="flex items-center gap-2">
                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setImages([]); setResult(null); setError(null); }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
                  >
                    Xóa hết
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleMerge}
                  disabled={loading || images.length === 0}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-sm"
                >
                  {loading ? 'Đang ghép file PDF...' : 'Bắt đầu Ghép PDF'}
                </button>
              </div>
            </div>

            {images.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                Chưa có trang ảnh nào. Hãy chọn tệp ảnh từ máy tính hoặc dán URL ảnh bên trên.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col justify-between"
                  >
                    <div className="p-2 bg-white border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Trang {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="text-red-600 hover:text-red-800 font-semibold text-[11px]"
                      >
                        Xóa
                      </button>
                    </div>

                    <div className="aspect-[3/4] bg-slate-100 overflow-hidden flex items-center justify-center p-1">
                      <img
                        src={img}
                        alt={`Trang ${idx + 1}`}
                        className="w-full h-full object-contain rounded"
                      />
                    </div>

                    <div className="p-2 bg-white border-t border-slate-100 flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="flex-1 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-[11px] font-semibold text-slate-700 rounded transition"
                      >
                        Lên trước
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === images.length - 1}
                        className="flex-1 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-[11px] font-semibold text-slate-700 rounded transition"
                      >
                        Xuống sau
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kết quả Ghép PDF thật */}
          {result && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-emerald-900 uppercase tracking-wide">
                    Tệp PDF Đã Được Tạo Hoàn Tất
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    {result.message || `Đã hợp nhất thành công ${result.totalImages} trang thành tệp PDF.`}
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">
                  {result.storage === 'CLOUDFLARE_R2' ? 'Đã lưu Cloudflare R2' : 'Đã lưu máy chủ'}
                </span>
              </div>

              <div className="p-3 bg-white border border-emerald-200 rounded-xl text-xs space-y-1">
                <div><strong>Tên tài liệu:</strong> {result.bookTitle}</div>
                {result.fileName && <div><strong>Tệp xuất ra:</strong> {result.fileName}</div>}
                {result.fileSizeBytes && <div><strong>Dung lượng thực tế:</strong> {formatBytes(result.fileSizeBytes)}</div>}
                <div className="truncate"><strong>Đường dẫn tệp PDF:</strong> {result.pdfPreviewUrl}</div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={result.pdfPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm transition"
                >
                  Mở xem tệp PDF
                </a>
                <a
                  href={result.pdfDownloadUrl || result.pdfPreviewUrl}
                  download={result.fileName || 'merged.pdf'}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition"
                >
                  Tải xuống PDF
                </a>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition"
                >
                  Đóng kết quả
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
