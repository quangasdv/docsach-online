import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 shadow-md max-w-lg w-full text-center space-y-6 text-slate-800">
        <div className="inline-block bg-amber-50 text-amber-700 font-extrabold text-xs px-4 py-1.5 rounded-full border border-amber-200 uppercase tracking-wider">
          Mã phản hồi: 404
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          404 - KHÔNG TÌM THẤY TRANG
        </h1>

        <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
          Đường dẫn (URL) bạn vừa truy cập không tồn tại trên hệ thống Đọc Sách Online.
        </p>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-left text-xs font-mono space-y-1">
          <div className="text-slate-500">Đường dẫn không hợp lệ:</div>
          <div className="text-blue-700 font-bold break-all">{location.pathname}</div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition"
          >
            Quay về Trang chủ
          </Link>
          <Link
            to="/?bookType=TEXT_BOOK"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition border border-slate-300"
          >
            Khám phá Sách
          </Link>
        </div>
      </div>
    </div>
  );
}
