import api from './client';

export const chapterApi = {
  // Đọc nội dung chương (tự động tăng view, tính prev/next)
  readChapter: (chapterId) => api.get(`/chapters/${chapterId}`),

  // Thêm chương mới vào cuốn sách
  createChapter: (bookId, data) => api.post(`/chapters/book/${bookId}`, data),

  // Cập nhật chương
  updateChapter: (chapterId, data) => api.put(`/chapters/${chapterId}`, data),

  // Xóa chương
  deleteChapter: (chapterId) => api.delete(`/chapters/${chapterId}`),
};
