import api from './client';

export const aiApi = {
  // Kiểm tra trạng thái cấu hình Gemini AI trên server
  getStatus: () => api.get('/ai/status'),

  // OCR Bóc tách chữ từ ảnh bằng Gemini Vision (gửi qua JSON body để hỗ trợ ảnh base64 dung lượng lớn)
  ocrScan: (imageUrl) => api.post('/ai/ocr-scan', { imageUrl }),

  // Ghép nhiều ảnh scan (tệp tải lên hoặc URL) thành file PDF thật bằng Apache PDFBox
  mergePdf: (imageUrls, bookTitle) => api.post('/ai/merge-pdf', imageUrls, { params: { bookTitle } }),

  // Tìm kiếm sách theo ngữ nghĩa câu hỏi tự nhiên qua Google Gemini AI
  semanticSearch: (query) => api.get('/ai/semantic-search', { params: { query } }),
};
