import apiClient from './axiosConfig';

const notificationService = {
  /**
   * Lấy danh sách thông báo cho nghệ sĩ hiện tại
   */
  getArtistNotifications: async () => {
    try {
      console.log('🔔 Service: Calling API /artist/notifications');
      const response = await apiClient.get('/artist/notifications');
      console.log('🔔 Service: API Response:', response);
      return response.data;
    } catch (error) {
      console.error('🔔 Service: Error fetching artist notifications:', error);
      console.error('🔔 Service: Error details:', error.response?.data);
      throw error;
    }
  },

  /**
   * Đánh dấu thông báo đã đọc
   */
  markNotificationAsRead: async (notificationId, type) => {
    try {
      const response = await apiClient.post('/artist/notifications/mark-read', {
        notification_id: notificationId,
        type: type
      });
      return response.data;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }
};

export default notificationService; 