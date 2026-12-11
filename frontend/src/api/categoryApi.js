import api from './client';

export const categoryApi = {
  // Lấy toàn bộ danh mục thể loại
  getAll: () => api.get('/categories'),
  
  // Lấy thể loại theo Slug
  getBySlug: (slug) => api.get(`/categories/${slug}`),
};
