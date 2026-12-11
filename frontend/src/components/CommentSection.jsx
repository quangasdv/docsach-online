import React, { useState, useEffect } from 'react';
import { interactionApi } from '../api/interactionApi';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../context/DialogContext';
import { useNavigate } from 'react-router-dom';

export default function CommentSection({ bookId, chapterId }) {
  const { user } = useAuth();
  const { showConfirm } = useDialog();
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [repliesMap, setRepliesMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchComments = () => {
    interactionApi.getBookComments(bookId)
      .then((res) => {
        if (res.success && res.data) setComments(res.data);
      })
      .catch((err) => console.error('Lỗi lấy comments:', err));
  };

  useEffect(() => {
    if (bookId) fetchComments();
  }, [bookId]);

  const loadReplies = async (commentId) => {
    try {
      const res = await interactionApi.getCommentReplies(commentId);
      if (res.success && res.data) {
        setRepliesMap((prev) => ({ ...prev, [commentId]: res.data }));
      }
    } catch (err) {
      console.error('Lỗi tải phản hồi:', err);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!user) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để bình luận thảo luận.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info'
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await interactionApi.addComment(bookId, {
        chapterId: chapterId || null,
        content: content.trim(),
        parentCommentId: null,
      });
      if (res.success) {
        setContent('');
        fetchComments();
      }
    } catch (err) {
      console.error('Lỗi gửi comment:', err);
      setError(err.detail || err.message || 'Không thể gửi bình luận');
    } finally {
      setLoading(false);
    }
  };

  const handleReplySubmit = async (parentId) => {
    if (!replyContent.trim()) return;
    if (!user) {
      const confirmed = await showConfirm({
        title: 'Yêu Cầu Đăng Nhập',
        message: 'Vui lòng đăng nhập để phản hồi bình luận.\nBạn có muốn chuyển đến trang Đăng nhập ngay bây giờ không?',
        confirmText: 'Đăng nhập ngay',
        cancelText: 'Huỷ',
        type: 'info'
      });
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    try {
      const res = await interactionApi.addComment(bookId, {
        chapterId: chapterId || null,
        content: replyContent.trim(),
        parentCommentId: parentId,
      });
      if (res.success) {
        setReplyContent('');
        setActiveReplyId(null);
        loadReplies(parentId);
      }
    } catch (err) {
      console.error('Lỗi trả lời comment:', err);
      setError(err.detail || err.message || 'Không thể gửi phản hồi bình luận');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
      <div className="pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide">
          3. Thảo Luận & Hỏi Đáp Cộng Đồng ({comments.length})
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Khu vực trò chuyện, trao đổi giữa các độc giả và tác giả
        </p>
      </div>

      {/* Form viết comment */}
      <form onSubmit={handleSubmitComment} className="space-y-3">
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={user ? "Viết bình luận của bạn vào đây..." : "Vui lòng đăng nhập để gửi bình luận..."}
          disabled={!user}
          className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
        />

        <div className="flex items-center justify-between">
          <div>
            {error && <span className="text-xs text-red-600 font-semibold">{error}</span>}
            {!user && (
              <span className="text-xs text-slate-500 italic">
                * Khách có thể xem bình luận; đăng nhập để gửi thảo luận.
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !user}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition disabled:opacity-40"
          >
            {loading ? 'Đang gửi...' : 'Gửi Thảo Luận'}
          </button>
        </div>
      </form>

      {/* Danh sách Comments */}
      <div className="space-y-4 pt-2">
        {comments.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs italic">
            Chưa có thảo luận nào. Hãy bắt đầu cuộc trò chuyện!
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.commentId} className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  {c.userFullName || c.username || 'Độc giả'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : ''}
                </span>
              </div>

              <p className="text-slate-700 leading-relaxed">
                {c.content}
              </p>

              {/* Nút trả lời */}
              <div className="flex items-center space-x-3 pt-1 text-[11px]">
                <button
                  onClick={() => {
                    setActiveReplyId(activeReplyId === c.commentId ? null : c.commentId);
                    if (!repliesMap[c.commentId]) loadReplies(c.commentId);
                  }}
                  className="font-bold text-blue-600 hover:text-blue-800"
                >
                  {activeReplyId === c.commentId ? 'Đóng trả lời' : 'Trả lời'}
                </button>

                <button
                  onClick={() => loadReplies(c.commentId)}
                  className="text-slate-500 hover:text-slate-700"
                >
                  Xem phản hồi
                </button>
              </div>

              {/* Khung nhập trả lời */}
              {activeReplyId === c.commentId && (
                <div className="mt-2 pt-2 border-t border-slate-200 pl-4 space-y-2">
                  <input
                    type="text"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Viết câu trả lời..."
                    className="w-full p-2 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setActiveReplyId(null)}
                      className="px-3 py-1 bg-slate-200 text-slate-700 rounded text-[11px] font-semibold"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReplySubmit(c.commentId)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-[11px] font-bold"
                    >
                      Gửi trả lời
                    </button>
                  </div>
                </div>
              )}

              {/* Danh sách phản hồi con */}
              {repliesMap[c.commentId] && repliesMap[c.commentId].length > 0 && (
                <div className="mt-2 pl-4 border-l-2 border-blue-200 space-y-2 pt-1">
                  {repliesMap[c.commentId].map((rep) => (
                    <div key={rep.commentId} className="bg-white p-2.5 rounded border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-[11px]">
                          {rep.userFullName || rep.username}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {rep.createdAt ? new Date(rep.createdAt).toLocaleDateString('vi-VN') : ''}
                        </span>
                      </div>
                      <p className="text-slate-700 text-xs">{rep.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
