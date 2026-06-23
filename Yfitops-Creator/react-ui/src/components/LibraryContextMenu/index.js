import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAudio } from '../../store/AudioContext';
import { useAlbumManager } from '../../store/AlbumContext';
import { useArtistPlaylistManager } from '../../store/ArtistPlaylistContext';
import { useSavedPlaylistsProfile } from '../../store/SavedPlaylistsProfileContext';
import { unsaveAlbum, unsavePlaylist, getAlbumById, getPlaylistDetails, getArtistPlaylistById } from '../../services/api';
import libraryEventSystem from '../../utils/libraryEventSystem';
import { handleShare } from '../../utils/shareUtils';
import classNames from 'classnames/bind';
import styles from './LibraryContextMenu.module.scss';

const LibraryContextMenu = ({ 
    visible, 
    x, 
    y, 
    item, 
    itemType, // 'album', 'artistPlaylist', 'publicPlaylist'
    onClose 
}) => {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();
    const contextMenuRef = useRef(null);
    const { addMultipleToQueue } = useAudio();
    const { refreshSavedAlbums } = useAlbumManager();
    const { refreshSavedArtistPlaylists } = useArtistPlaylistManager();
    const { fetchSavedPlaylistsProfile } = useSavedPlaylistsProfile();
    const [isRemoving, setIsRemoving] = useState(false);
    const [adjustedPosition, setAdjustedPosition] = useState({ x, y });    useEffect(() => {
        const handleClickOutside = (event) => {
            if (contextMenuRef.current && !contextMenuRef.current.contains(event.target)) {
                onClose();
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (visible) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [visible, onClose]);

    // Position adjustment logic to prevent overflow
    useEffect(() => {
        if (visible && contextMenuRef.current) {
            const menuRect = contextMenuRef.current.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            
            let adjustedX = x;
            let adjustedY = y;
            
            // Adjust horizontal position if menu goes off-screen
            if (x + menuRect.width > viewportWidth) {
                adjustedX = Math.max(10, viewportWidth - menuRect.width - 10);
            }
            
            // Adjust vertical position if menu goes off-screen
            if (y + menuRect.height > viewportHeight) {
                adjustedY = Math.max(10, viewportHeight - menuRect.height - 10);
            }
            
            // Ensure menu doesn't go above the top of viewport
            if (adjustedY < 10) {
                adjustedY = 10;
            }
            
            // Ensure menu doesn't go too far left
            if (adjustedX < 10) {
                adjustedX = 10;
            }
            
            setAdjustedPosition({ x: adjustedX, y: adjustedY });
        }
    }, [visible, x, y]);
    
    const handleViewDetail = () => {
        let route = '';
        
        switch (itemType) {
            case 'album':
                route = `/artist/album/${item.id}`;
                break;
            case 'artistPlaylist':
                route = `/artist/playlist/${item.id}`;
                break;
            case 'publicPlaylist':
                route = `/playlist/${item.content_type}/${item.playlist_id}`;
                break;
            default:
                break;
        }
        
        if (route) {
            navigate(route);
        }
        onClose();
    };    
    
    const handleAddToQueue = async () => {
        try {
            let tracks = [];
            let sourceType = '';
            let sourceId = '';
            let sourceTitle = '';            switch (itemType) {
                case 'album':
                    // Get album details with tracks
                    try {
                        const albumDetail = await getAlbumById(item.id);
                        if (albumDetail.success && albumDetail.album.tracks) {
                            tracks = albumDetail.album.tracks;
                        }
                    } catch (error) {
                        console.error('Error fetching album tracks:', error);
                        tracks = item.tracks || [];
                    }
                    sourceType = 'album';
                    sourceId = item.id;
                    sourceTitle = item.title;
                    break;
                case 'artistPlaylist':
                    // Get playlist details with tracks
                    try {
                        const playlistDetail = await getArtistPlaylistById(item.id);
                        if (playlistDetail.status === 'success' && playlistDetail.data.tracks) {
                            tracks = playlistDetail.data.tracks.map(track => ({
                                track_id: track.track_id,
                                title: track.title,
                                artist_name: track.artist_name,
                                audio_url: track.audio_url,
                                trackimage_url: track.trackimage_url,
                                duration: track.duration,
                                content_type: 'track'
                            }));
                        }
                    } catch (error) {
                        console.error('Error fetching playlist tracks:', error);
                        tracks = item.tracks || [];
                    }
                    sourceType = 'playlist';
                    sourceId = item.id;
                    sourceTitle = item.title;
                    break;
                case 'publicPlaylist':
                    // Get playlist details with tracks
                    try {
                        const playlistDetail = await getPlaylistDetails(item.playlist_id);
                        if (playlistDetail.success && playlistDetail.playlist.content) {
                            // Get detailed tracks data
                            const { getTrackById, getPodcastById } = await import('../../services/api');
                            const detailPromises = playlistDetail.playlist.content.map(async (contentItem) => {
                                try {
                                    let response;
                                    if (item.content_type === 'track') {
                                        response = await getTrackById(contentItem.content_id);
                                    } else {
                                        response = await getPodcastById(contentItem.content_id);
                                    }
                                    
                                    if (response && response.status === 'success') {
                                        const details = response.data;
                                        return {
                                            track_id: details.track_id || details.podcast_id,
                                            title: details.title,
                                            artist_name: details.artist_name || details.creator_name,
                                            audio_url: details.audio_url,
                                            trackimage_url: details.trackimage_url || details.podcast_image_url,
                                            duration: details.duration,
                                            content_type: item.content_type
                                        };
                                    }
                                } catch (error) {
                                    console.error('Error fetching content details:', error);
                                }
                                return null;
                            });
                            
                            const resolvedTracks = await Promise.all(detailPromises);
                            tracks = resolvedTracks.filter(track => track && track.audio_url);
                        }
                    } catch (error) {
                        console.error('Error fetching playlist tracks:', error);
                        tracks = item.tracks || [];
                    }
                    sourceType = 'playlist';
                    sourceId = item.playlist_id;
                    sourceTitle = item.title;
                    break;
                default:
                    break;
            }

            if (tracks.length > 0) {
                await addMultipleToQueue(tracks, sourceType, sourceId, sourceTitle);
            }
        } catch (error) {
            console.error('Error adding to queue:', error);
        }
        onClose();
    };    const handleRemoveFromLibrary = async () => {
        if (isRemoving) return;
        
        setIsRemoving(true);
        try {
            switch (itemType) {
                case 'album':
                    await unsaveAlbum(item.id);
                    await refreshSavedAlbums();
                    // Emit library event for real-time updates
                    libraryEventSystem.emitAlbumSaveChange(item.id, false);
                    break;
                case 'artistPlaylist':
                    await unsavePlaylist(item.id);
                    await refreshSavedArtistPlaylists();
                    // Emit library event for real-time updates
                    libraryEventSystem.emitPlaylistSaveChange(item.id, false, 'artist');
                    break;
                case 'publicPlaylist':
                    await unsavePlaylist(item.playlist_id);
                    await fetchSavedPlaylistsProfile();
                    // Emit library event for real-time updates
                    libraryEventSystem.emitPlaylistSaveChange(item.playlist_id, false, 'public');
                    break;
                default:
                    break;
            }
        } catch (error) {
            console.error('Error removing from library:', error);
        } finally {
            setIsRemoving(false);
        }
        onClose();
    };    const handleShareClick = () => {
        // Determine share type based on itemType
        let shareType;
        let shareId;
        
        if (itemType === 'album') {
            shareType = 'artist-album';
            shareId = item.id;
        } else if (itemType === 'artistPlaylist') {
            shareType = 'artist-playlist';
            shareId = item.id;
        } else if (itemType === 'publicPlaylist') {
            // Determine if it's track or podcast playlist based on content
            shareType = item.content_type === 'podcast' ? 'playlist-podcast' : 'playlist-track';
            shareId = item.playlist_id;
        } else {
            shareType = 'playlist';
            shareId = item.playlist_id || item.id;
        }
        
        handleShare(shareType, shareId);
        onClose();
    };if (!visible) return null;

    const contextMenuContent = (
        <div 
            className={cx('context-menu')}
            style={{ left: adjustedPosition.x, top: adjustedPosition.y }}
            ref={contextMenuRef}
        >
            <div className={cx('context-menu-content')}>
                <div className={cx('context-menu-item')} onClick={handleViewDetail}>
                    <span className={cx('context-menu-icon')}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2C4.69 2 2 4.69 2 8s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10.5c-2.48 0-4.5-2.02-4.5-4.5S5.52 3.5 8 3.5s4.5 2.02 4.5 4.5S10.48 12.5 8 12.5z" fill="currentColor"/>
                            <path d="M8 6C7.45 6 7 6.45 7 7v2c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1z" fill="currentColor"/>
                            <circle cx="8" cy="5" r="1" fill="currentColor"/>
                        </svg>
                    </span>
                    <span>View Detail</span>
                </div>

                <div className={cx('context-menu-item')} onClick={handleAddToQueue}>
                    <span className={cx('context-menu-icon')}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M2 2h12c.55 0 1 .45 1 1v10c0 .55-.45 1-1 1H2c-.55 0-1-.45-1-1V3c0-.55.45-1 1-1z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                            <path d="M5 6h6M5 8h6M5 10h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                    </span>
                    <span>Add to queue</span>
                </div>

                <div className={cx('context-menu-item')} onClick={handleRemoveFromLibrary}>
                    <span className={cx('context-menu-icon')}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M3 4h10M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1M6 7v4M10 7v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M4 4h8l-.5 8H4.5L4 4z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </span>
                    <span>{isRemoving ? 'Removing...' : 'Remove from library'}</span>
                </div>

                <div className={cx('context-menu-item')} onClick={handleShareClick}>
                    <span className={cx('context-menu-icon')}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 6.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM4 10.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M6.5 9L9.5 5.5M6.5 9L9.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </span>
                    <span>Share</span>
                </div>
            </div>
        </div>
    );

    // Render using portal to document.body to avoid z-index issues
    return createPortal(contextMenuContent, document.body);
};

export default LibraryContextMenu;
