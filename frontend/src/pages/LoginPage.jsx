import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!usernameOrEmail.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authApi.login({
        usernameOrEmail: usernameOrEmail.trim(),
        password,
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
      console.error('Lỗi đăng nhập:', err);
      setError(err.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 shadow-md w-full max-w-md space-y-6 text-slate-800">
        <div className="text-center space-y-2">
          <div className="font-extrabold text-blue-700 text-lg">
            ĐỌC SÁCH ONLINE
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Đăng Nhập Tài Khoản
          </h2>
          <p className="text-xs text-slate-500">
            Truy cập tủ sách cá nhân, tính năng AI và tương tác đánh giá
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
              Tên đăng nhập hoặc Email:
            </label>
            <input
              type="text"
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              placeholder="admin, reader1, author1 hoặc email..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">
                Mật khẩu:
              </label>
              <Link to="/forgot-password" className="text-blue-600 hover:underline font-semibold text-[11px]">
                Quên mật khẩu?
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50 text-xs"
          >
            {loading ? 'Đang xác thực...' : 'Đăng Nhập'}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="text-blue-600 hover:underline font-bold">
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
