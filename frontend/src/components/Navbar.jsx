import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import { categoryApi } from '../api/categoryApi';
import NotificationMenu from './NotificationMenu';

export default function Navbar({ onOpenUpgrade }) {
  const { user, isAuthor, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [keyword, setKeyword] = useState('');
  const [categories, setCategories] = useState([]);
  const [catOpen, setCatOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    categoryApi.getAll()
      .then(res => {
        if (res.success && res.data) setCategories(res.data);
      })
      .catch(err => console.error('Lỗi lấy danh mục:', err));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (keyword.trim()) {
      navigate(`/?keyword=${encodeURIComponent(keyword.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs text-slate-800">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-16">
          {/* Logo & Main Nav */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4 min-w-0">
            <Link to="/" aria-label="Đọc Sách Online, về trang chủ" className="font-bold text-xs sm:text-base lg:text-lg text-blue-700 tracking-tight hover:text-blue-800 transition-colors whitespace-nowrap shrink-0">
              ĐỌC SÁCH ONLINE
            </Link>

            {/* Link Trang Chủ */}
            <Link
              to="/"
              className={`hidden md:inline-flex items-center px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/' ? 'text-blue-700 bg-blue-50/80' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
              }`}
            >
              Trang Chủ
            </Link>

            {/* Link Giới Thiệu (Mới bổ sung theo yêu cầu) */}
            <Link
              to="/about"
              className={`hidden md:inline-flex items-center px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/about' ? 'text-blue-700 bg-blue-50/80' : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
              }`}
            >
              Giới Thiệu
            </Link>

            {/* Thể loại Dropdown */}
            <div className="relative hidden md:block shrink-0">
              <button
                type="button"
                onClick={() => setCatOpen(!catOpen)}
                className="px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-blue-600 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Thể loại ▾
              </button>

              {catOpen && (
                <div 
                  className="absolute left-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 grid grid-cols-2 gap-1 z-50"
                  onMouseLeave={() => setCatOpen(false)}
                >
                  <Link
                    to="/"
                    onClick={() => setCatOpen(false)}
                    className="col-span-2 text-xs font-bold text-blue-700 hover:bg-blue-50 p-2 rounded"
                  >
                    Tất cả thể loại
                  </Link>
                  {categories.map(c => (
                    <Link
                      key={c.categoryId}
                      to={`/?category=${c.slug}`}
                      onClick={() => setCatOpen(false)}
                      className="text-xs text-slate-700 hover:text-blue-600 hover:bg-slate-50 p-2 rounded truncate"
                      title={c.name}
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Nút lọc nhanh Sách Chữ */}
            <Link
              to="/?bookType=TEXT_BOOK"
              className="hidden lg:inline-flex items-center px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-blue-600 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0"
            >
              Sách Chữ
            </Link>

            {/* Nút lọc nhanh Sách Giấy PDF */}
            <Link
              to="/?bookType=PAPER_SCANNED"
              className="hidden lg:inline-flex items-center px-2.5 py-2 rounded-lg text-sm font-semibold text-amber-800 hover:text-amber-900 hover:bg-amber-50 transition-colors whitespace-nowrap shrink-0"
            >
              Sách Giấy PDF
            </Link>
          </div>

          {/* Search bar: Gọn gàng và tập trung, không bị nhồi nhét nút AI */}
          <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-xs xl:max-w-sm mx-2">
            <div className="flex w-full">
              <input
                type="text"
                aria-label="Tìm tên sách, tác giả, thể loại"
                placeholder="Tìm tên sách, tác giả, thể loại..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-500 rounded-l-lg focus-visible:outline-2 focus-visible:outline-blue-600 text-slate-900"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-r-lg transition-colors whitespace-nowrap shrink-0"
              >
                Tìm
              </button>
            </div>
          </form>

          {/* User Nav */}
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm shrink-0">
            {/* Link mobile Giới thiệu */}
            <Link
              to="/about"
              className="md:hidden px-1.5 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Giới thiệu
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="order-last">
                  <NotificationMenu user={user} />
                </div>
                <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-medium text-slate-800"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || user.username}
                      className="w-6 h-6 rounded-full object-cover border border-slate-300 shrink-0"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                      {(user.fullName || user.username || 'U').trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="truncate max-w-[120px]">{user.fullName || user.username}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-blue-100 text-blue-700">
                    {user.role === 'ROLE_ADMIN' ? 'ADMIN' : user.role === 'ROLE_AUTHOR' ? 'TÁC GIẢ' : 'ĐỘC GIẢ'}
                  </span>
                  <span>▾</span>
                </button>

                {userMenuOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50 text-xs"
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <Link
                      to="/library"
                      onClick={() => setUserMenuOpen(false)}
                      className="block p-2 rounded hover:bg-slate-100 font-medium text-slate-700"
                    >
                      Tủ sách cá nhân & Yêu thích
                    </Link>

                    {isAuthor && (
                      <Link
                        to="/author/studio"
                        onClick={() => setUserMenuOpen(false)}
                        className="block p-2 rounded hover:bg-slate-100 font-medium text-purple-700"
                      >
                        Bàn sáng tác Tác giả
                      </Link>
                    )}

                    {!isAuthor && !isAdmin && (
                      <button
                        onClick={() => { setUserMenuOpen(false); onOpenUpgrade?.(); }}
                        className="w-full text-left p-2 rounded hover:bg-slate-100 font-medium text-blue-700"
                      >
                        Đăng ký trở thành Tác giả
                      </button>
                    )}

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="block p-2 rounded hover:bg-slate-100 font-bold text-red-600"
                      >
                        Trang Quản trị hệ thống (Admin)
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="block p-2 rounded hover:bg-slate-100 font-medium text-slate-700"
                    >
                      Thông tin tài khoản
                    </Link>

                    <div className="border-t border-slate-100 my-1"></div>

                    <button
                      onClick={() => { setUserMenuOpen(false); logout(); }}
                      className="w-full text-left p-2 rounded hover:bg-red-50 text-red-600 font-bold"
                    >
                      Đăng xuất
                    </button>
                  </div>
                )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                <Link
                  to="/login"
                  className="px-2 sm:px-3 py-2 rounded-lg border border-slate-500 hover:bg-slate-100 text-slate-800 font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="px-2 sm:px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
