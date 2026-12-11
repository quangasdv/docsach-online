import api from './client';

export const originalMetadataApi = {
  getAuthors: (keyword) =>
    api.get('/original-authors', { params: keyword ? { keyword } : undefined }),
  createAuthor: (data) => api.post('/original-authors', data),
  updateAuthor: (id, data) => api.put(`/original-authors/${id}`, data),
  deleteAuthor: (id) => api.delete(`/original-authors/${id}`),

  getPublishers: (keyword) =>
    api.get('/original-publishers', { params: keyword ? { keyword } : undefined }),
  createPublisher: (data) => api.post('/original-publishers', data),
  updatePublisher: (id, data) => api.put(`/original-publishers/${id}`, data),
  deletePublisher: (id) => api.delete(`/original-publishers/${id}`),
};
