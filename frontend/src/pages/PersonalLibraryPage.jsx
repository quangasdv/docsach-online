import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Trash2, BookOpen, Lock, Clock, Plus } from 'lucide-react';
import { interactionApi } from '../api/interactionApi';
import { bookApi } from '../api/bookApi';
import { uploadApi } from '../api/uploadApi';
import { categoryApi } from '../api/categoryApi';
import { useAuth } from '../context/AuthContext';
import BookChaptersModal from '../components/BookChaptersModal';

function LibraryBookCover({
  title,
  coverImage,
  bookType,
  originalAuthorName,
  slug,
  badgeText,
  topRightAction,
}) {
  const [imgError, setImgError] = useState(false);
  const isScanned = bookType === 'PAPER_SCANNED';

  const bgGradient = isScanned
    ? 'from-amber-700 via-yellow-800 to-amber-900'
    : 'from-blue-700 via-indigo-800 to-slate-900';

  return (
    <div className="relative block aspect-[3/4] overflow-hidden bg-slate-100 rounded-t-xl group">
      <Link to={`/book/${slug}`} className="block w-full h-full">
        {!imgError && coverImage ? (
          <img
            src={coverImage}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${bgGradient} p-2.5 sm:p-3 flex flex-col justify-between text-white relative shadow-inner select-none group-hover:scale-105 transition-transform duration-300`}
          >
            {/* Gáy sách nổi viền */}
            <div className="absolute top-0 bottom-0 left-0 w-2 sm:w-2.5 bg-black/25 border-r border-white/20"></div>

            {/* Header bìa */}
            <div className="pl-2 pr-1 pt-0.5 flex items-center justify-between text-[9px] font-bold tracking-wider text-white/80 uppercase">
              <span>{isScanned ? 'PDF Scan' : 'Sách Chữ'}</span>
              <span>★ 5.0</span>
            </div>

            {/* Giữa bìa: Tên sách nổi bật */}
            <div className="pl-2 pr-1 my-auto text-center space-y-0.5">
              <h4 className="font-bold text-xs sm:text-sm leading-snug line-clamp-3 text-white drop-shadow">
                {title}
              </h4>
              <div className="w-5 h-0.5 bg-white/40 mx-auto my-1"></div>
              <p className="text-[10px] text-white/90 line-clamp-1 italic">
                {originalAuthorName || 'Nhiều tác giả'}
              </p>
            </div>

            {/* Chân bìa */}
            <div className="pl-2 pr-1 pb-0.5 text-[9px] text-center text-white/70 truncate border-t border-white/20 pt-1">
              DocSachOnline
            </div>
          </div>
        )}
      </Link>

      {/* Type badge góc trên bên trái */}
      <div className="absolute top-1.5 left-1.5 z-10 pointer-events-none">
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
            isScanned ? 'bg-amber-600/90 text-white' : 'bg-blue-600/90 text-white'
          } backdrop-blur-xs shadow-xs`}
        >
          {badgeText || (isScanned ? 'PDF Scan' : 'Sách chữ')}
        </span>
      </div>

      {/* Top right action */}
      {topRightAction && (
        <div className="absolute top-1.5 right-1.5 z-20">
          {topRightAction}
        </div>
      )}
    </div>
  );
}

export default function PersonalLibraryPage({ onOpenUpgrade }) {
  const { isReader, isAuthor } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    ['favorites', 'history', 'personal'].includes(initialTab) ? initialTab : 'favorites'
  );
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [personalBooks, setPersonalBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [managingBook, setManagingBook] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  const [actionError, setActionError] = useState(null);

  // Modal xác nhận xóa sách cá nhân
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Modal tạo sách cá nhân
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newType, setNewType] = useState('TEXT_BOOK');
  const [allCategories, setAllCategories] = useState([]);
  const [newCategoryIds, setNewCategoryIds] = useState([]);
  const [newOriginalAuthor, setNewOriginalAuthor] = useState('');
  const [newOriginalPublisher, setNewOriginalPublisher] = useState('');
  const [newCoverImage, setNewCoverImage] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    categoryApi.getAll()
      .then((res) => { if (res.success && res.data) setAllCategories(res.data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (['favorites', 'history', 'personal'].includes(tabParam) && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isReader) {
      navigate('/login');
      return;
    }
    loadData();
  }, [isReader, activeTab]);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'favorites' ? {} : { tab });
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'favorites') {
        const res = await interactionApi.getMyFavorites();
        if (res.success && res.data) setFavorites(res.data);
      } else if (activeTab === 'history') {
        const res = await interactionApi.getMyHistory();
        if (res.success && res.data) setHistory(res.data);
      } else if (activeTab === 'personal') {
        const res = await bookApi.getMyPersonalBooks();
        if (res.success && res.data) setPersonalBooks(res.data);
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu tủ sách:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePersonalBook = (book) => {
    setDeleteError(null);
    setDeleteTarget(book);
  };

  const confirmDeletePersonalBook = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await bookApi.deleteBook(deleteTarget.bookId);
      if (res.success) {
        setPersonalBooks((prev) => prev.filter((x) => x.bookId !== deleteTarget.bookId));
        setActionNotice(`Đã xóa sách "${deleteTarget.title}".`);
        setDeleteTarget(null);
      } else {
        setDeleteError(res.message || 'Không thể xóa sách.');
      }
    } catch (err) {
      setDeleteError(err.response?.data?.message || err.detail || err.message || 'Không thể xóa sách.');
    } finally {
      setDeleting(false);
    }
  };

  const handlePersonalCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCreateError('Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WEBP, GIF).');
      return;
    }
    setUploadingCover(true);
    setCreateError(null);
    try {
      const res = await uploadApi.uploadCover(file);
      if (res.success && res.data?.url) {
        setNewCoverImage(res.data.url);
      }
    } catch (err) {
      setCreateError(err.detail || err.message || 'Không thể tải ảnh bìa lên.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleCreatePersonalBook = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (newType === 'PAPER_SCANNED' && (!newOriginalAuthor.trim() || !newOriginalPublisher.trim())) {
      setCreateError('Sách giấy scan PDF cần nhập tên Tác giả gốc và Nhà xuất bản gốc.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const res = await bookApi.createPersonalBook({
        title: newTitle.trim(),
        summary: newSummary.trim(),
        bookType: newType,
        categoryIds: newCategoryIds,
        originalAuthorName: newType === 'PAPER_SCANNED' ? newOriginalAuthor.trim() : null,
        originalPublisherName: newType === 'PAPER_SCANNED' ? newOriginalPublisher.trim() : null,
        coverImage: newCoverImage.trim() || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      });
      if (res.success) {
        setIsCreateModalOpen(false);
        setNewTitle('');
        setNewSummary('');
        setNewOriginalAuthor('');
        setNewOriginalPublisher('');
        setNewCoverImage('');
        setNewCategoryIds([]);
        setActionNotice(`Đã tạo sách cá nhân "${res.data?.title || newTitle.trim()}" thành công!`);
        loadData();
      }
    } catch (err) {
      console.error('Lỗi tạo sách cá nhân:', err);
      setCreateError(err.detail || err.message || 'Không thể tạo sách cá nhân.');
    } finally {
      setCreating(false);
    }
  };

  const handleRequestPublishDraft = async (book) => {
    try {
      const res = await bookApi.requestPublish(book.bookId);
      if (res.success) {
        setActionNotice(`Đã gửi duyệt xuất bản "${book.title}". Tác phẩm đã chuyển sang Bàn sáng tác Tác giả.`);
        loadData();
      }
    } catch (err) {
      setActionError(err.detail || err.message || 'Không thể gửi yêu cầu xuất bản.');
    }
  };

  const handleRemoveFavorite = async (bookId) => {
    try {
      await interactionApi.removeFavorite(bookId);
      setFavorites(favorites.filter((f) => f.bookId !== bookId));
    } catch (err) {
      console.error('Lỗi xóa favorite:', err);
    }
  };

  return (
    <div className="space-y-8 pb-16 text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tủ Sách & Lịch Sử Đọc Của Bạn
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Không gian tủ sách cá nhân: Quản lý tác phẩm theo dõi, lịch sử đọc và ghi chú học tập riêng tư
          </p>
        </div>

        {activeTab === 'personal' && (
          <button
            onClick={() => { setCreateError(null); setIsCreateModalOpen(true); }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition"
          >
            + Tạo Sách Cá Nhân Mới
          </button>
        )}
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-700 font-bold px-2">✕</button>
        </div>
      )}

      {actionNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="text-emerald-700 font-bold px-2">✕</button>
        </div>
      )}

      {/* Tabs chuyển đổi */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => handleSelectTab('favorites')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'favorites'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Tủ Sách Yêu Thích ({favorites.length})
        </button>

        <button
          onClick={() => handleSelectTab('history')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Lịch Sử Đọc Dở ({history.length})
        </button>

        <button
          onClick={() => handleSelectTab('personal')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'personal'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Tủ Sách Cá Nhân ({personalBooks.length})
        </button>
      </div>

      {/* Nội dung Tab */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Đang tải dữ liệu...
        </div>
      ) : (
        <div>
          {/* TAB 1: FAVORITES (TỦ SÁCH YÊU THÍCH) */}
          {activeTab === 'favorites' && (
            <div className="space-y-4">
              {favorites.length === 0 ? (
                <div className="py-20 text-center space-y-3 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                  <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="text-slate-600 text-sm font-medium">
                    Bạn chưa lưu cuốn sách nào vào mục Yêu thích.
                  </p>
                  <Link
                    to="/"
                    className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                  >
                    Khám phá sách ngay
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                  {favorites.map((f) => {
                    const slug = f.bookSlug || f.bookId;
                    const title = f.bookTitle || `Tác phẩm #${f.bookId}`;
                    return (
                      <div
                        key={f.favoriteId || f.bookId}
                        className="group bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full"
                      >
                        <LibraryBookCover
                          title={title}
                          coverImage={f.coverImage}
                          bookType={f.bookType}
                          originalAuthorName={f.originalAuthorName}
                          slug={slug}
                          topRightAction={
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleRemoveFavorite(f.bookId);
                              }}
                              className="p-1.5 rounded-full bg-black/60 hover:bg-rose-600 text-white transition shadow-sm backdrop-blur-xs"
                              title="Xóa khỏi Tủ sách yêu thích"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          }
                        />

                        <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
                          <div>
                            <Link to={`/book/${slug}`}>
                              <h3
                                className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1 group-hover:text-blue-600 transition-colors"
                                title={title}
                              >
                                {title}
                              </h3>
                            </Link>
                            <div className="text-[11px] text-slate-500 mt-1 truncate">
                              {f.originalAuthorName || 'Nhiều tác giả'}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Đã lưu: {f.createdAt ? new Date(f.createdAt).toLocaleDateString('vi-VN') : 'Mới đây'}
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <button
                              onClick={() => handleRemoveFavorite(f.bookId)}
                              className="text-rose-600 hover:text-rose-800 font-semibold transition-colors flex items-center space-x-0.5"
                            >
                              <Trash2 className="w-3 h-3 inline mr-0.5" />
                              <span>Xóa</span>
                            </button>
                            <Link
                              to={`/book/${slug}`}
                              className="text-blue-600 hover:text-blue-800 font-bold transition-colors"
                            >
                              Đọc →
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HISTORY (LỊCH SỬ ĐỌC DỞ) */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="py-20 text-center space-y-3 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                  <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 text-blue-500 flex items-center justify-center">
                    <Clock className="w-6 h-6" />
                  </div>
                  <p className="text-slate-600 text-sm font-medium">
                    Chưa có lịch sử đọc sách nào được ghi nhận.
                  </p>
                  <Link
                    to="/"
                    className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                  >
                    Bắt đầu đọc sách
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                  {history.map((h) => {
                    const slug = h.bookSlug || h.bookId;
                    const title = h.bookTitle || `Tác phẩm #${h.bookId}`;
                    const progress = h.readingProgressPercent || 0;
                    return (
                      <div
                        key={h.historyId || h.bookId}
                        className="group bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full"
                      >
                        <LibraryBookCover
                          title={title}
                          coverImage={h.coverImage}
                          bookType="TEXT_BOOK"
                          originalAuthorName={h.chapterTitle}
                          slug={slug}
                          badgeText="Đang đọc"
                          topRightAction={
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/75 backdrop-blur-xs text-amber-300 shadow-xs border border-white/20">
                              {progress}%
                            </span>
                          }
                        />

                        <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
                          <div>
                            <Link to={`/book/${slug}`}>
                              <h3
                                className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1 group-hover:text-blue-600 transition-colors"
                                title={title}
                              >
                                {title}
                              </h3>
                            </Link>
                            <div className="text-[11px] text-slate-500 mt-1 truncate">
                              Đang đọc: <strong className="text-slate-700">{h.chapterTitle || 'Chương đầu'}</strong>
                            </div>

                            {/* Progress bar */}
                            <div className="mt-2 space-y-1">
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className="bg-blue-600 h-full rounded-full transition-all"
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="text-[10px] text-slate-400">
                              {h.lastReadAt || h.updatedAt ? new Date(h.lastReadAt || h.updatedAt).toLocaleDateString('vi-VN') : 'Mới đây'}
                            </span>
                            <Link
                              to={h.lastChapterId ? `/read/${h.lastChapterId}` : `/book/${slug}`}
                              className="text-blue-600 hover:text-blue-800 font-bold transition-colors"
                            >
                              Đọc tiếp →
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PERSONAL BOOKS (TỦ SÁCH CÁ NHÂN) */}
          {activeTab === 'personal' && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                <div className="font-bold flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5 inline text-amber-700" />
                  <span>Lưu ý về Tủ Sách Riêng Tư (Mô hình Tủ Sách Kép):</span>
                </div>
                <p className="leading-relaxed">
                  Sách cá nhân được lưu trữ riêng tư, chỉ duy nhất bạn có thể đọc và quản lý nội dung. Nút Xuất bản và Thống kê bị khóa đối với tài khoản Độc giả; nếu muốn xuất bản sách ra cộng đồng, vui lòng gửi đơn đăng ký nâng quyền lên Tác giả.
                </p>
                {!isAuthor && (
                  <div className="pt-2">
                    <button
                      onClick={onOpenUpgrade}
                      className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded shadow-xs transition"
                    >
                      Đăng Ký Làm Tác Giả Ngay
                    </button>
                  </div>
                )}
              </div>

              {personalBooks.length === 0 ? (
                <div className="py-20 text-center space-y-3 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                  <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="text-slate-600 text-sm font-medium">
                    Bạn chưa tạo cuốn sách cá nhân nào.
                  </p>
                  <button
                    onClick={() => { setCreateError(null); setIsCreateModalOpen(true); }}
                    className="inline-flex items-center space-x-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tạo sách cá nhân mới</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                  {personalBooks.map((b) => {
                    return (
                      <div
                        key={b.bookId}
                        className="group bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full"
                      >
                        <LibraryBookCover
                          title={b.title}
                          coverImage={b.coverImage}
                          bookType={b.bookType}
                          originalAuthorName="Sách riêng tư"
                          slug={b.slug}
                          topRightAction={
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-800/80 backdrop-blur-xs text-amber-200 border border-amber-300/30 shadow-xs flex items-center space-x-0.5">
                              <Lock className="w-2.5 h-2.5 inline mr-0.5" />
                              <span>Riêng tư</span>
                            </span>
                          }
                        />

                        <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between space-y-2.5">
                          <div>
                            <Link to={`/book/${b.slug}`}>
                              <h3
                                className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1 group-hover:text-blue-600 transition-colors"
                                title={b.title}
                              >
                                {b.title}
                              </h3>
                            </Link>
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {b.summary ? b.summary.replace(/<[^>]+>/g, ' ').trim() : 'Chưa có tóm tắt nội dung.'}
                            </p>
                          </div>

                          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px]">
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/library/books/${b.bookId}/chapters/create`)}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-bold rounded transition"
                              >
                                + Chương
                              </button>
                              <button
                                type="button"
                                onClick={() => setManagingBook(b)}
                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-semibold rounded transition"
                              >
                                QL Chương
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate(`/library/books/edit/${b.bookId}`)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold rounded transition"
                              >
                                Sửa sách
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePersonalBook(b)}
                                className="px-2 py-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-semibold rounded transition"
                              >
                                Xóa sách
                              </button>
                            </div>

                            {isAuthor && (
                              <button
                                type="button"
                                onClick={() => handleRequestPublishDraft(b)}
                                className="w-full py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold rounded transition"
                              >
                                Gửi duyệt xuất bản
                              </button>
                            )}

                            <div className="flex items-center justify-between pt-0.5">
                              <span className="text-[10px] text-amber-700 font-medium flex items-center space-x-0.5">
                                <Lock className="w-2.5 h-2.5" />
                                <span>{isAuthor ? 'Bản nháp' : 'Khóa Publish'}</span>
                              </span>
                              <Link
                                to={`/book/${b.slug}`}
                                className="text-blue-600 hover:text-blue-800 font-bold transition-colors"
                              >
                                Mở đọc →
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal xác nhận xóa sách cá nhân */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4 text-sm">
            <h3 className="font-bold text-slate-900 text-base">Xóa sách vĩnh viễn?</h3>
            <p className="text-slate-600 leading-relaxed">
              Sách <span className="font-bold text-slate-900">"{deleteTarget.title}"</span> cùng toàn bộ chương,
              ảnh bìa và tệp PDF sẽ bị xóa. Hành động này không thể hoàn tác.
            </p>
            {deleteError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{deleteError}</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeletePersonalBook}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa sách'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tạo Sách Cá Nhân Mới */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm">
                Tạo Sách Riêng Tư Mới
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-base"
              >
                ✕
              </button>
            </div>

            {createError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreatePersonalBook} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tên cuốn sách:</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ví dụ: Ghi chú đồ án tốt nghiệp 2026..."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Định dạng sách:</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                >
                  <option value="TEXT_BOOK">Sách chữ (Nhập văn bản chương)</option>
                  <option value="PAPER_SCANNED">Sách giấy PDF (Tải file/ảnh scan)</option>
                </select>
              </div>

              {newType === 'PAPER_SCANNED' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tác giả gốc:</label>
                    <input
                      type="text"
                      value={newOriginalAuthor}
                      onChange={(e) => setNewOriginalAuthor(e.target.value)}
                      placeholder="Tên tác giả..."
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NXB gốc:</label>
                    <input
                      type="text"
                      value={newOriginalPublisher}
                      onChange={(e) => setNewOriginalPublisher(e.target.value)}
                      placeholder="Tên NXB..."
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ảnh bìa:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    id="personalBookCoverInput"
                    accept="image/*"
                    onChange={handlePersonalCoverUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="personalBookCoverInput"
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded cursor-pointer transition shrink-0"
                  >
                    {uploadingCover ? 'Đang tải...' : 'Chọn ảnh bìa'}
                  </label>
                  <input
                    type="url"
                    value={newCoverImage}
                    onChange={(e) => setNewCoverImage(e.target.value)}
                    placeholder="Hoặc dán URL ảnh bìa..."
                    className="flex-1 p-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              {allCategories.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Thể loại (chọn một hoặc nhiều):</label>
                  <div className="flex flex-wrap gap-1.5">
                    {allCategories.map((cat) => {
                      const selected = newCategoryIds.includes(cat.categoryId);
                      return (
                        <button
                          key={cat.categoryId}
                          type="button"
                          onClick={() =>
                            setNewCategoryIds((prev) =>
                              selected ? prev.filter((x) => x !== cat.categoryId) : [...prev, cat.categoryId]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold transition ${
                            selected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-white border-slate-300 text-slate-600 hover:border-blue-400'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tóm tắt ngắn gọn:</label>
                <textarea
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Mô tả mục đích cuốn sách..."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded"
                >
                  {creating ? 'Đang tạo...' : 'Lưu Sách'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BookChaptersModal
        isOpen={Boolean(managingBook)}
        book={managingBook}
        basePath="/library"
        onClose={() => setManagingBook(null)}
        onChanged={loadData}
      />
    </div>
  );
}
