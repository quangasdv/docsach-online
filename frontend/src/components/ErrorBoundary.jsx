import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Lỗi giao diện React bắt được:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-900">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
              !
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 mb-2">
              Đã Xảy Ra Sự Cố Hiển Thị Giao Diện
            </h1>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              Hệ thống đã tự động ngăn chặn tình trạng màn hình đen. Vui lòng thử tải lại trang hoặc bấm tổ hợp phím <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-slate-800 font-mono text-[11px]">Ctrl + F5</kbd> để làm mới bộ nhớ đệm (cache).
            </p>
            
            {this.state.error && (
              <div className="text-left bg-slate-100 p-3 rounded-lg text-xs font-mono text-red-700 overflow-x-auto mb-6 max-h-36">
                {this.state.error.toString()}
              </div>
            )}

            <div className="flex justify-center gap-3">
              <button
                onClick={this.handleReload}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
              >
                Tải lại Trang chủ
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition"
              >
                Làm mới (F5)
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
