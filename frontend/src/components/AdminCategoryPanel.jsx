import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi';

export default function AdminCategoryPanel({ onNotify }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCategories();
      if (res.success) setCategories(res.data || []);
    } catch (err) {
      setError(err.detail || err.message || 'Không thể tải danh sách thể loại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setName('');
    setDescription('');
    setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload = { name: name.trim(), description: description.trim() };
      if (editingId) {
        await adminApi.updateCategory(editingId, payload);
        onNotify?.('Đã cập nhật thể loại thành công.');
      } else {
        await adminApi.createCategory(payload);
        onNotify?.('Đã thêm thể loại mới.');
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.detail || err.message || 'Không thể lưu thể loại.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.categoryId);
    setName(c.name);
    setDescription(c.description || '');
    setError(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await adminApi.deleteCategory(deleteTarget.categoryId);
      onNotify?.(`Đã xóa thể loại "${deleteTarget.name}".`);
      setDeleteTarget(null);
      if (editingId === deleteTarget.categoryId) resetForm();
      load();
    } catch (err) {
      setDeleteError(err.detail || err.message || 'Không thể xóa thể loại.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">{error}</div>
      )}

      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="pb-2 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Quản Lý Thể Loại Sách ({categories.length})</h3>
          <p className="text-slate-500 mt-0.5">
            Thể loại hiển thị trong bộ lọc kho sách và trong form tạo/sửa sách. Thể loại đang có sách không thể xóa.
          </p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {editingId ? 'Sửa tên thể loại' : 'Tên thể loại mới'} *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Tiên hiệp, Trinh thám..."
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Mô tả (không bắt buộc)</label>
            <input
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn về thể loại..."
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
              >
                Hủy sửa
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg"
            >
              {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Thêm thể loại'}
            </button>
          </div>
        </form>

        {loading ? (
          <p className="text-slate-400 italic">Đang tải...</p>
        ) : categories.length === 0 ? (
          <p className="text-slate-400 italic">Chưa có thể loại nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-3 font-semibold">Tên thể loại</th>
                  <th className="py-2 pr-3 font-semibold">Slug</th>
                  <th className="py-2 pr-3 font-semibold">Mô tả</th>
                  <th className="py-2 pr-3 font-semibold text-center">Số sách</th>
                  <th className="py-2 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.categoryId} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2 pr-3 font-bold text-slate-800">{c.name}</td>
                    <td className="py-2 pr-3 text-slate-500 font-mono">{c.slug}</td>
                    <td className="py-2 pr-3 text-slate-600 max-w-xs truncate" title={c.description || ''}>
                      {c.description || '—'}
                    </td>
                    <td className="py-2 pr-3 text-center font-semibold">{c.bookCount}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="px-2 py-1 mr-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold rounded"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDeleteError(null); setDeleteTarget(c); }}
                        className="px-2 py-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-semibold rounded"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-6 shadow-xl space-y-4 text-sm">
            <h3 className="font-bold text-slate-900 text-base">Xóa thể loại?</h3>
            <p className="text-slate-600 leading-relaxed">
              Thể loại <span className="font-bold text-slate-900">"{deleteTarget.name}"</span> sẽ bị xóa khỏi hệ thống.
            </p>
            {deleteError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{deleteError}</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa thể loại'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
