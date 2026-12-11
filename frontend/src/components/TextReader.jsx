import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const READER_PREFS_KEY = 'docsach_text_reader_prefs';
const VALID_FONTS = ['sans', 'serif', 'mono'];
const VALID_THEMES = ['light', 'sepia', 'white', 'dark'];
const VALID_LINES = ['normal', 'relaxed', 'loose'];

function loadReaderPrefs() {
  try {
    const raw = localStorage.getItem(READER_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      fontSize:
        typeof parsed.fontSize === 'number' && parsed.fontSize >= 14 && parsed.fontSize <= 32
          ? parsed.fontSize
          : 19,
      fontFamily: VALID_FONTS.includes(parsed.fontFamily) ? parsed.fontFamily : 'sans',
      theme: VALID_THEMES.includes(parsed.theme) ? parsed.theme : 'light',
      lineHeight: VALID_LINES.includes(parsed.lineHeight) ? parsed.lineHeight : 'relaxed',
    };
  } catch {
    return null;
  }
}

function htmlToPlainText(raw) {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  const container = document.createElement('div');
  container.innerHTML = raw
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n');
  return (container.textContent || container.innerText || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function TextReader({
  chapter,
  bookTitle,
  allowDownload,
  prevChapterId,
  nextChapterId,
  onNavigateChapter,
  onSaveProgress,
}) {
  const initialPrefs = useRef(loadReaderPrefs());

  const [fontSize, setFontSize] = useState(initialPrefs.current?.fontSize ?? 19);
  const [fontFamily, setFontFamily] = useState(initialPrefs.current?.fontFamily ?? 'sans');
  const [theme, setTheme] = useState(initialPrefs.current?.theme ?? 'light');
  const [lineHeight, setLineHeight] = useState(initialPrefs.current?.lineHeight ?? 'relaxed');
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(0);
  const lastSavedProgressRef = useRef(null);
  const saveTimerRef = useRef(null);

  // Lưu tự động mọi tùy chỉnh trình đọc vào localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        READER_PREFS_KEY,
        JSON.stringify({ fontSize, fontFamily, theme, lineHeight })
      );
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, [fontSize, fontFamily, theme, lineHeight]);

  // Reset tracker khi đổi chương
  useEffect(() => {
    lastSavedProgressRef.current = null;
    setProgress(0);
  }, [chapter?.chapterId]);

  // Theo dõi tiến độ cuộn trang
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const currentProgress = Math.min(100, Math.max(0, Math.round((window.scrollY / totalHeight) * 100)));
        setProgress(currentProgress);
        if (onSaveProgress && currentProgress % 10 === 0 && lastSavedProgressRef.current !== currentProgress) {
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          saveTimerRef.current = setTimeout(() => {
            lastSavedProgressRef.current = currentProgress;
            onSaveProgress(currentProgress);
          }, 200);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [chapter, onSaveProgress]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleDownloadChapter = () => {
    const plain = htmlToPlainText(chapter?.contentText || '');
    const chapterTitle = chapter?.title || `Chương ${chapter?.chapterNumber || 1}`;
    const fullText = `${bookTitle}\n${chapterTitle}\n${'='.repeat(40)}\n\n${plain}\n`;
    const blob = new Blob(['\uFEFF', fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = `${bookTitle}-${chapterTitle}`
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 80);
    a.download = `${safeName || 'chuong_sach'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const isDark = theme === 'dark';

  const themeClasses = {
    light: 'bg-slate-50 text-slate-900 selection:bg-blue-100',
    white: 'bg-white text-slate-950 selection:bg-slate-200',
    sepia: 'bg-[#fcf8ed] text-[#433422] selection:bg-[#ecdcb9]',
    dark: 'bg-[#141518] text-[#e6e7eb] selection:bg-sky-800 selection:text-white',
  };

  const fontClasses = {
    sans: 'font-sans',
    serif: 'font-serif',
    mono: 'font-mono',
  };

  const lineClasses = {
    normal: 'leading-normal',
    relaxed: 'leading-relaxed',
    loose: 'leading-loose',
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${themeClasses[theme]} flex flex-col`}>
      {/* Thanh tiến độ đọc trên đỉnh màn hình */}
      <div className={`fixed top-0 left-0 right-0 h-1 z-50 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
        <div
          className="h-full bg-blue-500 transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Thanh điều khiển trên cùng */}
      <header
        className={`sticky top-0 z-40 backdrop-blur border-b px-4 py-3 shadow-sm transition-colors ${
          isDark
            ? 'bg-[#1c1e24]/95 border-slate-700 text-slate-100'
            : 'bg-white/95 border-slate-200 text-slate-800'
        }`}
      >
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 truncate min-w-0">
            <Link to="/" className={`hover:underline font-bold ${isDark ? 'text-sky-400' : 'text-blue-600'}`}>
              Trang chủ
            </Link>
            <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>/</span>
            <span className={`font-bold truncate ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{bookTitle}</span>
            <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>/</span>
            <span className={`font-semibold truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {chapter?.title || `Chương ${chapter?.chapterNumber}`}
            </span>
          </div>

          {/* Công cụ Tùy chỉnh */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-mono font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {progress}%
            </span>

            {allowDownload && chapter?.contentText && (
              <button
                type="button"
                onClick={handleDownloadChapter}
                className={`px-3 py-1.5 rounded-lg border font-semibold transition ${
                  isDark
                    ? 'border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-100'
                    : 'border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700'
                }`}
              >
                Tải chương (.txt)
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition ${
                isDark
                  ? 'border-slate-600 hover:bg-slate-800 text-slate-100'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
              }`}
            >
              Cài đặt đọc
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className={`px-3 py-1.5 rounded-lg border font-semibold transition ${
                isDark
                  ? 'border-slate-600 hover:bg-slate-800 text-slate-100'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
              }`}
            >
              {isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            </button>
          </div>
        </div>

        {/* Khung tùy chỉnh cài đặt đọc (tự lưu localStorage) */}
        {showSettings && (
          <div
            className={`max-w-4xl mx-auto mt-3 p-4 border rounded-xl shadow-md grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs ${
              isDark
                ? 'bg-[#23262e] border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            {/* Cỡ chữ */}
            <div>
              <div className="font-bold mb-1.5">Cỡ chữ: {fontSize}px</div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setFontSize(Math.max(14, fontSize - 2))}
                  className={`px-2.5 py-1 border rounded font-bold ${
                    isDark ? 'bg-slate-800 border-slate-600 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => setFontSize(Math.min(32, fontSize + 2))}
                  className={`px-2.5 py-1 border rounded font-bold ${
                    isDark ? 'bg-slate-800 border-slate-600 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  A+
                </button>
              </div>
            </div>

            {/* Màu nền (Sáng, Vàng giấy, Trắng tinh, Tối) */}
            <div>
              <div className="font-bold mb-1.5">Màu nền:</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'light', label: 'Sáng', cls: 'bg-slate-50 text-slate-900' },
                  { id: 'sepia', label: 'Vàng giấy', cls: 'bg-[#fcf8ed] text-[#433422]' },
                  { id: 'white', label: 'Trắng tinh', cls: 'bg-white text-slate-950' },
                  { id: 'dark', label: 'Tối', cls: 'bg-[#141518] text-slate-100' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`px-2 py-1 rounded border text-[11px] font-semibold ${opt.cls} ${
                      theme === opt.id ? 'ring-2 ring-blue-500 border-blue-500 font-bold' : 'border-slate-400/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Phông chữ */}
            <div>
              <div className="font-bold mb-1.5">Phông chữ:</div>
              <div className="flex items-center space-x-1.5">
                {['sans', 'serif', 'mono'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFontFamily(f)}
                    className={`px-2 py-1 rounded border text-[11px] capitalize ${
                      fontFamily === f
                        ? 'border-blue-500 bg-blue-600 text-white font-bold'
                        : isDark
                        ? 'border-slate-600 bg-slate-800 text-slate-200'
                        : 'border-slate-300 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Giãn dòng */}
            <div>
              <div className="font-bold mb-1.5">Giãn dòng:</div>
              <div className="flex items-center space-x-1.5">
                {[
                  { id: 'normal', name: 'Vừa' },
                  { id: 'relaxed', name: 'Rộng' },
                  { id: 'loose', name: 'Thoáng' },
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLineHeight(l.id)}
                    className={`px-2 py-1 rounded border text-[11px] ${
                      lineHeight === l.id
                        ? 'border-blue-500 bg-blue-600 text-white font-bold'
                        : isDark
                        ? 'border-slate-600 bg-slate-800 text-slate-200'
                        : 'border-slate-300 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Vùng nội dung đọc chính */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-5 sm:px-8 py-10">
        <div className={`text-center pb-8 border-b mb-8 ${isDark ? 'border-slate-700' : 'border-slate-200/60'}`}>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {chapter?.title || `Chương ${chapter?.chapterNumber}`}
          </h1>
          <div className={`text-xs mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Tác phẩm: <strong className={isDark ? 'text-slate-200' : 'text-slate-700'}>{bookTitle}</strong> • {chapter?.viewCount || 0} lượt đọc
          </div>
        </div>

        {/* Nội dung chương sách */}
        <div
          className={`${fontClasses[fontFamily]} ${lineClasses[lineHeight]} text-justify`}
          style={{ fontSize: `${fontSize}px` }}
        >
          {chapter?.contentText ? (
            /<[a-z][\s\S]*>/i.test(chapter.contentText) ? (
              <div
                className="rte-content"
                dangerouslySetInnerHTML={{ __html: chapter.contentText }}
              />
            ) : (
              <div className="space-y-5">
                {chapter.contentText
                  .split(/\r?\n+/)
                  .map((p) => p.trim())
                  .filter((p) => p.length > 0)
                  .map((para, idx) => (
                    <p key={idx} className="leading-relaxed">
                      {para}
                    </p>
                  ))}
              </div>
            )
          ) : (
            <div className={`py-12 text-center italic text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              Nội dung chương này đang được số hóa cập nhật...
            </div>
          )}
        </div>

        {/* Thanh chuyển chương cuối bài */}
        <div className={`mt-12 pt-6 border-t flex items-center justify-between text-xs ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
          {prevChapterId ? (
            <button
              type="button"
              onClick={() => onNavigateChapter(prevChapterId)}
              className={`px-4 py-2 border font-bold rounded-lg transition ${
                isDark
                  ? 'bg-slate-800 border-slate-600 hover:bg-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
              }`}
            >
              ← Chương trước
            </button>
          ) : (
            <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>Đây là chương đầu</span>
          )}

          <span className={`font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Tiến độ: {progress}%
          </span>

          {nextChapterId ? (
            <button
              type="button"
              onClick={() => onNavigateChapter(nextChapterId)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition"
            >
              Chương tiếp theo →
            </button>
          ) : (
            <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>Đã hết sách</span>
          )}
        </div>
      </main>
    </div>
  );
}
