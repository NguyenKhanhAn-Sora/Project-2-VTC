import { useState, useEffect, useContext, useCallback } from 'react';
import { savePlaylist, unsavePlaylist, checkIfPlaylistSaved } from '../services/api';
import Context from '../store/Context';
import { saveStatusCache } from '../utils/saveStatusCache';
import libraryEventSystem from '../utils/libraryEventSystem';

/**
 * Optimized cache-first hook for playlist save functionality
 * Eliminates race conditions by prioritizing cache over async API calls
 * @param {string} playlistId - The ID of the playlist
 * @param {string} playlistType - Type of playlist ('artist' or 'public'), defaults to 'public'
 * @returns {Object} Object containing save state and methods
 */
export const useSavePlaylistSync = (playlistId, playlistType = 'public') => {
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { isLogin } = useContext(Context);

  // Get current user ID
  const getCurrentUserId = () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user).user_id : null;
    } catch {
      return null;
    }  };  // Check save status synchronously from cache first, then async from API
  useEffect(() => {
    
    if (!playlistId || !isLogin) {
      setIsSaved(false);
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) {
      setIsSaved(false);
      return;
    }

    // 1. Check cache first - SYNCHRONOUS
    const cached = saveStatusCache.getPlaylistStatus(playlistId, userId);
    if (cached) {
      setIsSaved(cached.isSaved);
      return; // Stop here if cache exists
    }

    // 2. Only call API if no cache exists
    const fetchStatus = async () => {
      try {
        setIsLoading(true);
        
        const response = await checkIfPlaylistSaved(playlistId);
        if (response.success) {
          const savedStatus = response.is_saved || false;
          
          // Update both state and cache
          setIsSaved(savedStatus);
          saveStatusCache.setPlaylistStatus(playlistId, userId, savedStatus);
        }
      } catch (error) {
        console.error('❌ [PlaylistSync] Error fetching playlist status:', error);
        setIsSaved(false);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStatus();
  }, [playlistId, isLogin]);

  // Listen for library events to handle real-time updates from other components
  useEffect(() => {
    if (!playlistId || !isLogin) return;

    const eventType = playlistType === 'artist' ? 'artist-playlist-unsaved' : 'playlist-unsaved';
    
    const unsubscribe = libraryEventSystem.subscribe(eventType, (data) => {
      if (data.playlistId === playlistId) {
        setIsSaved(false);
        
        // Update cache
        const userId = getCurrentUserId();
        if (userId) {
          saveStatusCache.setPlaylistStatus(playlistId, userId, false);
        }
      }
    });

    return unsubscribe;
  }, [playlistId, isLogin, playlistType]);

  // Toggle save/unsave playlist with optimistic updates
  const toggleSave = useCallback(async () => {
    if (!playlistId || !isLogin || isLoading) {
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) return;

    // Optimistic update - update UI immediately
    const newSavedStatus = !isSaved;
    setIsSaved(newSavedStatus);
    setIsLoading(true);    // Update cache optimistically
    saveStatusCache.setPlaylistStatus(playlistId, userId, newSavedStatus);

    try {
      let response;
      if (isSaved) {
        response = await unsavePlaylist(playlistId);
      } else {
        response = await savePlaylist(playlistId);
      }      // If API call fails, revert the optimistic update
      if (!response.success && !response.already_saved && !response.already_removed) {
        setIsSaved(isSaved); // Revert to previous state
        saveStatusCache.setPlaylistStatus(playlistId, userId, isSaved);      } else {
        // Emit library event for real-time updates
        libraryEventSystem.emitPlaylistSaveChange(playlistId, newSavedStatus, playlistType);
        return;
      }
    } catch (error) {
      console.error('❌ [PlaylistSync] Error toggling playlist save:', error);
      // Revert optimistic update on error
      setIsSaved(isSaved);
      saveStatusCache.setPlaylistStatus(playlistId, userId, isSaved);
    } finally {
      setIsLoading(false);
    }
  }, [playlistId, isLogin, isSaved, isLoading]);

  return {
    isSaved,
    isLoading,
    toggleSave
  };
};

export default useSavePlaylistSync;
