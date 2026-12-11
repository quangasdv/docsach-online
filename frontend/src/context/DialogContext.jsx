import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import { Sparkles, AlertCircle, Info, CheckCircle2, AlertTriangle, LogIn, X } from 'lucide-react';

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState({
    isOpen: false,
    title: 'Thông báo',
    message: '',
    confirmText: 'Đồng ý',
    cancelText: 'Huỷ',
    type: 'info',
    isConfirm: true,
  });

  const resolverRef = useRef(null);

  const showConfirm = useCallback(({
    title = 'Yêu cầu đăng nhập',
    message = '',
    confirmText = 'Đăng nhập ngay',
    cancelText = 'Huỷ',
    type = 'info'
  }) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        type,
        isConfirm: true,
      });
    });
  }, []);

  const showAlert = useCallback(({
    title = 'Thông báo',
    message = '',
    confirmText = 'Đã hiểu',
    type = 'info'
  }) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText: '',
        type,
        isConfirm: false,
      });
    });
  }, []);

  const handleAction = (result) => {
    setDialog((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  };

  const renderIcon = () => {
    switch (dialog.type) {
      case 'warning':
        return (
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 shadow-inner">
            <AlertCircle className="w-6 h-6" />
          </div>
        );
      case 'danger':
        return (
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shadow-inner">
            <AlertTriangle className="w-6 h-6" />
          </div>
        );
      case 'success':
        return (
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shadow-inner">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        );
      case 'info':
      default:
        return (
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200 shadow-inner">
            <Sparkles className="w-6 h-6" />
          </div>
        );
    }
  };

  return (
    <DialogContext.Provider value={{ showConfirm, showAlert }}>
      {children}

      {/* Hộp thoại thông báo tuỳ biến trên giao diện (thay thế window.alert & window.confirm) */}
      {dialog.isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-fade-in"
          onClick={() => handleAction(false)}
        >
          <div 
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-scale-up text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header với icon và nút đóng */}
            <div className="p-6 pb-2 flex items-start justify-between">
              <div className="flex items-center space-x-4">
                {renderIcon()}
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {dialog.title}
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                    Hệ thống Đọc Sách Online
                  </span>
                </div>
              </div>
              <button 
                onClick={() => handleAction(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-full transition"
                title="Đóng hộp thoại"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nội dung thông báo */}
            <div className="px-6 py-4">
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line font-medium">
                {dialog.message}
              </p>
            </div>

            {/* Thanh nút bấm hành động */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              {dialog.isConfirm && (
                <button
                  type="button"
                  onClick={() => handleAction(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 transition"
                >
                  {dialog.cancelText || 'Huỷ'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAction(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-md shadow-blue-500/25 transition flex items-center space-x-1.5"
                autoFocus
              >
                <LogIn className="w-4 h-4" />
                <span>{dialog.confirmText}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog phải được sử dụng bên trong DialogProvider');
  }
  return context;
}
