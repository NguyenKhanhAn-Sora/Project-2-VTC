import axiosInstance from './axiosConfig';

/**
 * Format track data with content_type
 * @param {Object} track - Track data from API
 * @returns {Object} Formatted track with content_type
 */
const formatTrackData = (track) => ({
    ...track,
    content_type: 'track',
    track_id: track.track_id || track.id, 
});

/**
 * Format podcast data with content_type
 * @param {Object} podcast - Podcast data from API
 * @returns {Object} Formatted podcast with content_type
 */
const formatPodcastData = (podcast) => ({
    ...podcast,
    content_type: 'podcast',
    podcast_id: podcast.podcast_id || podcast.id, 
});

/**
 * Get new releases from our backend
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Object>} New releases with content_type
 */
export const getNewReleases = async (limit = 20) => {
    try {
        const response = await axiosInstance.get('/tracks/latest', {
            params: { limit }
        });
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: response.data.data.map(formatTrackData)
            };
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching new releases:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get all tracks from our backend
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Object>} All tracks with content_type
 */
export const getAllTracks = async (limit = 50) => {
    try {
        const response = await axiosInstance.get('/tracks', {
            params: { limit }
        });
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: response.data.data.map(formatTrackData)
            };
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching all tracks:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get all podcasts from our backend
 * @param {number} limit - Number of podcasts to return
 * @returns {Promise<Object>} All podcasts with content_type
 */
export const getPodcasts = async (limit = 50) => {
    try {
        const response = await axiosInstance.get('/podcasts', {
            params: { limit }
        });
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: response.data.data.map(formatPodcastData)
            };
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching podcasts:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get featured playlists from our backend
 * @returns {Promise<Object>} Featured playlists
 */
export const getFeaturedPlaylists = async () => {
    
    
    try {
        const response = await axiosInstance.get('/tracks');
        return response.data;
    } catch (error) {
        console.error('Error fetching featured playlists:', error);
        throw error;
    }
};

/**
 * Get popular artist playlists from our backend
 * @param {number} limit - Number of playlists to return
 * @returns {Promise<Object>} Popular artist playlists
 */
export const getPopularArtistPlaylists = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/playlists/artist/popular', {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching popular artist playlists:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get popular playlists from our backend
 * @param {number} limit - Number of playlists to return
 * @returns {Promise<Object>} Popular playlists
 */
export const getPopularPlaylists = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/playlists/popular', {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching popular playlists:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get featured albums from our backend
 * @param {number} limit - Number of albums to return
 * @returns {Promise<Object>} Featured albums
 */
export const getFeaturedAlbums = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/albums/featured', {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching featured albums:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get latest albums from our backend
 * @param {number} limit - Number of albums to return
 * @returns {Promise<Object>} Latest albums
 */
export const getLatestAlbums = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/albums/latest', {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching latest albums:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get album details by ID
 * @param {string} albumId - Album ID
 * @returns {Promise<Object>} Album details
 */
export const getAlbumById = async (albumId) => {
    try {
        const response = await axiosInstance.get(`/albums/${albumId}`);
        return response.data;    } catch (error) {
        console.error('Error fetching album details:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get banner content (popular track, podcast, album)
 * @returns {Promise<Object>} Banner content
 */
export const getBannerContent = async () => {
    try {
        const response = await axiosInstance.get('/banner/content');
        return response.data;
    } catch (error) {
        console.error('Error fetching banner content:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get popular track for banner
 * @returns {Promise<Object>} Popular track
 */
export const getPopularTrackBanner = async () => {
    try {
        const response = await axiosInstance.get('/banner/track');
        return response.data;
    } catch (error) {
        console.error('Error fetching popular track banner:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get popular podcast for banner
 * @returns {Promise<Object>} Popular podcast
 */
export const getPopularPodcastBanner = async () => {
    try {
        const response = await axiosInstance.get('/banner/podcast');
        return response.data;
    } catch (error) {
        console.error('Error fetching popular podcast banner:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get popular album for banner
 * @returns {Promise<Object>} Popular album
 */
export const getPopularAlbumBanner = async () => {
    try {
        const response = await axiosInstance.get('/banner/album');
        return response.data;
    } catch (error) {
        console.error('Error fetching popular album banner:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get tracks from a playlist
 * @param {string} playlistId - Playlist ID
 * @returns {Promise<Object>} Playlist tracks
 */
export const getPlaylistTracks = async (playlistId) => {
    try {
        const response = await axiosInstance.get(`/playlists/${playlistId}/tracks`);
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: response.data.data.map(formatTrackData)
            };
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching playlist tracks:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Search for items (tracks, artists, podcasts, creators)
 * @param {string} query - Search query
 * @param {string} type - Item type(s) to search for (all, track, artist, podcast, creator)
 * @param {number} limit - Number of results to return
 * @returns {Promise<Object>} Search results
 */
export const searchItems = async (query, type = 'all', limit = 20) => {
    try {
        const response = await axiosInstance.get('/search', {
            params: { 
                q: query, 
                type: type, 
                limit: limit 
            }
        });
        return response.data;
    } catch (error) {
        console.error('❌ Error searching items:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user's search history
 * @param {number} limit - Number of history items to return
 * @returns {Promise<Object>} Search history
 */
export const getSearchHistory = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/search/history', {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching search history:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Clear user's search history
 * @returns {Promise<Object>} Success response
 */
export const clearSearchHistory = async () => {
    try {
        const response = await axiosInstance.delete('/search/history');
        return response.data;
    } catch (error) {
        console.error('Error clearing search history:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Delete a specific search history item
 * @param {string} query - The search query to delete
 * @returns {Promise<Object>} Success response
 */
export const deleteSearchHistoryItem = async (query) => {
    try {
        const response = await axiosInstance.delete('/search/history/item', {
            data: { query }
        });
        return response.data;
    } catch (error) {
        console.error('Error deleting search history item:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get recommendations based on seed tracks, artists, or genres
 * @param {Object} options - Recommendation options
 * @returns {Promise<Object>} Recommendations
 */
export const getRecommendations = async (options) => {
    try {
        
        const response = await axiosInstance.get('/recommendations', {
            params: options
        });
        return response.data;
    } catch (error) {
        console.error('Error getting recommendations:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get track details
 * @param {string} trackId - Track ID (uses backend instead of Spotify API)
 * @returns {Promise<Object>} Track details
 */
export const getTrack = async (trackId) => {
    return getTrackById(trackId);
};

/**
 * Get audio features for a track
 * @param {string} trackId - Track ID
 * @returns {Promise<Object>} Audio features
 */
export const getAudioFeatures = async (trackId) => {
    try {
        
        const response = await axiosInstance.get(`/tracks/${trackId}/audio-features`);
        return response.data;
    } catch (error) {
        console.error('Error getting audio features:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get podcast by ID from our backend
 * @param {string} podcastId - Podcast ID
 * @returns {Promise<Object>} Podcast details with content_type
 */
export const getPodcastById = async (podcastId) => {
    try {
        const response = await axiosInstance.get(`/podcasts/${podcastId}`);
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: formatPodcastData(response.data.data)
            };
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching podcast:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get track by ID from our backend
 * @param {string} trackId - Track ID
 * @returns {Promise<Object>} Track details with related data
 */
export const getTrackById = async (trackId) => {
    try {
        const response = await axiosInstance.get(`/tracks/${trackId}`);
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: formatTrackData(response.data.data)
            };
        }
        
        return response.data;
    } catch (error) {
        console.error('Error fetching track details:', error);
    }
};

/**
 * Get artist by ID (will need to be implemented in backend)
 * @param {string} artistId - Artist ID
 * @returns {Promise<Object>} Artist details with top tracks
 */
export const getArtistById = async (artistId) => {
    try {
        
        const response = await axiosInstance.get(`/artists/${artistId}`);
        if (response.data.status === 'success') {
            return response.data;
        }
    } catch (error) {
        console.error('Error fetching artist details:', error);
    }
};

/**
 * Get artist's top tracks
 * @param {string} artistId - Artist ID
 * @returns {Promise<Object>} Top tracks of the artist
 */
export const getArtistTopTracks = async (artistId) => {
    try {
        
        const response = await axiosInstance.get(`/artists/${artistId}/top-tracks`);
        if (response.data.status === 'success') {
            return {
                ...response.data,
                data: response.data.data.map(formatTrackData)
            };
        }
        
    } catch (error) {
        console.error('Error fetching artist top tracks:', error);
    }
};

/**
 * Check if user follows an artist
 * @param {string} artistId - Artist ID
 * @returns {Promise<Object>} Follow status
 */
export const checkFollowingArtist = async (artistId) => {
    try {
        const response = await axiosInstance.get(`/users/me/follows/artists/${artistId}`);
        return response.data;
    } catch (error) {
        console.error('Error checking follow status:', error);
        
        
        return {
            status: 'success',
            isFollowing: false
        };
    }
};

/**
 * Follow/unfollow an artist
 * @param {string} artistId - Artist ID
 * @param {boolean} follow - True to follow, false to unfollow
 * @returns {Promise<Object>} Operation result
 */
export const followUnfollowArtist = async (artistId, follow) => {
    try {
        if (follow) {
            const response = await axiosInstance.post(`/users/me/follows/artists/${artistId}`);
            return response.data;
        } else {
            const response = await axiosInstance.delete(`/users/me/follows/artists/${artistId}`);
            return response.data;
        }
    } catch (error) {
        console.error('Error following/unfollowing artist:', error);
        throw error;
    }
};

/**
 * Check if user follows a creator
 * @param {string} creatorId - Creator ID
 * @returns {Promise<Object>} Follow status
 */
export const checkFollowingCreator = async (creatorId) => {
    try {
        const response = await axiosInstance.get(`/users/me/follows/creators/${creatorId}`);
        return response.data;
    } catch (error) {
        console.error('Error checking creator follow status:', error);
        
        
        return {
            status: 'success',
            isFollowing: false
        };
    }
};

/**
 * Follow/unfollow a creator
 * @param {string} creatorId - Creator ID
 * @param {boolean} follow - True to follow, false to unfollow
 * @returns {Promise<Object>} Operation result
 */
export const followUnfollowCreator = async (creatorId, follow) => {
    try {
        if (follow) {
            const response = await axiosInstance.post(`/users/me/follows/creators/${creatorId}`);
            return response.data;
        } else {
            const response = await axiosInstance.delete(`/users/me/follows/creators/${creatorId}`);
            return response.data;
        }
    } catch (error) {
        console.error('Error following/unfollowing creator:', error);
        throw error;
    }
};

/**
 * Get all playlists for the current user
 * @returns {Promise<Object>} User's playlists separated by content type
 */
const getUserPlaylists = async () => {
  try {
    const response = await axiosInstance.get('/playlists/user');
    
    
    if (response.data.success) {
      const allPlaylists = [...(response.data.trackPlaylists || []), ...(response.data.podcastPlaylists || [])];
      allPlaylists.forEach(playlist => {
      });
    }
    
    return response.data;
  } catch (error) {
    console.error('Error fetching user playlists:', error);
    throw error;
  }
};

/**
 * Get details for a specific playlist
 * @param {string} playlistId - ID of the playlist
 * @returns {Promise<Object>} Playlist details including content
 */
const getPlaylistDetails = async (playlistId) => {
  try {
    const response = await axiosInstance.get(`/playlists/${playlistId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching playlist details:', error);
    throw error;
  }
};

/**
 * Create a new playlist
 * @param {Object} playlistData - Playlist information
 * @returns {Promise<Object>} Created playlist data
 */
const createPlaylist = async (playlistData) => {
  try {
    const formData = new FormData();
    formData.append('title', playlistData.title);
    formData.append('description', playlistData.description || '');
    formData.append('is_public', playlistData.is_public ? '1' : '0');
    formData.append('content_type', playlistData.content_type);
    formData.append('favorite', playlistData.favorite ? '1' : '0');
    
    if (playlistData.playlist_image) {
      formData.append('playlist_image', playlistData.playlist_image);
    }
    
    const response = await axiosInstance.post('/playlists/create', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error creating playlist:', error);
    throw error;
  }
};

/**
 * Add content to a playlist
 * @param {string} playlistId - ID of the playlist
 * @param {string} contentId - ID of the track or podcast to add
 * @param {string} contentType - Type of content ('track' or 'podcast')
 * @returns {Promise<Object>} Result of the operation
 */
const addToPlaylist = async (playlistId, contentId, contentType) => {
  try {
    const response = await axiosInstance.post(`/playlists/${playlistId}/add`, {
      content_id: contentId,
      content_type: contentType
    });
    return response.data;
  } catch (error) {
    console.error('Error adding to playlist:', error);
    throw error;
  }
};

/**
 * Remove content from a playlist
 * @param {string} playlistId - ID of the playlist
 * @param {string} contentId - ID of the track or podcast to remove
 * @returns {Promise<Object>} Result of the operation
 */
const removeFromPlaylist = async (playlistId, contentId) => {
  try {
    const response = await axiosInstance.delete(`/playlists/${playlistId}/content/${contentId}`);
    return response.data;
  } catch (error) {
    console.error('Error removing from playlist:', error);
    throw error;
  }
};

/**
 * Delete an entire playlist
 * @param {string} playlistId - ID of the playlist to delete
 * @returns {Promise<Object>} Result of the operation
 */
const deletePlaylist = async (playlistId) => {
  try {
    const response = await axiosInstance.delete(`/playlists/${playlistId}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting playlist:', error);
    throw error;
  }
};

/**
 * Add content to favorites (Liked Song for tracks, Your Episodes for podcasts)
 * @param {string} contentId - ID of the track or podcast to add
 * @param {string} contentType - Type of content ('track' or 'podcast')
 * @returns {Promise<Object>} Result of the operation
 */
const addToFavorites = async (contentId, contentType) => {
  try {
    const response = await axiosInstance.post('/playlists/favorites/add', {
      content_id: contentId,
      content_type: contentType
    });
    return response.data;
  } catch (error) {
    console.error('Error adding to favorites:', error);
    
    if (error.response?.data?.already_favorited) {
      return {
        success: true,
        message: 'Item is already in favorites',
        already_favorited: true
      };
    }
    throw error;
  }
};

/**
 * Remove content from favorites
 * @param {string} contentId - ID of the track or podcast to remove
 * @param {string} contentType - Type of content ('track' or 'podcast')
 * @returns {Promise<Object>} Result of the operation
 */
const removeFromFavorites = async (contentId, contentType) => {
  try {
    const response = await axiosInstance.delete('/playlists/favorites/remove', {
      data: {
        content_id: contentId,
        content_type: contentType
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error removing from favorites:', error);
    throw error;
  }
};

/**
 * Check if content is favorited
 * @param {string} contentId - ID of the track or podcast to check
 * @param {string} contentType - Type of content ('track' or 'podcast')
 * @returns {Promise<Object>} Result containing is_favorited boolean
 */
const checkIfFavorited = async (contentId, contentType) => {
  try {
    const response = await axiosInstance.get('/playlists/favorites/check', {
      params: {
        content_id: contentId,
        content_type: contentType
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error checking if favorited:', error);
    throw error;
  }
};

/**
 * Check which playlists contain specific content
 * @param {string} contentId - ID of the track or podcast to check
 * @param {string} contentType - Type of content ('track' or 'podcast')
 * @returns {Promise<Object>} Result containing array of playlists that contain the content
 */
const checkPlaylistMembership = async (contentId, contentType) => {
  try {
    const response = await axiosInstance.get('/playlists/membership/check', {
      params: {
        content_id: contentId,
        content_type: contentType
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error checking playlist membership:', error);
    throw error;
  }
};

/**
 * Update a playlist
 * @param {string} playlistId - ID of the playlist to update
 * @param {Object} updateData - Data to update (title, description, is_public, playlist_image)
 * @returns {Promise<Object>} Result of the operation
 */
const updatePlaylist = async (playlistId, updateData) => {
  try {  
    const token = localStorage.getItem('token');
      const formData = new FormData();
    
    
    formData.append('_method', 'PUT');
    
    if (updateData.title !== undefined) {
      formData.append('title', updateData.title);
    }
    
    if (updateData.description !== undefined) {
      formData.append('description', updateData.description || '');
    }
    
    if (updateData.is_public !== undefined) {
      formData.append('is_public', updateData.is_public ? '1' : '0');
    }
    
    if (updateData.playlist_image) {
      formData.append('playlist_image', updateData.playlist_image);
    }
    
    const response = await axiosInstance.post(`/playlists/${playlistId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (response.data.playlist) {
    }
      return response.data;
  } catch (error) {
    console.error('=== API Error ===');
    console.error('Error object:', error);
    console.error('Error response:', error.response);
    console.error('Error status:', error.response?.status);
    console.error('Error data:', error.response?.data);
    console.error('Error message:', error.message);
    throw error;
  }
};

/**
 * Get artist playlist details by ID
 * @param {string} playlistId - Artist Playlist ID
 * @returns {Promise<Object>} Artist playlist details
 */
export const getArtistPlaylistById = async (playlistId) => {
    try {
        const response = await axiosInstance.get(`/playlists/artist/${playlistId}`);
        return response.data;    } catch (error) {
        console.error('Error fetching artist playlist details:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user profile by user ID
 * @param {string} userId - ID of the user
 * @returns {Promise<Object>} User profile data
 */
const getUserProfile = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/profile`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user's public playlists by user ID
 * @param {string} userId - ID of the user
 * @returns {Promise<Object>} User's public playlists separated by content type
 */
const getUserPublicPlaylists = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/playlists/public`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user public playlists:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user's top tracks from the last 30 days
 * @param {string} userId - ID of the user
 * @returns {Promise<Object>} User's top tracks this month
 */
const getUserTopTracks = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/top-tracks`, {
            params: { period: '30' } 
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching user top tracks:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Update user profile information
 * @param {string} userId - ID of the user
 * @param {Object} profileData - Profile data including display_name, country, and optional avatarFile
 * @returns {Promise<Object>} Updated user profile data
 */
const updateUserProfile = async (userId, profileData) => {
    try {
        const formData = new FormData();
        
        
        if (profileData.display_name !== undefined) {
            formData.append('display_name', profileData.display_name);
        }
        if (profileData.country !== undefined) {
            formData.append('country', profileData.country);
        }
        
        
        if (profileData.removeAvatar) {
            formData.append('remove_avatar', '1');
        }
        
        
        if (profileData.avatarFile) {
            formData.append('avatar', profileData.avatarFile);
        }

        const response = await axiosInstance.post(`/users/${userId}/profile/update`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        console.error('Error updating user profile:', error);
        return { status: 'error', message: error.message };    }
};

/**
 * Get all genres
 * @returns {Promise<Object>} All genres
 */
const getAllGenres = async () => {
    try {
        const response = await axiosInstance.get('/genres');
        return response.data;
    } catch (error) {
        console.error('Error fetching all genres:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Get random genres for navigation
 * @returns {Promise<Object>} Random genres for nav
 */
const getRandomGenresForNav = async () => {
    try {
        const response = await axiosInstance.get('/genres/nav');
        return response.data;
    } catch (error) {
        console.error('Error fetching random genres for nav:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Get genres by type (track or podcast)
 * @param {string} type - Type of genres ('track' or 'podcast')
 * @returns {Promise<Object>} Genres filtered by type
 */
const getGenresByType = async (type) => {
    try {
        const response = await axiosInstance.get(`/genres/type/${type}`);
        return response.data;
    } catch (error) {
        console.error(`Error fetching ${type} genres:`, error);
        return { success: false, message: error.message };
    }
};

/**
 * Get genre by ID
 * @param {string} genreId - ID of the genre
 * @returns {Promise<Object>} Genre details
 */
const getGenreById = async (genreId) => {
    try {
        const response = await axiosInstance.get(`/genres/${genreId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching genre:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Get tracks by genre for Browse Track page
 * @param {string} genreId - ID of the genre
 * @param {string} section - Section type ('new-release', 'popular', 'featured', 'best-ever')
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Object>} Tracks filtered by genre and section
 */
const getTracksByGenre = async (genreId, section = 'all', limit = 10) => {
    try {
        const response = await axiosInstance.get(`/genres/${genreId}/tracks`, {
            params: { section, limit }
        });
        return response.data;
    } catch (error) {
        console.error(`Error fetching ${section} tracks for genre:`, error);
        return { success: false, message: error.message };
    }
};

/**
 * Get podcasts by genre for Browse Podcast page
 * @param {string} genreId - ID of the genre
 * @param {number} limit - Number of podcasts to return
 * @returns {Promise<Object>} Podcasts filtered by genre
 */
const getPodcastsByGenre = async (genreId, limit = 10) => {
    try {
        const response = await axiosInstance.get(`/genres/${genreId}/podcasts`, {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching podcasts for genre:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Get artist playlists by genre
 * @param {string} genreId - ID of the genre
 * @param {number} limit - Number of playlists to return
 * @returns {Promise<Object>} Artist playlists with tracks matching the genre
 */
const getArtistPlaylistsByGenre = async (genreId, limit = 10) => {
    try {
        const response = await axiosInstance.get(`/genres/${genreId}/artist-playlists`, {
            params: { limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching artist playlists for genre:', error);
        return { success: false, message: error.message };
    }
};

/**
 * Get user statistics including public playlists, followers, and following counts
 * @param {string} userId - ID of the user
 * @returns {Promise<Object>} User's statistics
 */
const getUserStats = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/stats`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user statistics:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Follow/unfollow a user profile
 * @param {string} profileId - Profile ID to follow/unfollow
 * @param {boolean} follow - True to follow, false to unfollow
 * @returns {Promise<Object>} Operation result
 */
const followUnfollowUserProfile = async (profileId, follow) => {
    try {
        if (follow) {
            const response = await axiosInstance.post(`/users/me/follows/profiles/${profileId}`);
            return response.data;
        } else {
            const response = await axiosInstance.delete(`/users/me/follows/profiles/${profileId}`);
            return response.data;
        }
    } catch (error) {
        console.error('Error following/unfollowing user profile:', error);
        throw error;
    }
};

/**
 * Check if current user is following a profile
 * @param {string} profileId - Profile ID to check
 * @returns {Promise<Object>} Follow status
 */
const checkFollowingUserProfile = async (profileId) => {
    try {
        const response = await axiosInstance.get(`/users/me/follows/profiles/${profileId}`);
        return response.data;
    } catch (error) {
        console.error('Error checking user profile follow status:', error);
        
        
        return {
            status: 'success',
            isFollowing: false
        };
    }
};

/**
 * Get user followers list
 * @param {string} userId - ID of the user to get followers for
 * @returns {Promise<Object>} List of users who follow this user
 */
const getUserFollowers = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/followers`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user followers:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user following list
 * @param {string} userId - ID of the user to get following for
 * @returns {Promise<Object>} List of users, artists, creators that this user follows
 */
const getUserFollowing = async (userId) => {
    try {
        const response = await axiosInstance.get(`/users/${userId}/following`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user following:', error);
        return { status: 'error', message: error.message };
    }
};

export {  
  getUserPlaylists,
  getUserSavedArtistPlaylists,
  getPlaylistDetails,
  createPlaylist,
  addToPlaylist,
  removeFromPlaylist,
  deletePlaylist,
  addToFavorites,
  removeFromFavorites,
  checkIfFavorited,
  checkPlaylistMembership,
  updatePlaylist,
  getUserProfile,
  getUserPublicPlaylists,
  getUserTopTracks,
  updateUserProfile,
  getAllGenres,
  getRandomGenresForNav,  getGenresByType,
  getGenreById,
  getTracksByGenre,
  getPodcastsByGenre,
  getArtistPlaylistsByGenre,  getUserStats,
  getUserFollowers,
  getUserFollowing,
  followUnfollowUserProfile,
  checkFollowingUserProfile,
  saveAlbum,
  unsaveAlbum,  checkIfAlbumSaved,
  savePlaylist,
  unsavePlaylist,
  checkIfPlaylistSaved,
};

/**
 * Save album to user's library
 * @param {string} albumId - Album ID to save
 * @returns {Promise<Object>} Result of save operation
 */
const saveAlbum = async (albumId) => {
  try {
    const response = await axiosInstance.post('/albums/save', {
      album_id: albumId
    });
    return response.data;
  } catch (error) {
    console.error('Error saving album:', error);
    
    if (error.response?.data?.already_saved) {
      return {
        success: true,
        message: 'Album is already saved',
        already_saved: true
      };
    }
    throw error;
  }
};

/**
 * Remove album from user's library
 * @param {string} albumId - Album ID to remove
 * @returns {Promise<Object>} Result of remove operation
 */
const unsaveAlbum = async (albumId) => {
  try {
    const response = await axiosInstance.delete('/albums/unsave', {
      data: {
        album_id: albumId
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error unsaving album:', error);
    throw error;
  }
};

/**
 * Check if album is saved in user's library
 * @param {string} albumId - Album ID to check
 * @returns {Promise<Object>} Result containing is_saved boolean
 */
const checkIfAlbumSaved = async (albumId) => {
  try {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
     
    const response = await axiosInstance.get('/albums/check-saved', {
      params: {
        album_id: albumId
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Error checking if album saved:', error);
    console.error('Error response:', error.response?.data);
    
    // Handle 404 errors gracefully (album not found)
    if (error.response?.status === 404) {
      return { success: true, is_saved: false, message: 'Album not found' };
    }
    throw error;
  }
};

/**
 * Save playlist to user's library
 * @param {string} playlistId - Playlist ID to save
 * @returns {Promise<Object>} Result of save operation
 */
const savePlaylist = async (playlistId) => {
  try {
    const response = await axiosInstance.post('/playlists/save', {
      playlist_id: playlistId
    });
    return response.data;
  } catch (error) {
    console.error('Error saving playlist:', error);
    
    if (error.response?.data?.already_saved) {
      return {
        success: true,
        message: 'Playlist is already saved',
        already_saved: true
      };
    }
    throw error;
  }
};

/**
 * Remove playlist from user's library
 * @param {string} playlistId - Playlist ID to remove
 * @returns {Promise<Object>} Result of remove operation
 */
const unsavePlaylist = async (playlistId) => {
  try {
    const response = await axiosInstance.delete('/playlists/unsave', {
      data: {
        playlist_id: playlistId
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error unsaving playlist:', error);
    throw error;
  }
};

/**
 * Check if playlist is saved in user's library
 * @param {string} playlistId - Playlist ID to check
 * @returns {Promise<Object>} Result containing is_saved boolean
 */
const checkIfPlaylistSaved = async (playlistId) => {
  try {
    const response = await axiosInstance.get('/playlists/check-saved', {
      params: {
        playlist_id: playlistId
      }
    });
    return response.data;
  } catch (error) {
    // Handle 404 errors gracefully (playlist not found)
    if (error.response?.status === 404) {
      return { success: true, is_saved: false, message: 'Playlist not found' };
    }
    console.error('Error checking if playlist saved:', error);
    throw error;
  }
};

/**
 * Report a track for inappropriate content, copyright violation, etc.
 * @param {Object} reportData - Report information
 * @param {string} reportData.track_id - ID of the track being reported
 * @param {string} reportData.reason - Reason for reporting (copyright, inappropriate_content, spam, hate_speech, violence, other)
 * @param {string} reportData.additional_details - Additional details about the report (optional)
 * @returns {Promise<Object>} Result of the report submission
 */
export const reportTrack = async (reportData) => {
  try {
    const response = await axiosInstance.post('/reports/track', {
      track_id: reportData.track_id,
      reason: reportData.reason,
      additional_details: reportData.additional_details
    });
    return response.data;
  } catch (error) {
    console.error('Error reporting track:', error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { success: false, message: 'Failed to submit report' };
  }
};

/**
 * Check if user can submit a report (check 30-minute cooldown)
 * @returns {Promise<Object>} Report cooldown status
 */
export const checkReportCooldown = async () => {
  try {
    const response = await axiosInstance.get('/reports/check-cooldown');
    return response.data;
  } catch (error) {
    console.error('Error checking report cooldown:', error);
    if (error.response?.data) {
      return error.response.data;
    }
    return { success: false, message: 'Failed to check report status' };
  }
};

/**
 * Increment listened count for album artist
 * @param {string} albumId - Album ID to increment listened count
 * @returns {Promise<Object>} Result of the increment operation
 */
export const incrementAlbumListened = async (albumId) => {
  try {
    const response = await axiosInstance.post(`/albums/${albumId}/increment-listened`);
    return response.data;
  } catch (error) {
    console.error('Error incrementing album listened count:', error);
    return { success: false, message: 'Failed to increment album listened count' };
  }
};

/**
 * Increment listened count for artist playlist
 * @param {string} playlistId - Artist playlist ID to increment listened count
 * @returns {Promise<Object>} Result of the increment operation
 */
export const incrementArtistPlaylistListened = async (playlistId) => {
  try {
    const response = await axiosInstance.post(`/playlists/artist/${playlistId}/increment-listened`);
    return response.data;
  } catch (error) {
    console.error('Error incrementing artist playlist listened count:', error);
    return { success: false, message: 'Failed to increment artist playlist listened count' };
  }
};

/**
 * Get popular artists based on recent plays in last 30 days
 * @param {number} limit - Number of artists to return (default 10)
 * @returns {Promise<Object>} Popular artists with play counts
 */
export const getPopularArtists = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/artists/popular', {
            params: { limit }
        });
        if (response.data.status === 'success') {
            return response.data;
        }
        return response.data;
    } catch (error) {
        console.error('Error fetching popular artists:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user's saved albums
 * @param {number} limit - Number of albums to return
 * @param {number} offset - Offset for pagination
 * @returns {Promise<Object>} User's saved albums
 */
export const getUserSavedAlbums = async (limit = 20, offset = 0) => {
    try {
        const response = await axiosInstance.get('/user/saved-albums', {
            params: { limit, offset }
        });
        
        if (response.data.status === 'success') {
            return {
                success: true,
                data: response.data.data || [],
                total: response.data.total || 0
            };
        }
        
        return {
            success: false,
            message: response.data.message || 'Failed to fetch saved albums',
            data: []
        };
    } catch (error) {
        console.error('Error fetching user saved albums:', error);
        return { 
            success: false, 
            message: error.response?.data?.message || error.message,
            data: []
        };
    }
};

/**
 * Check if album is saved by user
 * @param {string} albumId - Album ID to check
 * @returns {Promise<Object>} Save status
 */
export const checkAlbumSaved = async (albumId) => {
    try {
        const response = await axiosInstance.get(`/user/saved-albums/check/${albumId}`);
        return response.data;
    } catch (error) {
        console.error('Error checking album save status:', error);
        return { success: false, saved: false };
    }
};

/**
 * Save/Unsave album for user
 * @param {string} albumId - Album ID
 * @param {boolean} save - true to save, false to unsave
 * @returns {Promise<Object>} Operation result
 */
export const toggleAlbumSave = async (albumId, save = true) => {
    try {
        const endpoint = save ? '/user/save-album' : '/user/unsave-album';
        const response = await axiosInstance.post(endpoint, { album_id: albumId });
        return response.data;
    } catch (error) {
        console.error('Error toggling album save:', error);
        return { 
            success: false, 
            message: error.response?.data?.message || error.message 
        };
    }
};

/**
 * Get user saved artist playlists
 */
const getUserSavedArtistPlaylists = async () => {
    try {
        const response = await axiosInstance.get('/playlists/user/saved-artist-playlists');
        return response.data;
    } catch (error) {
        console.error('Error fetching user saved artist playlists:', error);
        throw error;
    }
};

/**
 * Get user saved playlists profile
 * @returns {Promise<Object>} User saved playlists from user_saves_playlists_profile table
 */
export const getUserSavedPlaylistsProfile = async () => {
    try {
        const response = await axiosInstance.get('/playlists/user/saved-playlists-profile');
        return response.data;
    } catch (error) {
        console.error('Error fetching user saved playlists profile:', error);
        throw error;
    }
};

/**
 * Get user's recently played tracks (tracks only, no podcasts)
 * @param {number} limit - Number of tracks to return
 * @returns {Promise<Object>} Recently played tracks
 */
export const getRecentlyPlayed = async (limit = 10) => {
    try {
        const { PlaybackService } = await import('./PlaybackService');
        const response = await PlaybackService.getRecentlyPlayed();
        
        if (response.status === 'success' && response.data) {
            // Filter only tracks and deduplicate
            const tracks = response.data;
            const seenTrackIds = new Set();
            const uniqueTracks = [];
            
            for (const item of tracks) {
                // Only process tracks, skip podcasts
                if (item.content_type !== 'track' || !item.track) continue;
                
                const trackId = item.track.track_id;
                if (!trackId || seenTrackIds.has(trackId)) continue;
                
                seenTrackIds.add(trackId);
                
                uniqueTracks.push({
                    id: item.track.track_id,
                    track_id: item.track.track_id,
                    name: item.track.title,
                    image: item.track.trackimage_url || 'https://via.placeholder.com/300?text=' + encodeURIComponent(item.track.title),
                    artist: item.track.artist_name || 'Unknown Artist',
                    artist_name: item.track.artist_name || 'Unknown Artist',
                    artist_id: item.track.artist_id,
                    artists: item.track.artists || [],
                    type: 'track',
                    content_type: 'track',
                    audio_url: item.track.audio_url,
                    played_at: item.played_at
                });
                
                if (uniqueTracks.length >= limit) break;
            }
            
            return {
                status: 'success',
                data: uniqueTracks
            };
        }
        
        return response;
    } catch (error) {
        console.error('Error fetching recently played tracks:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get user's recently played tracks for section display (optimized)
 * @param {number} limit - Number of tracks to return (max 10)
 * @returns {Promise<Object>} Recently played tracks
 */
export const getRecentlyPlayedTracksSection = async (limit = 10) => {
    try {
        const { PlaybackService } = await import('./PlaybackService');
        const response = await PlaybackService.getRecentlyPlayedTracksSection(limit);
        
        if (response.status === 'success' && response.data) {
            return {
                status: 'success',
                data: response.data
            };
        }
        
        return response;
    } catch (error) {
        console.error('Error fetching recently played tracks for section:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get top artists for user based on listening activity
 * @param {number} limit - Number of artists to return (max 50)
 * @returns {Promise<Object>} Top artists for user
 */
export const getTopArtistsForUser = async (limit = 10) => {
    try {
        const { PlaybackService } = await import('./PlaybackService');
        const response = await PlaybackService.getTopArtistsForUser(limit);
        
        if (response.status === 'success' && response.data) {
            return {
                status: 'success',
                data: response.data,
                meta: response.meta
            };
        }
        
        return response;
    } catch (error) {
        console.error('Error fetching top artists for user:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get more content from a random followed artist for "More from Artist" section
 * @param {number} limit - Number of items to return (max 10)
 * @returns {Promise<Object>} Mixed content from a followed artist
 */
export const getMoreFromFollowedArtist = async (limit = 10) => {
    try {
        const response = await axiosInstance.get('/artists/more-from-followed', {
            params: { limit }
        });
        
        if (response.data.status === 'success') {
            return {
                status: 'success',
                data: response.data.data,
                artist: response.data.artist,
                meta: response.data.meta
            };
        }
        
        return response.data;
    } catch (error) {
        console.error('Error fetching more from followed artist:', error);
        console.error('Response data:', error.response?.data);
        console.error('Status:', error.response?.status);
        
        // Handle case where user has no followed artists
        if (error.response?.status === 404 && error.response?.data?.message === 'Artist not found') {
            return {
                status: 'success',
                data: [],
                artist: null,
                meta: {},
                message: 'No followed artists found'
            };
        }
        
        return { 
            status: 'error', 
            message: error.response?.data?.message || error.message,
            details: error.response?.data
        };
    }
};

/**
 * Get all content from a specific followed artist with pagination
 * @param {string} artistId - Artist ID
 * @param {number} page - Page number
 * @param {number} limit - Number of items per page
 * @returns {Promise<Object>} All content from the artist with pagination
 */
export const getAllFromFollowedArtist = async (artistId, page = 1, limit = 30) => {
    try {
        const response = await axiosInstance.get(`/artists/all-from-followed/${artistId}`, {
            params: { page, limit }
        });
        
        if (response.data.status === 'success') {
            return {
                status: 'success',
                data: response.data.data,
                artist: response.data.artist,
                pagination: response.data.pagination
            };
        }
        
        return response.data;    } catch (error) {
        console.error('Error fetching all content from followed artist:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get trending tracks based on recent listening activity
 * @param {number} limit - Number of trending tracks to return (max 20)
 * @param {number} hours - Hours to look back for trending analysis (default 24)
 * @returns {Promise<Object>} Trending tracks data
 */
export const getTrendingTracks = async (limit = 10, hours = 24) => {
    try {
        const response = await axiosInstance.get('/tracks/trending', {
            params: { limit, hours }
        });
        
        if (response.data.status === 'success') {
            return {
                status: 'success',
                data: response.data.data,
                meta: response.data.meta
            };
        }
        
        return response.data;
    } catch (error) {
        console.error('Error fetching trending tracks:', error);
        return { status: 'error', message: error.message };
    }
};

/**
 * Get personalized recommendations for user
 * @param {number} limit - Number of recommendations to return (max 20)
 * @returns {Promise<Object>} Personalized recommendations
 */
export const getRecommendationsForUser = async (limit = 10) => {
    try {
        console.log('🎵 API: Calling recommendations endpoint...');
        const response = await axiosInstance.get('/recommendations/for-you', {
            params: { limit }
        });
        
        console.log('🎵 API: Recommendations response:', response.data);
        
        if (response.data.status === 'success') {
            return {
                status: 'success',
                data: response.data.data,
                meta: response.data.meta
            };
        }
        
        return response.data;
    } catch (error) {
        console.error('🎵 API Error fetching recommendations:', error);
        
        // Fallback to test endpoint if main fails
        try {
            console.log('🎵 API: Trying fallback test endpoint...');
            const fallbackResponse = await axiosInstance.get('/test-recommendations');
            
            if (fallbackResponse.data.status === 'success') {
                return {
                    status: 'success',
                    data: fallbackResponse.data.data,
                    meta: fallbackResponse.data.meta
                };
            }
        } catch (fallbackError) {
            console.error('🎵 API: Fallback also failed:', fallbackError);
        }
        
        return { 
            status: 'error', 
            message: error.response?.data?.message || error.message,
            data: []
        };
    }
};

