import React, { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { getUserSavedAlbums, toggleAlbumSave } from '../../services/api';
import Context from '../Context';
import libraryEventSystem from '../../utils/libraryEventSystem';

const AlbumContext = createContext();

export const useAlbumManager = () => {
    const context = useContext(AlbumContext);
    if (!context) {
        throw new Error('useAlbumManager must be used within an AlbumProvider');
    }
    return context;
};

export const AlbumProvider = ({ children }) => {
    const { isLogin } = useContext(Context);
    const [savedAlbums, setSavedAlbums] = useState([]);
    const [loading, setLoading] = useState(false);
    const [total, setTotal] = useState(0);
    const lastRefreshRef = useRef(null); // Use ref instead of state    // Centralized refresh function
    const refreshSavedAlbums = useCallback(async (force = false) => {
        if (!isLogin) {
            setSavedAlbums([]);
            setTotal(0);
            return;
        }

        // Prevent excessive refreshes (debounce)
        const now = Date.now();
        if (!force && lastRefreshRef.current && (now - lastRefreshRef.current) < 1000) {
            return;
        }

        try {
            setLoading(true);
            const response = await getUserSavedAlbums(50, 0); // Load first 50 albums
            
            if (response.success) {
                setSavedAlbums(response.data || []);
                setTotal(response.total || 0);
                lastRefreshRef.current = now;
            } else {
                console.error('❌ AlbumManager: Refresh failed:', response.message);
                setSavedAlbums([]);
                setTotal(0);
            }
        } catch (error) {
            console.error('❌ AlbumManager: Refresh error:', error);
            setSavedAlbums([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, [isLogin]); // Remove lastRefresh from dependencies to prevent infinite loop

    // Toggle save/unsave album
    const toggleSaveAlbum = useCallback(async (albumId, currentSaveStatus = false) => {
        try {
            const response = await toggleAlbumSave(albumId, !currentSaveStatus);
            
            if (response.success) {
                // Update local state immediately
                if (!currentSaveStatus) {
                    // Album was saved - add to list if it's not already there
                    // We'll need to fetch the album details, but for now just refresh
                    refreshSavedAlbums(true);
                } else {
                    // Album was unsaved - remove from list
                    setSavedAlbums(prev => prev.filter(album => album.id !== albumId));
                    setTotal(prev => Math.max(0, prev - 1));
                }
                
                return { success: true, saved: !currentSaveStatus };
            } else {
                console.error('❌ AlbumManager: Toggle save failed:', response.message);
                return { success: false, message: response.message };
            }
        } catch (error) {
            console.error('❌ AlbumManager: Toggle save error:', error);
            return { success: false, message: error.message };
        }
    }, [refreshSavedAlbums]);    // Auto-refresh when login status changes
    useEffect(() => {
        if (isLogin) {
            refreshSavedAlbums(true);
        } else {
            setSavedAlbums([]);
            setTotal(0);
            lastRefreshRef.current = null;
        }
    }, [isLogin]); // Remove refreshSavedAlbums from dependencies    

    // Listen for library events for real-time updates
    useEffect(() => {
        if (!isLogin) return;
        
        const unsubscribe = libraryEventSystem.subscribeToAlbumEvents((eventType, data) => {            
            if (eventType === 'album-saved') {
                // Album was saved - refresh the list
                refreshSavedAlbums(true);
            } else if (eventType === 'album-unsaved') {
                // Album was unsaved - remove from list immediately for better UX
                setSavedAlbums(prev => prev.filter(album => album.id !== data.albumId));
                setTotal(prev => Math.max(0, prev - 1));
            }
        });

        return () => {
            unsubscribe();
        };
    }, [isLogin, refreshSavedAlbums]);
    
    const contextValue = useMemo(() => ({
        savedAlbums,
        loading,
        total,
        refreshSavedAlbums,
        toggleSaveAlbum
    }), [savedAlbums, loading, total, refreshSavedAlbums, toggleSaveAlbum]);

    return (
        <AlbumContext.Provider value={contextValue}>
            {children}
        </AlbumContext.Provider>
    );
};

export default AlbumContext;
