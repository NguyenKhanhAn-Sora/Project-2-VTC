import { addToFavorites, removeFromFavorites } from './api';

/**
 * Save track to favorites (Liked Songs playlist)
 * @param {string} trackId - ID of the track
 * @returns {Promise<Object>} Result of the operation
 */
export const saveFavoriteTrack = async (trackId) => {
    try {
        const response = await addToFavorites(trackId, 'track');
        return response;
    } catch (error) {
        console.error('Error saving favorite track:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Remove track from favorites (Liked Songs playlist)
 * @param {string} trackId - ID of the track
 * @returns {Promise<Object>} Result of the operation
 */
export const removeFavoriteTrack = async (trackId) => {
    try {
        const response = await removeFromFavorites(trackId, 'track');
        return response;
    } catch (error) {
        console.error('Error removing favorite track:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Save podcast to favorites (Your Episodes playlist)
 * @param {string} podcastId - ID of the podcast
 * @returns {Promise<Object>} Result of the operation
 */
export const saveFavoritePodcast = async (podcastId) => {
    try {
        const response = await addToFavorites(podcastId, 'podcast');
        return response;
    } catch (error) {
        console.error('Error saving favorite podcast:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Remove podcast from favorites (Your Episodes playlist)
 * @param {string} podcastId - ID of the podcast
 * @returns {Promise<Object>} Result of the operation
 */
export const removeFavoritePodcast = async (podcastId) => {
    try {
        const response = await removeFromFavorites(podcastId, 'podcast');
        return response;
    } catch (error) {
        console.error('Error removing favorite podcast:', error);
        return { success: false, message: error.message };
    }
};
