import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/about-page.css';

const READER_MODES = {
  text: {
    label: 'Sách chữ số hóa',
    meta: 'Bản đọc chữ tùy biến',
    img: '/images/about-screens/screen-read-1727-desktop.png',
    width: 2000,
    height: 1250,
    alt: 'Màn hình trình đọc Sách chữ trên DocSachOnline ở chế độ giấy cũ kèm thanh chỉnh cỡ chữ và phông chữ',
    caption: 'Tùy chỉnh cỡ chữ, phông chữ, giãn dòng, nền giấy và tự lưu chương đang đọc.',
    to: '/?bookType=TEXT_BOOK',
    linkLabel: 'Mở kho sách chữ',
  },
  pdf: {
    label: 'Sách giấy PDF',
    meta: 'Bản scan nguyên trang',
    img: '/images/about-screens/screen-read-2022-desktop.png',
    width: 2240,
    height: 1400,
    alt: 'Màn hình trình xem Sách giấy scan PDF trên DocSachOnline hiển thị trang in nguyên bản và mục lục trang thu nhỏ',
    caption: 'Giữ trọn 100% bố cục in, bìa sách, hình minh họa cùng thu phóng mượt mà.',
    to: '/?bookType=PAPER_SCANNED',
    linkLabel: 'Mở kho sách giấy PDF',
  },
};

const FORMAT_SPECS = [
  {
    criterion: 'Bố cục hiển thị',
    text: 'Chia chương rõ ràng, cho phép đổi cỡ chữ, phông chữ, giãn dòng và căn lề trang theo mắt đọc.',
    pdf: 'Giữ trọn 100% bìa sách, hình minh họa, bản vẽ và dàn trang của ấn phẩm giấy gốc.',
    hasPercent: true,
  },
  {
    criterion: 'Giao diện đọc',
    text: 'Ba chế độ nền Sáng, Tối và Màu giấy cũ giúp đọc liên tục lâu mà không mỏi mắt.',
    pdf: 'Trình xem PDF hỗ trợ phóng to, thu nhỏ, xem mục lục trang thu nhỏ và lật trang mượt.',
    hasPercent: false,
  },
  {
    criterion: 'Thông tin & tiến độ',
    text: 'Tự động lưu lại chương đang đọc dở theo từng tài khoản để đọc tiếp trên mọi thiết bị.',
    pdf: 'Gắn đầy đủ Tác giả gốc, Nhà xuất bản gốc và Năm xuất bản cho từng bản in.',
    hasPercent: false,
  },
  {
    criterion: 'Hiệu năng tải trang',
    text: 'Tải nhanh từng chương văn bản nhẹ, thuận tiện đánh giá sao và trao đổi bình luận.',
    pdf: 'Tải tệp PDF phân đoạn giúp mở trang tức thì và tiết kiệm băng thông mạng.',
    hasPercent: false,
  },
];

export default function AboutPage() {
  const [readerMode, setReaderMode] = useState('text');
  const activeScreen = READER_MODES[readerMode];

  return (
    <>
      {/* 1. Hero (Marquee Hero · Counter posture) */}
      <section className="about-hero" aria-labelledby="about-hero-heading">
        <div className="about-container">
          <div className="about-hero__grid">
            <div className="about-hero__copy">
              <h1 id="about-hero-heading" className="about-hero__title">
                {'Đọc sách\u00A0chữ và sách\u00A0giấy in.'}
              </h1>
              <p className="about-hero__lead">
                Chỉnh cỡ chữ khi đọc hoặc mở bản scan PDF nguyên gốc.
              </p>
              <div className="about-hero__actions">
                <Link to="/" className="ink-btn ink-btn--primary">
                  Khám phá tủ sách
                </Link>
                <Link to="/ai/search" className="ink-btn">
                  Trải nghiệm AI
                </Link>
              </div>
            </div>

            <div className="about-counter">
              <div className="about-counter__bar">
                <div className="about-counter__tabs" role="tablist" aria-label="Xem trước hai định dạng đọc">
                  <button
                    type="button"
                    role="tab"
                    id="tab-reader-text"
                    aria-selected={readerMode === 'text'}
                    aria-controls="panel-reader-preview"
                    className="about-counter__tab"
                    onClick={() => setReaderMode('text')}
                  >
                    Sách chữ số hóa
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-reader-pdf"
                    aria-selected={readerMode === 'pdf'}
                    aria-controls="panel-reader-preview"
                    className="about-counter__tab"
                    onClick={() => setReaderMode('pdf')}
                  >
                    Sách giấy PDF
                  </button>
                </div>
                <span className="about-counter__meta">{activeScreen.meta}</span>
              </div>

              <div
                id="panel-reader-preview"
                role="tabpanel"
                aria-labelledby={readerMode === 'text' ? 'tab-reader-text' : 'tab-reader-pdf'}
              >
                <figure
                  className="about-screen"
                  data-slot="hero-reader"
                  data-kind="product"
                  data-alt={activeScreen.alt}
                >
                  <img
                    src={activeScreen.img}
                    width={activeScreen.width}
                    height={activeScreen.height}
                    alt={activeScreen.alt}
                    fetchPriority="high"
                  />
                </figure>
              </div>

              <div className="about-counter__foot">
                <p className="about-counter__caption">{activeScreen.caption}</p>
                <Link to={activeScreen.to} className="ink-link">
                  {activeScreen.linkLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Dual Format Spec Matrix (Ink 4-row Comparison Table on --color-paper-2) */}
      <section className="about-section--formats" aria-labelledby="about-formats-heading">
        <div className="about-container">
          <div className="about-head--stack">
            <h2 id="about-formats-heading" className="about-head__title">
              Sách chữ và bản scan PDF
            </h2>
            <p className="about-head__lead">
              Mỗi định dạng giữ đúng cấu trúc đọc riêng, từ tùy biến chữ đến trang in nguyên bản.
            </p>
          </div>

          <div className="about-table-wrap">
            <table className="about-formats-table">
              <thead>
                <tr>
                  <th scope="col">Tiêu chí</th>
                  <th scope="col">Sách chữ số hóa</th>
                  <th scope="col">Sách giấy scan PDF</th>
                </tr>
              </thead>
              <tbody>
                {FORMAT_SPECS.map((row) => (
                  <tr key={row.criterion}>
                    <th scope="row" className="about-formats-table__criterion">
                      {row.criterion}
                    </th>
                    <td data-label="Sách chữ số hóa">{row.text}</td>
                    <td data-label="Sách giấy scan PDF">
                      {row.hasPercent ? (
                        <>
                          Giữ trọn <span className="num">100%</span> bìa sách, hình minh họa, bản vẽ và dàn trang của ấn phẩm giấy gốc.
                        </>
                      ) : (
                        row.pdf
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="about-formats-foot">
            <span className="about-formats-foot__label">Mở danh mục</span>
            <div>
              <Link to="/?bookType=TEXT_BOOK" className="ink-link">
                Mở kho sách chữ
              </Link>
            </div>
            <div>
              <Link to="/?bookType=PAPER_SCANNED" className="ink-link">
                Mở kho sách giấy PDF
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. AI Tools Catalogue (Asymmetric 4:8 Split + Ink Ruled Rows on --color-paper) */}
      <section className="about-section--ai" aria-labelledby="about-ai-heading">
        <div className="about-container">
          <div className="about-ai-layout">
            <div className="about-ai-layout__head">
              <h2 id="about-ai-heading" className="about-head__title">
                Gemini AI, OCR và ghép PDF
              </h2>
              <p className="about-head__lead">
                Hỗ trợ độc giả tìm sách theo ngữ nghĩa và giúp tác giả số hóa bản in. Mở nhanh mọi lúc từ nút Tính năng AI ở góc dưới bên phải.
              </p>
            </div>

            <ul className="about-ai-list">
              <li className="about-ai-row">
                <div className="about-ai-row__body">
                  <div className="about-ai-row__top">
                    <h3 className="about-ai-row__title">Tìm sách Gemini AI</h3>
                    <span className="about-ai-row__audience">Độc giả và tác giả</span>
                  </div>
                  <p className="about-ai-row__desc">
                    Nhập mô tả tự nhiên như “sách về triết học phương đông” để hệ thống gợi ý tác phẩm phù hợp kèm giải thích.
                  </p>
                </div>
                <div className="about-ai-row__action">
                  <Link to="/ai/search" className="ink-link">
                    Thử tra cứu AI
                  </Link>
                </div>
              </li>

              <li className="about-ai-row">
                <div className="about-ai-row__body">
                  <div className="about-ai-row__top">
                    <h3 className="about-ai-row__title">Bóc tách AI OCR</h3>
                    <span className="about-ai-row__audience">Tác giả biên tập</span>
                  </div>
                  <p className="about-ai-row__desc">
                    Nhận diện chữ tiếng Việt từ ảnh chụp trang sách in có bố cục phức tạp để rà soát và lưu thẳng thành chương.
                  </p>
                </div>
                <div className="about-ai-row__action">
                  <Link to="/ai/ocr" className="ink-link">
                    Mở công cụ OCR
                  </Link>
                </div>
              </li>

              <li className="about-ai-row">
                <div className="about-ai-row__body">
                  <div className="about-ai-row__top">
                    <h3 className="about-ai-row__title">Ghép ảnh thành PDF</h3>
                    <span className="about-ai-row__audience">Tác giả và quản trị</span>
                  </div>
                  <p className="about-ai-row__desc">
                    Tải nhiều trang chụp rời, sắp xếp lại thứ tự trang và xuất thành một tệp PDF hoàn chỉnh để xuất bản.
                  </p>
                </div>
                <div className="about-ai-row__action">
                  <Link to="/ai/merge-pdf" className="ink-link">
                    Ghép ảnh sang PDF
                  </Link>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
