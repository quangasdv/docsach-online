import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-100 border-t border-slate-200 text-slate-600 py-10 mt-16 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Cột 1: Thông tin hệ thống */}
        <div className="md:col-span-1">
          <Link to="/" className="font-bold text-blue-700 text-base sm:text-lg mb-2 inline-block whitespace-nowrap">
            ĐỌC SÁCH ONLINE
          </Link>
          <p className="text-slate-700 leading-relaxed text-xs">
            Hệ sinh thái đọc sách trực tuyến đa định dạng kết hợp Sách Chữ số hóa và Sách Giấy Scan PDF nguyên bản chất lượng cao.
          </p>
          <div className="mt-3 text-xs text-slate-700 font-semibold">
            <span>Hệ thống trực tuyến sẵn sàng</span>
          </div>
        </div>

        {/* Cột 2: Điều hướng nhanh */}
        <div>
          <h4 className="text-slate-900 font-bold text-sm mb-3">Điều hướng nhanh</h4>
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li>
              <Link to="/" className="hover:text-blue-700 transition-colors whitespace-nowrap">Trang Chủ</Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-blue-700 transition-colors font-semibold text-blue-700 whitespace-nowrap">Giới Thiệu Đề Tài</Link>
            </li>
            <li>
              <Link to="/?bookType=TEXT_BOOK" className="hover:text-blue-700 transition-colors whitespace-nowrap">Sách Chữ Số Hóa</Link>
            </li>
            <li>
              <Link to="/?bookType=PAPER_SCANNED" className="hover:text-amber-800 transition-colors whitespace-nowrap">Sách Giấy Scan PDF</Link>
            </li>
            <li>
              <Link to="/ai/search" className="hover:text-blue-700 transition-colors whitespace-nowrap">Tìm Kiếm AI Ngữ Nghĩa</Link>
            </li>
          </ul>
        </div>

        {/* Cột 3: Thông tin Đề tài Đồ án */}
        <div>
          <h4 className="text-slate-900 font-bold text-sm mb-3">Đồ án chuyên ngành</h4>
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li><strong className="text-slate-900">Đề tài:</strong> Website Đọc Sách Online</li>
            <li><strong className="text-slate-900">Sinh viên:</strong> Nguyễn Đăng Quang</li>
            <li><strong className="text-slate-900">MSSV:</strong> 1250080152 - Lớp: 12CNPM2</li>
            <li><strong className="text-slate-900">GVHD:</strong> ThS. Hà Châu Hoàng</li>
            <li><strong className="text-slate-900">Khoa:</strong> Công nghệ Thông tin</li>
            <li><strong className="text-slate-900">Trường:</strong> ĐH TN&amp;MT TP.HCM</li>
          </ul>
        </div>

        {/* Cột 4: Quy chuẩn & Bản quyền */}
        <div>
          <h4 className="text-slate-900 font-bold text-sm mb-3">Quy chuẩn kỹ thuật</h4>
          <p className="text-xs text-slate-700 leading-relaxed mb-2">
            Kiến trúc Spring Boot REST API &amp; React SPA, chuẩn hóa CSDL quan hệ 3NF và phân quyền 4 nhóm tác nhân (Khách, Độc giả, Tác giả, Quản trị viên).
          </p>
          <div className="text-xs text-slate-700">
            Phiên bản đồ án tốt nghiệp năm 2026
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-300 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-700 gap-2">
        <div>
          © 2026 DocSachOnline - Đồ án Chuyên ngành Nguyễn Đăng Quang.
        </div>
        <div className="flex items-center gap-4 text-xs shrink-0">
          <Link to="/about" className="hover:text-blue-700 whitespace-nowrap">Giới thiệu</Link>
          <Link to="/" className="hover:text-blue-700 whitespace-nowrap">Kho sách</Link>
          <Link to="/ai/search" className="hover:text-blue-700 whitespace-nowrap">Công cụ AI</Link>
        </div>
      </div>
    </footer>
  );
}
