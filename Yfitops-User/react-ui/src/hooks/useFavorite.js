import { useState, useEffect, useContext } from 'react';
import { addToFavorites, removeFromFavorites, checkIfFavorited } from '../services/api';
import Context from '../store/Context';
import { useFavoriteContext } from '../store/FavoriteContext';

/**
 * Optimized custom hook for managing favorite status of tracks/podcasts
 * Uses caching and event-driven updates for better performance
 */
export const useFavorite = (item, type) => {
    const [isFavorited, setIsFavorited] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { playlistUpdateCallback } = useContext(Context);
    const { getFavoriteStatus, setFavoriteStatus, hasCachedStatus } = useFavoriteContext();

    
    const contentType = type || (item?.podcast_id ? 'podcast' : 'track');
    const contentId = item?.podcast_id || item?.track_id;    
    useEffect(() => {
        const checkFavoriteStatus = async () => {
            if (!item || !contentId) return;
            
            
            if (hasCachedStatus(contentId, contentType)) {
                setIsFavorited(getFavoriteStatus(contentId, contentType));
                return;
            }
            
            try {
                
                const response = await checkIfFavorited(contentId, contentType);
                if (response.success) {
                    setIsFavorited(response.is_favorited);
                    
                    setFavoriteStatus(contentId, contentType, response.is_favorited);
                }
            } catch (error) {
                console.error('Error checking favorite status:', error);
            }
        };

        checkFavoriteStatus();
    }, [item, type, contentId, contentType, getFavoriteStatus, setFavoriteStatus, hasCachedStatus]);    
    useEffect(() => {
        if (!contentId) return;

        let updateTimeout = null;        const handleFavoriteChange = (event) => {
            const { detail } = event;
            
            if (detail && detail.contentId === String(contentId) && detail.contentType === contentType) {
                
                
                if (updateTimeout) clearTimeout(updateTimeout);
                
                updateTimeout = setTimeout(() => {
                    setIsFavorited(detail.isFavorited);
                    
                    setFavoriteStatus(contentId, contentType, detail.isFavorited);
                }, 50);
            } else {
                return; 
            }
        };        const handlePlaylistUpdate = (event) => {
            const { detail } = event;
            
            
            if (detail && detail.playlistType === 'favorites' && 
                detail.contentId === String(contentId) && detail.contentType === contentType) {
                
                
                if (updateTimeout) clearTimeout(updateTimeout);
                
                updateTimeout = setTimeout(() => {
                    const newStatus = detail.action === 'add' ? true : false; 
                    setIsFavorited(newStatus);
                    
                    setFavoriteStatus(contentId, contentType, newStatus);
                }, 50);
                return;
            }
            
            
            if (detail && detail.isDefaultPlaylist && 
                detail.contentId === String(contentId) && detail.contentType === contentType &&
                (detail.action === 'unfavorite' || detail.action === 'remove')) {
                
                
                if (updateTimeout) clearTimeout(updateTimeout);
                
                updateTimeout = setTimeout(() => {
                    setIsFavorited(false); 
                    
                    setFavoriteStatus(contentId, contentType, false);
                }, 50);
                return;
            }
            
            
            return;
        };

        
        window.addEventListener('favoriteStatusChanged', handleFavoriteChange);
        window.addEventListener('playlistUpdated', handlePlaylistUpdate);
        
        return () => {
            window.removeEventListener('favoriteStatusChanged', handleFavoriteChange);
            window.removeEventListener('playlistUpdated', handlePlaylistUpdate);
            if (updateTimeout) clearTimeout(updateTimeout);
        };
    }, [contentId, contentType, isFavorited, setFavoriteStatus]);
    const toggleFavorite = async () => {
        if (!item || isLoading || !contentId) return;
        
        setIsLoading(true);
        
        try {
            let response;
            if (isFavorited) {
                response = await removeFromFavorites(contentId, contentType);
            } else {
                response = await addToFavorites(contentId, contentType);
            }
              
            if (response.success) {
                const newStatus = !isFavorited;
                setIsFavorited(newStatus);
                
                
                setFavoriteStatus(contentId, contentType, newStatus);
                  
                setTimeout(() => {
                    const defaultPlaylistTitle = contentType === 'track' ? 'Liked Song' : 'Your Episodes';
                    
                    window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                        detail: { 
                            action: newStatus ? 'add' : 'remove',
                            contentId,
                            contentType,
                            playlistType: 'favorites',
                            playlistTitle: defaultPlaylistTitle,
                            
                            isDefaultPlaylist: true,
                            
                            targetPlaylistTitle: defaultPlaylistTitle
                        }
                    }));                }, 100);
                
                
                
            } else {
                console.error('Failed to toggle favorite:', response.message);
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            
            
            if (error.response?.data?.already_favorited) {
                setIsFavorited(true);
                setFavoriteStatus(contentId, contentType, true);
                
                setTimeout(() => {
                    const defaultPlaylistTitle = contentType === 'track' ? 'Liked Song' : 'Your Episodes';
                      window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                        detail: { 
                            action: 'add',
                            contentId,
                            contentType,
                            playlistType: 'favorites',
                            playlistTitle: defaultPlaylistTitle,
                            isDefaultPlaylist: true,
                            targetPlaylistTitle: defaultPlaylistTitle
                        }
                    }));
                }, 100);
            } else if (error.response?.data?.already_removed) {
                setIsFavorited(false);
                setFavoriteStatus(contentId, contentType, false);
                
                setTimeout(() => {
                    const defaultPlaylistTitle = contentType === 'track' ? 'Liked Song' : 'Your Episodes';
                    
                    window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                        detail: { 
                            action: 'remove',
                            contentId,
                            contentType,
                            playlistType: 'favorites',
                            playlistTitle: defaultPlaylistTitle,
                            isDefaultPlaylist: true,
                            targetPlaylistTitle: defaultPlaylistTitle
                        } 
                    }));
                }, 100);
            }
        } finally {
            setIsLoading(false);
        }
    };

    return {
        isFavorited,
        isLoading,
        toggleFavorite
    };
};
