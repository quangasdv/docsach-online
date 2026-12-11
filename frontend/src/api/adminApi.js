import api from './client';

export const adminApi = {
  // Thống kê Dashboard
  getStats: () => api.get('/admin/stats'),

  // Quản lý người dùng toàn hệ thống (UC25A, UC25B)
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, status) => api.put(`/admin/users/${id}/status`, null, { params: { status } }),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, null, { params: { role } }),

  // Quản lý kho sách toàn hệ thống
  getAllBooks: (params) => api.get('/admin/books', { params }),
  createBook: (data) => api.post('/admin/books', data),
  updateBook: (id, data) => api.put(`/admin/books/${id}`, data),
  deleteBook: (id) => api.delete(`/admin/books/${id}`),

  // Quản lý thể loại sách
  getCategories: () => api.get('/admin/categories'),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),

  // Danh sách sách chờ kiểm duyệt
  getPendingBooks: () => api.get('/admin/books/pending'),

  // Phê duyệt hoặc từ chối sách
  reviewBook: (id, status) => api.put(`/admin/books/${id}/status`, null, { params: { status } }),

  // Danh sách chương chờ kiểm duyệt
  getPendingChapters: () => api.get('/admin/chapters/pending'),

  // Phê duyệt chương
  reviewChapter: (id, status) => api.put(`/admin/chapters/${id}/status`, null, { params: { status } }),

  // Báo cáo vi phạm
  getReports: () => api.get('/admin/reports'),
  resolveReport: (id, status, note) => api.put(`/admin/reports/${id}/resolve`, null, { params: { status, note } }),

  // Chế độ bảo trì
  getMaintenanceMode: () => api.get('/admin/maintenance'),
  setMaintenanceMode: (enable) => api.post('/admin/maintenance', null, { params: { enable } }),
};
