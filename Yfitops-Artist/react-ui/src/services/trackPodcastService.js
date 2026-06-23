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
      console.log('trackPodcastService: Token added to request:', config.url);
    } else {
      console.warn('trackPodcastService: No token found in localStorage');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor để xử lý response
apiClient.interceptors.response.use(
  (response) => {
    console.log('trackPodcastService: Response received:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error('trackPodcastService: Request failed:', error.config?.url, error.response?.status);
    if (error.response?.status === 401) {
      console.warn('trackPodcastService: Unauthorized - redirecting to login');
      // Handle unauthorized access
    }
    return Promise.reject(error);
  }
);

const trackPodcastService = {
  /**
   * Lấy danh sách tracks và podcasts
   */
  getContent: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/content', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching content:', error);
      throw error;
    }
  },

  /**
   * Ban track
   */
  banTrack: async (data) => {
    try {
      const response = await apiClient.post('/admin/content/ban-track', data);
      return response.data;
    } catch (error) {
      console.error('Error banning track:', error);
      throw error;
    }
  },

  /**
   * Ban podcast
   */
  banPodcast: async (data) => {
    try {
      const response = await apiClient.post('/admin/content/ban-podcast', data);
      return response.data;
    } catch (error) {
      console.error('Error banning podcast:', error);
      throw error;
    }
  }
};

export default trackPodcastService; 