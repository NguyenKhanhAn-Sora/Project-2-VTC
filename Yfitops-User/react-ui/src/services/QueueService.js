import axios from 'axios';
const API_URL = process.env.REACT_APP_API_URL || 'https://api.yfitops.online';

// Create axios instance with longer timeout for queue operations
const api = axios.create({
    baseURL: `${API_URL}/api`,
    timeout: 30000, // Increased timeout to 30 seconds
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

// Add request interceptor for debugging
api.interceptors.request.use(request => {
    return request;
});

// Utility function for retry logic with exponential backoff
const retryRequest = async (requestFn, maxRetries = 3, baseDelay = 1000) => {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await requestFn();
        } catch (error) {
            lastError = error;
            
            // Don't retry on authentication errors (4xx status codes except 408, 429)
            if (error.response?.status >= 400 && error.response?.status < 500 && 
                error.response?.status !== 408 && error.response?.status !== 429) {
                throw error;
            }
            
            // Don't retry if this is the last attempt
            if (attempt === maxRetries) {
                break;
            }
            
            // Calculate delay with exponential backoff
            const delay = baseDelay * Math.pow(2, attempt);
            
            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    
    throw lastError;
};

/**
 * Service for managing user's queue
 */
export const QueueService = {    /**
     * Get the user's current queue from the database
     * @returns {Promise} Promise containing the user's queue data
     */
    getQueue: async () => {
        try {
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot fetch queue');
                return { status: 'error', message: 'User not authenticated' };
            }

            // Use retry logic for getting queue
            const response = await retryRequest(async () => {
                return await api.get(`/queue/${userId}`);
            });
            
            return response.data;
        } catch (error) {
            console.error('Error fetching queue after retries:', error);
            
            // Provide more specific error handling
            if (error.code === 'ECONNABORTED') {
                return { 
                    status: 'error', 
                    message: 'Request timeout - server may be busy. Please try again.' 
                };
            }
            
            if (error.response?.status === 404) {
                // Queue not found is not really an error - user might not have a queue yet
                return { status: 'success', data: [] };
            }
            
            return { 
                status: 'error', 
                message: error.response?.data?.message || 'Failed to fetch queue' 
            };
        }
    },
      /**
     * Add an item to the user's queue
     * @param {string} contentId - The ID of the track or podcast to add to queue
     * @param {string} contentType - The type of content ('track' or 'podcast')
     * @returns {Promise} Promise with the result of the operation
     */
    addToQueue: async (contentId, contentType) => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot add to queue');
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.post('/queue/add', {
                user_id: userId,
                content_id: contentId,
                content_type: contentType
            });
            
            return response.data;
        } catch (error) {
            console.error('Error adding to queue:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to add to queue' };
        }
    },
    
    /**
     * Add an item to the front of the user's queue (used for previous track logic)
     * @param {string} contentId - The ID of the track or podcast to add to queue front
     * @param {string} contentType - The type of content ('track' or 'podcast')
     * @returns {Promise} Promise with the result of the operation
     */
    addToQueueFront: async (contentId, contentType) => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot add to queue front');
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.post('/queue/add-front', {
                user_id: userId,
                content_id: contentId,
                content_type: contentType
            });
            
            return response.data;
        } catch (error) {
            console.error('Error adding to queue front:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to add to queue front' };
        }
    },
    
    /**
     * Remove an item from the user's queue
     * @param {string} queueItemId - The ID of the queue item to remove
     * @returns {Promise} Promise with the result of the operation
     */
    removeFromQueue: async (queueItemId) => {
        try {
            const response = await api.delete(`/queue/item/${queueItemId}`);
            return response.data;
        } catch (error) {
            console.error('Error removing from queue:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to remove from queue' };
        }
    },
    
    /**
     * Clear the user's entire queue
     * @returns {Promise} Promise with the result of the operation
     */
    clearQueue: async () => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot clear queue');
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.delete(`/queue/${userId}`);
            return response.data;
        } catch (error) {
            console.error('Error clearing queue:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to clear queue' };
        }
    },

    /**
     * Add multiple items to queue (for playlist/album)
     * @param {Array} contentItems - Array of {content_id, content_type} objects
     * @param {string} sourceType - 'playlist' or 'album'
     * @param {string} sourceId - The ID of the playlist or album
     * @param {string} sourceTitle - The title of the playlist or album
     * @returns {Promise} Promise with the result of the operation
     */
    addMultipleToQueue: async (contentItems, sourceType, sourceId, sourceTitle = null) => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot add multiple items to queue');
                return { status: 'error', message: 'User not authenticated' };
            }

            if (!Array.isArray(contentItems) || contentItems.length === 0) {
                return { status: 'error', message: 'No items provided to add to queue' };
            }

            const response = await api.post('/queue/add-multiple', {
                user_id: userId,
                content_items: contentItems,
                source_type: sourceType,
                source_id: sourceId,
                source_title: sourceTitle
            });
              return response.data;
        } catch (error) {
            console.error('Error adding multiple items to queue:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to add items to queue' };
        }
    },

    /**
     * Toggle shuffle mode for the user's queue
     * @param {boolean} shuffleMode - Whether shuffle should be enabled or disabled
     * @returns {Promise} Promise with the result of the operation
     */
    toggleShuffle: async (shuffleMode) => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot toggle shuffle');
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.post('/queue/shuffle/toggle', {
                user_id: userId,
                shuffle_mode: shuffleMode
            });
            
            return response.data;
        } catch (error) {
            console.error('Error toggling shuffle:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to toggle shuffle' };
        }
    },

    /**
     * Reshuffle the user's queue (generate new random order)
     * @returns {Promise} Promise with the result of the operation
     */
    reshuffle: async () => {
        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const userId = user ? user.user_id : null;
            
            if (!userId) {
                console.warn('No user ID found, cannot reshuffle queue');
                return { status: 'error', message: 'User not authenticated' };
            }

            const response = await api.post(`/queue/shuffle/reshuffle/${userId}`);
            
            return response.data;
        } catch (error) {
            console.error('Error reshuffling queue:', error);
            return { status: 'error', message: error.response?.data?.message || 'Failed to reshuffle queue' };
        }
    }
};
