import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    try {
      const res = await authApi.register({
        username: username.trim(),
        email: email.trim(),
        password,
        fullName: fullName.trim(),
      });

      if (res.success && res.data) {
        const token = res.data.token;
        const userObj = res.data.user || {
          userId: res.data.userId,
          username: res.data.username,
          email: res.data.email,
          fullName: res.data.fullName,
          role: res.data.role,
          avatarUrl: res.data.avatarUrl,
        };
        login(token, userObj);
        navigate('/');
      }
    } catch (err) {
      console.error('Lỗi đăng ký:', err);
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      } else {
        setError(err.message || 'Không thể đăng ký tài khoản. Vui lòng kiểm tra lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 shadow-md w-full max-w-md space-y-6 text-slate-800">
        <div className="text-center space-y-2">
          <div className="font-extrabold text-blue-700 text-lg">
            ĐỌC SÁCH ONLINE
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Tạo Tài Khoản Mới
          </h2>
          <p className="text-xs text-slate-500">
            Đăng ký để sở hữu tủ sách cá nhân và sử dụng các công cụ AI
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Tên tài khoản (Username):
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="nguyenvana, docgia2026..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
            {fieldErrors.username && (
              <p className="text-red-500 text-[11px] mt-1">{fieldErrors.username}</p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Địa chỉ Email:
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
            {fieldErrors.email && (
              <p className="text-red-500 text-[11px] mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Họ và tên hiển thị:
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Mật khẩu:
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
            {fieldErrors.password && (
              <p className="text-red-500 text-[11px] mt-1">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50 text-xs"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Đăng Ký Tài Khoản'}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-bold">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
