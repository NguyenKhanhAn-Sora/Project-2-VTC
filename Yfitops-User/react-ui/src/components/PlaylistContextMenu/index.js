import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './PlaylistContextMenu.module.scss';
import { updatePlaylist, getPlaylistDetails, getTrackById, getPodcastById, incrementArtistPlaylistListened } from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import { usePlaylistManager } from '../../store/PlaylistContext';
import { handleShare } from '../../utils/shareUtils';

const PlaylistContextMenu = ({ 
    playlist, 
    position, 
    onClose, 
    onPlaylistDeleted, 
    onEditPlaylist, 
    hideAddToQueue = false,
    hideViewPlaylist = false 
}) => {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();
    const menuRef = useRef(null);
    const { addMultipleToQueue, isAddingToQueue } = useAudio();
    const { deletePlaylist } = usePlaylistManager();
    
    
    const isDefaultPlaylist = playlist?.favorite && ['Liked Song', 'Your Episodes'].includes(playlist.title);
    
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);
    const [showPrivacyNotification, setShowPrivacyNotification] = useState(false);
    const [privacyNotificationMessage, setPrivacyNotificationMessage] = useState('');
    const [addToQueueLoading, setAddToQueueLoading] = useState(false);useEffect(() => {
        const handleClickOutside = (e) => {            
            // Don't close context menu if delete modal is open
            if (showDeleteConfirm) {
                return;
            }
            
            // Check if click is inside edit modal
            const editModal = document.querySelector('[class*="modal-overlay"]');
            if (editModal && editModal.contains(e.target)) {
                return;
            }
            
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose, showDeleteConfirm]);

    const [adjustedPosition, setAdjustedPosition] = useState({ x: position?.x || 0, y: position?.y || 0 });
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
                const windowWidth = window.innerWidth;
                const windowHeight = window.innerHeight;
                const padding = 10; 
                
                
                if (x + menuWidth > windowWidth - padding) {
                    x = Math.max(padding, windowWidth - menuWidth - padding);
                }
                if (x < padding) {
                    x = padding;
                }
                
                
                if (y + menuHeight > windowHeight - padding) {
                    y = Math.max(padding, windowHeight - menuHeight - padding);
                }
                if (y < padding) {
                    y = padding;
                }
                
                setAdjustedPosition({ x, y });
                setIsMenuPositioned(true);
            }
        }, 0);
    }, [position]);

    const handleViewPlaylist = (e) => {
        e.stopPropagation();
        const playlistPath = playlist.content_type === 'track' 
            ? `/playlist/track/${playlist.playlist_id}`
            : `/playlist/podcast/${playlist.playlist_id}`;
        navigate(playlistPath);
        onClose();
    };    const handleAddToQueue = async (e) => {
        e.stopPropagation();
        
        if (addToQueueLoading) return;
        
        try {
            setAddToQueueLoading(true);
            console.log(`🎵 Adding playlist "${playlist.title}" to queue...`);
            
            // Check if this is an artist playlist and increment listened count
            if (playlist._isArtistPlaylist && playlist.playlist_id) {
                await incrementArtistPlaylistListened(playlist.playlist_id);
                console.log('Artist playlist listened count incremented for "Add to Queue"');
            }
            
            const response = await getPlaylistDetails(playlist.playlist_id);
            
            if (response.success && response.playlist.content) {
                
                const detailPromises = response.playlist.content.map(async (item) => {
                    try {
                        let detailResponse;
                        if (playlist.content_type === 'track') {
                            detailResponse = await getTrackById(item.content_id);
                        } else {
                            detailResponse = await getPodcastById(item.content_id);
                        }
                        
                        if (detailResponse && detailResponse.status === 'success') {
                            return {
                                ...item,
                                details: detailResponse.data
                            };
                        } else {
                            console.warn(`Failed to fetch details for ${playlist.content_type} ${item.content_id}`);
                            return null;
                        }
                    } catch (error) {
                        console.error(`Error fetching ${playlist.content_type} details for ${item.content_id}:`, error);
                        return null;
                    }
                });

                const detailedContent = await Promise.all(detailPromises);
                const validContent = detailedContent.filter(item => item && item.details && item.details.audio_url);

                const tracks = validContent.map(contentItem => {
                    const details = contentItem.details;
                    
                    
                    if (playlist.content_type === 'track') {
                        return {
                            id: details.track_id,
                            track_id: details.track_id,
                            name: details.title || 'Unknown Track',
                            title: details.title || 'Unknown Track',
                            artist: details.artist_name || 'Unknown Artist',
                            artist_name: details.artist_name || 'Unknown Artist',
                            image: details.trackimage_url || playlist.playlist_image_url,
                            preview_url: details.audio_url,
                            audio_url: details.audio_url,
                            trackimage_url: details.trackimage_url || playlist.playlist_image_url,
                            duration: details.duration || 0,
                            type: 'track',
                            content_type: 'track',
                            album: { images: [{ url: details.trackimage_url || playlist.playlist_image_url }] },
                            artists: [{ name: details.artist_name || 'Unknown Artist' }]
                        };
                    } else {
                        
                        return {
                            id: details.podcast_id,
                            podcast_id: details.podcast_id,
                            name: details.title || 'Unknown Episode',
                            title: details.title || 'Unknown Episode',
                            artist: details.creator_name || 'Unknown Podcast',
                            artist_name: details.creator_name || 'Unknown Podcast',
                            image: details.podcast_image || playlist.playlist_image_url,
                            preview_url: details.audio_url,
                            audio_url: details.audio_url,
                            trackimage_url: details.podcast_image || playlist.playlist_image_url,
                            duration: details.duration || 0,
                            type: 'podcast',
                            content_type: 'podcast',
                            description: details.description
                        };
                    }
                });

                if (tracks.length > 0) {
                    const result = await addMultipleToQueue(tracks, 'playlist', playlist.playlist_id, playlist.title);
                    if (result && result.success) {
                        console.log(`✅ Successfully added ${tracks.length} tracks from "${playlist.title}" to queue`);
                        
                        
                        setPrivacyNotificationMessage(`Added ${tracks.length} ${playlist.content_type === 'track' ? 'songs' : 'episodes'} from "${playlist.title}" to queue`);
                        setShowPrivacyNotification(true);
                        setTimeout(() => {
                            setShowPrivacyNotification(false);
                        }, 3000);
                    } else {
                        console.warn(`🎵 Failed to add playlist to queue:`, result?.message || 'Unknown error');
                        setPrivacyNotificationMessage(result?.message || 'Failed to add playlist to queue');
                        setShowPrivacyNotification(true);
                        setTimeout(() => {
                            setShowPrivacyNotification(false);
                        }, 3000);
                    }
                } else {
                    console.log('No playable tracks found in playlist');
                    
                    setPrivacyNotificationMessage(`No playable ${playlist.content_type === 'track' ? 'songs' : 'episodes'} found in "${playlist.title}"`);
                    setShowPrivacyNotification(true);
                    setTimeout(() => {
                        setShowPrivacyNotification(false);
                    }, 3000);
                }
            } else {
                console.error('Failed to fetch playlist details:', response);
                setPrivacyNotificationMessage('Failed to load playlist tracks');
                setShowPrivacyNotification(true);
                setTimeout(() => {
                    setShowPrivacyNotification(false);
                }, 3000);
            }
        } catch (error) {
            console.error('Error adding playlist to queue:', error);
            setPrivacyNotificationMessage('Failed to add playlist to queue');
            setShowPrivacyNotification(true);
            setTimeout(() => {
                setShowPrivacyNotification(false);
            }, 3000);
        } finally {
            setAddToQueueLoading(false);
            onClose();
        }
    };    
    const handleEditDetail = (e) => {
        e.stopPropagation();
        
        if (onEditPlaylist) {
            onEditPlaylist(playlist);
        }
        
        // Don't close immediately - let the edit modal open first
        // This prevents the context menu from closing before modal appears
        setTimeout(() => {
            onClose();
        }, 150); // Increased delay for better stability
    };const handleDelete = (e) => {
        e.stopPropagation();
        setShowDeleteConfirm(true);
        // Don't close the context menu here - let it stay open while modal is shown
    };    const handleConfirmDelete = async () => {
        if (isDeleting) return;
        
        setIsDeleting(true);
        
        try {
            console.log('🗑️ PlaylistContextMenu: Deleting playlist:', playlist.title);
            
            // Use centralized delete function from PlaylistManager
            const result = await deletePlaylist(playlist.playlist_id, playlist.title);
            
            if (result.success) {
                console.log('✅ PlaylistContextMenu: Playlist deleted successfully');
                
                // Close modal and context menu
                setShowDeleteConfirm(false);
                onClose();
                
                // Trigger navigation if callback is provided
                if (onPlaylistDeleted) {
                    onPlaylistDeleted(playlist.playlist_id);
                }
                
            } else {
                console.error('Failed to delete playlist:', result.message);
            }
        } catch (error) {
            console.error('Error in delete process:', error);
        } finally {
            setIsDeleting(false);
        }
    };

    const handleCancelDelete = () => {
        setShowDeleteConfirm(false);
        // Don't close the context menu - let user continue using it
    };const handleTogglePrivacy = async (e) => {
        e.stopPropagation();
        
        if (isUpdatingPrivacy) return;
        
        setIsUpdatingPrivacy(true);        try {
            const newPrivacyStatus = !playlist.is_public;

            console.log(`Toggling playlist privacy from ${playlist.is_public} to ${newPrivacyStatus}`);
            
            const response = await updatePlaylist(playlist.playlist_id, {
                is_public: newPrivacyStatus
            });            if (response.success) {
                
                
                const eventDetail = {
                    action: 'update',
                    playlistId: playlist.playlist_id,
                    contentType: playlist.content_type,
                    playlistTitle: playlist.title,
                    updatedFields: { is_public: newPrivacyStatus }
                };
                
                
                window.dispatchEvent(new CustomEvent('playlistUpdated', {
                    detail: eventDetail
                }));
                
                setPrivacyNotificationMessage(`Playlist is now ${newPrivacyStatus ? 'public' : 'private'}.`);
                setShowPrivacyNotification(true);
                
                setTimeout(() => {
                    setShowPrivacyNotification(false);
                }, 3000);
                
                
                onClose();
            } else {
                console.error('Failed to update playlist privacy:', response.message);
                
                setPrivacyNotificationMessage('Failed to update playlist privacy');
                setShowPrivacyNotification(true);
                setTimeout(() => {
                    setShowPrivacyNotification(false);
                }, 3000);
            }
        } catch (error) {
            console.error('Error updating playlist privacy:', error);
        } finally {
            setIsUpdatingPrivacy(false);
        }    };    
    
    const handleSharePlaylist = (e) => {
        e.stopPropagation();
        // Determine playlist type based on playlist data or context
        const playlistType = playlist.content_type === 'podcast' ? 'playlist-podcast' : 'playlist-track';
        handleShare(playlistType, playlist.playlist_id);
        onClose();
    };if (!position || !playlist) return null;
    
    
    const renderMenuItems = () => {        if (isDefaultPlaylist) {
            
            return (
                <>
                    {/* View playlist option - hidden if hideViewPlaylist prop is true */}
                    {!hideViewPlaylist && (
                        <li 
                            className={cx('menu-item')}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={handleViewPlaylist}
                        >
                            <span className={cx('menu-icon')}>
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                    <path d="M6.271 5.055a.5.5 0 0 1 .52.083L11 7.055a.5.5 0 0 1 0 .89L6.791 9.862a.5.5 0 0 1-.791-.39V5.528a.5.5 0 0 1 .271-.472z"></path>
                                </svg>
                            </span>
                            <span className={cx('menu-text')}>View playlist</span>
                        </li>
                    )}

                    {(!hideViewPlaylist && !hideAddToQueue) && <li className={cx('menu-divider')}></li>}

                    {!hideAddToQueue && (
                        <li 
                            className={cx('menu-item', { 'loading': addToQueueLoading })}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={handleAddToQueue}
                            style={{
                                cursor: addToQueueLoading ? 'default' : 'pointer',
                                opacity: addToQueueLoading ? 0.7 : 1
                            }}
                        >
                            <span className={cx('menu-icon')}>
                                {addToQueueLoading ? (
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" className={cx('loading-spinner')}>
                                        <path d="M8 0a8 8 0 0 1 8 8h-2A6 6 0 0 0 8 2V0z"/>
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                        <path d="M16 15H0V1h16v14zM1 2v12h14V2H1zm13 7.5L1 8v1l13 1.5v-1zm-3.5 3L1 11v1l9.5 1.5v-1z"></path>
                                    </svg>
                                )}
                            </span>
                            <span className={cx('menu-text')}>
                                {addToQueueLoading ? 'Adding to queue...' : 'Add to queue'}
                            </span>
                        </li>
                    )}
                </>
            );
        } else {
            
            return (
                <>                    {/* View playlist option - hidden if hideViewPlaylist prop is true */}
                    {!hideViewPlaylist && (
                        <li 
                            className={cx('menu-item')}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={handleViewPlaylist}
                        >
                            <span className={cx('menu-icon')}>
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                    <path d="M6.271 5.055a.5.5 0 0 1 .52.083L11 7.055a.5.5 0 0 1 0 .89L6.791 9.862a.5.5 0 0 1-.791-.39V5.528a.5.5 0 0 1 .271-.472z"></path>
                                </svg>
                            </span>
                            <span className={cx('menu-text')}>View Playlist</span>
                        </li>
                    )}

                    {(!hideViewPlaylist && !hideAddToQueue) && <li className={cx('menu-divider')}></li>}

                    {!hideAddToQueue && (
                        <li 
                            className={cx('menu-item', { 'loading': addToQueueLoading })}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={handleAddToQueue}
                            style={{
                                cursor: addToQueueLoading ? 'default' : 'pointer',
                                opacity: addToQueueLoading ? 0.7 : 1
                            }}
                        >
                            <span className={cx('menu-icon')}>
                                {addToQueueLoading ? (
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" className={cx('loading-spinner')}>
                                        <path d="M8 0a8 8 0 0 1 8 8h-2A6 6 0 0 0 8 2V0z"/>
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                        <path d="M16 15H0V1h16v14zM1 2v12h14V2H1zm13 7.5L1 8v1l13 1.5v-1zm-3.5 3L1 11v1l9.5 1.5v-1z"></path>
                                    </svg>
                                )}
                            </span>
                            <span className={cx('menu-text')}>
                                {addToQueueLoading ? 'Adding to queue...' : 'Add to queue'}
                            </span>
                        </li>
                    )}

                    {(!hideViewPlaylist && !hideAddToQueue) && <li className={cx('menu-divider')}></li>}

                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={handleEditDetail}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M13.498 1.146a.75.75 0 0 1 1.063 0l.354.354a.75.75 0 0 1 0 1.063L4.724 12.854a1.5 1.5 0 0 1-.53.353l-3.5 1.25a.75.75 0 0 1-.952-.952l1.25-3.5a1.5 1.5 0 0 1 .353-.53L11.646 1.146a.75.75 0 0 1 1.063 0l.354.354-.565.565L12.146 1.5a.25.25 0 0 0-.353 0L1.5 11.793a.5.5 0 0 0-.118.177l-.896 2.51 2.51-.896a.5.5 0 0 0 .177-.118L13.463 3.177a.25.25 0 0 0 0-.354L13.11 2.47l.565-.565.354.354a.75.75 0 0 1 0 1.063z"></path>
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>Edit details</span>
                    </li>

                    <li className={cx('menu-divider')}></li>

                    <li 
                        className={cx('menu-item', 'delete-item')}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={handleDelete}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5ZM11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H2.5a.5.5 0 0 0 0 1h.085l.461 7.396A2 2 0 0 0 5.035 13h5.93a2 2 0 0 0 1.989-1.604L13.415 3.5h.085a.5.5 0 0 0 0-1H11Z"></path>
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>Delete</span>
                    </li>

                    <li 
                        className={cx('menu-item', { 'loading': isUpdatingPrivacy })}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={handleTogglePrivacy}
                    >
                        <span className={cx('menu-icon')}>
                            {isUpdatingPrivacy ? (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" className={cx('loading-spinner')}>
                                    <path d="M8 0a8 8 0 0 1 8 8h-2A6 6 0 0 0 8 2V0z"/>
                                </svg>
                            ) : playlist.is_public ? (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M8 1a3.5 3.5 0 0 1 3.5 3.5V7h.5A1.5 1.5 0 0 1 13.5 8.5v6a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 2.5 14.5v-6A1.5 1.5 0 0 1 4 7h.5V4.5A3.5 3.5 0 0 1 8 1zm0 1.5a2 2 0 0 0-2 2V7h4V4.5a2 2 0 0 0-2-2z"></path>
                                </svg>
                            ) : (
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M8 16A8 8 0 1 1 8 0a8 8 0 0 1 0 16zm0-1.5A6.5 6.5 0 1 0 8 1.5a6.5 6.5 0 0 0 0 13zm3.5-5v-1a3.5 3.5 0 0 0-7 0v1h-.5A1.5 1.5 0 0 0 2.5 10v3A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5v-3A1.5 1.5 0 0 0 12 8.5h-.5zm-6-1a2 2 0 0 1 4 0v1h-4v-1z"></path>
                                </svg>
                            )}
                        </span>
                        <span className={cx('menu-text')}>
                            {isUpdatingPrivacy ? 'Updating...' : (playlist.is_public ? 'Make private' : 'Make public')}
                        </span>
                    </li>

                    <li className={cx('menu-divider')}></li>

                    <li 
                        className={cx('menu-item')}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={handleSharePlaylist}
                    >
                        <span className={cx('menu-icon')}>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M13.5 3a2.5 2.5 0 1 1-3.369 2.332L5.868 7.548a2.5 2.5 0 1 1 0 1.904l4.263 2.216a2.5 2.5 0 1 1-.632 1.216L5.236 10.668a2.5 2.5 0 1 1 0-4.336L9.5 4.116A2.5 2.5 0 0 1 13.5 3z"></path>
                            </svg>
                        </span>
                        <span className={cx('menu-text')}>Share</span>
                    </li>
                </>
            );
        }
    };
    
    const contextMenu = (
        <div 
            className={cx('context-menu')}
            ref={menuRef}
            style={{
                left: `${adjustedPosition.x}px`,
                top: `${adjustedPosition.y}px`,
                visibility: isMenuPositioned ? 'visible' : 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
        >
            <ul className={cx('menu-list')}>
                {renderMenuItems()}
            </ul>
        </div>
    );
      return (
        <>
            {createPortal(contextMenu, document.body)}            {showDeleteConfirm && createPortal(
                <div className={cx('modal-overlay')} 
                    onClick={(e) => {
                        // Only close modal if clicking directly on the overlay (not on the modal content)
                        if (e.target === e.currentTarget) {
                            e.stopPropagation();
                            handleCancelDelete();
                        }
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <div 
                        className={cx('confirmation-modal')} 
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className={cx('modal-content')}>
                            <div className={cx('warning-icon')}>
                                <svg 
                                    viewBox="0 0 24 24" 
                                    fill="none" 
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path 
                                        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" 
                                        stroke="currentColor" 
                                        strokeWidth="2" 
                                        strokeLinecap="round" 
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </div>
                            
                            <h3 className={cx('modal-title')}>Delete Playlist</h3>
                            <p className={cx('modal-description')}>
                                Are you sure you want to delete <strong>"{playlist.title}"</strong>? 
                                This action cannot be undone.
                            </p>
                            
                            <div className={cx('modal-actions')}>
                                <button 
                                    className={cx('cancel-button')} 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleCancelDelete();
                                    }}
                                    disabled={isDeleting}
                                >
                                    Cancel
                                </button>
                                <button 
                                    className={cx('delete-button')} 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleConfirmDelete();
                                    }}
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>                </div>,
                document.body
            )}

            {showPrivacyNotification && createPortal(
                <div className={cx('privacy-notification')}>
                    {privacyNotificationMessage}
                </div>,
                document.body
            )}
        </>
    );
};

export default PlaylistContextMenu;
