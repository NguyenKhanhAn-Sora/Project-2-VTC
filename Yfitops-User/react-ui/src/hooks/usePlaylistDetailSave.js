import { useState, useEffect, useContext, useCallback } from 'react';
import { saveUserPlaylist, unsaveUserPlaylist, checkIfUserPlaylistSaved } from '../services/api';
import Context from '../store/Context';
import { saveStatusCache } from '../utils/saveStatusCache';

/**
 * Optimized cache-first hook for user playlist save functionality
 * Designed specifically for PlaylistDetail page to save user-created playlists
 * @param {string} playlistId - The ID of the playlist to save/unsave
 * @returns {Object} Object containing save state and methods
 */
export const usePlaylistDetailSave = (playlistId) => {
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
    }
  };

  // Check save status synchronously from cache first, then async from API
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
      console.log('💾 [PlaylistDetail] Using cached playlist status:', playlistId, 'isSaved:', cached.isSaved);
      setIsSaved(cached.isSaved);
      return; // Stop here if cache exists
    }

    // 2. Only call API if no cache exists
    const fetchStatus = async () => {
      try {
        setIsLoading(true);
        
        // Use the correct API endpoint for checking if user playlist is saved
        const response = await checkIfUserPlaylistSaved(playlistId);
        if (response.success) {
          const savedStatus = response.is_saved || false;
          
          // Update both state and cache
          setIsSaved(savedStatus);
          saveStatusCache.setPlaylistStatus(playlistId, userId, savedStatus);
        } else {
          setIsSaved(false);
        }
      } catch (error) {
        console.error('❌ [PlaylistDetail] Error fetching playlist status:', error);
        // If it's a 404 error, playlist is not saved
        if (error.response?.status === 404) {
          setIsSaved(false);
          saveStatusCache.setPlaylistStatus(playlistId, userId, false);
        } else {
          setIsSaved(false);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchStatus();
  }, [playlistId, isLogin]);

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
    setIsLoading(true);

    // Update cache optimistically
    saveStatusCache.setPlaylistStatus(playlistId, userId, newSavedStatus);

    try {
      let response;
      if (isSaved) {
        // Remove playlist from user's library
        response = await unsaveUserPlaylist(playlistId);
      } else {
        // Save playlist to user's library
        response = await saveUserPlaylist(playlistId);
      }

      // If API call fails, revert the optimistic update
      if (!response.success && !response.already_saved && !response.already_removed) {
        setIsSaved(isSaved); // Revert to previous state
        saveStatusCache.setPlaylistStatus(playlistId, userId, isSaved);
      } else {
        
        // Dispatch event to notify other components about the change
        window.dispatchEvent(new CustomEvent('playlistSaveStatusChanged', {
          detail: {
            playlistId,
            isSaved: newSavedStatus,
            userId
          }
        }));
      }
    } catch (error) {
      console.error('❌ [PlaylistDetail] Error toggling playlist save:', error);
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

export default usePlaylistDetailSave;
