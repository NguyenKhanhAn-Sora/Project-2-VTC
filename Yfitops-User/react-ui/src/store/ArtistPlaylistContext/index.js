import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { getUserSavedArtistPlaylists } from '../../services/api';
import Context from '../Context';
import libraryEventSystem from '../../utils/libraryEventSystem';

const ArtistPlaylistContext = createContext();

export const useArtistPlaylistManager = () => {
    const context = useContext(ArtistPlaylistContext);
    if (!context) {
        throw new Error('useArtistPlaylistManager must be used within an ArtistPlaylistProvider');
    }
    return context;
};

export const ArtistPlaylistProvider = ({ children }) => {
    const { isLogin } = useContext(Context);
    const [savedArtistPlaylists, setSavedArtistPlaylists] = useState([]);
    const [loading, setLoading] = useState(false);
    const lastRefreshRef = useRef(null);    // Centralized refresh function
    const refreshSavedArtistPlaylists = useCallback(async (force = false) => {
        if (!isLogin) {
            setSavedArtistPlaylists([]);
            setLoading(false);
            return;
        }

        // Prevent excessive refreshes (debounce)
        const now = Date.now();
        if (!force && lastRefreshRef.current && (now - lastRefreshRef.current) < 1000) {
            return;
        }

        try {
            setLoading(true);
            const response = await getUserSavedArtistPlaylists();
            
            if (response.success) {
                setSavedArtistPlaylists(response.data || []);
                lastRefreshRef.current = now;
            } else {
                console.error('❌ ArtistPlaylistManager: Refresh failed:', response.message);
                setSavedArtistPlaylists([]);
            }
        } catch (error) {
            console.error('❌ ArtistPlaylistManager: Refresh error:', error);
            setSavedArtistPlaylists([]);
        } finally {
            setLoading(false);
        }
    }, [isLogin]);    // Auto-refresh when login status changes
    useEffect(() => {
        if (isLogin) {
            refreshSavedArtistPlaylists(true);
        } else {
            setSavedArtistPlaylists([]);
        }
    }, [isLogin, refreshSavedArtistPlaylists]);

    // Listen for library events for real-time updates
    useEffect(() => {
        if (!isLogin) return;
        
        const unsubscribe1 = libraryEventSystem.subscribe('artist-playlist-saved', (data) => {
            refreshSavedArtistPlaylists(true);
        });

        const unsubscribe2 = libraryEventSystem.subscribe('artist-playlist-unsaved', (data) => {
            setSavedArtistPlaylists(prev => prev.filter(playlist => playlist.id !== data.playlistId));
        });

        return () => {
            unsubscribe1();
            unsubscribe2();
        };
    }, [isLogin, refreshSavedArtistPlaylists]);

    const value = {
        savedArtistPlaylists,
        loading,
        refreshSavedArtistPlaylists,
        // Utility functions
        getSavedPlaylistById: (playlistId) => 
            savedArtistPlaylists.find(playlist => playlist.id === playlistId),
        getTotalSavedPlaylists: () => savedArtistPlaylists.length,
    };

    return (
        <ArtistPlaylistContext.Provider value={value}>
            {children}
        </ArtistPlaylistContext.Provider>
    );
};

export default ArtistPlaylistContext;
