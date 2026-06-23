import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getUserPlaylists, deletePlaylist as apiDeletePlaylist } from '../../services/api';
import Context from '../Context';

const PlaylistContext = createContext();

export const usePlaylistManager = () => {
    const context = useContext(PlaylistContext);
    if (!context) {
        throw new Error('usePlaylistManager must be used within a PlaylistProvider');
    }
    return context;
};

export const PlaylistProvider = ({ children }) => {
    const { isLogin } = useContext(Context);
    const [trackPlaylists, setTrackPlaylists] = useState([]);
    const [podcastPlaylists, setPodcastPlaylists] = useState([]);
    const [loading, setLoading] = useState(false);
    const [lastRefresh, setLastRefresh] = useState(null);    // Centralized refresh function
    const refreshPlaylists = useCallback(async (force = false) => {
        if (!isLogin) {
            setTrackPlaylists([]);
            setPodcastPlaylists([]);
            return;
        }

        // Prevent excessive refreshes (debounce)
        const now = Date.now();
        if (!force && lastRefresh && (now - lastRefresh) < 1000) {
            return;
        }

        try {
            setLoading(true);
            const response = await getUserPlaylists();
            
            if (response.success) {
                const newTrackPlaylists = response.trackPlaylists || [];
                const newPodcastPlaylists = response.podcastPlaylists || [];
                
                setTrackPlaylists(newTrackPlaylists);
                setPodcastPlaylists(newPodcastPlaylists);
                setLastRefresh(now);
            } else {
                console.error('❌ PlaylistManager: Refresh failed:', response.message);
            }
        } catch (error) {
            console.error('❌ PlaylistManager: Refresh error:', error);
        } finally {
            setLoading(false);
        }
    }, [isLogin, lastRefresh]);

    // Centralized delete function
    const deletePlaylist = useCallback(async (playlistId, playlistTitle) => {
        try {
            
            const response = await apiDeletePlaylist(playlistId);
            
            if (response.success) {
                
                // Immediately update local state
                setTrackPlaylists(prev => {
                    const filtered = prev.filter(p => p.playlist_id !== playlistId);
                    return filtered;
                });
                
                setPodcastPlaylists(prev => {
                    const filtered = prev.filter(p => p.playlist_id !== playlistId);
                    return filtered;
                });
                
                // Refresh from server to ensure consistency
                setTimeout(() => {
                    refreshPlaylists(true);
                }, 500);
                
                return { success: true };
            } else {
                console.error('❌ PlaylistManager: Delete failed:', response.message);
                return { success: false, message: response.message };
            }
        } catch (error) {
            console.error('❌ PlaylistManager: Delete error:', error);
            return { success: false, message: error.message };
        }
    }, [refreshPlaylists]);

    // Function to update playlist content count in real-time
    const updatePlaylistContentCount = useCallback((playlistId, action, contentId, contentType) => {
        const updatePlaylistContent = (playlists) => {
            return playlists.map(playlist => {
                if (playlist.playlist_id === playlistId) {
                    const currentContent = playlist.content || [];
                    let newContent;
                    
                    if (action === 'remove' || action === 'unfavorite') {
                        // Remove item from content array
                        newContent = currentContent.filter(item => 
                            item.content_id !== contentId
                        );
                    } else if (action === 'add') {
                        // Add item to content array (if not already exists)
                        const exists = currentContent.some(item => 
                            item.content_id === contentId
                        );
                        if (!exists) {
                            newContent = [...currentContent, { 
                                content_id: contentId,
                                content_type: contentType 
                            }];
                        } else {
                            newContent = currentContent;
                        }
                    } else {
                        newContent = currentContent;
                    }
                    
                    return {
                        ...playlist,
                        content: newContent
                    };
                }
                return playlist;
            });
        };

        // Update both track and podcast playlists
        setTrackPlaylists(prev => updatePlaylistContent(prev));
        setPodcastPlaylists(prev => updatePlaylistContent(prev));
    }, []);

    // Function to update default playlist content by title (for favorites)
    const updateDefaultPlaylistContent = useCallback((targetTitle, action, contentId, contentType) => {
        const updatePlaylistContent = (playlists) => {
            return playlists.map(playlist => {
                // Match by title for default playlists
                if (playlist.title?.toLowerCase() === targetTitle?.toLowerCase()) {
                    const currentContent = playlist.content || [];
                    let newContent;
                    
                    if (action === 'remove' || action === 'unfavorite') {
                        // Remove item from content array
                        newContent = currentContent.filter(item => 
                            item.content_id !== contentId
                        );
                    } else if (action === 'add') {
                        // Add item to content array (if not already exists)
                        const exists = currentContent.some(item => 
                            item.content_id === contentId
                        );
                        if (!exists) {
                            newContent = [...currentContent, { 
                                content_id: contentId,
                                content_type: contentType 
                            }];
                        } else {
                            newContent = currentContent;
                        }
                    } else {
                        newContent = currentContent;
                    }
                    
                    return {
                        ...playlist,
                        content: newContent
                    };
                }
                return playlist;
            });
        };

        // Update both track and podcast playlists
        setTrackPlaylists(prev => updatePlaylistContent(prev));
        setPodcastPlaylists(prev => updatePlaylistContent(prev));
    }, []);

    // Auto-refresh when login status changes
    useEffect(() => {
        refreshPlaylists(true);
    }, [isLogin]);

    // Listen for playlist update events (favorites, track/podcast additions, etc.)
    useEffect(() => {
        if (!isLogin) return;        const handlePlaylistUpdate = (event) => {
            const { detail } = event;
            
            // Handle real-time content updates (remove/add from playlists)
            if (detail && detail.playlistId && (detail.action === 'remove' || detail.action === 'unfavorite' || detail.action === 'add')) {
                // Use real-time update instead of full refresh
                updatePlaylistContentCount(detail.playlistId, detail.action, detail.contentId, detail.contentType);
                return;
            }
            
            // Handle real-time favorite updates for default playlists
            if (detail && detail.playlistType === 'favorites' && detail.targetPlaylistTitle && detail.isDefaultPlaylist) {
                // Use real-time update for default playlists by title
                updateDefaultPlaylistContent(detail.targetPlaylistTitle, detail.action, detail.contentId, detail.contentType);
                return;
            }
            
            // Legacy support: Refresh playlists when favorites are added/removed
            if (detail && detail.playlistType === 'favorites' && !detail.isDefaultPlaylist) {
                // Use a small delay to ensure API calls have completed
                setTimeout(() => {
                    refreshPlaylists(true);
                }, 500);
            }
            // Refresh for other playlist changes
            else if (detail && (detail.action === 'create' || detail.action === 'update' || detail.action === 'delete')) {
                refreshPlaylists(true);
            }
        };

        // Add event listener
        window.addEventListener('playlistUpdated', handlePlaylistUpdate);

        // Cleanup
        return () => {
            window.removeEventListener('playlistUpdated', handlePlaylistUpdate);        };
    }, [isLogin, refreshPlaylists, updatePlaylistContentCount, updateDefaultPlaylistContent]);

    const value = {
        // State
        trackPlaylists,
        podcastPlaylists,
        loading,
        lastRefresh,        // Actions
        refreshPlaylists,
        deletePlaylist,
        updatePlaylistContentCount,
        updateDefaultPlaylistContent,
        
        // Utilities
        getTotalPlaylists: () => trackPlaylists.length + podcastPlaylists.length,
        getPlaylistById: (id) => {
            return [...trackPlaylists, ...podcastPlaylists].find(p => p.playlist_id === id);
        }
    };

    return (
        <PlaylistContext.Provider value={value}>
            {children}
        </PlaylistContext.Provider>
    );
};

export default PlaylistContext;
