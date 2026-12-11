import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DialogProvider } from './context/DialogContext';
import { systemApi } from './api/systemApi';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingAiWidget from './components/FloatingAiWidget';
import AiOcrModal from './components/AiOcrModal';
import AiPdfMergeModal from './components/AiPdfMergeModal';
import AiSearchModal from './components/AiSearchModal';
import AuthorUpgradeModal from './components/AuthorUpgradeModal';

// Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import BookDetailPage from './pages/BookDetailPage';
import ReadBookPage from './pages/ReadBookPage';
import PersonalLibraryPage from './pages/PersonalLibraryPage';
import AuthorStudioPage from './pages/AuthorStudioPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ProfilePage from './pages/ProfilePage';
import BookEditorPage from './pages/BookEditorPage';
import ChapterEditorPage from './pages/ChapterEditorPage';
import AiSearchPage from './pages/AiSearchPage';
import AiOcrPage from './pages/AiOcrPage';
import AiPdfMergePage from './pages/AiPdfMergePage';
import NotFoundPage from './pages/NotFoundPage';

function AppShell() {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const [ocrOpen, setOcrOpen] = useState(false);
  const [mergePdfOpen, setMergePdfOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [aiSearchOpen, setAiSearchOpen] = useState(false);
  const [initialAiQuery, setInitialAiQuery] = useState('');
  const [maintenance, setMaintenance] = useState({ active: false, message: '' });
  const [checkingMaint, setCheckingMaint] = useState(false);

  const checkMaintenanceStatus = useCallback(async () => {
    setCheckingMaint(true);
    try {
      const res = await systemApi.getStatus();
      if (res?.success && res?.data) {
        setMaintenance({
          active: Boolean(res.data.maintenanceMode),
          message: res.data.message || 'Hệ thống đang trong chế độ bảo trì nâng cấp.',
        });
      }
    } catch {
      // Bỏ qua lỗi mạng khi kiểm tra trạng thái hệ thống
    } finally {
      setCheckingMaint(false);
    }
  }, []);

  useEffect(() => {
    checkMaintenanceStatus();
  }, [location.pathname, isAdmin, checkMaintenanceStatus]);

  useEffect(() => {
    const onMaintEvent = (e) => {
      if (e.detail) {
        setMaintenance({
          active: Boolean(e.detail.active),
          message: e.detail.message || 'Hệ thống đang trong chế độ bảo trì nâng cấp theo quy định BR19.',
        });
      } else {
        checkMaintenanceStatus();
      }
    };
    window.addEventListener('maintenance-mode', onMaintEvent);
    window.addEventListener('maintenance-updated', onMaintEvent);
    return () => {
      window.removeEventListener('maintenance-mode', onMaintEvent);
      window.removeEventListener('maintenance-updated', onMaintEvent);
    };
  }, [checkMaintenanceStatus]);

  const handleOpenAiSearch = (q = '') => {
    setInitialAiQuery(q);
    setAiSearchOpen(true);
  };

  const isAuthBypassRoute = ['/login', '/forgot-password'].includes(location.pathname);
  const showMaintenancePage = maintenance.active && !isAdmin && !isAuthBypassRoute;
  const isAboutRoute = location.pathname === '/about';

  return (
    <div className={`min-h-screen flex flex-col ${isAboutRoute ? 'about-shell' : 'bg-slate-50 text-slate-900 font-sans'}`}>
      {maintenance.active && isAdmin && (
        <div className="bg-amber-600 text-white text-xs font-bold py-2 px-4 text-center shadow-xs">
          CHẾ ĐỘ BẢO TRÌ ĐANG BẬT — Người dùng thường và Khách đang thấy trang thông báo bảo trì.
        </div>
      )}

      {/* Navbar (Header tinh gọn, thanh thoát) */}
      <Navbar onOpenUpgrade={() => setUpgradeOpen(true)} />

      {/* Main content */}
      <main
        id="main"
        className={
          isAboutRoute && !showMaintenancePage
            ? 'flex-1 w-full about-route-main about-page'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8'
        }
      >
        {showMaintenancePage ? (
          <div className="py-20 flex items-center justify-center">
            <div className="bg-white border border-amber-200 rounded-2xl p-8 max-w-lg w-full text-center shadow-sm space-y-4">
              <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase tracking-wider">
                Hệ Thống Đang Bảo Trì
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Website Tạm Ngưng Phục Vụ Để Nâng Cấp
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {maintenance.message || 'Hệ thống đang trong chế độ bảo trì nâng cấp theo quy định BR19. Vui lòng quay lại sau ít phút!'}
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  disabled={checkingMaint}
                  onClick={checkMaintenanceStatus}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50"
                >
                  {checkingMaint ? 'Đang kiểm tra...' : 'Kiểm Tra Lại'}
                </button>
                <Link
                  to="/login"
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition"
                >
                  Đăng Nhập Quản Trị Viên
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/book/:slug" element={<BookDetailPage />} />
            <Route path="/read/:chapterId" element={<ReadBookPage />} />
            <Route path="/library" element={<PersonalLibraryPage onOpenUpgrade={() => setUpgradeOpen(true)} />} />
            <Route path="/library/books/edit/:id" element={<BookEditorPage />} />
            <Route path="/library/books/:bookId/chapters/create" element={<ChapterEditorPage />} />
            <Route path="/library/books/:bookId/chapters/edit/:chapterId" element={<ChapterEditorPage />} />
            <Route path="/author/studio" element={<AuthorStudioPage onOpenOcr={() => setOcrOpen(true)} onOpenMergePdf={() => setMergePdfOpen(true)} />} />
            <Route path="/author/books/create" element={<BookEditorPage />} />
            <Route path="/author/books/edit/:id" element={<BookEditorPage />} />
            <Route path="/author/books/:bookId/chapters/create" element={<ChapterEditorPage />} />
            <Route path="/author/books/:bookId/chapters/edit/:chapterId" element={<ChapterEditorPage />} />

            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/books/create" element={<BookEditorPage />} />
            <Route path="/admin/books/edit/:id" element={<BookEditorPage />} />
            <Route path="/admin/books/:bookId/chapters/create" element={<ChapterEditorPage />} />
            <Route path="/admin/books/:bookId/chapters/edit/:chapterId" element={<ChapterEditorPage />} />

            {/* Dedicated AI Pages */}
            <Route path="/ai" element={<AiSearchPage />} />
            <Route path="/ai/search" element={<AiSearchPage />} />
            <Route path="/ai/ocr" element={<AiOcrPage />} />
            <Route path="/ai/merge-pdf" element={<AiPdfMergePage />} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating AI Widget (Cố định trên màn hình, luôn hiển thị dù cuộn đến đâu) */}
      {!showMaintenancePage && (
        <FloatingAiWidget
          onOpenOcr={() => setOcrOpen(true)}
          onOpenMergePdf={() => setMergePdfOpen(true)}
          onOpenAiSearch={handleOpenAiSearch}
        />
      )}

      {/* Global Modals */}
      <AiOcrModal isOpen={ocrOpen} onClose={() => setOcrOpen(false)} />
      <AiPdfMergeModal isOpen={mergePdfOpen} onClose={() => setMergePdfOpen(false)} />
      <AiSearchModal isOpen={aiSearchOpen} initialQuery={initialAiQuery} onClose={() => setAiSearchOpen(false)} />
      <AuthorUpgradeModal isOpen={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <DialogProvider>
          <AppShell />
        </DialogProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
