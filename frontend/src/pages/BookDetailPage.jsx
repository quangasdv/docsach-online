import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookApi } from '../api/bookApi';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import RatingOverviewSection from '../components/RatingOverviewSection';
import ReviewSection from '../components/ReviewSection';
import CommentSection from '../components/CommentSection';
import ReportModal from '../components/ReportModal';

export default function BookDetailPage() {
  const { slug } = useParams();
  const { isReader } = useAuth();
  const { showConfirm } = useDialog();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);

  const fetchBookDetail = () => {
    setImgError(false);
    bookApi.getBookBySlug(slug)
      .then(res => {
        if (res.success && res.data) {
          setBook(res.data);
        } else {
          setError('Không tìm thấy thông tin cuốn sách này');
        }
      })
      .catch(err => {
        console.error('Lỗi tải chi tiết sách:', err);
        setError(err.message || 'Không thể tải cuốn sách này');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    fetchBookDetail();
  }, [slug]);

  // Kiểm tra trạng thái đã yêu thích chưa
  useEffect(() => {
    if (isReader && book?.bookId) {
      interactionApi.checkFavorite(book.bookId)
        .then(res => {
          if (res.success) {
            setIsFavorite(Boolean(res.data));
          }
        })
        .catch(() => {
          interactionApi.getMyFavorites()
            .then(res => {
              if (res.success && res.data) {
                const exists = res.data.some(f => f.bookId === book.bookId);
                setIsFavorite(exists);
              }
            })
            .catch(err => console.error('Lỗi kiểm tra favorites:', err));
        });
    } else {
      setIsFavorite(false);
    }
  }, [isReader, book?.bookId]);

  const handleToggleFavorite = async () => {
    if (!isReader) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để lưu tác phẩm vào Tủ sách yêu thích.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info'
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    setFavoriteLoading(true);
    try {
      if (isFavorite) {
        await interactionApi.removeFavorite(book.bookId);
        setIsFavorite(false);
      } else {
        await interactionApi.addFavorite(book.bookId);
        setIsFavorite(true);
      }
    } catch (err) {
      console.error('Lỗi toggle favorite:', err);
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleOpenReport = async () => {
    if (!isReader) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để gửi báo cáo vi phạm.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info',
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }
    setIsReportOpen(true);
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-500 text-sm">
        Đang tải thông tin chi tiết tác phẩm...
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="py-24 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">
          {error || 'Không tìm thấy sách'}
        </h2>
        <Link
          to="/"
          className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
        >
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  const isScanned = book.bookType === 'PAPER_SCANNED';
  const chapters = book.chapters || [];
  const firstChapter = chapters.length > 0 ? chapters[0] : null;

  const bgGradient = isScanned
    ? 'from-amber-700 via-yellow-800 to-amber-900'
    : 'from-blue-700 via-indigo-800 to-slate-900';

  return (
    <div className="space-y-8 pb-16">
      {/* Khối Header chi tiết sách */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Cột ảnh bìa */}
          <div className="w-full md:w-64 flex-shrink-0">
            <div className="relative aspect-[3/4] rounded-xl overflow-hidden shadow-md bg-slate-100 border border-slate-200">
              {!imgError && book.coverImage ? (
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className={`w-full h-full bg-gradient-to-br ${bgGradient} p-5 flex flex-col justify-between text-white relative shadow-inner select-none`}>
                  <div className="absolute top-0 bottom-0 left-0 w-3.5 bg-black/25 border-r border-white/20"></div>
                  <div className="pl-3 flex items-center justify-between text-[11px] font-bold tracking-wider text-white/80 uppercase">
                    <span>{isScanned ? 'Bản Scan PDF' : 'Sách Số Hóa'}</span>
                    <span>★★★★★</span>
                  </div>
                  <div className="pl-3 text-center space-y-2">
                    <div className="text-[10px] uppercase tracking-widest text-white/70">Tác phẩm</div>
                    <h3 className="font-extrabold text-lg leading-snug text-white drop-shadow">
                      {book.title}
                    </h3>
                    <div className="w-10 h-0.5 bg-white/40 mx-auto my-2"></div>
                    <p className="text-xs font-semibold text-white/90 italic">
                      {book.originalAuthorName || 'Nhiều tác giả'}
                    </p>
                  </div>
                  <div className="pl-3 text-xs text-center text-white/70 truncate border-t border-white/20 pt-2">
                    {book.originalPublisherName || 'Thư Viện Trực Tuyến'}
                  </div>
                </div>
              )}
              <div className="absolute top-2 left-2">
                {isScanned ? (
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500 text-white shadow">
                    Sách giấy PDF
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-600 text-white shadow">
                    Sách chữ
                  </span>
                )}
              </div>
            </div>

            {/* Các nút hành động chính */}
            <div className="mt-4 space-y-2">
              {firstChapter ? (
                <Link
                  to={`/read/${firstChapter.chapterId}`}
                  className="block w-full py-2.5 text-center bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition shadow-sm text-sm"
                >
                  {isScanned ? 'Đọc Sách Scan PDF' : 'Bắt Đầu Đọc Ngay'}
                </Link>
              ) : (
                <button
                  disabled
                  className="w-full py-2.5 bg-slate-200 text-slate-500 font-bold rounded-xl text-sm"
                >
                  Chưa có chương
                </button>
              )}

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleToggleFavorite}
                  disabled={favoriteLoading}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    isFavorite
                      ? 'bg-rose-50 border-rose-300 text-rose-600'
                      : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {isFavorite ? '♥ Đã Yêu Thích' : '♡ Thêm Yêu Thích'}
                </button>

                <button
                  onClick={handleOpenReport}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 transition"
                  title="Báo cáo vi phạm"
                >
                  Báo cáo
                </button>
              </div>
            </div>
          </div>

          {/* Cột thông tin chi tiết */}
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {book.title}
              </h1>

              {/* Tác giả gốc, Người đăng & NXB */}
              <div className="mt-2 text-sm text-slate-600 space-y-2">
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-slate-500">Tác giả gốc:</span>
                  <strong className="text-slate-900 font-bold">
                    {book.originalAuthorName || 'Nhiều tác giả'}
                  </strong>
                </div>

                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-slate-500">Người đăng:</span>
                  {book.isUploaderAdmin || book.uploaderRole === 'ROLE_ADMIN' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                      {book.uploaderName || 'Thành viên'}
                    </span>
                  )}
                </div>

                {book.originalPublisherName && (
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="text-slate-500">Nhà xuất bản gốc:</span>
                    <strong className="text-slate-800">
                      {book.originalPublisherName}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Chỉ số Thống kê */}
            <div className="flex flex-wrap items-center gap-4 py-3 border-y border-slate-100 text-xs">
              <div className="text-slate-700 font-semibold">
                Điểm đánh giá:{' '}
                <strong className="text-amber-500 font-bold text-sm">
                  ★ {Number(book.ratingAvg || 5.0).toFixed(1)}
                </strong>{' '}
                ({book.ratingCount || 0} lượt)
              </div>
              <div className="text-slate-700 font-semibold">
                Lượt xem:{' '}
                <strong className="text-slate-900 font-bold">
                  {(book.viewCount || 0).toLocaleString()}
                </strong>
              </div>
              <div className="text-slate-700 font-semibold">
                Số chương:{' '}
                <strong className="text-slate-900 font-bold">
                  {chapters.length}
                </strong>
              </div>
              <div className="text-slate-700 font-semibold">
                Định dạng:{' '}
                <strong className="text-slate-900 font-bold">
                  {isScanned ? 'Sách giấy PDF' : 'Sách chữ'}
                </strong>
              </div>
            </div>

            {/* Thể loại */}
            {book.categories && book.categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium">Thể loại:</span>
                {book.categories.map((c, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium"
                  >
                    {typeof c === 'object' ? c.name : c}
                  </span>
                ))}
              </div>
            )}

            {/* Tóm tắt nội dung */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900">
                Tóm Tắt Tác Phẩm:
              </h3>
              <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {book.summary ? (
                  /<[a-z][\s\S]*>/i.test(book.summary) ? (
                    <div 
                      className="space-y-2 text-justify prose-sm"
                      dangerouslySetInnerHTML={{ __html: book.summary }} 
                    />
                  ) : (
                    <div className="space-y-2 text-justify">
                      {book.summary
                        .split(/\r?\n+/)
                        .map(p => p.trim())
                        .filter(p => p.length > 0)
                        .map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                    </div>
                  )
                ) : (
                  <p className="text-slate-400 italic">Chưa có thông tin tóm tắt cho tác phẩm này.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách các chương */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide">
            Mục Lục Các Chương ({chapters.length})
          </h3>
          <span className="text-xs text-slate-500">
            {isScanned ? 'Bản scan từng phần PDF' : 'Đọc trực tuyến'}
          </span>
        </div>

        {chapters.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs italic">
            Chưa có chương nào được phát hành cho tác phẩm này.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
            {chapters.map(ch => (
              <Link
                key={ch.chapterId}
                to={`/read/${ch.chapterId}`}
                className="p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition flex items-center justify-between text-slate-800"
              >
                <div className="truncate font-medium pr-2">
                  {ch.title}
                </div>
                <span className="text-slate-400 font-bold flex-shrink-0">
                  →
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* MỤC 1: ĐÁNH GIÁ SAO (TÁCH BIỆT HOÀN TOÀN) */}
      <RatingOverviewSection
        book={book}
        onRatingSubmitted={fetchBookDetail}
      />

      {/* MỤC 2: NHẬN XÉT & BÌNH LUẬN CHI TIẾT (TÁCH BIỆT HOÀN TOÀN) */}
      <ReviewSection
        bookId={book.bookId}
      />

      {/* Mục Thảo luận chung / Bình luận */}
      <CommentSection
        bookId={book.bookId}
      />

      {/* Modal Báo cáo vi phạm */}
      {isReportOpen && (
        <ReportModal
          bookId={book.bookId}
          targetId={book.bookId}
          targetTitle={book.title}
          onClose={() => setIsReportOpen(false)}
        />
      )}
    </div>
  );
}
