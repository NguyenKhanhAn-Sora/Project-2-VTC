import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'https://api.artist.yfitops.online';
export { API_URL };

// Tạo axios instance với config chung
const apiClient = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Interceptor để tự động thêm token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('trackReportService: Token added to request:', config.url);
    } else {
      console.warn('trackReportService: No token found in localStorage');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor để xử lý response errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('trackReportService API error:', {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data
    });
    
    if (error.response?.status === 401) {
      console.warn('trackReportService: Authentication failed, token may be invalid');
    }
    
    return Promise.reject(error);
  }
);

const trackReportService = {
  /**
   * Lấy danh sách báo cáo vi phạm
   */
  getReports: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/track-reports', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching reports:', error);
      throw error;
    }
  },

  /**
   * Lấy chi tiết báo cáo
   */
  getReportDetail: async (reportId) => {
    try {
      const response = await apiClient.get(`/admin/track-reports/${reportId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching report detail:', error);
      throw error;
    }
  },

  /**
   * Cấm track
   */
  banTrack: async (data) => {
    try {
      const response = await apiClient.post('/admin/track-reports/ban', {
        ...data,
        admin_id: 'admin-temp-id' // Replace with actual admin ID
      });
      return response.data;
    } catch (error) {
      console.error('Error banning track:', error);
      throw error;
    }
  },

  /**
   * Từ chối báo cáo
   */
  dismissReport: async (reportId, resolutionNote) => {
    try {
      const response = await apiClient.post('/admin/track-reports/dismiss', {
        report_id: reportId,
        resolution_note: resolutionNote,
        admin_id: 'admin-temp-id' // Replace with actual admin ID
      });
      return response.data;
    } catch (error) {
      console.error('Error dismissing report:', error);
      throw error;
    }
  },

  /**
   * Lấy danh sách track bị ban
   */
  getBannedTracks: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/banned-tracks', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching banned tracks:', error);
      throw error;
    }
  },

  /**
   * Khôi phục track
   */
  restoreTrack: async (data) => {
    try {
      const response = await apiClient.post('/admin/banned-tracks/restore', {
        ...data,
        admin_id: 'admin-temp-id' // Replace with actual admin ID
      });
      return response.data;
    } catch (error) {
      console.error('Error restoring track:', error);
      throw error;
    }
  },

  /**
   * Lấy lịch sử khôi phục
   */
  getRestorationHistory: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/restoration-history', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching restoration history:', error);
      throw error;
    }
  }
};

export default trackReportService; 