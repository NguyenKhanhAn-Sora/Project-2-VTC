import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './TrackContextMenu.module.scss';
import { useAudio } from '../../store/AudioContext';
import { usePlaylistManager } from '../../store/PlaylistContext';
import { useContext } from 'react';
import Context from '../../store/Context';
import { addToFavorites, removeFromFavorites, checkIfFavorited, getUserPlaylists, addToPlaylist, checkPlaylistMembership, incrementAlbumListened, incrementArtistPlaylistListened, checkReportCooldown } from '../../services/api';
import { useSaveAlbum } from '../../hooks/useSaveAlbum';
import { useSavePlaylist } from '../../hooks/useSavePlaylist';
import { useSaveAlbumSync } from '../../hooks/useSaveAlbumSync';
import { useSavePlaylistSync } from '../../hooks/useSavePlaylistSync';
import { premiumStatusService } from '../../services/premiumStatusService';
import { downloadTracker } from '../../services/downloadTracker';
import { useReportModal } from '../../contexts/ReportModalContext';
import { useReportCooldown } from '../../contexts/ReportCooldownContext';
import { useCreatePlaylistModal } from '../../contexts/CreatePlaylistModalContext';
import { handleShare } from '../../utils/shareUtils';
import './context-menu-create.css';
import './disable-scroll.css'; 
import './submenu-styles.css';

const TrackContextMenu = ({ 
    track, 
    position, 
    onClose, 
    hideShare = false,
    hidePlay = false, 
    hideViewQueue = false, 
    hideReport = false, 
    
    queueIndex = null, 
    onRemoveFromQueue = null, 
    submenuDirection = 'right', 
    
    sourceType = null, 
    sourceId = null,
    sourceTitle = null,
    allTracks = null, 
    hideIndividualQueue = false, 
    hidePlaylistQueue = false 
}) => {
    const cx = classNames.bind(styles);
    const menuRef = useRef(null);
    const isMountedRef = useRef(true);
    const { addToQueue, addMultipleToQueue, play, isAddingToQueue } = useAudio();
    const { trackPlaylists, podcastPlaylists, refreshPlaylists } = usePlaylistManager();    
    const { setShowQueueView, setShowAside, playlistUpdateCallback, currentUser } = useContext(Context);
    const { openReportModal } = useReportModal();
    const { showCooldownNotification } = useReportCooldown();
    const { openCreatePlaylistModal } = useCreatePlaylistModal();const [isFavorited, setIsFavorited] = useState(false);
    const [isLoadingFavorite, setIsLoadingFavorite] = useState(true);    
    const { isArtistAlbum, isArtistPlaylist, isCollectionContext } = useMemo(() => {
        const album = sourceType === 'album';
        
        const playlist = (sourceType === 'artist_playlist') || 
                        (sourceType === 'playlist' && track?._isArtistPlaylist) ||
                        (sourceType === 'playlist' && sourceTitle && !sourceTitle.includes('Liked Song') && !sourceTitle.includes('Your Episodes'));
        return {
            isArtistAlbum: album,
            isArtistPlaylist: playlist,
            isCollectionContext: album || playlist
        };
    }, [sourceType, track?._isArtistPlaylist, sourceTitle]);
    
    const isValidUUID = (str) => {
        if (!str || typeof str !== 'string') return false;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(str);
    };    const validAlbumId = isArtistAlbum && sourceId && isValidUUID(sourceId) ? sourceId : null;
    const validPlaylistId = isArtistPlaylist && sourceId && isValidUUID(sourceId) ? sourceId : null;
    
    
    const albumSaveHook = useSaveAlbumSync(validAlbumId);
    const playlistSaveHook = useSavePlaylistSync(validPlaylistId, 'artist');
      
    const { isSaved: isSavedToLibrary, isLoading: isLoadingSave, toggleSave } = useMemo(() => {
        if (isArtistAlbum && validAlbumId) {
            return {
                isSaved: Boolean(albumSaveHook.isSaved),
                isLoading: Boolean(albumSaveHook.isLoading),
                toggleSave: albumSaveHook.toggleSave
            };
        } else if (isArtistPlaylist && validPlaylistId) {
            return {
                isSaved: Boolean(playlistSaveHook.isSaved),
                isLoading: Boolean(playlistSaveHook.isLoading),
                toggleSave: playlistSaveHook.toggleSave
            };
        }
        return { isSaved: false, isLoading: false, toggleSave: () => {} };
    }, [
        isArtistAlbum, 
        isArtistPlaylist,
        validAlbumId,
        validPlaylistId,
        albumSaveHook.isSaved,
        albumSaveHook.isLoading,
        playlistSaveHook.isSaved,
        playlistSaveHook.isLoading    ]);
    
    
    useEffect(() => {
        return () => {
            isMountedRef.current = false;
        };
    }, []);
    
    useEffect(() => {
        const checkFavoriteStatus = async () => {
            
            if (!track || isCollectionContext) {
                setIsLoadingFavorite(false);
                setIsFavorited(false);
                return;
            }
            
            const contentType = track?.podcast_id ? 'podcast' : 'track';
            const contentId = track?.podcast_id || track?.track_id;
            
            
            if (!contentId) {
                console.warn('TrackContextMenu: Missing contentId for favorite check', { track, contentType });
                setIsLoadingFavorite(false);
                return;
            }
            
            if (!contentType || !['track', 'podcast'].includes(contentType)) {
                console.warn('TrackContextMenu: Invalid contentType for favorite check', { contentType, track });
                setIsLoadingFavorite(false);
                return;
            }
            
            try {
                setIsLoadingFavorite(true);
                const response = await checkIfFavorited(contentId, contentType);
                if (response.success) {
                    setIsFavorited(response.is_favorited);
                }
            } catch (error) {
                console.error('Error checking favorite status in TrackContextMenu:', error);
                setIsFavorited(false); 
            } finally {
                setIsLoadingFavorite(false);
            }
        };

        checkFavoriteStatus();
    }, [track, isCollectionContext]);

      const toggleFavorite = async () => {
        if (!track || isLoadingFavorite) return;
        
        const contentType = track?.podcast_id ? 'podcast' : 'track';
        const contentId = track?.podcast_id || track?.track_id;
        
        
        if (!contentId) {
            console.warn('TrackContextMenu: Missing contentId for favorite toggle', { track, contentType });
            return;
        }
        
        if (!contentType || !['track', 'podcast'].includes(contentType)) {
            console.warn('TrackContextMenu: Invalid contentType for favorite toggle', { contentType, track });
            return;
        }
        
        try {
            setIsLoadingFavorite(true);
            
            let response;
            if (isFavorited) {
                response = await removeFromFavorites(contentId, contentType);
            } else {
                response = await addToFavorites(contentId, contentType);
            }
            
            if (response.success) {
                const newStatus = !isFavorited;
                setIsFavorited(newStatus);
                
                
                window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: newStatus ? 'add' : 'remove',
                        contentId: String(contentId),
                        contentType,
                        playlistType: 'favorites',
                        playlistTitle: contentType === 'track' ? 'Liked Song' : 'Your Episodes'
                    }
                }));
                
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onUpdate) {
                    playlistUpdateCallback.onUpdate();
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback();
                }
            }
        } catch (error) {
            console.error('Error toggling favorite in TrackContextMenu:', error);
            
            
            if (error.response?.data?.already_favorited) {
                setIsFavorited(true);
            } else if (error.response?.data?.already_removed) {
                setIsFavorited(false);
            }
        } finally {
            setIsLoadingFavorite(false);
        }
    };const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);    const [playlists, setPlaylists] = useState([]);
    const [isLoadingPlaylists, setIsLoadingPlaylists] = useState(false);    const [playlistsContainingContent, setPlaylistsContainingContent] = useState([]);

    const [showSuccessNotification, setShowSuccessNotification] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const [addingToPlaylist, setAddingToPlaylist] = useState(null);
    const playlistItemRef = useRef(null);    const [submenuSide, setSubmenuSide] = useState(submenuDirection || 'right'); 
    const [submenuPosition, setSubmenuPosition] = useState({ x: 0, y: 0 }); 

    
    const handleSaveToLibrary = () => {
        if (!isCollectionContext || !toggleSave) return;
        
        try {
            toggleSave();
            
            
            const itemType = isArtistAlbum ? 'album' : 'playlist';
            const itemTitle = sourceTitle || (isArtistAlbum ? 'Album' : 'Playlist');
            const action = isSavedToLibrary ? 'Removed' : 'Saved';
            const preposition = isSavedToLibrary ? 'from' : 'to';
            
            setSuccessMessage(`${action} ${itemTitle} ${preposition} your library`);
            setShowSuccessNotification(true);
            
            setTimeout(() => {
                setShowSuccessNotification(false);
                setTimeout(() => {
                    onClose();
                }, 300);
            }, 1500);
            
        } catch (error) {
            console.error('Error saving to library:', error);
            setSuccessMessage('Failed to save to library. Please try again.');
            setShowSuccessNotification(true);
            setTimeout(() => {
                setShowSuccessNotification(false);
            }, 3000);
        }
    };    const calculateSubmenuPosition = () => {
        if (!playlistItemRef.current || !menuRef.current) return;
        
        const menuRect = menuRef.current.getBoundingClientRect();
        const itemRect = playlistItemRef.current.getBoundingClientRect();
        
        const submenuWidth = 200;
        const submenuMaxHeight = 280;
        const padding = 10;
        
        let side = submenuDirection || 'right';
        
        
        let x, y = itemRect.top;
        
        
        if (side === 'left') {
            x = itemRect.left - submenuWidth + 1; 
        } else {
            x = itemRect.right - 1; 
        }
        
        
        if (side === 'right' && x + submenuWidth > window.innerWidth - padding) {
            x = itemRect.left - submenuWidth + 1; 
            side = 'left';
        } else if (side === 'left' && x < padding) {
            x = itemRect.right - 1; 
            side = 'right';
        }
        
        
        
        if (y + submenuMaxHeight > window.innerHeight - padding) {
            
            const maxTopPosition = Math.max(padding, window.innerHeight - submenuMaxHeight - padding);
            y = Math.min(y, maxTopPosition);
        }
        
        
        if (y < padding) {
            y = padding;
        }
        
        setSubmenuSide(side);
        setSubmenuPosition({ x, y });
    };
    const fetchPlaylists = async () => {
        if (!track || isLoadingPlaylists) return;
        
        
        calculateSubmenuPosition();
        
        try {
            setIsLoadingPlaylists(true);            const contentType = track.podcast_id ? 'podcast' : 'track';
            const contentId = track.podcast_id || track.track_id;
            
            
            const membershipResponse = contentId ? 
                await checkPlaylistMembership(contentId, contentType) : 
                { success: true, playlists_containing_content: [] };
            
            
            const relevantPlaylists = contentType === 'track' 
                ? trackPlaylists.filter(playlist => playlist.title !== 'Liked Song')
                : podcastPlaylists.filter(playlist => playlist.title !== 'Your Episodes');
            
            setPlaylists(relevantPlaylists);
            
            
            if (membershipResponse.success) {
                setPlaylistsContainingContent(membershipResponse.playlists_containing_content.map(p => p.playlist_id));
            }
        } catch (error) {
            console.error('Error fetching playlists:', error);
        } finally {
            setIsLoadingPlaylists(false);
        }
    };    useEffect(() => {
        const handleClickOutside = (e) => {
            
            if (!document || !document.body) return;
            
            // Don't close if clicking inside context menu or playlist submenu
            if (menuRef.current && !menuRef.current.contains(e.target) && 
                !e.target.closest('.global-playlist-submenu')) {
                onClose();
            }
        };

        
        if (document && document.body) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            
            if (document && document.body) {
                document.removeEventListener('mousedown', handleClickOutside);
            }
        };
    }, [onClose]);    useEffect(() => {
        
        const preventScroll = (e) => {
            
            if (e.target.closest('.context-menu') || 
                e.target.closest('.modal-overlay') || 
                e.target.closest('.modal-content') ||
                e.target.closest('.global-playlist-submenu')) {
                return;
            }
            e.preventDefault();
        };
        
        const preventKeyboardScroll = (e) => {
            
            if (e.target.closest('.context-menu') || 
                e.target.closest('.modal-overlay') || 
                e.target.closest('.modal-content') ||
                e.target.closest('.global-playlist-submenu') ||
                e.target.tagName === 'INPUT' ||
                e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            
            const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40];
            if (scrollKeys.includes(e.keyCode)) {
                e.preventDefault();
            }
        };
        
        
        document.addEventListener('wheel', preventScroll, { passive: false });
        document.addEventListener('touchmove', preventScroll, { passive: false });
        document.addEventListener('keydown', preventKeyboardScroll, { passive: false });
        
        
        return () => {
            document.removeEventListener('wheel', preventScroll);
            document.removeEventListener('touchmove', preventScroll);
            document.removeEventListener('keydown', preventKeyboardScroll);
        };
    }, []);
    
    const handleAddToQueue = async (e) => {
        e.stopPropagation(); 
        const type = track.podcast_id ? 'podcast' : 'track';
        await addToQueue(track, type);
        
        onClose();
        
        
    };

      const handleAddMultipleToQueue = async (e) => {
        e.stopPropagation();
        
        if (!allTracks || !Array.isArray(allTracks) || allTracks.length === 0) {
            console.error('No tracks available to add to queue');
            return;
        }

        try {
            
            if (sourceType === 'album' && sourceId) {
                await incrementAlbumListened(sourceId);
            } else if (sourceType === 'playlist' && sourceId && track?._isArtistPlaylist) {
                await incrementArtistPlaylistListened(sourceId);
            }

            const result = await addMultipleToQueue(allTracks, sourceType, sourceId, sourceTitle);
            if (result && result.success) {
            }
        } catch (error) {
            console.error('Error adding multiple tracks to queue:', error);
        }
        
        onClose();
    };const handleViewQueue = (e) => {
        e.stopPropagation(); 
        setShowQueueView(true);
        setShowAside(false); 
        
          onClose();      
    };    
    
    const handleShareTrack = (e) => {
        e.stopPropagation();
        // Determine share type and ID based on item type
        let shareType, shareId;
        
        // Check if this is called from a collection context (album/playlist page)
        if (sourceType === 'album') {
            shareType = 'artist-album';
            shareId = sourceId;
        } else if (sourceType === 'playlist') {
            // For playlist context, check if it's artist playlist
            if (track?.artist_id || track?._isArtistPlaylist) {
                shareType = 'artist-playlist';
                shareId = sourceId;
            } else {
                // Regular playlist - determine type by content
                shareType = track?.content_type === 'podcast' ? 'playlist-podcast' : 'playlist-track';
                shareId = sourceId;
            }
        } 
        // Check if the track object itself is an album or playlist (from featured/popular sections)
        else if (track?.type === 'album' || (track?.album_id && !track?.track_id)) {
            shareType = 'artist-album';
            shareId = track.id || track.album_id;
        } else if (track?.type === 'playlist' || (track?.playlist_id && !track?.track_id)) {
            if (track.artist_id) {
                // Artist playlist
                shareType = 'artist-playlist';
                shareId = track.id || track.playlist_id;
            } else {
                // Regular playlist - determine type by content
                shareType = track.content_type === 'podcast' ? 'playlist-podcast' : 'playlist-track';
                shareId = track.id || track.playlist_id;
            }
        } else if (track?.podcast_id) {
            // If it's a podcast
            shareType = 'podcast';
            shareId = track.podcast_id;
        } else {
            // Default to track
            shareType = 'track';
            shareId = track.track_id || track.id;
        }
        
        handleShare(shareType, shareId);
        onClose();
    };
    const handleDownload = async (e) => {
        e.stopPropagation();
        e.preventDefault();
          if (!track) {
            return;
        }
        
        
        if (!isUserPremium()) {
            setSuccessMessage('Download feature is only available for Premium users');
            setShowSuccessNotification(true);
            setTimeout(() => {
                setShowSuccessNotification(false);
            }, 3000);
            onClose();
            return;
        }
        
        
        setSuccessMessage(`Starting download...`);
        setShowSuccessNotification(true);
        
        
        onClose();
          try {
            const audioUrl = track.audio_url || track.preview_url;
            
            if (!audioUrl) {
                setSuccessMessage('Audio file not available for download');
                setShowSuccessNotification(true);
                setTimeout(() => {
                    setShowSuccessNotification(false);
                }, 3000);
                return;
            }
              
            const originalFileName = track.title || track.name || 'audio_file';
            const fullFileName = `${originalFileName}.mp3`;

            
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('No authentication token found');
            }
            
            
            setSuccessMessage(`Downloading "${track.title || track.name}"...`);            
            try {
                if (!token) {
                    throw new Error('No authentication token found');
                }
                      
                const baseUrl = process.env.NODE_ENV === 'production' 
                    ? window.location.origin 
                    : 'http://localhost:8000';
                  
                const contentType = track.podcast_id ? 'podcast' : 'track';
                const contentId = track.podcast_id || track.track_id;
            
                const downloadUrl = `${baseUrl}/api/download/audio?url=${encodeURIComponent(audioUrl)}&filename=${encodeURIComponent(fullFileName)}&content_id=${encodeURIComponent(contentId)}&content_type=${encodeURIComponent(contentType)}`;
                
                
                
                setSuccessMessage(`Downloading "${track.title || track.name}"...`);                  
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 15000); 
                
                const response = await fetch(downloadUrl, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/octet-stream',
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);                              
                if (response.ok) {
                    
                    const downloadToken = response.headers.get('X-Download-Token');
                    
                    const blob = await response.blob();
                    const blobUrl = window.URL.createObjectURL(blob);
                    
                    
                    const contentDisposition = response.headers.get('Content-Disposition');
                    let downloadFilename = fullFileName; 
                    
                    if (contentDisposition) {
                        
                        const filenameStarMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/);
                        const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
                        
                        if (filenameStarMatch) {
                            downloadFilename = decodeURIComponent(filenameStarMatch[1]);
                        } else if (filenameMatch) {
                            downloadFilename = filenameMatch[1];
                        }
                    }
                    
                    const downloadLink = document.createElement('a');
                    downloadLink.href = blobUrl;
                    downloadLink.download = downloadFilename;
                    downloadLink.style.display = 'none';
                    
                    document.body.appendChild(downloadLink);
                    downloadLink.click();
                    document.body.removeChild(downloadLink);
                    
                    
                    setTimeout(() => {
                        window.URL.revokeObjectURL(blobUrl);
                    }, 100);
                    
                    
                    if (downloadToken) {
                        downloadTracker.trackDownload(downloadToken, {
                            title: track.title || track.name,
                            artist: track.artist_name || track.artist,
                            type: contentType,
                            id: contentId
                        });
                        
                    } else {
                        console.warn('No download token received from server');
                    }
                    
                    setSuccessMessage(`Download completed: "${track.title || track.name}"`);
                    
                    
                    setTimeout(() => {
                        setShowSuccessNotification(false);
                    }, 4000);
                    
                    
                    return;
                } else {
                    const errorText = await response.text();
                    console.error('Backend download failed:', response.status, errorText);
                    throw new Error(`Backend download failed: ${response.status}`);
                }
                
            } catch (backendError) {
                console.error('Backend download failed, trying fallback:', backendError);
                
                
                try {
                    const response = await fetch(audioUrl, {
                        method: 'GET',
                        mode: 'cors',
                        credentials: 'omit'
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    
                    const blob = await response.blob();
                    const blobUrl = window.URL.createObjectURL(blob);
                      const link = document.createElement('a');
                    link.href = blobUrl;
                    link.download = fullFileName; 
                    link.style.display = 'none';
                    
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    setTimeout(() => {
                        window.URL.revokeObjectURL(blobUrl);
                    }, 100);
                    
                    setSuccessMessage(`Download completed: "${track.title || track.name}"`);
                    
                } catch (fallbackError) {
                    console.error('All download methods failed:', fallbackError);
                    window.open(audioUrl, '_blank');
                    setSuccessMessage('Please right-click and select "Save As" to download the file');
                }
            }
              
            setTimeout(() => {
                setShowSuccessNotification(false);
            }, 4000);
            
        } catch (error) {
            console.error('Error downloading audio file:', error);
            setSuccessMessage('Download failed. Please try again or contact support.');
            setShowSuccessNotification(true);
            setTimeout(() => {
                setShowSuccessNotification(false);
            }, 4000);
        }
        
        
    };      const isUserPremium = () => {
        
        if (currentUser && currentUser.account_type === 'premium') {
            return true;
        }
        
        
        return premiumStatusService.quickCheck();
    };

    const proceedWithReport = () => {
        
        onClose();
        
        
        setTimeout(() => {
            openReportModal(track, () => {
                setSuccessMessage('Report submitted successfully. Thank you for helping keep our platform safe.');
                setShowSuccessNotification(true);
                
                setTimeout(() => {
                    setShowSuccessNotification(false);
                }, 4000);
            });
        }, 150);
    };    const handleReport = async (e) => {
        e.stopPropagation();
        e.preventDefault();
                
        try {
            const cooldownResponse = await checkReportCooldown();
            
            if (!cooldownResponse.success) {
                console.error('Failed to check report cooldown:', cooldownResponse.message);
                return;
            }
            
            if (!cooldownResponse.can_report) {
                
                
                showCooldownNotification({
                    remainingSeconds: cooldownResponse.remaining_seconds,
                    remainingMinutes: cooldownResponse.remaining_minutes,
                    message: cooldownResponse.message
                });
                
                
                onClose();
                return;
            }
            
            
            proceedWithReport();
            
        } catch (error) {
            console.error('Error handling report:', error);
        }
    };
    
    
    const isFromQueue = queueIndex !== null;
    
    
    useEffect(() => {
        if (isFromQueue || submenuDirection === 'left') {
            setSubmenuSide('left');
        }
    }, [isFromQueue, submenuDirection]);
    
    const handlePlayNow = (e) => {
        e.stopPropagation(); 
        const type = track.podcast_id ? 'podcast' : 'track';
        
        
        let formattedTrack;
        
        if (type === 'podcast') {
            formattedTrack = track; 
        } else {
            
            formattedTrack = {
                track_id: track.id || track.track_id,
                title: track.name || track.title,
                artist_name: track.artist || track.artist_name,
                artists: track.artists || [{ name: track.artist || track.artist_name }],
                album: track.album || { images: [{ url: track.image || track.trackimage_url }] },
                audio_url: track.audio_url || track.preview_url,
                trackimage_url: track.image || track.trackimage_url,
                preview_url: track.audio_url || track.preview_url
            };
        }        play(formattedTrack, type);
        
        onClose();
    };

    
    const handleRemoveFromQueue = (e) => {
        e.stopPropagation();
        
        if (onRemoveFromQueue && queueIndex !== null) {
            onRemoveFromQueue(queueIndex);
        }
        
        
        onClose();
    };

    const handleAddToPlaylist = async (playlistId, playlistTitle) => {
        if (!track || addingToPlaylist === playlistId) return;
        
        
        if (playlistsContainingContent.includes(playlistId)) {
            return;
        }
        
        setAddingToPlaylist(playlistId);
        
        try {
            const contentType = track.podcast_id ? 'podcast' : 'track';
            const contentId = track.podcast_id || track.track_id;
            
            if (!contentId) {
                console.error('No content ID found for track');
                setAddingToPlaylist(null);
                return;
            }
            
            const response = await addToPlaylist(playlistId, contentId, contentType);                if (response.success) {
                
                refreshPlaylists(true);
                
                setPlaylistsContainingContent(prev => [...prev, playlistId]);
                
                setSuccessMessage(`Added to "${playlistTitle}"`);
                setShowSuccessNotification(true);
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onUpdate) {
                    playlistUpdateCallback.onUpdate();
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback();
                }
                
                setTimeout(() => {
                    setShowSuccessNotification(false);
                    setTimeout(() => {
                        onClose(); 
                    }, 300); 
                }, 1500); 
            } else {
                console.error('Failed to add to playlist:', response.message);
                setAddingToPlaylist(null);
            }
        } catch (error) {
            console.error('Error adding to playlist:', error);
            setAddingToPlaylist(null);
        }
    };    const handleCreatePlaylist = (e) => {
        e.stopPropagation();
        e.preventDefault();
        
        
        onClose();
        
        
        const contentType = track?.podcast_id ? 'podcast' : 'track';
        
        openCreatePlaylistModal(
            contentType,
            (newPlaylist) => {
                
                refreshPlaylists(true);
                
                setSuccessMessage(`Playlist "${newPlaylist.title}" created successfully!`);
                setShowSuccessNotification(true);
                
                setShowPlaylistMenu(false);
                
                
                fetchPlaylists();
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onCreate) {
                    playlistUpdateCallback.onCreate(newPlaylist);
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback(newPlaylist);
                }
                
                setTimeout(() => {
                    setShowSuccessNotification(false);
                }, 2000);
            },
            () => {
                
                console.log('Create playlist cancelled');
            }
        );
    };    const [adjustedPosition, setAdjustedPosition] = useState({ x: position?.x || 0, y: position?.y || 0 });
    const [isMenuPositioned, setIsMenuPositioned] = useState(false);
    
    useEffect(() => {
        if (!position) return;
        
        
        let { x, y } = position;
        
        
        setIsMenuPositioned(false);
        setAdjustedPosition({ x, y }); 
        setTimeout(() => {
            if (menuRef.current) {
                const menuWidth = menuRef.current.offsetWidth;
                const menuHeight = menuRef.current.offsetHeight;
                const viewportWidth = window.innerWidth;
                const viewportHeight = window.innerHeight;
                const scrollY = window.scrollY;                  const submenuWidth = 200; 
                const submenuMaxHeight = 280; 
                const padding = 10;
                
                
                const spaceOnRight = viewportWidth - (x + menuWidth + submenuWidth + padding);
                const spaceOnLeft = x - submenuWidth - padding;
                
                
                const spaceBelow = (viewportHeight + scrollY) - y;
                const spaceAbove = y - scrollY;
                
                
                let calculatedSubmenuPosition = 'right';
                
                
                
                if (spaceOnRight >= 0) {
                    calculatedSubmenuPosition = 'right';
                } else if (spaceOnLeft >= 0) {
                    calculatedSubmenuPosition = 'left';
                } else {
                    
                    calculatedSubmenuPosition = spaceOnRight > spaceOnLeft ? 'right' : 'left';
                }
                
                
                setSubmenuPosition(calculatedSubmenuPosition);
                
                
                const totalMenuWidth = menuWidth + submenuWidth + 10; 
                
                
                if (calculatedSubmenuPosition === 'right' && x + totalMenuWidth > viewportWidth - padding) {
                    const newX = viewportWidth - totalMenuWidth - padding;
                    if (newX >= padding) {
                        x = newX;
                    }
                }
                
                
                if (calculatedSubmenuPosition === 'left' && x - submenuWidth - 10 < padding) {
                    const newX = submenuWidth + 10 + padding;
                    if (newX + menuWidth <= viewportWidth - padding) {
                        x = newX;
                    }
                }
                
                
                if (x + menuWidth > viewportWidth - padding) {
                    x = Math.max(padding, viewportWidth - menuWidth - padding);
                }
                
                
                if (y + menuHeight > viewportHeight + scrollY - padding) {
                    y = Math.max(scrollY + padding, viewportHeight + scrollY - menuHeight - padding);
                }
                
                
                if (x < padding) {
                    x = padding;
                }
                
                
                if (y < scrollY + padding) {
                    y = scrollY + padding;
                }
                
                
                setAdjustedPosition({ x, y });
                
                setIsMenuPositioned(true);
            }
        }, 0);
    }, [position]);
      if (!position) return null;
    
    return (
        <>
            <div 
                className={cx('context-menu')}
                ref={menuRef}                style={{
                    left: `${adjustedPosition.x}px`,
                    top: `${adjustedPosition.y}px`,
                    visibility: isMenuPositioned ? 'visible' : 'hidden' 
                }}
                onClick={(e) => e.stopPropagation()}
            >            <ul className={cx('menu-list')}>                    {/* Play option - hidden for queue items or when hidePlay is true */}
                {!isFromQueue && !hidePlay && (
                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handlePlayNow}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"></path>
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>Play</span>
                    </li>
                )}

                {/* Add to playlist option - moved here to be after Play and before Add to queue */}
                {!isCollectionContext && (
                    <li 
                        ref={playlistItemRef}
                        className={cx('menu-item', 'playlist-item')}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}                            onMouseEnter={() => {
                            setShowPlaylistMenu(true);
                            fetchPlaylists();
                        }}
                        onMouseLeave={() => {
                            
                            setTimeout(() => {
                                setShowPlaylistMenu(false);
                            }, 200);
                        }}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M1 3v9h14V3H1zm0-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"></path>
                                <path d="M10 8h4v3h-4z"></path>
                            </svg>
                        </span>                            <span className={cx('menu-text')}>Add to playlist</span>
                        <span className={cx('menu-arrow')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M6 3l6 5-6 5V3z"></path>
                            </svg>
                        </span>                            {showPlaylistMenu && createPortal(
                            <div 
                                className={`global-playlist-submenu ${submenuSide === 'left' ? 'left-positioned' : ''}`}
                                style={{
                                    left: `${submenuPosition.x}px`,
                                    top: `${submenuPosition.y}px`
                                }}                                    onMouseEnter={() => {
                                    setShowPlaylistMenu(true);
                                }}
                                onMouseLeave={() => {
                                    
                                    setTimeout(() => setShowPlaylistMenu(false), 200);
                                }}
                            >
                                <ul className="global-submenu-list">                                        
                                    <li 
                                        className="global-submenu-item create-playlist"
                                        onClick={handleCreatePlaylist}
                                    >
                                        <span className="global-submenu-icon">
                                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                                <path d="M15.25 8a.75.75 0 0 1-.75.75H8.75v5.75a.75.75 0 0 1-1.5 0V8.75H1.5a.75.75 0 0 1 0-1.5h5.75V1.5a.75.75 0 0 1 1.5 0v5.75h5.75a.75.75 0 0 1 .75.75z"></path>
                                            </svg>
                                        </span>
                                        <span className="global-submenu-text">Create playlist</span>
                                    </li>
                                    
                                    {isLoadingPlaylists ? (
                                        <li className="global-submenu-item loading">
                                            <span className="global-submenu-text">Loading playlists...</span>
                                        </li>
                                    ) : playlists.length === 0 ? (
                                        <li className="global-submenu-item no-playlists">
                                            <span className="global-submenu-text">No playlists found</span>
                                        </li>
                                    ) : (
                                        playlists.map((playlist) => {
                                            const isAlreadyAdded = playlistsContainingContent.includes(playlist.playlist_id);
                                            const isCurrentlyAdding = addingToPlaylist === playlist.playlist_id;
                                              let itemClassName = "global-submenu-item";
                                            if (isCurrentlyAdding) itemClassName += " adding";
                                            if (isAlreadyAdded) itemClassName += " already-added";
                                            
                                            return (
                                                <li 
                                                    key={playlist.playlist_id}
                                                    className={itemClassName}
                                                    onClick={() => !isAlreadyAdded && handleAddToPlaylist(playlist.playlist_id, playlist.title)}
                                                >
                                                    <span className="global-submenu-icon">
                                                        {isCurrentlyAdding ? (
                                                            <div className="loading-spinner">
                                                                <svg viewBox="0 0 16 16" width="16" height="16">
                                                                    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="37.7" strokeDashoffset="18.85">
                                                                        <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                                                                    </circle>
                                                                </svg>
                                                            </div>
                                                        ) : isAlreadyAdded ? (
                                                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                                                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"></path>
                                                            </svg>
                                                        ) : (
                                                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                                                <path d="M16 15H0V1h16v14zM1 2v12h14V2H1zm13 7.5L1 8v1l13 1.5v-1zm0-3L1 5v1l13 1.5v-1zm0 6L1 11v1l13 1.5v-1z"></path>
                                                            </svg>
                                                        )}
                                                    </span>
                                                    <span className="global-submenu-text">
                                                        {isCurrentlyAdding ? `Adding to ${playlist.title}...` : `${playlist.title}`}
                                                    </span>
                                                </li>
                                            );
                                        })
                                    )}
                                </ul>
                            </div>,
                            document.body
                        )}
                    </li>
                )}
                
                {/* Remove from queue option - only for queue items */}
                {isFromQueue && (
                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handleRemoveFromQueue}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M14 7H9V2H7v5H2v2h5v5h2V9h5z" transform="rotate(45, 8, 8)" />
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>Remove from queue</span>
                    </li>
                )}

                {/* Individual "Add to queue" option - hidden for artist albums */}
                {!hideIndividualQueue && (
                    <li 
                        className={cx('menu-item', { 'loading': isAddingToQueue })}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handleAddToQueue}
                    >
                        <span className={cx('menu-icon')}>
                            {isAddingToQueue ? (
                                <div className={cx('loading-spinner')}>
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="37.7" strokeDashoffset="18.85">
                                            <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                                        </circle>
                                    </svg>
                                </div>
                            ) : (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M16 15H0V1h16v14zM1 2v12h14V2H1zm13 7.5L1 8v1l13 1.5v-1zm-3.5 3L1 11v1l9.5 1.5v-1z"></path>
                                </svg>
                            )}
                        </span>                    
                        <span className={cx('menu-text')}>
                            {isAddingToQueue ? 'Adding to queue...' : 'Add to queue'}
                        </span>
                    </li>
                )}                
                {/* Add entire playlist/album to queue option */}
                {!hidePlaylistQueue && sourceType && allTracks && allTracks.length > 0 && (
                    <li 
                        className={cx('menu-item', { 'loading': isAddingToQueue })}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handleAddMultipleToQueue}
                    >
                        <span className={cx('menu-icon')}>
                            {isAddingToQueue ? (
                                <div className={cx('loading-spinner')}>
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="37.7" strokeDashoffset="18.85">
                                            <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                                        </circle>
                                    </svg>
                                </div>
                            ) : (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M16 15H0V1h16v14zM1 2v12h14V2H1zm13 7.5L1 8v1l13 1.5v-1zm0-3L1 5v1l13 1.5v-1zm0 6L1 11v1l13 1.5v-1z"></path>
                                </svg>
                            )}
                        </span>                        
                        <span className={cx('menu-text')}>
                            {isAddingToQueue ? `Adding ${sourceType} to queue...` : `Add ${sourceType === 'playlist' && track?._isArtistPlaylist ? 'playlist' : sourceType} to queue`}
                        </span>
                    </li>
                )}

                {/* Debug console log */}                {/* View queue option - hidden if hideViewQueue prop is true */}
                {!hideViewQueue && (
                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handleViewQueue}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M15 15H1V1h14v14zM2 2v12h12V2H2zm2 3h8v1H4V5zm0 2h8v1H4V7zm0 2h8v1H4V9zm0 2h4v1H4v-1z"></path>
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>View queue</span>
                    </li>
                )}

                {/* Share option - hidden if hideShare prop is true */}
                {!hideShare && (
                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={handleShareTrack}
                    >
                        <span className={cx('menu-icon')}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M12 6.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM4 10.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" stroke="currentColor" stroke-width="1.5" strokeLinecap="round" strokeLinejoin="round"></path><path d="M6.5 9L9.5 5.5M6.5 9L9.5 12.5" stroke="currentColor" stroke-width="1.5" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                        </span>
                        <span className={cx('menu-text')}>Share</span>
                    </li>
                )}

                <li className={cx('menu-divider')}></li>                {/* Show "Save to library" for artist albums and artist playlists */}
                {isCollectionContext ? (
                    <li 
                        className={cx('menu-item', { 'loading': isLoadingSave })}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (!isLoadingSave) {
                                handleSaveToLibrary();
                            }
                        }}
                    >
                        <span className={cx('menu-icon')}>
                            {isLoadingSave ? (
                                <div className={cx('loading-spinner')}>
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="37.7" strokeDashoffset="18.85">
                                            <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                                        </circle>
                                    </svg>
                                </div>
                            ) : isSavedToLibrary ? (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"></path>
                                </svg>
                            ) : (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M1 3v9h14V3H1zm0-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"></path>
                                    <path d="M8 5a.5.5 0 0 1 .5.5v1h1a.5.5 0 0 1 0 1h-1v1a.5.5 0 0 1-1 0v-1h-1a.5.5 0 0 1 0-1h1v-1A.5.5 0 0 1 8 5z"></path>
                                </svg>
                            )}
                        </span>
                        <span className={cx('menu-text')}>
                            {isLoadingSave ? 'Checking...' : isSavedToLibrary ? `Remove ${isArtistAlbum ? 'album' : 'playlist'} from library` : `Save ${isArtistAlbum ? 'album' : 'playlist'} to library`}
                        </span>
                    </li>                ) : (
                    <>
                        {/* Original "Add to favorites" for individual tracks */}
                        <li 
                            className={cx('menu-item', { 'favorited': isFavorited, 'loading': isLoadingFavorite })}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                            }}
                            onClick={async (e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                
                                if (isLoadingFavorite) return;
                                
                                await toggleFavorite();
                            }}
                            disabled={isLoadingFavorite}
                        >
                            <span className={cx('menu-icon')}>
                                {isLoadingFavorite ? (
                                    <div className={cx('loading-spinner')}>
                                        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                            <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="37.7" strokeDashoffset="18.85">
                                                <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                                            </circle>
                                        </svg>
                                    </div>
                                ) : 
                                isFavorited ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="var(--spotify-primary-color)" viewBox="0 0 24 24" stroke="var(--spotify-primary-color)" width="18" height="18" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path></svg>

                                ) : 
                                (
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="var(--spotify-primary-color)" width="18" height="18" stroke-width="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path></svg>
                                )}
                            </span>
                            <span className={cx('menu-text')}>
                                {isLoadingFavorite ? 'Checking...' : (isFavorited ? 'Remove from favorites' : 'Add to favorites')}
                            </span>
                        </li>
                    </>                
                    )}

                {/* Download option - only for Premium users and individual tracks/podcasts (not collections) */}
                {!isCollectionContext && isUserPremium() && (track?.audio_url || track?.preview_url) && (
                    <>
                        <li className={cx('menu-divider')}></li>
                        <li 
                            className={cx('menu-item')}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleDownload(e);
                            }}
                        >
                            <span className={cx('menu-icon')}>
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
                                    <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
                                </svg>
                            </span>
                            <span className={cx('menu-text')}>Download</span>
                        </li>
                    </>
                )}                
                {/* Report option - only for individual tracks (not podcasts, albums, or playlists) and when hideReport is false */}
                {!track?.podcast_id && !isCollectionContext && !hideReport && (
                    <>
                        <li className={cx('menu-divider')}></li>
                        <li 
                            className={cx('menu-item')}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                            }}                            
                            onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleReport(e);
                            }}
                        >                            
                        <span className={cx('menu-icon')}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" width="16" height="16">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5" />
                                </svg>

                            </span>
                            <span className={cx('menu-text')}>Report</span>
                        </li>
                    </>
                )}            </ul>
        </div>
        {/* Success notification - separate from context menu */}
        {showSuccessNotification && (
            <div className={cx('success-notification')}>
                <p className={cx('success-message')}>{successMessage}</p>
            </div>        )}
        </>
    );
};

export default TrackContextMenu;
