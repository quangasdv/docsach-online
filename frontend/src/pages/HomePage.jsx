import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { bookApi } from '../api/bookApi';
import { categoryApi } from '../api/categoryApi';
import BookCard from '../components/BookCard';
import BookCarousel from '../components/BookCarousel';

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [topTextBooks, setTopTextBooks] = useState([]);
  const [topPdfBooks, setTopPdfBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filter states
  const keyword = searchParams.get('keyword') || '';
  const category = searchParams.get('category') || '';
  const bookType = searchParams.get('bookType') || '';
  const page = parseInt(searchParams.get('page') || '0', 10);
  const sortBy = searchParams.get('sortBy') || 'viewCount';

  // Lấy danh mục thể loại
  useEffect(() => {
    categoryApi.getAll()
      .then(res => {
        if (res.success && res.data) setCategories(res.data);
      })
      .catch(err => console.error('Lỗi lấy thể loại:', err));
  }, []);

  // Lấy dữ liệu 2 mục đề xuất: Top Sách Chữ và Top Sách Giấy PDF (size 10 để thanh trượt auto hoạt động trơn tru)
  useEffect(() => {
    // Top sách chữ
    bookApi.getBooks({ bookType: 'TEXT_BOOK', size: 10, sortBy: 'viewCount', sortDir: 'desc' })
      .then(res => {
        if (res.success && res.data && res.data.content) {
          setTopTextBooks(res.data.content);
        }
      })
      .catch(err => console.error('Lỗi lấy Top Sách Chữ:', err));

    // Top sách giấy PDF
    bookApi.getBooks({ bookType: 'PAPER_SCANNED', size: 10, sortBy: 'viewCount', sortDir: 'desc' })
      .then(res => {
        if (res.success && res.data && res.data.content) {
          setTopPdfBooks(res.data.content);
        }
      })
      .catch(err => console.error('Lỗi lấy Top Sách Giấy PDF:', err));
  }, []);

  // Lấy danh sách sách theo bộ lọc / phân trang (18 cuốn/trang tối ưu cho lưới 6 cột)
  useEffect(() => {
    setLoading(true);
    const params = {
      page,
      size: 18,
      sortBy,
      sortDir: 'desc',
    };
    if (keyword) params.keyword = keyword;
    if (category) params.category = category;
    if (bookType) params.bookType = bookType;

    bookApi.getBooks(params)
      .then(res => {
        if (res.success && res.data) {
          setBooks(res.data.content || []);
          setTotalPages(res.data.totalPages || 0);
          setTotalElements(res.data.totalElements || 0);
        }
      })
      .catch(err => console.error('Lỗi tải danh sách sách:', err))
      .finally(() => setLoading(false));
  }, [keyword, category, bookType, page, sortBy]);

  const updateFilter = (newParams) => {
    const updated = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([k, v]) => {
      if (v === null || v === undefined || v === '') {
        updated.delete(k);
      } else {
        updated.set(k, v);
      }
    });
    // Nếu thay đổi bộ lọc tìm kiếm thì mới về trang 0, còn nếu chuyển trang thì giữ nguyên trang được chọn
    if (!('page' in newParams)) {
      updated.set('page', '0');
    }
    setSearchParams(updated);
  };

  const isFiltering = keyword || category || bookType;

  return (
    <div className="space-y-6 sm:space-y-8 pb-12">
      {/* Banner giới thiệu tinh gọn */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="max-w-3xl">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-2.5">
            HỆ THỐNG ĐỌC SÁCH TRỰC TUYẾN CHẤT LƯỢNG CAO
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Kho Tàng Tri Thức: Sách Chữ & Sách Giấy PDF
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
            Nền tảng đọc sách đa định dạng: Sách chữ số hóa mượt mà và Sách giấy PDF nguyên bản rõ nét.
            Đầy đủ công cụ tùy biến giao diện đọc, tra cứu thông minh và bảo mật phân quyền.
          </p>
        </div>
      </div>

      {/* 2 MỤC ĐỀ XUẤT CÓ THANH TRƯỢT TỰ ĐỘNG (Hiển thị khi ở trang chủ mặc định) */}
      {!isFiltering && (
        <div className="space-y-6 sm:space-y-8">
          {/* Mục 1: Top Sách Giấy PDF Nổi Bật (đưa lên trên) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  Top Sách Giấy PDF Nổi Bật
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  Bản scan tài liệu, sách giấy nguyên bản chất lượng cao kèm thông tin tác giả và NXB
                </p>
              </div>
              <button
                onClick={() => updateFilter({ bookType: 'PAPER_SCANNED' })}
                className="text-xs font-bold text-amber-700 hover:text-amber-800 transition whitespace-nowrap"
              >
                Xem tất cả sách giấy PDF →
              </button>
            </div>

            <BookCarousel
              books={topPdfBooks}
              accentColor="amber"
              emptyMessage="Đang cập nhật danh sách sách giấy PDF..."
            />
          </section>

          {/* Mục 2: Top Sách Chữ Đọc Nhiều Nhất */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide">
                  Top Sách Chữ Đọc Nhiều Nhất
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  Các tác phẩm sách chữ số hóa được độc giả yêu thích và theo dõi nhiều nhất
                </p>
              </div>
              <button
                onClick={() => updateFilter({ bookType: 'TEXT_BOOK' })}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 transition whitespace-nowrap"
              >
                Xem tất cả sách chữ →
              </button>
            </div>

            <BookCarousel
              books={topTextBooks}
              accentColor="blue"
              emptyMessage="Đang cập nhật danh sách sách chữ..."
            />
          </section>
        </div>
      )}

      {/* Khu vực Tìm kiếm, Lọc và Danh sách Tất cả sách (Size thu gọn, hiển thị 5-6 cột) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
        {/* Bộ lọc thanh công cụ */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <span>
                {bookType === 'TEXT_BOOK'
                  ? 'Danh Mục Sách Chữ'
                  : bookType === 'PAPER_SCANNED'
                  ? 'Danh Mục Sách Giấy PDF'
                  : keyword
                  ? 'Kết Quả Tìm Kiếm'
                  : category
                  ? 'Danh Mục Theo Thể Loại'
                  : 'Tất Cả Tác Phẩm'}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {totalElements} cuốn sách
              </span>
            </h3>
            {keyword && (
              <p className="text-xs text-slate-500 mt-0.5">
                Từ khóa tìm kiếm: "<span className="font-semibold text-slate-700">{keyword}</span>"
              </p>
            )}
            {bookType && (
              <p className="text-xs text-slate-500 mt-0.5">
                Đang lọc: <span className="font-semibold text-blue-700">{bookType === 'TEXT_BOOK' ? 'Sách Chữ' : 'Sách Giấy PDF'}</span>
              </p>
            )}
          </div>

          {/* Các nút bấm lọc nhanh */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {/* Lọc định dạng */}
            <button
              onClick={() => updateFilter({ bookType: '' })}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                !bookType ? 'bg-slate-800 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả định dạng
            </button>
            <button
              onClick={() => updateFilter({ bookType: 'TEXT_BOOK' })}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                bookType === 'TEXT_BOOK' ? 'bg-blue-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Sách chữ
            </button>
            <button
              onClick={() => updateFilter({ bookType: 'PAPER_SCANNED' })}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                bookType === 'PAPER_SCANNED' ? 'bg-amber-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Sách giấy PDF
            </button>

            {/* Sắp xếp */}
            <select
              value={sortBy}
              onChange={(e) => updateFilter({ sortBy: e.target.value })}
              className="px-2.5 py-1 bg-slate-100 border border-slate-300 rounded-lg text-slate-700 focus:outline-none text-xs"
            >
              <option value="viewCount">Lượt xem nhiều nhất</option>
              <option value="createdAt">Mới cập nhật</option>
              <option value="ratingAvg">Đánh giá cao nhất</option>
            </select>

            {isFiltering && (
              <button
                onClick={() => setSearchParams({})}
                className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 font-semibold hover:bg-red-100 transition"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Lọc theo thể loại dạng pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 scrollbar-none border-b border-slate-100 text-xs">
          <button
            onClick={() => updateFilter({ category: '' })}
            className={`px-2.5 py-0.5 rounded-full whitespace-nowrap transition ${
              !category ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả thể loại
          </button>
          {categories.map(c => (
            <button
              key={c.categoryId}
              onClick={() => updateFilter({ category: c.slug })}
              className={`px-2.5 py-0.5 rounded-full whitespace-nowrap transition ${
                category === c.slug ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Danh sách sách: Lưới 5-6 cột thu gọn tinh tế */}
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs sm:text-sm">
            Đang tải danh sách sách từ hệ thống...
          </div>
        ) : books.length === 0 ? (
          <div className="py-16 text-center">
            <div className="font-bold text-slate-700 text-sm sm:text-base mb-1">
              Không tìm thấy cuốn sách nào phù hợp
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Vui lòng thử tìm với từ khóa khác hoặc xóa bớt tiêu chí lọc.
            </p>
            <button
              onClick={() => setSearchParams({})}
              className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
            >
              Xem tất cả sách
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-3.5 pt-4">
            {books.map(b => (
              <BookCard key={b.bookId} book={b} />
            ))}
          </div>
        )}

        {/* Phân trang nhỏ gọn */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-6 border-t border-slate-100 mt-5 text-xs">
            <button
              disabled={page === 0}
              onClick={() => updateFilter({ page: (page - 1).toString() })}
              className="px-2.5 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100 font-semibold"
            >
              ← Trước
            </button>

            {Array.from({ length: totalPages }, (_, idx) => (
              <button
                key={idx}
                onClick={() => updateFilter({ page: idx.toString() })}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-bold transition ${
                  page === idx
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {idx + 1}
              </button>
            ))}

            <button
              disabled={page >= totalPages - 1}
              onClick={() => updateFilter({ page: (page + 1).toString() })}
              className="px-2.5 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100 font-semibold"
            >
              Sau →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
