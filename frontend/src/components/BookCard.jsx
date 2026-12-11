import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  const [imgError, setImgError] = useState(false);
  const isScanned = book.bookType === 'PAPER_SCANNED';

  // Gradient màu sắc tương ứng theo định dạng sách cho fallback cover
  const bgGradient = isScanned
    ? 'from-amber-700 via-yellow-800 to-amber-900'
    : 'from-blue-700 via-indigo-800 to-slate-900';

  return (
    <div className="group bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full">
      {/* Cover image container - aspect ratio chuẩn bìa sách nhỏ gọn */}
      <Link to={`/book/${book.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-slate-100">
        {!imgError && book.coverImage ? (
          <img
            src={book.coverImage}
            alt={book.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImgError(true)}
          />
        ) : (
          /* Bìa sách Typography thiết kế gọn gàng khi không có ảnh */
          <div className={`w-full h-full bg-gradient-to-br ${bgGradient} p-2.5 sm:p-3 flex flex-col justify-between text-white relative shadow-inner select-none group-hover:scale-105 transition-transform duration-300`}>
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
                {book.title}
              </h4>
              <div className="w-5 h-0.5 bg-white/40 mx-auto my-1"></div>
              <p className="text-[10px] text-white/90 line-clamp-1 italic">
                {book.originalAuthorName || 'Nhiều tác giả'}
              </p>
            </div>

            {/* Chân bìa */}
            <div className="pl-2 pr-1 pb-0.5 text-[9px] text-center text-white/70 truncate border-t border-white/20 pt-1">
              {book.originalPublisherName || 'DocSachOnline'}
            </div>
          </div>
        )}

        {/* Type Badge nhỏ gọn góc trên */}
        <div className="absolute top-1.5 left-1.5 z-10">
          {isScanned ? (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-600/90 backdrop-blur-xs text-white shadow-xs">
              PDF Scan
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600/90 backdrop-blur-xs text-white shadow-xs">
              Sách chữ
            </span>
          )}
        </div>

        {/* Rating overlay nhỏ gọn góc dưới */}
        <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-amber-300 text-[10px] font-bold border border-white/20 z-10">
          ★ {Number(book.ratingAvg || 5.0).toFixed(1)}
        </div>
      </Link>

      {/* Book details - Gọn nhẹ, thanh thoát */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
        <div>
          <Link to={`/book/${book.slug}`}>
            <h3
              className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-1 group-hover:text-blue-600 transition-colors"
              title={book.title}
            >
              {book.title}
            </h3>
          </Link>

          {/* Author info */}
          <div className="text-[11px] text-slate-500 mt-1 truncate">
            <span className="text-slate-700 font-medium">{book.originalAuthorName || 'Nhiều tác giả'}</span>
            {book.originalPublisherName && (
              <span className="text-slate-400 ml-1">· {book.originalPublisherName}</span>
            )}
          </div>
        </div>

        {/* Footer info (Views & Action) */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="text-slate-400">{(book.viewCount || 0).toLocaleString()} đọc</span>
          <Link
            to={`/book/${book.slug}`}
            className="text-blue-600 hover:text-blue-800 font-bold transition-colors"
          >
            Đọc →
          </Link>
        </div>
      </div>
    </div>
  );
}
