import { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { savePlaylist, unsavePlaylist, checkIfPlaylistSaved } from '../services/api';
import Context from '../store/Context';
import { saveStatusCache } from '../utils/saveStatusCache';

/**
 * Simplified hook for managing playlist save/unsave functionality
 * @param {string} playlistId - The ID of the playlist
 * @returns {Object} Object containing save state and methods
 */
export const useSavePlaylist = (playlistId) => {
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { isLogin } = useContext(Context);
  const mountedRef = useRef(true);

  // Get current user ID
  const getCurrentUserId = () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user).user_id : null;
    } catch {
      return null;
    }
  };
  // Check save status with cache
  const checkSaveStatus = useCallback(async () => {
    
    if (!playlistId || !isLogin || !mountedRef.current) {
      setIsSaved(false);
      setIsLoading(false);
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) {
      setIsSaved(false);
      setIsLoading(false);
      return;
    }


    // Check cache first
    const cached = saveStatusCache.getPlaylistStatus(playlistId, userId);
    if (cached) {
      if (mountedRef.current) {
        setIsSaved(cached.isSaved);
        setIsLoading(false);
      }
      return;
    }

    // Check if there's already a pending request
    if (saveStatusCache.hasPendingRequest('playlist', playlistId)) {
      return;
    }

    // Start loading
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    // Create and track the API request
    const requestPromise = checkIfPlaylistSaved(playlistId);
    saveStatusCache.setPendingRequest('playlist', playlistId, requestPromise);

    try {
      const response = await requestPromise;
      
      if (mountedRef.current) {
        if (response.success) {
          const savedStatus = response.is_saved || false;
          setIsSaved(savedStatus);
          saveStatusCache.setPlaylistStatus(playlistId, userId, savedStatus);
        } else {
          setIsSaved(false);
        }
      }
    } catch (err) {
      if (mountedRef.current) {
        if (err.response?.status === 404) {
          setIsSaved(false);
          saveStatusCache.setPlaylistStatus(playlistId, userId, false);
        } else {
          console.error('❌ Error checking playlist save status:', err);
          setError(err.message);
          setIsSaved(false);
        }
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [playlistId, isLogin]);  // Effect to check save status when component mounts or dependencies change
  useEffect(() => {
    if (playlistId && isLogin) {
      // Force clear cache on first load to ensure fresh data
      const userId = getCurrentUserId();
      if (userId) {
        saveStatusCache.clearItemCache('playlist', playlistId, userId);
      }
      checkSaveStatus();
    } else {
      setIsSaved(false);
    }
  }, [playlistId, isLogin, checkSaveStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);  // Toggle save/unsave playlist
  const toggleSave = useCallback(async () => {
    if (!playlistId || !isLogin || isLoading) {
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) return;

    setIsLoading(true);
    setError(null);

    try {
      let response;
      if (isSaved) {
        response = await unsavePlaylist(playlistId);
        if (response.success || response.already_removed) {
          setIsSaved(false);
          saveStatusCache.setPlaylistStatus(playlistId, userId, false);
        }
      } else {
        response = await savePlaylist(playlistId);
        if (response.success || response.already_saved) {
          setIsSaved(true);
          saveStatusCache.setPlaylistStatus(playlistId, userId, true);
        }
      }
    } catch (err) {
      console.error('Error toggling playlist save:', err);
      setError(err.message);
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [playlistId, isLogin, isSaved, isLoading]);

  return {
    isSaved,
    isLoading,
    error,
    toggleSave
  };
};

export default useSavePlaylist;
