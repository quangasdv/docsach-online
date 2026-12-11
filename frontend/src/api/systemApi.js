import api from './client';

export const systemApi = {
  getStatus: () => api.get('/system/status'),
};
