import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { bookApi } from '../api/bookApi';
import { adminApi } from '../api/adminApi';
import { categoryApi } from '../api/categoryApi';
import { uploadApi } from '../api/uploadApi';
import { originalMetadataApi } from '../api/originalMetadataApi';
import { useAuth } from '../context/AuthContext';
import RichTextEditor from '../components/RichTextEditor';

export default function BookEditorPage() {
  const { id } = useParams(); // Nếu có id -> Chế độ chỉnh sửa
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isReader, isAuthor, isAdmin } = useAuth();

  const isEditing = Boolean(id);
  const isLibraryPath = location.pathname.startsWith('/library');

  const [title, setTitle] = useState('');
  const [originalAuthorName, setOriginalAuthorName] = useState('');
  const [originalPublisherName, setOriginalPublisherName] = useState('');
  const [bookType, setBookType] = useState('TEXT_BOOK');
  const [coverImage, setCoverImage] = useState('');
  const [summary, setSummary] = useState('');
  const [allowDownload, setAllowDownload] = useState(true);
  const [isPersonal, setIsPersonal] = useState(false);
  const [allCategories, setAllCategories] = useState([]);
  const [categoryIds, setCategoryIds] = useState([]);
  const [originalAuthors, setOriginalAuthors] = useState([]);
  const [originalPublishers, setOriginalPublishers] = useState([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadCoverNotice, setUploadCoverNotice] = useState(null);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Bảo vệ route: tác giả/admin hoặc chủ sở hữu sách cá nhân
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

    categoryApi.getAll()
      .then((res) => {
        if (res.success && res.data) setAllCategories(res.data);
      })
      .catch(() => {});

    originalMetadataApi.getAuthors()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setOriginalAuthors(res.data);
      })
      .catch(() => {});

    originalMetadataApi.getPublishers()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setOriginalPublishers(res.data);
      })
      .catch(() => {});

    if (isEditing) {
      loadBookDetail();
    }
  }, [id, isReader, isAuthor, isAdmin, isLibraryPath]);

  const loadBookDetail = async () => {
    setFetching(true);
    try {
      const res = await bookApi.getBookById(id);
      if (res.success && res.data) {
        const b = res.data;
        if (isLibraryPath && !isAdmin && b.createdBy !== user?.userId) {
          navigate('/library?tab=personal');
          return;
        }
        setTitle(b.title || '');
        setOriginalAuthorName(b.originalAuthorName || '');
        setOriginalPublisherName(b.originalPublisherName || '');
        setBookType(b.bookType || 'TEXT_BOOK');
        setCoverImage(b.coverImage || '');
        setSummary(b.summary || '');
        setAllowDownload(b.allowDownload !== false);
        setIsPersonal(Boolean(b.isPersonal));
        if (Array.isArray(b.categories) && b.categories.length > 0 && allCategories.length > 0) {
          const matchedIds = allCategories
            .filter((cat) => b.categories.includes(cat.name))
            .map((cat) => cat.categoryId);
          if (matchedIds.length > 0) setCategoryIds(matchedIds);
        }
      }
    } catch (err) {
      console.error('Lỗi tải thông tin sách:', err);
      setError('Không thể tải thông tin tác phẩm.');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (isEditing && allCategories.length > 0) {
      bookApi.getBookById(id)
        .then((res) => {
          if (res.success && res.data?.categories?.length > 0) {
            const matchedIds = allCategories
              .filter((cat) => res.data.categories.includes(cat.name))
              .map((cat) => cat.categoryId);
            if (matchedIds.length > 0) setCategoryIds(matchedIds);
          }
        })
        .catch(() => {});
    }
  }, [allCategories.length, id, isEditing]);

  const handleCoverFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chỉ chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP, GIF).');
      return;
    }
    setUploadingCover(true);
    setError(null);
    setUploadCoverNotice(null);
    try {
      const res = await uploadApi.uploadCover(file);
      if (res.success && res.data?.url) {
        setCoverImage(res.data.url);
        setUploadCoverNotice(
          res.data.storage === 'CLOUDFLARE_R2'
            ? 'Đã tải ảnh bìa lên Cloudflare R2 thành công.'
            : 'Đã tải ảnh bìa lên máy chủ thành công.'
        );
      }
    } catch (err) {
      setError(err.detail || err.message || 'Không thể tải ảnh bìa lên máy chủ.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e, shouldPublish = true) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Tên tác phẩm không được để trống.');
      return;
    }

    if (bookType === 'PAPER_SCANNED' && (!originalAuthorName.trim() || !originalPublisherName.trim())) {
      setError('Sách giấy scan PDF bắt buộc phải khai báo Tác giả gốc và Nhà xuất bản gốc.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      title: title.trim(),
      summary: summary || '',
      bookType,
      coverImage: coverImage.trim() || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
      originalAuthorName: originalAuthorName.trim() || null,
      originalPublisherName: originalPublisherName.trim() || null,
      allowDownload,
      isPersonal: isEditing ? isPersonal : !shouldPublish,
      categoryIds,
    };

    const redirectUrl = isAdmin
      ? '/admin'
      : isLibraryPath || (isEditing && isPersonal) || (!isEditing && !shouldPublish)
      ? '/library?tab=personal'
      : '/author/studio';

    try {
      if (isEditing) {
        if (isAdmin && !isLibraryPath) {
          await adminApi.updateBook(id, payload);
        } else {
          await bookApi.updateBook(id, payload);
        }
        setSuccessMsg('Đã cập nhật tác phẩm thành công!');
        setTimeout(() => {
          navigate(redirectUrl);
        }, 1200);
      } else {
        if (isAdmin) {
          await adminApi.createBook(payload);
          setSuccessMsg('Quản trị viên đã tạo và xuất bản tác phẩm mới thành công!');
        } else {
          await bookApi.createBook(payload);
          setSuccessMsg(
            shouldPublish
              ? 'Đã gửi yêu cầu xuất bản tác phẩm! Vui lòng chờ Quản trị viên phê duyệt.'
              : 'Đã lưu tác phẩm vào Tủ sách cá nhân thành công!'
          );
        }
        setTimeout(() => {
          navigate(redirectUrl);
        }, 1500);
      }
    } catch (err) {
      console.error('Lỗi lưu sách:', err);
      setError(err.detail || err.message || 'Không thể lưu tác phẩm. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="py-24 text-center text-slate-500 text-sm">
        Đang nạp dữ liệu tác phẩm...
      </div>
    );
  }

  const backUrl = isAdmin && !isLibraryPath ? '/admin' : isLibraryPath || isPersonal ? '/library?tab=personal' : '/author/studio';

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 text-slate-800">
      {/* Thanh điều hướng quay lại */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-xs">
        <Link
          to={backUrl}
          className="font-bold text-slate-600 hover:text-blue-600 transition flex items-center gap-1"
        >
          ← Quay lại {isAdmin && !isLibraryPath ? 'Bảng Điều Khiển Quản Trị' : isLibraryPath || isPersonal ? 'Tủ Sách Cá Nhân' : 'Bàn Sáng Tác Tác Giả'}
        </Link>
        <span className="text-slate-400">
          {isEditing ? `Chỉnh sửa tác phẩm ID: ${id}` : 'Giao diện soạn thảo tác phẩm mới'}
        </span>
      </div>

      {/* Tiêu đề trang */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {isEditing ? 'Chỉnh Sửa Thông Tin Tác Phẩm' : 'Đăng Tải Tác Phẩm Mới Ra Thư Viện'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Khai báo thông tin xuất bản, nguồn gốc tác phẩm và định dạng tóm tắt nội dung
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
          {successMsg}
        </div>
      )}

      {/* Form Soạn Thảo Toàn Cảnh */}
      <form onSubmit={(e) => handleSubmit(e, true)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Cột trái: Bìa sách & Hình thức */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-4 text-xs">
              <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
                Ảnh Bìa & Định Dạng
              </h3>

              {/* Xem trước ảnh bìa */}
              <div className="aspect-[3/4] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center relative">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt="Xem trước bìa"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="text-center p-4 text-slate-400">
                    <div className="font-bold">Chưa có ảnh bìa</div>
                    <div className="text-[11px] mt-1">Dán URL ảnh vào ô bên dưới</div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-slate-700">Tải ảnh bìa từ máy tính (Cloudflare R2):</label>
                <input
                  type="file"
                  id="bookCoverUploadInput"
                  accept="image/*"
                  onChange={handleCoverFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="bookCoverUploadInput"
                  className={`block w-full text-center px-3 py-2 rounded-lg border font-bold cursor-pointer transition ${
                    uploadingCover
                      ? 'bg-slate-100 border-slate-300 text-slate-500 cursor-wait'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white'
                  }`}
                >
                  {uploadingCover ? 'Đang tải ảnh lên R2...' : 'Chọn tệp ảnh từ máy tính'}
                </label>
                {uploadCoverNotice && (
                  <p className="text-[11px] font-semibold text-emerald-700">{uploadCoverNotice}</p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hoặc dán đường dẫn ảnh bìa (URL):</label>
                <input
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hình thức sách:</label>
                <select
                  value={bookType}
                  onChange={(e) => setBookType(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium"
                >
                  <option value="TEXT_BOOK">Sách chữ (Văn bản số hóa)</option>
                  <option value="PAPER_SCANNED">Sách giấy scan PDF</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center space-x-2 text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowDownload}
                    onChange={(e) => setAllowDownload(e.target.checked)}
                    className="rounded text-blue-600 w-4 h-4"
                  />
                  <span className="font-semibold text-xs">Cho phép độc giả tải sách về máy</span>
                </label>
              </div>

            </div>
          </div>

          {/* Cột giữa & phải: Thông tin chi tiết & Rich Text Tóm tắt */}
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-4 text-xs">
              <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
                Thông Tin Tác Phẩm & Tác Quyền
              </h3>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tên tác phẩm / Sách: <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Mục Thần Ký, Con Đường Bá Chủ, Giải Tích 1..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Thể loại (chọn một hoặc nhiều):</label>
                {allCategories.length === 0 ? (
                  <p className="text-slate-400 italic">Đang tải danh sách thể loại...</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {allCategories.map((cat) => {
                      const selected = categoryIds.includes(cat.categoryId);
                      return (
                        <button
                          key={cat.categoryId}
                          type="button"
                          onClick={() =>
                            setCategoryIds((prev) =>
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
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tác giả gốc (Original Author):
                  </label>
                  <input
                    type="text"
                    list="original-authors-list"
                    value={originalAuthorName}
                    onChange={(e) => setOriginalAuthorName(e.target.value)}
                    placeholder="Chọn từ danh mục hoặc nhập tác giả mới..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                  <datalist id="original-authors-list">
                    {originalAuthors.map((a) => (
                      <option key={a.originalAuthorId} value={a.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nhà xuất bản gốc (Original Publisher):
                  </label>
                  <input
                    type="text"
                    list="original-publishers-list"
                    value={originalPublisherName}
                    onChange={(e) => setOriginalPublisherName(e.target.value)}
                    placeholder="Chọn từ danh mục hoặc nhập NXB mới..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                  <datalist id="original-publishers-list">
                    {originalPublishers.map((p) => (
                      <option key={p.publisherId} value={p.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* HỘP THOẠI TÓM TẮT SÁCH ĐỊNH DẠNG VĂN BẢN (RICH TEXT EDITOR) */}
              <div className="space-y-1.5 pt-2">
                <label className="block font-bold text-slate-700 text-xs">
                  Tóm tắt tác phẩm (Hỗ trợ định dạng in nghiêng, in đậm, tiêu đề): <span className="text-red-500">*</span>
                </label>
                <RichTextEditor
                  value={summary}
                  onChange={(newHtml) => setSummary(newHtml)}
                  placeholder="Nhập phần giới thiệu tóm tắt tác phẩm. Bạn có thể bôi đen chữ để in đậm, in nghiêng, hoặc dán trực tiếp văn bản từ web gốc..."
                  minHeight="220px"
                />
              </div>
            </div>

            {/* Các nút Hành Động */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                to={backUrl}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
              >
                Hủy bỏ
              </Link>

              <div className="flex items-center space-x-3">
                {!isAdmin && !isEditing && !isLibraryPath && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={(e) => handleSubmit(e, false)}
                    className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition"
                  >
                    Lưu Bản Nháp (Tủ Sách Cá Nhân)
                  </button>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-sm disabled:opacity-50"
                >
                  {loading
                    ? 'Đang xử lý...'
                    : isAdmin && !isLibraryPath
                    ? isEditing
                      ? 'Lưu Thay Đổi (Cập Nhật Ngay)'
                      : 'Tạo & Xuất Bản Ngay (Admin)'
                    : isEditing
                    ? 'Lưu Cập Nhật Tác Phẩm'
                    : 'Gửi Duyệt Xuất Bản'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
