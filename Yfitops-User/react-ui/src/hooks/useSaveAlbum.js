import { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { saveAlbum, unsaveAlbum, checkIfAlbumSaved } from '../services/api';
import Context from '../store/Context';
import { saveStatusCache } from '../utils/saveStatusCache';

/**
 * Simplified hook for managing album save/unsave functionality
 * @param {string} albumId - The ID of the album
 * @returns {Object} Object containing save state and methods
 */
export const useSaveAlbum = (albumId) => {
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
    
    if (!albumId || !isLogin || !mountedRef.current) {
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


    // Debug: Check authentication
    const token = localStorage.getItem('token');

    // Check cache first
    const cached = saveStatusCache.getAlbumStatus(albumId, userId);
    if (cached) {
      if (mountedRef.current) {
        setIsSaved(cached.isSaved);
        setIsLoading(false);
      }
      // Return immediately to avoid unnecessary API call
      return;
    }

    // Check if there's already a pending request
    if (saveStatusCache.hasPendingRequest('album', albumId)) {
      return;
    }    // Start loading
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    // Create and track the API request
    const requestPromise = checkIfAlbumSaved(albumId);
    saveStatusCache.setPendingRequest('album', albumId, requestPromise);

    try {
      const response = await requestPromise;
        if (mountedRef.current) {
        if (response.success) {
          const savedStatus = response.is_saved || false;
          setIsSaved(savedStatus);
          saveStatusCache.setAlbumStatus(albumId, userId, savedStatus);        
        } else 
        {
          setIsSaved(false);
        }
      } else {
        return
      }
    } catch (err) {      if (mountedRef.current) {
        if (err.response?.status === 404) {
          setIsSaved(false);
          saveStatusCache.setAlbumStatus(albumId, userId, false);
        } else {
          console.error('❌ Error checking album save status:', err);
          setError(err.message);
          setIsSaved(false);
        }
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [albumId, isLogin]);  // Effect to check save status when component mounts or dependencies change
  useEffect(() => {
    if (albumId && isLogin) {
      // Force clear cache on first load to ensure fresh data
      const userId = getCurrentUserId();
      if (userId) {
        saveStatusCache.clearItemCache('album', albumId, userId);
      }
      checkSaveStatus();
    } else {
      setIsSaved(false);
    }
  }, [albumId, isLogin, checkSaveStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);  // Toggle save/unsave album
  const toggleSave = useCallback(async () => {
    if (!albumId || !isLogin || isLoading) {
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) return;

    setIsLoading(true);
    setError(null);

    try {
      let response;
      if (isSaved) {
        response = await unsaveAlbum(albumId);
        if (response.success || response.already_removed) {
          setIsSaved(false);
          saveStatusCache.setAlbumStatus(albumId, userId, false);
        }
      } else {
        response = await saveAlbum(albumId);
        if (response.success || response.already_saved) {
          setIsSaved(true);
          saveStatusCache.setAlbumStatus(albumId, userId, true);
        }
      }
    } catch (err) {
      console.error('Error toggling album save:', err);
      setError(err.message);
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [albumId, isLogin, isSaved, isLoading]);

  return {
    isSaved,
    isLoading,
    error,
    toggleSave
  };
};

export default useSaveAlbum;
