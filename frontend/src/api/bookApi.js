import api from './client';

export const bookApi = {
  // Tìm kiếm, phân trang và lọc sách
  getBooks: (params) => api.get('/books', { params }),
  search: (params) => api.get('/books', { params }),
  
  // Chi tiết sách theo Slug
  getBookBySlug: (slug) => api.get(`/books/${slug}`),

  // Chi tiết sách theo ID
  getBookById: (id) => api.get(`/books/id/${id}`),

  // Tạo sách mới (Tủ sách cá nhân hoặc gửi duyệt xuất bản)
  createBook: (data) => api.post('/books', data),

  // Tạo sách cá nhân (Tủ sách riêng tư)
  createPersonalBook: (data) => api.post('/books', { ...data, isPersonal: true }),

  // Cập nhật thông tin sách (Chủ sở hữu hoặc Admin)
  updateBook: (id, data) => api.put(`/books/${id}`, data),

  // Xóa sách cá nhân của chính mình
  deleteBook: (id) => api.delete(`/books/${id}`),

  // Lấy toàn bộ danh sách chương để chủ sở hữu / Admin quản lý
  getManageableChapters: (id) => api.get(`/books/${id}/chapters/manage`),

  // Lấy Tủ sách cá nhân
  getMyPersonalBooks: () => api.get('/books/my-personal'),

  // Lấy danh sách sách do tôi sáng tác
  getMyAuthoredBooks: () => api.get('/books/my-authored'),

  // Gửi yêu cầu xuất bản sách
  requestPublish: (id) => api.put(`/books/${id}/publish`),
};
