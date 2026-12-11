import React, { useEffect, useState } from 'react';
import { originalMetadataApi } from '../api/originalMetadataApi';
import { notificationApi } from '../api/notificationApi';

export default function AdminMetadataPanel({ onNotify }) {
  // --- Tác giả gốc ---
  const [authors, setAuthors] = useState([]);
  const [authorKeyword, setAuthorKeyword] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorBio, setAuthorBio] = useState('');
  const [editingAuthorId, setEditingAuthorId] = useState(null);

  // --- Nhà xuất bản gốc ---
  const [publishers, setPublishers] = useState([]);
  const [pubKeyword, setPubKeyword] = useState('');
  const [pubName, setPubName] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [editingPubId, setEditingPubId] = useState(null);

  // --- Gửi thông báo hệ thống ---
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastContent, setBroadcastContent] = useState('');
  const [broadcastLink, setBroadcastLink] = useState('/');
  const [broadcasting, setBroadcasting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAll = async (aKw = authorKeyword, pKw = pubKeyword) => {
    setLoading(true);
    setError(null);
    try {
      const [aRes, pRes] = await Promise.all([
        originalMetadataApi.getAuthors(aKw),
        originalMetadataApi.getPublishers(pKw),
      ]);
      if (aRes?.success) setAuthors(aRes.data || []);
      if (pRes?.success) setPublishers(pRes.data || []);
    } catch (err) {
      setError(err.detail || err.message || 'Không thể tải danh mục tác giả và nhà xuất bản gốc.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll('', '');
  }, []);

  const handleSaveAuthor = async (e) => {
    e.preventDefault();
    if (!authorName.trim()) return;
    setError(null);
    try {
      if (editingAuthorId) {
        await originalMetadataApi.updateAuthor(editingAuthorId, {
          name: authorName.trim(),
          bio: authorBio.trim(),
        });
        onNotify?.('Đã cập nhật Tác giả gốc thành công.');
      } else {
        await originalMetadataApi.createAuthor({
          name: authorName.trim(),
          bio: authorBio.trim(),
        });
        onNotify?.('Đã thêm Tác giả gốc mới vào danh mục.');
      }
      setAuthorName('');
      setAuthorBio('');
      setEditingAuthorId(null);
      loadAll();
    } catch (err) {
      setError(err.detail || err.message || 'Không thể lưu tác giả gốc.');
    }
  };

  const handleDeleteAuthor = async (author) => {
    if (!window.confirm(`Xóa tác giả gốc "${author.name}" khỏi danh mục?`)) return;
    setError(null);
    try {
      await originalMetadataApi.deleteAuthor(author.originalAuthorId);
      onNotify?.(`Đã xóa tác giả gốc "${author.name}".`);
      loadAll();
    } catch (err) {
      setError(err.detail || err.message || 'Không thể xóa tác giả gốc.');
    }
  };

  const handleSavePublisher = async (e) => {
    e.preventDefault();
    if (!pubName.trim()) return;
    setError(null);
    try {
      if (editingPubId) {
        await originalMetadataApi.updatePublisher(editingPubId, {
          name: pubName.trim(),
          description: pubDesc.trim(),
        });
        onNotify?.('Đã cập nhật Nhà xuất bản gốc thành công.');
      } else {
        await originalMetadataApi.createPublisher({
          name: pubName.trim(),
          description: pubDesc.trim(),
        });
        onNotify?.('Đã thêm Nhà xuất bản gốc mới vào danh mục.');
      }
      setPubName('');
      setPubDesc('');
      setEditingPubId(null);
      loadAll();
    } catch (err) {
      setError(err.detail || err.message || 'Không thể lưu nhà xuất bản gốc.');
    }
  };

  const handleDeletePublisher = async (pub) => {
    if (!window.confirm(`Xóa nhà xuất bản "${pub.name}" khỏi danh mục?`)) return;
    setError(null);
    try {
      await originalMetadataApi.deletePublisher(pub.publisherId);
      onNotify?.(`Đã xóa nhà xuất bản "${pub.name}".`);
      loadAll();
    } catch (err) {
      setError(err.detail || err.message || 'Không thể xóa nhà xuất bản gốc.');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim()) return;
    setBroadcasting(true);
    setError(null);
    try {
      const res = await notificationApi.broadcast({
        title: broadcastTitle.trim(),
        content: broadcastContent.trim(),
        linkUrl: broadcastLink.trim() || null,
      });
      if (res?.success) {
        onNotify?.(res.message || 'Đã gửi thông báo hệ thống tới toàn bộ tài khoản.');
        setBroadcastTitle('');
        setBroadcastContent('');
      }
    } catch (err) {
      setError(err.detail || err.message || 'Không thể gửi thông báo hệ thống.');
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg font-medium">
          {error}
        </div>
      )}

      {/* 1. Gửi thông báo toàn hệ thống */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="pb-2 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Gửi Thông Báo Hệ Thống (Notifications)</h3>
          <p className="text-slate-500 mt-0.5">
            Phát thông báo tới toàn bộ tài khoản đang hoạt động (độc giả, tác giả, quản trị viên). Ngoài ra hệ thống tự động gửi thông báo khi duyệt sách, duyệt chương, duyệt đơn tác giả hoặc xử lý báo cáo.
          </p>
        </div>

        <form onSubmit={handleBroadcast} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Tiêu đề thông báo *</label>
            <input
              type="text"
              required
              maxLength={200}
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              placeholder="Ví dụ: Cập nhật kho sách scan mới tháng 12..."
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Đường dẫn đích (tùy chọn)</label>
            <input
              type="text"
              maxLength={255}
              value={broadcastLink}
              onChange={(e) => setBroadcastLink(e.target.value)}
              placeholder="/ hoặc /about"
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-bold text-slate-700 mb-1">Nội dung thông báo *</label>
            <textarea
              rows={2}
              required
              maxLength={500}
              value={broadcastContent}
              onChange={(e) => setBroadcastContent(e.target.value)}
              placeholder="Nhập nội dung ngắn gọn gửi tới người dùng..."
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={broadcasting}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-lg transition"
            >
              {broadcasting ? 'Đang gửi...' : 'Phát Thông Báo Tới Toàn Bộ Thành Viên'}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Quản lý Danh mục Tác giả gốc & Nhà xuất bản gốc */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cột trái: OriginalAuthors */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Danh Mục Tác Giả Gốc ({authors.length})</h3>
              <p className="text-[11px] text-slate-500">Liên kết chuẩn 3NF với bảng Books (FK_Books_OrigAuthor)</p>
            </div>
          </div>

          <form onSubmit={handleSaveAuthor} className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="font-bold text-slate-700">
              {editingAuthorId ? 'Chỉnh sửa tác giả gốc' : 'Thêm tác giả gốc mới'}
            </div>
            <input
              type="text"
              required
              maxLength={150}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Tên tác giả gốc (ví dụ: Nam Cao, Nguyễn Du...)"
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              placeholder="Tiểu sử ngắn (không bắt buộc)..."
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
            <div className="flex gap-2 justify-end">
              {editingAuthorId && (
                <button
                  type="button"
                  onClick={() => { setEditingAuthorId(null); setAuthorName(''); setAuthorBio(''); }}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
                >
                  Hủy sửa
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
              >
                {editingAuthorId ? 'Cập nhật' : '+ Thêm Tác Giả'}
              </button>
            </div>
          </form>

          <form
            onSubmit={(e) => { e.preventDefault(); loadAll(authorKeyword, pubKeyword); }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={authorKeyword}
              onChange={(e) => setAuthorKeyword(e.target.value)}
              placeholder="Lọc theo tên tác giả gốc..."
              className="flex-1 p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
            <button type="submit" className="px-3 py-2 bg-slate-800 text-white font-semibold rounded-lg">
              Lọc
            </button>
          </form>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {loading ? (
              <div className="p-6 text-center text-slate-500">Đang nạp danh sách...</div>
            ) : authors.length === 0 ? (
              <div className="p-6 text-center text-slate-500">Chưa có tác giả gốc nào trong danh mục.</div>
            ) : (
              authors.map((a) => (
                <div key={a.originalAuthorId} className="p-3 flex items-start justify-between gap-2 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900">{a.name}</div>
                    {a.bio && <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{a.bio}</div>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAuthorId(a.originalAuthorId);
                        setAuthorName(a.name || '');
                        setAuthorBio(a.bio || '');
                      }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAuthor(a)}
                      className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Cột phải: OriginalPublishers */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Danh Mục Nhà Xuất Bản Gốc ({publishers.length})</h3>
              <p className="text-[11px] text-slate-500">Liên kết chuẩn 3NF với bảng Books (FK_Books_OrigPublisher)</p>
            </div>
          </div>

          <form onSubmit={handleSavePublisher} className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="font-bold text-slate-700">
              {editingPubId ? 'Chỉnh sửa nhà xuất bản gốc' : 'Thêm nhà xuất bản gốc mới'}
            </div>
            <input
              type="text"
              required
              maxLength={200}
              value={pubName}
              onChange={(e) => setPubName(e.target.value)}
              placeholder="Tên nhà xuất bản (ví dụ: NXB Trẻ, NXB Kim Đồng...)"
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              maxLength={500}
              value={pubDesc}
              onChange={(e) => setPubDesc(e.target.value)}
              placeholder="Mô tả ngắn (không bắt buộc)..."
              className="w-full p-2 bg-white border border-slate-300 rounded-lg"
            />
            <div className="flex gap-2 justify-end">
              {editingPubId && (
                <button
                  type="button"
                  onClick={() => { setEditingPubId(null); setPubName(''); setPubDesc(''); }}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
                >
                  Hủy sửa
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
              >
                {editingPubId ? 'Cập nhật' : '+ Thêm NXB'}
              </button>
            </div>
          </form>

          <form
            onSubmit={(e) => { e.preventDefault(); loadAll(authorKeyword, pubKeyword); }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={pubKeyword}
              onChange={(e) => setPubKeyword(e.target.value)}
              placeholder="Lọc theo tên nhà xuất bản..."
              className="flex-1 p-2 bg-slate-50 border border-slate-300 rounded-lg"
            />
            <button type="submit" className="px-3 py-2 bg-slate-800 text-white font-semibold rounded-lg">
              Lọc
            </button>
          </form>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {loading ? (
              <div className="p-6 text-center text-slate-500">Đang nạp danh sách...</div>
            ) : publishers.length === 0 ? (
              <div className="p-6 text-center text-slate-500">Chưa có nhà xuất bản gốc nào trong danh mục.</div>
            ) : (
              publishers.map((p) => (
                <div key={p.publisherId} className="p-3 flex items-start justify-between gap-2 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    {p.description && <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{p.description}</div>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPubId(p.publisherId);
                        setPubName(p.name || '');
                        setPubDesc(p.description || '');
                      }}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePublisher(p)}
                      className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
