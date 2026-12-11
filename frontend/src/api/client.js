import axios from 'axios';

const api = axios.create({
  // Local: dùng proxy của Vite (/api -> localhost:8080). Khi deploy: đặt VITE_API_URL=https://<backend>.onrender.com/api
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor tự động đính kèm JWT Token vào Header của mọi request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor xử lý lỗi phản hồi từ Backend
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Nếu token hết hạn hoặc không hợp lệ, xóa token khỏi storage
      if (localStorage.getItem('token')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('auth-change'));
      }
    }
    if (error.response && error.response.status === 503) {
      window.dispatchEvent(new CustomEvent('maintenance-mode', {
        detail: {
          active: true,
          message: error.response?.data?.message || 'Hệ thống đang trong chế độ bảo trì nâng cấp.',
        },
      }));
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;
