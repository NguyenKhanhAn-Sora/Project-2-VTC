import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getUserSavedPlaylistsProfile } from '../services/api';
import libraryEventSystem from '../utils/libraryEventSystem';

const SavedPlaylistsProfileContext = createContext();

export const useSavedPlaylistsProfile = () => {
    const context = useContext(SavedPlaylistsProfileContext);
    if (!context) {
        throw new Error('useSavedPlaylistsProfile must be used within a SavedPlaylistsProfileProvider');
    }
    return context;
};

export const SavedPlaylistsProfileProvider = ({ children }) => {
    const [savedPlaylistsProfile, setSavedPlaylistsProfile] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [lastFetch, setLastFetch] = useState(null);

    // Cache duration: 5 minutes
    const CACHE_DURATION = 5 * 60 * 1000;

    const fetchSavedPlaylistsProfile = useCallback(async (force = false) => {
        // Check if we need to fetch (force or cache expired)
        const now = Date.now();
        if (!force && lastFetch && (now - lastFetch) < CACHE_DURATION) {
            return savedPlaylistsProfile;
        }

        try {
            setLoading(true);
            setError(null);
            
            const response = await getUserSavedPlaylistsProfile();
            
            if (response.success && response.data) {
                setSavedPlaylistsProfile(response.data);
                setLastFetch(now);
                return response.data;
            } else {
                throw new Error(response.message || 'Failed to fetch saved playlists profile');
            }
        } catch (err) {
            console.error('Error fetching saved playlists profile:', err);
            setError(err.message);
            setSavedPlaylistsProfile([]);
            return [];
        } finally {
            setLoading(false);
        }
    }, [savedPlaylistsProfile, lastFetch]);

    const refreshSavedPlaylistsProfile = useCallback(async () => {
        return await fetchSavedPlaylistsProfile(true);
    }, [fetchSavedPlaylistsProfile]);

    // Add a playlist to the saved list (optimistic update)
    const addPlaylistToSaved = useCallback((playlist) => {
        setSavedPlaylistsProfile(prev => {
            // Check if already exists
            const exists = prev.some(p => p.playlist_id === playlist.playlist_id);
            if (exists) return prev;
            
            // Add to beginning of array (most recent first)
            return [playlist, ...prev];
        });
    }, []);

    // Remove a playlist from the saved list (optimistic update)
    const removePlaylistFromSaved = useCallback((playlistId) => {
        setSavedPlaylistsProfile(prev => 
            prev.filter(p => p.playlist_id !== playlistId)
        );
    }, []);

    // Clear cache and refetch
    const clearCache = useCallback(() => {
        setLastFetch(null);
        setSavedPlaylistsProfile([]);
    }, []);

    // Listen for library events for real-time updates
    useEffect(() => {
        
        const unsubscribe1 = libraryEventSystem.subscribe('playlist-saved', (data) => {
            // Refresh the list to include the newly saved playlist
            fetchSavedPlaylistsProfile(true);
        });

        const unsubscribe2 = libraryEventSystem.subscribe('playlist-unsaved', (data) => {
            // Remove from list immediately for better UX
            setSavedPlaylistsProfile(prev => prev.filter(playlist => playlist.playlist_id !== data.playlistId));
        });

        return () => {
            unsubscribe1();
            unsubscribe2();
        };
    }, [fetchSavedPlaylistsProfile]);

    const value = {
        savedPlaylistsProfile,
        loading,
        error,
        fetchSavedPlaylistsProfile,
        refreshSavedPlaylistsProfile,
        addPlaylistToSaved,
        removePlaylistFromSaved,
        clearCache
    };

    return (
        <SavedPlaylistsProfileContext.Provider value={value}>
            {children}
        </SavedPlaylistsProfileContext.Provider>
    );
};

export default SavedPlaylistsProfileContext;
