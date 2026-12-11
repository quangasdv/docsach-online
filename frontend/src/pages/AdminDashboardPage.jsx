import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/adminApi';
import { authorRequestApi } from '../api/authorRequestApi';
import { useAuth } from '../context/AuthContext';
import BookChaptersModal from '../components/BookChaptersModal';
import AdminMetadataPanel from '../components/AdminMetadataPanel';
import AdminCategoryPanel from '../components/AdminCategoryPanel';

// State lưu trong sessionStorage để quay lại từ trang Sửa vẫn giữ nguyên tab, bộ lọc và trang đang xem
function usePersistedState(key, initial) {
  const storageKey = `adminDashboard:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw !== null ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* bỏ qua nếu trình duyệt chặn storage */
    }
  }, [storageKey, value]);
  return [value, setValue];
}

export default function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = usePersistedState('tab', 'all-books'); // 'all-books', 'users', 'books', 'chapters', 'authors', 'reports', 'maintenance'
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState(null);

  // Tab: Duyệt Sách & Chương
  const [pendingBooks, setPendingBooks] = useState([]);
  const [pendingBooksLoaded, setPendingBooksLoaded] = useState(false);
  const [pendingChapters, setPendingChapters] = useState([]);
  const [pendingChaptersLoaded, setPendingChaptersLoaded] = useState(false);

  // Tab: Duyệt Tác Giả
  const [pendingAuthors, setPendingAuthors] = useState([]);
  const [pendingAuthorsLoaded, setPendingAuthorsLoaded] = useState(false);

  // Tab: Báo Cáo Vi Phạm
  const [reports, setReports] = useState([]);
  const [reportsLoaded, setReportsLoaded] = useState(false);
  const [reportNotes, setReportNotes] = useState({});

  // Modal Quản lý chương cho 1 đầu sách
  const [managingChaptersBook, setManagingChaptersBook] = useState(null);

  // Tab: Bảo Trì
  const [maintenance, setMaintenance] = useState(false);

  // Tab: Quản Lý Người Dùng (Phân trang & Lọc)
  const [usersPage, setUsersPage] = useState({ content: [], totalPages: 0, totalElements: 0, number: 0 });
  const [userSearch, setUserSearch] = usePersistedState('userSearch', '');
  const [userRoleFilter, setUserRoleFilter] = usePersistedState('userRole', 'ALL');
  const [userStatusFilter, setUserStatusFilter] = usePersistedState('userStatus', 'ALL');
  const [userCurrentPage, setUserCurrentPage] = usePersistedState('userPage', 0);

  // Tab: Kho Sách Toàn Hệ Thống (Phân trang & Lọc & CRUD)
  const [booksPage, setBooksPage] = useState({ content: [], totalPages: 0, totalElements: 0, number: 0 });
  const [bookSearch, setBookSearch] = usePersistedState('bookSearch', '');
  const [bookTypeFilter, setBookTypeFilter] = usePersistedState('bookType', 'ALL');
  const [bookStatusFilter, setBookStatusFilter] = usePersistedState('bookStatus', 'ALL');
  const [bookCurrentPage, setBookCurrentPage] = usePersistedState('bookPage', 0);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/');
      return;
    }
    loadStatsAndMaintenance();
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'all-books') {
      loadAllBooks();
    } else if (activeTab === 'books') {
      loadPendingBooks();
    } else if (activeTab === 'chapters') {
      loadPendingChapters();
    } else if (activeTab === 'authors') {
      loadPendingAuthors();
    } else if (activeTab === 'reports') {
      loadReports();
    } else {
      setLoading(false);
    }
  }, [activeTab, userCurrentPage, userRoleFilter, userStatusFilter, bookCurrentPage, bookTypeFilter, bookStatusFilter]);

  const loadStatsAndMaintenance = async () => {
    try {
      const statsRes = await adminApi.getStats();
      if (statsRes.success) setStats(statsRes.data);

      const maintRes = await adminApi.getMaintenanceMode();
      if (maintRes.success) setMaintenance(maintRes.data);
    } catch (err) {
      console.error('Lỗi tải thống kê:', err);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({
        keyword: userSearch,
        role: userRoleFilter,
        status: userStatusFilter,
        page: userCurrentPage,
        size: 10,
      });
      if (res.success && res.data) {
        setUsersPage(res.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAllBooks = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAllBooks({
        keyword: bookSearch,
        bookType: bookTypeFilter,
        status: bookStatusFilter,
        page: bookCurrentPage,
        size: 10,
      });
      if (res.success && res.data) {
        setBooksPage(res.data);
      }
    } catch (err) {
      console.error('Lỗi tải kho sách hệ thống:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingBooks = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPendingBooks();
      if (res.success) {
        setPendingBooks(res.data || []);
        setPendingBooksLoaded(true);
      }
    } catch (err) {
      console.error('Lỗi tải sách chờ duyệt:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingChapters = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPendingChapters();
      if (res.success) {
        setPendingChapters(res.data || []);
        setPendingChaptersLoaded(true);
      }
    } catch (err) {
      console.error('Lỗi tải chương chờ duyệt:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingAuthors = async () => {
    setLoading(true);
    try {
      const res = await authorRequestApi.getPendingRequests();
      if (res.success) {
        setPendingAuthors(res.data || []);
        setPendingAuthorsLoaded(true);
      }
    } catch (err) {
      console.error('Lỗi tải yêu cầu tác giả:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getReports();
      if (res.success) {
        setReports(res.data || []);
        setReportsLoaded(true);
      }
    } catch (err) {
      console.error('Lỗi tải báo cáo vi phạm:', err);
    } finally {
      setLoading(false);
    }
  };

  // Thao tác Người dùng
  const handleToggleUserStatus = async (user) => {
    const nextStatus = user.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';
    const actionText = nextStatus === 'BANNED' ? 'khóa' : 'mở khóa';
    if (!window.confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản "${user.username}"?`)) return;

    try {
      const res = await adminApi.updateUserStatus(user.userId, nextStatus);
      if (res.success) {
        setActionMessage(`Đã ${actionText} thành công tài khoản ${user.username}`);
        loadUsers();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      alert(err.detail || err.message || 'Lỗi khi cập nhật trạng thái người dùng');
    }
  };

  const handleChangeUserRole = async (userId, newRole) => {
    try {
      const res = await adminApi.updateUserRole(userId, newRole);
      if (res.success) {
        setActionMessage(`Đã cập nhật vai trò người dùng thành: ${newRole}`);
        loadUsers();
      }
    } catch (err) {
      alert(err.detail || err.message || 'Lỗi khi thay đổi phân quyền');
    }
  };

  // Thao tác Sách (CRUD của Admin)
  const handleDeleteBook = async (book) => {
    if (!window.confirm(`Bạn có chắc chắn muốn XÓA VĨNH VIỄN đầu sách "${book.title}" (ID: ${book.bookId})? Toàn bộ chương liên kết sẽ bị xóa.`)) {
      return;
    }
    try {
      const res = await adminApi.deleteBook(book.bookId);
      if (res.success) {
        setActionMessage(`Đã xóa thành công đầu sách: "${book.title}"`);
        loadAllBooks();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      alert(err.detail || err.message || 'Lỗi khi xóa sách');
    }
  };

  const handleReviewBook = async (bookId, status) => {
    try {
      const res = await adminApi.reviewBook(bookId, status);
      if (res.success) {
        setActionMessage(`Đã xử lý sách ID ${bookId}: ${status}`);
        loadPendingBooks();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      console.error('Lỗi duyệt sách:', err);
      alert(err.detail || err.message || 'Không thể xử lý sách.');
    }
  };

  const handleReviewChapter = async (chapterId, status) => {
    try {
      const res = await adminApi.reviewChapter(chapterId, status);
      if (res.success) {
        setActionMessage(`Đã ${status === 'PUBLISHED' ? 'phê duyệt' : 'từ chối'} chương ID ${chapterId}`);
        loadPendingChapters();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      console.error('Lỗi duyệt chương:', err);
      alert(err.detail || err.message || 'Không thể xử lý chương.');
    }
  };

  const handleReviewAuthor = async (requestId, status) => {
    try {
      const res = await authorRequestApi.reviewRequest(requestId, { status });
      if (res.success) {
        setActionMessage(`Đã xét duyệt yêu cầu nâng quyền: ${status}`);
        loadPendingAuthors();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      console.error('Lỗi duyệt tác giả:', err);
      alert(err.detail || err.message || 'Lỗi khi xử lý đơn nâng quyền Tác giả.');
    }
  };

  const handleResolveReport = async (reportId, status) => {
    const note = reportNotes[reportId] || (status === 'RESOLVED' ? 'Quản trị viên đã kiểm tra và xử lý.' : 'Báo cáo không đủ cơ sở vi phạm.');
    try {
      const res = await adminApi.resolveReport(reportId, status, note);
      if (res.success) {
        setActionMessage(`Đã cập nhật báo cáo ID ${reportId}: ${status === 'RESOLVED' ? 'Đã xử lý' : 'Đã bác bỏ'}`);
        loadReports();
        loadStatsAndMaintenance();
      }
    } catch (err) {
      console.error('Lỗi xử lý báo cáo vi phạm:', err);
      alert(err.detail || err.message || 'Không thể xử lý báo cáo vi phạm.');
    }
  };

  const handleToggleMaintenance = async () => {
    try {
      const nextMaintenance = !maintenance;
      const res = await adminApi.setMaintenanceMode(nextMaintenance);
      if (res.success) {
        setMaintenance(nextMaintenance);
        setActionMessage(`Chế độ bảo trì hệ thống: ${nextMaintenance ? 'ĐANG BẬT' : 'ĐÃ TẮT'}`);
        window.dispatchEvent(new CustomEvent('maintenance-updated', {
          detail: {
            active: nextMaintenance,
            message: 'Hệ thống đang trong chế độ bảo trì nâng cấp theo quy định BR19. Vui lòng quay lại sau ít phút!',
          },
        }));
      }
    } catch (err) {
      console.error('Lỗi toggle maintenance:', err);
    }
  };

  const pendingBooksCount = pendingBooksLoaded ? pendingBooks.length : (stats?.pendingBooks ?? 0);
  const pendingChaptersCount = pendingChaptersLoaded ? pendingChapters.length : (stats?.pendingChapters ?? 0);
  const pendingAuthorsCount = pendingAuthorsLoaded ? pendingAuthors.length : (stats?.pendingAuthors ?? 0);
  const pendingReportsCount = reportsLoaded ? reports.length : (stats?.pendingReports ?? stats?.totalReports ?? 0);

  return (
    <div className="space-y-6 pb-16 text-slate-800">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Bảng Điều Khiển Quản Trị Viên
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý người dùng, kho sách toàn hệ thống, kiểm duyệt xuất bản, giải quyết vi phạm và bảo trì
          </p>
        </div>

        <button
          onClick={() => {
            loadStatsAndMaintenance();
            if (activeTab === 'users') loadUsers();
            else if (activeTab === 'all-books') loadAllBooks();
            else if (activeTab === 'books') loadPendingBooks();
            else if (activeTab === 'chapters') loadPendingChapters();
            else if (activeTab === 'authors') loadPendingAuthors();
            else if (activeTab === 'reports') loadReports();
          }}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-semibold text-xs text-slate-700 transition"
        >
          Làm mới dữ liệu
        </button>
      </div>

      {actionMessage && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-xs font-semibold">
          {actionMessage}
        </div>
      )}

      {/* 4 Thẻ Thống kê nhanh */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
            <div className="text-slate-500 text-xs">Tổng người dùng</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalUsers || 0}</div>
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
            <div className="text-slate-500 text-xs">Tổng đầu sách</div>
            <div className="text-2xl font-black text-blue-600 mt-1">{stats.totalBooks || 0}</div>
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
            <div className="text-slate-500 text-xs">Tổng chương sách</div>
            <div className="text-2xl font-black text-purple-600 mt-1">{stats.totalChapters || 0}</div>
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
            <div className="text-slate-500 text-xs">Báo cáo vi phạm</div>
            <div className="text-2xl font-black text-red-600 mt-1">{pendingReportsCount}</div>
          </div>
        </div>
      )}

      {/* Tabs Quản Trị Phẳng - Không icon */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => setActiveTab('all-books')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'all-books' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Kho Sách Toàn Hệ Thống
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'users' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Quản Lý Người Dùng
        </button>

        <button
          onClick={() => setActiveTab('books')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'books' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Duyệt Sách Chờ ({pendingBooksCount})
        </button>

        <button
          onClick={() => setActiveTab('chapters')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'chapters' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Duyệt Chương Chờ ({pendingChaptersCount})
        </button>

        <button
          onClick={() => setActiveTab('authors')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'authors' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Duyệt Đơn Tác Giả ({pendingAuthorsCount})
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'reports' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Xử Lý Vi Phạm ({pendingReportsCount})
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'categories' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Thể Loại Sách
        </button>

        <button
          onClick={() => setActiveTab('metadata')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'metadata' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Danh Mục Gốc & Thông Báo
        </button>

        <button
          onClick={() => setActiveTab('maintenance')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            activeTab === 'maintenance' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Vận Hành & Bảo Trì
        </button>
      </div>

      {/* Nội dung Tab */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Đang tải dữ liệu...
        </div>
      ) : (
        <div>
          {/* TAB 1: KHO SÁCH TOÀN HỆ THỐNG (CRUD + LỌC + PHÂN TRANG) */}
          {activeTab === 'all-books' && (
            <div className="space-y-4">
              {/* Thanh công cụ & Bộ lọc đa tiêu chí */}
              <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="font-bold text-slate-900 text-sm">
                    Danh Sách Tác Phẩm Toàn Hệ Thống ({booksPage.totalElements || 0} tác phẩm)
                  </div>
                  <button
                    onClick={() => navigate('/admin/books/create')}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
                  >
                    + Thêm Sách Mới
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadAllBooks()}
                    placeholder="Tìm theo tên sách hoặc tác giả gốc..."
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />

                  <select
                    value={bookTypeFilter}
                    onChange={(e) => {
                      setBookTypeFilter(e.target.value);
                      setBookCurrentPage(0);
                    }}
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="ALL">Hình thức: Tất cả định dạng</option>
                    <option value="TEXT_BOOK">Sách chữ</option>
                    <option value="PAPER_SCANNED">Sách giấy scan PDF</option>
                  </select>

                  <select
                    value={bookStatusFilter}
                    onChange={(e) => {
                      setBookStatusFilter(e.target.value);
                      setBookCurrentPage(0);
                    }}
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="ALL">Trạng thái: Tất cả</option>
                    <option value="PUBLISHED">Đã xuất bản (Công khai)</option>
                    <option value="PENDING_APPROVAL">Chờ phê duyệt</option>
                    <option value="REJECTED">Bị từ chối</option>
                    <option value="DRAFT">Bản nháp cá nhân</option>
                    <option value="HIDDEN">Đã ẩn</option>
                  </select>
                </div>
              </div>

              {/* Bảng sách có phân trang */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-3 w-12 text-center">ID</th>
                        <th className="p-3">Tên tác phẩm</th>
                        <th className="p-3">Tác giả gốc</th>
                        <th className="p-3">Định dạng</th>
                        <th className="p-3">Trạng thái</th>
                        <th className="p-3 text-right">Lượt xem</th>
                        <th className="p-3 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {booksPage.content.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                            Không tìm thấy tác phẩm nào phù hợp với điều kiện lọc.
                          </td>
                        </tr>
                      ) : (
                        booksPage.content.map((b) => (
                          <tr key={b.bookId} className="hover:bg-slate-50 transition">
                            <td className="p-3 text-center text-slate-400 font-mono">{b.bookId}</td>
                            <td className="p-3">
                              <a
                                href={`/book/${b.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-bold text-blue-600 hover:underline line-clamp-1"
                              >
                                {b.title}
                              </a>
                            </td>
                            <td className="p-3 text-slate-700 font-medium">{b.originalAuthorName || 'Nhiều tác giả'}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  b.bookType === 'PAPER_SCANNED'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {b.bookType === 'PAPER_SCANNED' ? 'Scan PDF' : 'Sách chữ'}
                              </span>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  b.status === 'PUBLISHED'
                                    ? 'bg-green-100 text-green-800'
                                    : b.status === 'PENDING_APPROVAL'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : b.status === 'REJECTED' || b.status === 'HIDDEN'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {b.status === 'PUBLISHED'
                                  ? 'Xuất bản'
                                  : b.status === 'PENDING_APPROVAL'
                                  ? 'Chờ duyệt'
                                  : b.status === 'REJECTED'
                                  ? 'Bị từ chối'
                                  : b.status === 'HIDDEN'
                                  ? 'Đã ẩn'
                                  : 'Bản nháp'}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono text-slate-600">
                              {Number(b.viewCount || 0).toLocaleString()}
                            </td>
                            <td className="p-3 text-center space-x-1.5 whitespace-nowrap">
                              <button
                                onClick={() => navigate(`/admin/books/${b.bookId}/chapters/create`)}
                                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded font-semibold text-[11px]"
                                title="Thêm chương mới cho tác phẩm này"
                              >
                                + Chương
                              </button>
                              <button
                                onClick={() => setManagingChaptersBook(b)}
                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded font-semibold text-[11px]"
                                title="Xem, sửa, xóa danh sách chương"
                              >
                                QL Chương
                              </button>
                              <button
                                onClick={() => navigate(`/admin/books/edit/${b.bookId}`)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-semibold text-slate-700 text-[11px]"
                              >
                                Sửa
                              </button>
                              <button
                                onClick={() => handleDeleteBook(b)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 rounded font-semibold text-[11px]"
                              >
                                Xóa
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Thanh Phân Trang Sách */}
                {booksPage.totalPages > 1 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Trang {booksPage.number + 1} / {booksPage.totalPages} ({booksPage.totalElements} sách)
                    </span>
                    <div className="flex items-center space-x-2">
                      <button
                        disabled={booksPage.number === 0}
                        onClick={() => setBookCurrentPage((prev) => Math.max(0, prev - 1))}
                        className="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40"
                      >
                        Trang trước
                      </button>
                      <button
                        disabled={booksPage.number >= booksPage.totalPages - 1}
                        onClick={() => setBookCurrentPage((prev) => prev + 1)}
                        className="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40"
                      >
                        Trang sau
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: QUẢN LÝ NGƯỜI DÙNG (TÌM KIẾM + LỌC + PHÂN TRANG + KHÓA / PHÂN QUYỀN) */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              {/* Bộ lọc Người dùng */}
              <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-3 text-xs">
                <div className="font-bold text-slate-900 text-sm">
                  Danh Sách Tài Khoản Người Dùng ({usersPage.totalElements || 0} tài khoản)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
                    placeholder="Tìm theo Username, Email hoặc Tên..."
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />

                  <select
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value);
                      setUserCurrentPage(0);
                    }}
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="ALL">Vai trò: Tất cả vai trò</option>
                    <option value="ROLE_READER">Độc giả (Reader)</option>
                    <option value="ROLE_AUTHOR">Tác giả (Author)</option>
                    <option value="ROLE_ADMIN">Quản trị viên (Admin)</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => {
                      setUserStatusFilter(e.target.value);
                      setUserCurrentPage(0);
                    }}
                    className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="ALL">Trạng thái: Tất cả trạng thái</option>
                    <option value="ACTIVE">Đang hoạt động (Active)</option>
                    <option value="BANNED">Đã bị khóa (Banned)</option>
                  </select>
                </div>
              </div>

              {/* Bảng Người Dùng */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-3 w-12 text-center">ID</th>
                        <th className="p-3">Tên đăng nhập</th>
                        <th className="p-3">Họ và tên</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Vai trò</th>
                        <th className="p-3">Trạng thái</th>
                        <th className="p-3 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {usersPage.content.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 italic">
                            Không tìm thấy tài khoản người dùng nào.
                          </td>
                        </tr>
                      ) : (
                        usersPage.content.map((u) => (
                          <tr key={u.userId} className="hover:bg-slate-50 transition">
                            <td className="p-3 text-center text-slate-400 font-mono">{u.userId}</td>
                            <td className="p-3 font-bold text-slate-900">{u.username}</td>
                            <td className="p-3 text-slate-700">{u.fullName}</td>
                            <td className="p-3 text-slate-500 font-mono text-[11px]">{u.email}</td>
                            <td className="p-3">
                              <select
                                value={u.role}
                                onChange={(e) => handleChangeUserRole(u.userId, e.target.value)}
                                className="p-1 bg-white border border-slate-300 rounded font-semibold text-[11px]"
                              >
                                <option value="ROLE_READER">Độc giả</option>
                                <option value="ROLE_AUTHOR">Tác giả</option>
                                <option value="ROLE_ADMIN">Quản trị viên</option>
                              </select>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  u.status === 'ACTIVE'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {u.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khóa'}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => handleToggleUserStatus(u)}
                                className={`px-2.5 py-1 rounded font-semibold text-[11px] transition ${
                                  u.status === 'ACTIVE'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                                }`}
                              >
                                {u.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Thanh Phân Trang Người Dùng */}
                {usersPage.totalPages > 1 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Trang {usersPage.number + 1} / {usersPage.totalPages} ({usersPage.totalElements} tài khoản)
                    </span>
                    <div className="flex items-center space-x-2">
                      <button
                        disabled={usersPage.number === 0}
                        onClick={() => setUserCurrentPage((prev) => Math.max(0, prev - 1))}
                        className="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40"
                      >
                        Trang trước
                      </button>
                      <button
                        disabled={usersPage.number >= usersPage.totalPages - 1}
                        onClick={() => setUserCurrentPage((prev) => prev + 1)}
                        className="px-3 py-1 bg-white border border-slate-300 rounded font-medium disabled:opacity-40"
                      >
                        Trang sau
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: DUYỆT SÁCH CHỜ */}
          {activeTab === 'books' && (
            <div className="space-y-4">
              {pendingBooks.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-slate-200">
                  Hiện không có đầu sách nào đang chờ phê duyệt.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingBooks.map((b) => (
                    <div
                      key={b.bookId}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 text-sm">{b.title}</span>
                          <span className="px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-700 text-[10px]">
                            {b.bookType === 'PAPER_SCANNED' ? 'Sách giấy scan PDF' : 'Sách chữ'}
                          </span>
                        </div>
                        <p className="text-slate-600 line-clamp-1">{b.summary || 'Không có tóm tắt.'}</p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleReviewBook(b.bookId, 'PUBLISHED')}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded"
                        >
                          Phê Duyệt
                        </button>
                        <button
                          onClick={() => handleReviewBook(b.bookId, 'REJECTED')}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded"
                        >
                          Từ Chối
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3B: DUYỆT CHƯƠNG CHỜ */}
          {activeTab === 'chapters' && (
            <div className="space-y-4">
              {pendingChapters.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-slate-200">
                  Hiện không có chương sách nào đang chờ phê duyệt.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingChapters.map((ch) => (
                    <div
                      key={ch.chapterId}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            Chương {ch.chapterNumber}: {ch.title}
                          </span>
                          <span className="px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-700 text-[10px]">
                            {ch.bookType === 'PAPER_SCANNED' ? 'Sách giấy PDF' : 'Sách chữ'}
                          </span>
                        </div>
                        <div className="text-slate-600">
                          Thuộc tác phẩm: <strong className="text-slate-800">{ch.bookTitle || `Book #${ch.bookId}`}</strong>
                          {ch.authorName && <span> • Tác giả: <strong>{ch.authorName}</strong></span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/books/${ch.bookId}/chapters/edit/${ch.chapterId}`)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold rounded"
                        >
                          Xem / Sửa
                        </button>
                        <button
                          onClick={() => handleReviewChapter(ch.chapterId, 'PUBLISHED')}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded"
                        >
                          Phê Duyệt
                        </button>
                        <button
                          onClick={() => handleReviewChapter(ch.chapterId, 'REJECTED')}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded"
                        >
                          Từ Chối
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: DUYỆT TÁC GIẢ */}
          {activeTab === 'authors' && (
            <div className="space-y-4">
              {pendingAuthors.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-slate-200">
                  Hiện không có đơn đăng ký tác giả nào đang chờ duyệt.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingAuthors.map((a) => (
                    <div
                      key={a.requestId}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 text-sm">Bút danh: {a.penName}</span>
                          <span className="text-slate-500">(User ID: {a.userId})</span>
                        </div>
                        <div className="text-slate-600">Thể loại: {a.genres}</div>
                        <div className="text-slate-500 italic">"{a.introduction}"</div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleReviewAuthor(a.requestId, 'APPROVED')}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded"
                        >
                          Duyệt Làm Tác Giả
                        </button>
                        <button
                          onClick={() => handleReviewAuthor(a.requestId, 'REJECTED')}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded"
                        >
                          Bác Bỏ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: BÁO CÁO VI PHẠM */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-slate-200">
                  Không có báo cáo vi phạm nào chưa xử lý.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((r) => (
                    <div
                      key={r.reportId}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded font-bold bg-red-100 text-red-700 text-[10px]">
                          {r.reasonType}
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : ''}
                        </span>
                      </div>
                      <p className="text-slate-700 font-medium">Nội dung báo cáo: {r.description}</p>
                      <div className="text-slate-500 text-[11px]">
                        Đối tượng: {r.targetType} (ID: {r.targetId}) • Báo cáo #{r.reportId}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
                        <input
                          type="text"
                          value={reportNotes[r.reportId] || ''}
                          onChange={(e) => setReportNotes((prev) => ({ ...prev, [r.reportId]: e.target.value }))}
                          placeholder="Ghi chú xử lý của Quản trị viên (tùy chọn)..."
                          className="flex-1 p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.reportId, 'RESOLVED')}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded"
                          >
                            Đã Xử Lý
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.reportId, 'DISMISSED')}
                            className="px-3 py-1.5 bg-slate-600 hover:bg-slate-700 text-white font-bold rounded"
                          >
                            Bác Bỏ
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: QUẢN LÝ THỂ LOẠI SÁCH */}
          {activeTab === 'categories' && (
            <AdminCategoryPanel
              onNotify={(msg) => {
                setActionMessage(msg);
                setTimeout(() => setActionMessage(null), 3500);
              }}
            />
          )}

          {/* TAB 6: DANH MỤC TÁC GIẢ / NXB GỐC & THÔNG BÁO HỆ THỐNG */}
          {activeTab === 'metadata' && (
            <AdminMetadataPanel
              onNotify={(msg) => {
                setActionMessage(msg);
                setTimeout(() => setActionMessage(null), 3500);
              }}
            />
          )}

          {/* TAB 7: BẢO TRÌ HỆ THỐNG */}
          {activeTab === 'maintenance' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4 text-xs">
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  Cấu Hình Chế Độ Bảo Trì Hệ Thống
                </h3>
                <p className="text-slate-500 mt-0.5">
                  Khi bật chế độ bảo trì, người dùng thông thường truy cập sẽ nhận thông báo hệ thống đang nâng cấp.
                </p>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <div className="font-bold text-slate-900 text-sm">Trạng thái bảo trì hiện tại:</div>
                  <div className={`font-bold mt-1 ${maintenance ? 'text-red-600' : 'text-green-600'}`}>
                    {maintenance ? 'ĐANG BẬT BẢO TRÌ (Tạm ngưng phục vụ công khai)' : 'ĐANG HOẠT ĐỘNG BÌNH THƯỜNG'}
                  </div>
                </div>

                <button
                  onClick={handleToggleMaintenance}
                  className={`px-4 py-2 rounded-lg font-bold text-white transition ${
                    maintenance ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {maintenance ? 'Tắt Bảo Trì' : 'Bật Bảo Trì'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <BookChaptersModal
        isOpen={Boolean(managingChaptersBook)}
        book={managingChaptersBook}
        basePath="/admin"
        onClose={() => setManagingChaptersBook(null)}
        onChanged={loadAllBooks}
      />
    </div>
  );
}
