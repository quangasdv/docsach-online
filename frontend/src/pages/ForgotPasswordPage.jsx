import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  // Bước 1: Nhận mã qua email | Bước 2: Nhập mã + mật khẩu mới | Bước 3: Hoàn tất
  const [step, setStep] = useState(1);
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [code, setCode] = useState('');
  const [info, setInfo] = useState(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // BƯỚC 1: GỬI MÃ XÁC NHẬN TỚI EMAIL CỦA TÀI KHOẢN
  const handleVerifyAccount = async (e) => {
    e.preventDefault();
    if (!emailOrUsername.trim()) {
      setError('Vui lòng nhập Tên đăng nhập hoặc Email của bạn.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authApi.forgotPassword({
        emailOrUsername: emailOrUsername.trim(),
      });

      if (res.success) {
        setInfo(res.message);
        setStep(2);
      } else {
        setError(res.message || 'Không thể gửi mã xác nhận.');
      }
    } catch (err) {
      console.error('Lỗi gửi mã xác nhận:', err);
      setError(err.message || 'Không thể gửi mã xác nhận. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // BƯỚC 2: HỘP THOẠI THIẾT LẬP MẬT KHẨU MỚI
  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Mã xác nhận gồm 6 chữ số.');
      return;
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      setError('Mật khẩu mới phải từ 6 ký tự trở lên.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu mới và xác nhận mật khẩu không trùng khớp.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authApi.resetPassword({
        emailOrUsername: emailOrUsername.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      });

      if (res.success) {
        setStep(3);
      } else {
        setError(res.message || 'Đặt lại mật khẩu thất bại.');
      }
    } catch (err) {
      console.error('Lỗi đặt lại mật khẩu:', err);
      setError(err.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.');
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
            Khôi Phục Mật Khẩu
          </h2>
          <p className="text-xs text-slate-500">
            {step === 1 && 'Bước 1: Nhận mã xác nhận qua email'}
            {step === 2 && 'Bước 2: Nhập mã xác nhận và mật khẩu mới'}
            {step === 3 && 'Hoàn tất đặt lại mật khẩu'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
            {error}
          </div>
        )}

        {/* BƯỚC 1: XÁC THỰC TÀI KHOẢN (BẮT BUỘC NHẬP ĐÚNG MỚI QUA ĐƯỢC BƯỚC 2) */}
        {step === 1 && (
          <form onSubmit={handleVerifyAccount} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tên đăng nhập hoặc Email:
              </label>
              <input
                type="text"
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập hoặc email đã đăng ký..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50 text-xs"
            >
              {loading ? 'Đang gửi mã...' : 'Gửi Mã Xác Nhận'}
            </button>
          </form>
        )}

        {/* BƯỚC 2: HỘP THOẠI MẬT KHẨU MỚI (CHỈ XUẤT HIỆN KHI BƯỚC 1 XÁC THỰC THÀNH CÔNG) */}
        {step === 2 && (
          <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
              {info}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mã xác nhận (6 chữ số trong email):
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="______"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-sm tracking-[0.4em] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mật khẩu mới (tối thiểu 6 ký tự):
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Xác nhận mật khẩu mới:
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError(null);
                }}
                className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition text-xs"
              >
                Quay lại
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-2/3 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50 text-xs"
              >
                {loading ? 'Đang cập nhật...' : 'Đặt Lại Mật Khẩu'}
              </button>
            </div>
          </form>
        )}

        {/* BƯỚC 3: THÔNG BÁO HOÀN TẤT THÀNH CÔNG */}
        {step === 3 && (
          <div className="text-center space-y-4 py-4 text-xs">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-medium space-y-2">
              <div className="text-sm font-bold text-emerald-900">
                Đặt lại mật khẩu thành công
              </div>
              <p>
                Mật khẩu cho tài khoản <strong>{emailOrUsername}</strong> đã được cập nhật thành công vào hệ thống. Bạn có thể sử dụng mật khẩu mới để đăng nhập ngay bây giờ.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition text-xs"
            >
              Chuyển Đến Trang Đăng Nhập
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
          Nhớ lại mật khẩu?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-bold">
            Quay lại Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
