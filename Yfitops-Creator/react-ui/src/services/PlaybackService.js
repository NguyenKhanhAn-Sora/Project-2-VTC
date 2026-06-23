import axios from 'axios';
// Get API URL from environment or use production default
const API_URL = process.env.REACT_APP_API_URL || 'https://api.yfitops.online';
// Tạo instance axios mới với baseURL và timeout tăng cao
const api = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 30000, // Tăng timeout lên 30 giây cho playback history
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

// Thêm interceptor để debug các yêu cầu API
api.interceptors.request.use(request => {
    return request;
});

/**
 * Service for managing playback state and recently played tracks
 */
export const PlaybackService = {
    /**
     * Retrieve the user's recently played tracks from the database
     * @returns {Promise} Promise containing the recently played tracks
     */    getRecentlyPlayed: async () => {
        try {
            // Lấy user_id từ localStorage nếu có
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const response = await api.get('/playback/recently-played', {
                params: { user_id: userId }
            });
            return response.data;
        } catch (error) {
            return { status: 'error', message: 'Failed to fetch recently played tracks' };
        }
    },

    /**
     * Save a track to user's recently played list
     * @param {string} contentId - ID of the track or episode
     * @param {string} contentType - Type of content ('track' or 'podcast')
     * @returns {Promise} Promise containing the result of the operation
     */    saveRecentlyPlayed: async (contentId, contentType) => {
        try {
            console.group('Save Recently Played');
            
            // Lấy user_id từ localStorage nếu có
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.error('Cannot save recently played: No user ID found in localStorage');
                console.groupEnd();
                return { status: 'error', message: 'User not authenticated' };
            }
            
            // Sử dụng instance API đã cấu hình
            const requestData = {
                content_id: contentId,
                content_type: contentType,
                user_id: userId
            };
            
            
            // Gửi yêu cầu API với timeout dài hơn để đảm bảo có thời gian xử lý
            const response = await api.post('/playback/recently-played', requestData, {
                timeout: 20000 // Extended timeout
            });
            
            console.groupEnd();
            return response.data;
        } catch (error) {
            console.group('Error saving recently played');
            console.error('Exception details:', error);
            console.error('Error message:', error.message);
            
            if (error.response) {
                console.error('Response status:', error.response.status);
                console.error('Response data:', error.response.data);
                console.error('Response headers:', error.response.headers);
            } else if (error.request) {
                console.error('No response received, request details:', error.request);
            }
            
            console.groupEnd();
            
            // Return a standardized error object instead of throwing
            return {
                status: 'error',
                message: error.response?.data?.message || 'Failed to save recently played track',
                details: {
                    contentId,
                    contentType,
                    errorMessage: error.message
                }
            };
        }
    },

    /**
     * Save the user's current playback state
     * @param {Object} state - The playback state to save
     */    savePlaybackState: async (state) => {
        try {
            // Lấy user_id từ localStorage nếu có
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.error('Cannot save playback state: No user ID found');
                return { status: 'error', message: 'User not authenticated' };
            }
            
            // Thêm user_id vào state
            state.user_id = userId;
            const response = await api.post('/playback/state', state);
            return response.data;
        } catch (error) {
            console.error('Error saving playback state:', error);
            return {
                status: 'error',
                message: error.response?.data?.message || 'Failed to save playback state',
                details: {
                    errorMessage: error.message,
                    state: state
                }
            };
        }
    },    /**
     * Get the user's saved playback state
     * @returns {Promise} Promise containing the playback state
     */    getPlaybackState: async () => {
        try {
            // Get user_id from localStorage if available
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.error('Cannot get playback state: No user ID found');
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const response = await api.get('/playback/state', {
                params: { user_id: userId }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching playback state:', error);
            return { status: 'error', message: 'Failed to fetch playback state' };
        }
    },

    /**
     * Get the user's complete playback history for previous track functionality
     * @param {number} limit - Maximum number of history entries to retrieve
     * @returns {Promise} Promise containing the playback history
     */
    getPlaybackHistory: async (limit = 20) => {
        try {
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.error('Cannot get playback history: No user ID found');
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const response = await api.get('/playback/history', {
                params: { user_id: userId, limit }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching playback history:', error);
            return { status: 'error', message: 'Failed to fetch playback history' };
        }
    },    /**
     * Add a track to user's complete playback history
     * @param {string} contentId - ID of the track or episode
     * @param {string} contentType - Type of content ('track' or 'podcast')
     * @param {string} sessionId - Session ID for grouping playback sessions
     * @returns {Promise} Promise containing the result of the operation
     */
    addToPlaybackHistory: async (contentId, contentType, sessionId = null) => {
        try {
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.error('Cannot save to playback history: No user ID found');
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const requestData = {
                content_id: contentId,
                content_type: contentType,
                user_id: userId
            };
            
            // Add session_id if provided
            if (sessionId) {
                requestData.session_id = sessionId;
            }
            
            const response = await api.post('/playback/history', requestData);
            return response.data;
        } catch (error) {
            console.error('Error saving to playback history:', error);
            return {
                status: 'error',
                message: error.response?.data?.message || 'Failed to save to playback history',
                details: {
                    contentId,
                    contentType,
                    errorMessage: error.message                }
            };
        }
    },    /**
     * Get user's playback state including shuffle and repeat modes
     * @returns {Promise} Promise containing the user's playback state
     */
    getPlaybackState: async () => {
        try {
            // Get user_id from localStorage if available
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.get('/playback/state', {
                params: { user_id: userId }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching playback state:', error);
            return { 
                status: 'error', 
                message: error.response?.data?.message || 'Failed to fetch playback state' 
            };
        }
    },

    /**
     * Get recently played tracks for section display (tracks only)
     * @param {number} limit - Maximum number of tracks (max 10)
     * @returns {Promise} Promise containing the recently played tracks for section
     */
    getRecentlyPlayedTracksSection: async (limit = 10) => {
        try {
            // Get user_id from localStorage
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const response = await api.get('/playback/recently-played-section', {
                params: { 
                    user_id: userId,
                    limit: Math.min(limit, 10) // Ensure max 10
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching recently played tracks for section:', error);
            return { status: 'error', message: 'Failed to fetch recently played tracks for section' };
        }
    },

    /**
     * Get top artists for user based on listening activity
     * @param {number} limit - Maximum number of artists (max 50)
     * @returns {Promise} Promise containing the top artists
     */
    getTopArtistsForUser: async (limit = 10) => {
        try {
            // Get user_id from localStorage
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                return { status: 'error', message: 'User not authenticated' };
            }
            
            const response = await api.get('/playback/top-artists', {
                params: { 
                    user_id: userId,
                    limit: Math.min(limit, 50) // Ensure max 50
                }
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching top artists for user:', error);
            return { status: 'error', message: 'Failed to fetch top artists for user' };
        }
    }
};

export default PlaybackService;
