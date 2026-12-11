import api from './client';

export const interactionApi = {
  // Lịch sử đọc sách
  saveProgress: (data) => api.post('/history', data),
  getMyHistory: () => api.get('/history'),

  // Tủ sách yêu thích (Favorites / Bookmark)
  toggleFavorite: (bookId) => api.post(`/favorites/${bookId}`),
  addFavorite: (bookId) => api.post(`/favorites/${bookId}/add`),
  removeFavorite: (bookId) => api.delete(`/favorites/${bookId}`),
  checkFavorite: (bookId) => api.get(`/favorites/check/${bookId}`),
  getMyFavorites: () => api.get('/favorites'),

  // Đánh giá sao (Reviews)
  getBookReviews: (bookId) => api.get(`/books/${bookId}/reviews`),
  submitReview: (bookId, data) => api.post(`/books/${bookId}/reviews`, data),

  // Bình luận (Comments)
  getBookComments: (bookId) => api.get(`/books/${bookId}/comments`),
  addComment: (bookId, data) => api.post(`/books/${bookId}/comments`, data),
  getCommentReplies: (commentId) => api.get(`/comments/${commentId}/replies`),

  // Báo cáo vi phạm
  submitReport: (data) => api.post('/reports', data),
};
