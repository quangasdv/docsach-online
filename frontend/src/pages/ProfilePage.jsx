import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { uploadApi } from '../api/uploadApi';

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatarUrl || '');
      setAvatarBroken(false);
    }
  }, [user?.userId, user?.avatarUrl, user?.fullName, user?.bio]);

  if (!user) {
    return (
      <div className="py-20 text-center text-slate-500 text-sm">
        Vui lòng đăng nhập để xem thông tin tài khoản.
      </div>
    );
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileMessage({ type: 'error', text: 'Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WEBP, GIF).' });
      return;
    }

    setUploadingAvatar(true);
    setProfileMessage(null);
    try {
      const uploadRes = await uploadApi.uploadAvatar(file);
      if (uploadRes.success && uploadRes.data?.url) {
        const uploadedUrl = uploadRes.data.url;
        setAvatarUrl(uploadedUrl);
        setAvatarBroken(false);

        const saveRes = await authApi.updateProfile({
          fullName: fullName.trim() || user.fullName,
          bio: bio.trim(),
          avatarUrl: uploadedUrl,
        });
        if (saveRes.success && saveRes.data) {
          updateUser(saveRes.data);
          setProfileMessage({
            type: 'success',
            text:
              uploadRes.data.storage === 'CLOUDFLARE_R2'
                ? 'Đã tải ảnh đại diện lên Cloudflare R2 và lưu vào hồ sơ!'
                : 'Đã cập nhật ảnh đại diện thành công!',
          });
        }
      }
    } catch (err) {
      setProfileMessage({
        type: 'error',
        text: err.detail || err.message || 'Không thể tải ảnh đại diện lên máy chủ.',
      });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setProfileMessage(null);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim() || user.fullName,
        bio: bio.trim(),
        avatarUrl: '',
      });
      if (res.success && res.data) {
        setAvatarUrl('');
        setAvatarBroken(false);
        updateUser(res.data);
        setProfileMessage({ type: 'success', text: 'Đã gỡ ảnh đại diện khỏi hồ sơ.' });
      }
    } catch (err) {
      setProfileMessage({
        type: 'error',
        text: err.detail || err.message || 'Không thể gỡ ảnh đại diện.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMessage(null);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      if (res.success && res.data) {
        updateUser(res.data);
        setProfileMessage({ type: 'success', text: 'Cập nhật thông tin thành công!' });
      }
    } catch (err) {
      setProfileMessage({ type: 'error', text: err.detail || err.message || 'Cập nhật thất bại' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp' });
      return;
    }
    setPasswordLoading(true);
    setPasswordMessage(null);
    try {
      const res = await authApi.changePassword({
        oldPassword: currentPassword,
        newPassword,
      });
      if (res.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPasswordMessage({ type: 'success', text: 'Đổi mật khẩu thành công!' });
      }
    } catch (err) {
      const fieldMsg = err.fieldErrors ? Object.values(err.fieldErrors)[0] : null;
      setPasswordMessage({
        type: 'error',
        text: fieldMsg || err.detail || err.message || 'Mật khẩu hiện tại không đúng',
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 text-slate-800">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Hồ Sơ Cá Nhân & Bảo Mật
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Quản lý ảnh đại diện, thông tin tài khoản, tiểu sử và đổi mật khẩu bảo mật tài khoản
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Khối Cập nhật Hồ sơ */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Thông Tin Tài Khoản
            </h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-700">
              {user.role}
            </span>
          </div>

          {profileMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-semibold ${
                profileMessage.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              {profileMessage.text}
            </div>
          )}

          {/* Khối Ảnh đại diện */}
          <div className="flex items-center gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-300 bg-slate-900 text-white flex items-center justify-center font-bold text-lg shrink-0">
              {avatarUrl && !avatarBroken ? (
                <img
                  src={avatarUrl}
                  alt={fullName || user.username}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarBroken(true)}
                />
              ) : (
                <span>{getInitials(fullName || user.username)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900">Ảnh đại diện</div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  id="profileAvatarInput"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <label
                  htmlFor="profileAvatarInput"
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                    uploadingAvatar
                      ? 'bg-slate-200 text-slate-500 cursor-wait'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {uploadingAvatar ? 'Đang tải ảnh...' : 'Đổi ảnh đại diện'}
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={uploadingAvatar}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition disabled:opacity-50"
                  >
                    Gỡ ảnh
                  </button>
                )}
              </div>
              <div className="text-[11px] text-slate-500">
                JPG, PNG, WEBP hoặc GIF (tối đa 5MB, lưu trên Cloudflare R2).
              </div>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tên đăng nhập:</label>
              <input
                type="text"
                value={user.username}
                disabled
                className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Email:</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-slate-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Họ và tên hiển thị:</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Tiểu sử (Bio):</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Đôi lời giới thiệu về sở thích đọc sách của bạn..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={profileLoading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition disabled:opacity-50"
            >
              {profileLoading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </button>
          </form>
        </div>

        {/* Khối Đổi Mật Khẩu */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Đổi Mật Khẩu Bảo Mật
            </h2>
            <p className="text-xs text-slate-500">Mật khẩu cần tối thiểu 6 ký tự</p>
          </div>

          {passwordMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-semibold ${
                passwordMessage.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              {passwordMessage.text}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mật khẩu hiện tại:</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang dùng..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Mật khẩu mới:</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Xác nhận mật khẩu mới:</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Gõ lại mật khẩu mới..."
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={passwordLoading}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg transition disabled:opacity-50"
            >
              {passwordLoading ? 'Đang đổi...' : 'Cập Nhật Mật Khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
