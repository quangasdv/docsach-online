import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { chapterApi } from '../api/chapterApi';
import { bookApi } from '../api/bookApi';
import { uploadApi } from '../api/uploadApi';
import { useAuth } from '../context/AuthContext';
import RichTextEditor from '../components/RichTextEditor';

export default function ChapterEditorPage() {
  const { bookId, chapterId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isReader, isAuthor, isAdmin } = useAuth();

  const isEditing = Boolean(chapterId);
  const isLibraryPath = location.pathname.startsWith('/library');
  const isAdminPath = location.pathname.startsWith('/admin');

  const [book, setBook] = useState(null);
  const [chapterNumber, setChapterNumber] = useState(1);
  const [title, setTitle] = useState('');
  const [contentText, setContentText] = useState('');
  const [pdfFileUrl, setPdfFileUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadPdfNotice, setUploadPdfNotice] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Kiểm tra quyền
  useEffect(() => {
    if (isLibraryPath) {
      if (!isReader) {
        navigate('/login');
        return;
      }
    } else if (!isAuthor && !isAdmin) {
      navigate('/');
      return;
    }
    loadData();
  }, [bookId, chapterId, isReader, isAuthor, isAdmin, isLibraryPath]);

  const loadData = async () => {
    setFetching(true);
    setError(null);
    try {
      // 1. Tải thông tin sách để biết bookType và danh sách chương hiện tại
      let currentBook = null;
      if (bookId) {
        const bookRes = await bookApi.getBookById(bookId);
        if (bookRes.success && bookRes.data) {
          currentBook = bookRes.data;
          if (!isAdmin && currentBook.createdBy !== user?.userId) {
            navigate(isLibraryPath ? '/library?tab=personal' : '/');
            return;
          }
          setBook(currentBook);

          // Nếu tạo mới, lấy toàn bộ chương hiện có (kể cả chương chờ duyệt) để gợi ý số chương không trùng
          if (!isEditing) {
            let allChapters = currentBook.chapters || [];
            try {
              const manageRes = await bookApi.getManageableChapters(bookId);
              if (manageRes.success && Array.isArray(manageRes.data)) {
                allChapters = manageRes.data;
              }
            } catch {
              // fallback dùng currentBook.chapters
            }
            if (allChapters.length > 0) {
              const maxChap = Math.max(...allChapters.map((c) => c.chapterNumber || 0));
              setChapterNumber(maxChap + 1);
              setTitle(`Chương ${maxChap + 1}: `);
            } else {
              setChapterNumber(1);
              setTitle('Chương 1: ');
            }
          }
        }
      }

      // 2. Nếu đang chỉnh sửa chương, nạp thông tin chương
      if (isEditing) {
        const chapRes = await chapterApi.readChapter(chapterId);
        if (chapRes.success && chapRes.data) {
          const c = chapRes.data;
          setChapterNumber(c.chapterNumber || 1);
          setTitle(c.title || '');
          setContentText(c.contentText || '');
          setPdfFileUrl(c.pdfFileUrl || '');

          if (!currentBook && c.bookId) {
            const bRes = await bookApi.getBookById(c.bookId);
            if (bRes.success && bRes.data) {
              setBook(bRes.data);
            }
          }
        }
      }
    } catch (err) {
      console.error('Lỗi nạp dữ liệu chương:', err);
      setError(err.detail || err.message || 'Không thể tải thông tin chương sách.');
    } finally {
      setFetching(false);
    }
  };

  const getReturnPath = (loadedBook) => {
    if (isAdminPath || isAdmin) return '/admin';
    if (isLibraryPath || loadedBook?.isPersonal) return '/library?tab=personal';
    return '/author/studio';
  };

  const handlePdfFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Vui lòng chỉ chọn tệp có định dạng .pdf');
      return;
    }
    setUploadingPdf(true);
    setError(null);
    setUploadPdfNotice(null);
    try {
      const res = await uploadApi.uploadPdf(file);
      if (res.success && res.data?.url) {
        setPdfFileUrl(res.data.url);
        const kb = res.data.sizeBytes ? ` (${(res.data.sizeBytes / 1024).toFixed(1)} KB)` : '';
        setUploadPdfNotice(
          res.data.storage === 'CLOUDFLARE_R2'
            ? `Đã tải tệp PDF lên Cloudflare R2 thành công${kb}.`
            : `Đã tải tệp PDF lên máy chủ thành công${kb}.`
        );
      }
    } catch (err) {
      setError(err.detail || err.message || 'Không thể tải tệp PDF lên máy chủ.');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Tiêu đề chương không được để trống.');
      return;
    }
    if (!chapterNumber || chapterNumber < 1) {
      setError('Số thứ tự chương phải là số nguyên dương hợp lệ.');
      return;
    }

    const isPdfBook = book?.bookType === 'PAPER_SCANNED';
    if (isPdfBook && !pdfFileUrl.trim()) {
      setError('Sách giấy scan yêu cầu phải có đường dẫn file PDF.');
      return;
    }

    if (!isPdfBook && !contentText.trim()) {
      setError('Nội dung chương văn bản không được để trống.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      chapterNumber: parseInt(chapterNumber, 10),
      title: title.trim(),
      contentText: isPdfBook ? null : contentText,
      pdfFileUrl: isPdfBook ? pdfFileUrl.trim() : null,
    };

    try {
      if (isEditing) {
        await chapterApi.updateChapter(chapterId, payload);
        setSuccessMsg('Đã cập nhật nội dung chương thành công!');
      } else {
        const targetBookId = bookId || book?.bookId;
        const res = await chapterApi.createChapter(targetBookId, payload);
        const msg = res.message || 'Đã thêm chương mới thành công!';
        setSuccessMsg(msg);
      }

      setTimeout(() => {
        navigate(getReturnPath(book));
      }, 1500);
    } catch (err) {
      console.error('Lỗi lưu chương:', err);
      setError(err.response?.data?.message || err.detail || err.message || 'Có lỗi xảy ra khi lưu chương sách.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center">
        <div className="text-slate-600 font-medium animate-pulse">
          Đang nạp dữ liệu chương sách...
        </div>
      </div>
    );
  }

  const isPdfBook = book?.bookType === 'PAPER_SCANNED';

  return (
    <div className="max-w-5xl mx-auto pb-16">
      {/* Thanh điều hướng trên cùng */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate(-1)}
            type="button"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
          >
            Quay lại
          </button>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            {isEditing ? 'Chỉnh Sửa Chương Sách' : 'Soạn Thảo & Thêm Chương Mới'}
          </h1>
          {book && (
            <p className="text-sm text-slate-500 mt-0.5">
              Tác phẩm: <span className="font-semibold text-slate-700">{book.title}</span> 
              {' • '}
              Định dạng: <span className="font-medium text-slate-700">{isPdfBook ? 'Sách scan PDF' : 'Sách chữ điện tử'}</span>
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Hủy Bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-sm"
          >
            {loading ? 'Đang lưu...' : (isEditing ? 'Lưu Thay Đổi' : (isAdmin && !isLibraryPath ? 'Đăng Chương Ngay' : (book?.isPersonal || isLibraryPath ? 'Lưu Chương Sách' : 'Gửi Phê Duyệt')))}
          </button>
        </div>
      </div>

      {/* Thông báo lỗi / thành công */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Khối thông tin định danh chương */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
            Thông Tin Chương
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Số thứ tự chương <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={chapterNumber}
                onChange={(e) => setChapterNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                placeholder="1"
              />
              <span className="text-xs text-slate-400 mt-1 block">Dùng để sắp xếp thứ tự đọc</span>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Tiêu đề chương <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                placeholder="Ví dụ: Chương 1: Khởi đầu mới tại kinh đô..."
              />
              <span className="text-xs text-slate-400 mt-1 block">Nên ghi rõ số chương và tên ngắn gọn của chương</span>
            </div>
          </div>
        </div>

        {/* Khối nhập nội dung chuyên biệt */}
        {isPdfBook ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-800 mb-2 pb-2 border-b border-slate-100">
                Tệp Tài Liệu PDF (Sách scan / giáo trình)
              </h2>
              <p className="text-xs text-slate-500">
                Tải tệp PDF trực tiếp từ máy tính lên Cloudflare R2 hoặc nhập đường dẫn URL công khai tới tệp PDF của chương này.
              </p>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 bg-slate-50 text-center space-y-2">
              <input
                type="file"
                id="chapterPdfUploadInput"
                accept="application/pdf,.pdf"
                onChange={handlePdfFileUpload}
                className="hidden"
              />
              <label
                htmlFor="chapterPdfUploadInput"
                className={`inline-block px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer transition shadow-xs ${
                  uploadingPdf
                    ? 'bg-slate-300 text-slate-600 cursor-wait'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {uploadingPdf ? 'Đang tải tệp PDF lên Cloudflare R2...' : 'Chọn tệp PDF từ máy tính (tối đa 25MB)'}
              </label>
              <p className="text-[11px] text-slate-500">
                Tệp sẽ được kiểm tra chữ ký PDF hợp lệ và lưu trực tiếp lên Cloudflare R2 CDN.
              </p>
              {uploadPdfNotice && (
                <p className="text-xs font-semibold text-emerald-700">{uploadPdfNotice}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Đường dẫn File PDF (URL) <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                required
                value={pdfFileUrl}
                onChange={(e) => setPdfFileUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                placeholder="https://pub-....r2.dev/pdfs/ten-sach.pdf"
              />
            </div>

            {pdfFileUrl && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <div className="truncate">
                  <span className="font-semibold text-slate-700">Tệp đã chọn:</span> {pdfFileUrl}
                </div>
                <a
                  href={pdfFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline font-bold shrink-0"
                >
                  Mở kiểm tra PDF
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Nội Dung Chương Sách (Định Dạng Văn Bản)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hỗ trợ định dạng in đậm, in nghiêng, gạch chân, tiêu đề phân đoạn và trích dẫn.
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 font-semibold rounded-full border border-blue-200">
                Định dạng văn bản
              </span>
            </div>

            <RichTextEditor
              value={contentText}
              onChange={setContentText}
              minHeight="550px"
              placeholder="Nhập hoặc dán nội dung chương truyện tại đây. Có thể sử dụng thanh công cụ phía trên để in đậm, in nghiêng lời thoại, phân mục hoặc trích dẫn..."
            />
          </div>
        )}

        {/* Thanh tác vụ dưới cùng */}
        <div className="pt-4 flex items-center justify-between border-t border-slate-200">
          <p className="text-xs text-slate-500">
            {isAdmin && !isLibraryPath
              ? 'Tài khoản Quản trị viên: Chương sách sẽ hiển thị ngay lập tức tới độc giả.'
              : book?.isPersonal || isLibraryPath
              ? 'Sách cá nhân (riêng tư): Chương mới sẽ hiển thị ngay trong Tủ sách cá nhân của bạn.'
              : 'Tài khoản Tác giả: Chương sách mới đăng sẽ chuyển sang danh sách Chờ Phê Duyệt của Admin.'}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate(getReturnPath(book))}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-sm"
            >
              {loading ? 'Đang lưu...' : (isEditing ? 'Lưu Thay Đổi' : (isAdmin && !isLibraryPath ? 'Xuất Bản Chương' : (book?.isPersonal || isLibraryPath ? 'Lưu Chương Sách' : 'Gửi Chương Lên Phê Duyệt')))}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
