import api from './client';

export const authorRequestApi = {
  // Gửi đơn nâng quyền Tác giả
  submitRequest: (data) => api.post('/author-requests', data),
  
  // Xem lịch sử đơn của mình
  getMyRequests: () => api.get('/author-requests/my'),

  // Admin xem danh sách đơn chờ duyệt
  getPendingRequests: () => api.get('/author-requests/pending'),

  // Admin duyệt đơn
  reviewRequest: (id, data) => api.put(`/author-requests/${id}/review`, data),
};
