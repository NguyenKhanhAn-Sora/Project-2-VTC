import axiosInstance from './axiosConfig';

const audienceService = {
  /**
   * Lấy thống kê audience cho nghệ sĩ
   * @param {Object} params - Tham số query
   * @param {string} params.timeframe - Khoảng thời gian (last_7_days, last_28_days, last_6_months, last_year, all_time)
   * @returns {Promise} Response với dữ liệu thống kê
   */
  getAudienceStats: async (params = {}) => {
    try {
      console.log('🎯 Audience Service: Fetching audience stats', params);
      
      // Use authenticated endpoint to get current user's artist data
      const response = await axiosInstance.get('/artist/audience/stats', { 
        params: {
          timeframe: params.timeframe || 'last_28_days',
          ...params
        }
      });
      
      console.log('✅ Audience Service: Stats fetched successfully', {
        status: response.status,
        dataLength: response.data?.data ? Object.keys(response.data.data).length : 0,
        artistName: response.data?.data?.artist_info?.name
      });
      
      return response.data;
    } catch (error) {
      console.error('❌ Audience Service: Error fetching stats:', error);
      throw error;
    }
  },

  /**
   * Format số thành dạng hiển thị đẹp (K, M)
   * @param {number} num - Số cần format
   * @returns {string} Số đã format
   */
  formatNumber: (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  },

  /**
   * Tính phần trăm thay đổi và trả về string hiển thị
   * @param {number} changePercent - Phần trăm thay đổi
   * @returns {Object} Object chứa text và class CSS
   */
  formatChangePercentage: (changePercent) => {
    const isPositive = changePercent >= 0;
    const symbol = isPositive ? '▲' : '▼';
    const className = isPositive ? 'positive-change' : 'negative-change';
    
    return {
      text: `${symbol} ${Math.abs(changePercent)}% change since last period`,
      className: className,
      isPositive: isPositive
    };
  },

  /**
   * Convert timeframe thành text hiển thị
   * @param {string} timeframe - Timeframe code
   * @returns {string} Text hiển thị
   */
  getTimeframeText: (timeframe) => {
    const timeframeMap = {
      'last_7_days': 'Last 7 days',
      'last_28_days': 'Last 28 days', 
      'last_6_months': 'Last 6 months',
      'last_year': 'Last year',
      'all_time': 'All time'
    };
    
    return timeframeMap[timeframe] || 'Last 28 days';
  },

  /**
   * Validate và clean dữ liệu chart
   * @param {Array} chartData - Dữ liệu chart từ API
   * @returns {Array} Dữ liệu chart đã clean
   */
  processChartData: (chartData) => {
    if (!Array.isArray(chartData)) {
      return [];
    }
    
    return chartData.map((item, index) => ({
      date: item.date || index.toString(),
      value: Math.max(0, Number(item.value) || 0),
      full_date: item.full_date || null,
      detailed_date: item.detailed_date || null,
      recent_plays: item.recent_plays || 0,
      playback_history: item.playback_history || 0,
      recent_play_users: item.recent_play_users || 0,
      playback_history_users: item.playback_history_users || 0
    }));
  }
};

export default audienceService; 