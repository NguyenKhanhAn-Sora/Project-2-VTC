import { useState, useEffect, useContext, useCallback } from 'react';
import { saveAlbum, unsaveAlbum, checkIfAlbumSaved } from '../services/api';
import Context from '../store/Context';
import { saveStatusCache } from '../utils/saveStatusCache';
import libraryEventSystem from '../utils/libraryEventSystem';

/**
 * Optimized cache-first hook for album save functionality
 * Eliminates race conditions by prioritizing cache over async API calls
 * @param {string} albumId - The ID of the album
 * @returns {Object} Object containing save state and methods
 */
export const useSaveAlbumSync = (albumId) => {
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { isLogin } = useContext(Context);

  
  const getCurrentUserId = () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user).user_id : null;
    } catch {
      return null;
    }
  };  
  useEffect(() => {
    if (!albumId || !isLogin) {
      setIsSaved(false);
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) {
      setIsSaved(false);
      return;
    }

    
    const cached = saveStatusCache.getAlbumStatus(albumId, userId);
    if (cached) {
      setIsSaved(cached.isSaved);
      return; 
    }

    
    const fetchStatus = async () => {
      try {
        setIsLoading(true);
        
        const response = await checkIfAlbumSaved(albumId);
        if (response.success) {
          const savedStatus = response.is_saved || false;
          
          
          setIsSaved(savedStatus);
          saveStatusCache.setAlbumStatus(albumId, userId, savedStatus);
        }
      } catch (error) {
        console.error('❌ Error fetching album status:', error);
        setIsSaved(false);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStatus();
  }, [albumId, isLogin]);

  
  useEffect(() => {
    if (!albumId || !isLogin) return;

    const unsubscribe = libraryEventSystem.subscribe('album-unsaved', (data) => {
      if (data.albumId === albumId) {
        setIsSaved(false);
        
        
        const userId = getCurrentUserId();
        if (userId) {
          saveStatusCache.setAlbumStatus(albumId, userId, false);
        }
      }
    });

    return unsubscribe;
  }, [albumId, isLogin]);

  
  const toggleSave = useCallback(async () => {
    if (!albumId || !isLogin || isLoading) {
      return;
    }

    const userId = getCurrentUserId();
    if (!userId) return;

    
    const newSavedStatus = !isSaved;
    setIsSaved(newSavedStatus);
    setIsLoading(true);

    
    saveStatusCache.setAlbumStatus(albumId, userId, newSavedStatus);

    try {
      let response;
      if (isSaved) {
        response = await unsaveAlbum(albumId);
      } else {
        response = await saveAlbum(albumId);
      }      
      if (!response.success && !response.already_saved && !response.already_removed) {
        setIsSaved(isSaved); 
        saveStatusCache.setAlbumStatus(albumId, userId, isSaved);
      } else {
        
        libraryEventSystem.emitAlbumSaveChange(albumId, newSavedStatus);
      }
    } catch (error) {
      console.error('❌ Error toggling album save:', error);
      
      setIsSaved(isSaved);
      saveStatusCache.setAlbumStatus(albumId, userId, isSaved);
    } finally {
      setIsLoading(false);
    }
  }, [albumId, isLogin, isSaved, isLoading]);

  return {
    isSaved,
    isLoading,
    toggleSave
  };
};

export default useSaveAlbumSync;
