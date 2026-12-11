import React, { useRef, useState, useEffect } from 'react';

/**
 * RichTextEditor - Trình soạn thảo văn bản giàu tính năng chuẩn mực
 * Hỗ trợ định dạng in đậm, in nghiêng, gạch chân, tiêu đề, danh sách, đoạn văn
 */
export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Nhập nội dung văn bản có định dạng tại đây...',
  minHeight = '240px',
}) {
  const editorRef = useRef(null);
  const [activeTab, setActiveTab] = useState('edit'); // 'edit' hoặc 'preview'
  const isUpdatingRef = useRef(false);

  // Đồng bộ nội dung value từ ngoài vào editorRef khi không đang gõ
  useEffect(() => {
    if (editorRef.current && !isUpdatingRef.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '';
      }
    }
  }, [value, activeTab]);

  const handleInput = () => {
    if (editorRef.current && onChange) {
      isUpdatingRef.current = true;
      const html = editorRef.current.innerHTML;
      onChange(html);
      setTimeout(() => {
        isUpdatingRef.current = false;
      }, 50);
    }
  };

  const execCmd = (command, val = null) => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand(command, false, val);
      handleInput();
    }
  };

  // Dán dưới dạng văn bản thuần (bỏ style rác từ Word/web), mỗi dòng thành 1 đoạn
  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = text
      .split(/\r?\n+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `<p>${esc(l)}</p>`)
      .join('');
    document.execCommand('insertHTML', false, html);
    handleInput();
  };

  // Tính số từ sơ bộ
  const getWordCount = () => {
    if (!value) return 0;
    const text = value.replace(/<[^>]*>/g, ' ').trim();
    return text ? text.split(/\s+/).length : 0;
  };

  return (
    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-xs focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition">
      {/* Thanh công cụ định dạng (Formatting Toolbar) - Typography Phẳng không icon */}
      <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => execCmd('bold')}
            className="px-2.5 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold text-slate-900"
            title="In đậm (Ctrl+B)"
          >
            Đậm (B)
          </button>

          <button
            type="button"
            onClick={() => execCmd('italic')}
            className="px-2.5 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded italic font-semibold text-slate-800"
            title="In nghiêng (Ctrl+I)"
          >
            Nghiêng (I)
          </button>

          <button
            type="button"
            onClick={() => execCmd('underline')}
            className="px-2.5 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded underline font-medium text-slate-800"
            title="Gạch chân (Ctrl+U)"
          >
            Gạch chân (U)
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1"></span>

          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<h2>')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold text-slate-800 text-[11px]"
            title="Tiêu đề lớn"
          >
            Tiêu đề 2
          </button>

          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<h3>')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded font-semibold text-slate-800 text-[11px]"
            title="Tiêu đề phụ"
          >
            Tiêu đề 3
          </button>

          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<p>')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded font-normal text-slate-700 text-[11px]"
            title="Đoạn văn bình thường"
          >
            Đoạn văn
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1"></span>

          <button
            type="button"
            onClick={() => execCmd('insertUnorderedList')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded text-slate-700 text-[11px]"
            title="Danh sách dấu đầu dòng"
          >
            • Danh sách
          </button>

          <button
            type="button"
            onClick={() => execCmd('insertOrderedList')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded text-slate-700 text-[11px]"
            title="Danh sách số"
          >
            1. Số thứ tự
          </button>

          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<blockquote>')}
            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-300 rounded text-slate-700 text-[11px]"
            title="Trích dẫn đoạn văn"
          >
            “ Trích dẫn
          </button>

          <button
            type="button"
            onClick={() => execCmd('removeFormat')}
            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-600 text-[11px]"
            title="Xóa bỏ định dạng đoạn đã chọn"
          >
            Tẩy định dạng
          </button>
        </div>

        {/* Tab Chuyển đổi Soạn Thảo / Xem Trước */}
        <div className="flex items-center space-x-1 border border-slate-300 rounded-lg p-0.5 bg-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`px-3 py-1 rounded font-semibold transition ${
              activeTab === 'edit' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Soạn thảo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1 rounded font-semibold transition ${
              activeTab === 'preview' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Xem trước
          </button>
        </div>
      </div>

      {/* Vùng Nhập Liệu / Xem Trước */}
      {activeTab === 'edit' ? (
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onBlur={handleInput}
          onPaste={handlePaste}
          data-placeholder={placeholder}
          style={{ minHeight }}
          className="p-4 focus:outline-none text-slate-800 text-sm leading-relaxed overflow-y-auto empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none rte-content max-w-none"
        />
      ) : (
        <div
          style={{ minHeight }}
          className="p-4 bg-slate-50 text-slate-800 text-sm leading-relaxed overflow-y-auto border-t border-slate-100 rte-content max-w-none"
        >
          {value ? (
            <div dangerouslySetInnerHTML={{ __html: value }} />
          ) : (
            <p className="text-slate-400 italic">Chưa có nội dung để xem trước.</p>
          )}
        </div>
      )}

      {/* Chân thanh soạn thảo: Thống kê số từ */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-1.5 flex items-center justify-between text-[11px] text-slate-500">
        <span>Hỗ trợ định dạng in đậm, in nghiêng, tiêu đề và dán văn bản trực tiếp</span>
        <span className="font-mono font-semibold text-slate-700">
          {getWordCount()} từ • {value ? value.replace(/<[^>]*>/g, '').length : 0} ký tự
        </span>
      </div>
    </div>
  );
}
