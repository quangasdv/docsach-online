import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import '../styles/floating-ai-widget.css';

export default function FloatingAiWidget({ onOpenOcr, onOpenMergePdf, onOpenAiSearch }) {
  const [isOpen, setIsOpen] = useState(false);
  const widgetRef = useRef(null);
  const { user } = useAuth();
  const { showConfirm } = useDialog();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (event) => {
      if (widgetRef.current && !widgetRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  const handleRequiresAuth = async (callback) => {
    if (!user) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Tính năng nâng cao này yêu cầu tài khoản đã đăng nhập.\nBạn có muốn chuyển đến trang Đăng nhập ngay không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info',
      });
      if (confirmed) {
        setIsOpen(false);
        navigate('/login');
      }
      return;
    }
    setIsOpen(false);
    callback();
  };

  const handleSearchAction = (mode) => {
    setIsOpen(false);
    if (mode === 'modal' && onOpenAiSearch) {
      onOpenAiSearch();
    } else {
      navigate('/ai/search');
    }
  };

  const handleOcrAction = (mode) => {
    handleRequiresAuth(() => {
      if (mode === 'modal' && onOpenOcr) {
        onOpenOcr();
      } else {
        navigate('/ai/ocr');
      }
    });
  };

  const handleMergeAction = (mode) => {
    handleRequiresAuth(() => {
      if (mode === 'modal' && onOpenMergePdf) {
        onOpenMergePdf();
      } else {
        navigate('/ai/merge-pdf');
      }
    });
  };

  return (
    <aside ref={widgetRef} aria-label="Công cụ AI" className="ai-widget">
      {isOpen && (
        <div
          id="floating-ai-panel"
          role="region"
          aria-labelledby="floating-ai-heading"
          className="ai-widget__panel"
        >
          <div className="ai-widget__header">
            <div>
              <h3 id="floating-ai-heading" className="ai-widget__title">
                Công cụ AI
              </h3>
              <p className="ai-widget__subtitle">
                Tra cứu ngữ nghĩa, OCR và ghép PDF
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="ai-widget__close"
              aria-label="Đóng bảng công cụ AI"
            >
              Đóng
            </button>
          </div>

          <ul className="ai-widget__list">
            <li className="ai-widget__item">
              <div className="ai-widget__item-head">
                <h4 className="ai-widget__item-title">Tìm kiếm Gemini AI</h4>
                <span className="ai-widget__item-note">Mở tự do</span>
              </div>
              <p className="ai-widget__item-desc">
                Tra cứu sách theo câu hỏi tự nhiên về nội dung, cốt truyện hoặc thể loại.
              </p>
              <div className="ai-widget__actions">
                <button
                  type="button"
                  onClick={() => handleSearchAction('modal')}
                  className="ai-widget__btn"
                >
                  Mở hộp thoại
                </button>
                <button
                  type="button"
                  onClick={() => handleSearchAction('page')}
                  className="ai-widget__link-btn"
                >
                  Trang chuyên dụng
                </button>
              </div>
            </li>

            <li className="ai-widget__item">
              <div className="ai-widget__item-head">
                <h4 className="ai-widget__item-title">Bóc tách văn bản AI OCR</h4>
                <span className="ai-widget__item-note">Cần đăng nhập</span>
              </div>
              <p className="ai-widget__item-desc">
                Trích xuất chữ tiếng Việt từ ảnh chụp trang sách in sang văn bản số hóa.
              </p>
              <div className="ai-widget__actions">
                <button
                  type="button"
                  onClick={() => handleOcrAction('modal')}
                  className="ai-widget__btn"
                >
                  Mở nhanh
                </button>
                <button
                  type="button"
                  onClick={() => handleOcrAction('page')}
                  className="ai-widget__link-btn"
                >
                  Vào trang OCR
                </button>
              </div>
            </li>

            <li className="ai-widget__item">
              <div className="ai-widget__item-head">
                <h4 className="ai-widget__item-title">Ghép ảnh sang sách PDF</h4>
                <span className="ai-widget__item-note">Cần đăng nhập</span>
              </div>
              <p className="ai-widget__item-desc">
                Hợp nhất nhiều ảnh chụp rời, sắp thứ tự và xuất thành một tệp PDF.
              </p>
              <div className="ai-widget__actions">
                <button
                  type="button"
                  onClick={() => handleMergeAction('modal')}
                  className="ai-widget__btn"
                >
                  Mở nhanh
                </button>
                <button
                  type="button"
                  onClick={() => handleMergeAction('page')}
                  className="ai-widget__link-btn"
                >
                  Vào trang Ghép PDF
                </button>
              </div>
            </li>
          </ul>

          <div className="ai-widget__footer">
            <span>{user ? 'Đang mở đủ 3 công cụ' : 'OCR và ghép PDF cần đăng nhập'}</span>
            <Link
              to="/about"
              onClick={() => setIsOpen(false)}
              className="ai-widget__about-link"
            >
              Giới thiệu hệ thống
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Đóng bảng công cụ AI' : 'Mở bảng công cụ AI'}
        aria-expanded={isOpen}
        aria-controls="floating-ai-panel"
        className="ai-widget__trigger"
      >
        {isOpen ? 'Đóng AI' : 'Tính năng AI'}
      </button>
    </aside>
  );
}
