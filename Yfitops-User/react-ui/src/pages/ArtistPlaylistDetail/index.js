import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './ArtistPlaylistDetail.module.scss';
import PlayButton from '../../components/PlayButton';
import FavoriteButton from '../../components/FavoriteButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { useFavorite } from '../../hooks/useFavorite';
import Context from '../../store/Context';
import LoadingAnimation from '../../components/LoadingAnimation';
import { getArtistPlaylistById, incrementArtistPlaylistListened } from '../../services/api';
import { useSavePlaylistSync } from '../../hooks/useSavePlaylistSync';
import { handleShare } from '../../utils/shareUtils';

const cx = classNames.bind(styles);

function ArtistPlaylistDetail() {
    const { playlistId } = useParams();
    const { addToQueue, isPlaying, currentTrack, addMultipleToQueue, play } = useAudio();
    const { triggerLoginPrompt } = useLoginPrompt();
    const { isLogin } = useContext(Context);
      // State declarations first
    const [playlist, setPlaylist] = useState(null);
    const [tracks, setTracks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'compact'
    
    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
    });
      // Track which row has context menu open
    const [contextMenuTrackId, setContextMenuTrackId] = useState(null);
      // Use the save playlist hook - simple and direct
    const { isSaved, isLoading: isSaveLoading, toggleSave } = useSavePlaylistSync(playlistId, 'artist');// Fetch playlist details
    useEffect(() => {
        const fetchPlaylistDetails = async () => {
            try {
                setLoading(true);
                
                // Use actual API call to get artist playlist details
                const response = await getArtistPlaylistById(playlistId);
                
                if (response && response.data) {
                    setPlaylist(response.data.playlist);
                    setTracks(response.data.tracks || []);
                } else {
                    throw new Error('No data received');
                }
                
            } catch (err) {
                setError('Failed to load playlist');
                console.error('Error fetching playlist:', err);
            } finally {
                setLoading(false);
            }
        };
        
        if (playlistId) {
            fetchPlaylistDetails();
        }
    }, [playlistId]);
    
    // Format duration
    const formatDuration = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    };
    
    // Format total duration for header
    const formatTotalDuration = (totalSeconds) => {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        
        if (hours > 0) {
            return `${hours} hr ${minutes} min`;
        }
        return `${minutes} min`;
    };
    
    // Format date
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };    // Handle play all - Add all tracks to queue using addMultipleToQueue
    const handlePlayAll = async () => {
        console.log('🎵 handlePlayAll called for playlist:', playlist?.title);
        console.log('📋 Total tracks available:', tracks?.length);
        
        if (!isLogin) {
            triggerLoginPrompt();
            return;
        }

        if (!tracks || tracks.length === 0) {
            console.warn('No tracks available to play');
            return;
        }

        try {
            // Increment listened count for this artist playlist
            if (playlist && playlist.id) {
                await incrementArtistPlaylistListened(playlist.id);
                console.log('Artist playlist listened count incremented');
            }

            // Format tracks to match AudioContext expectations
            const formattedTracks = tracks
                .filter(track => track.audio_url) // Only tracks with audio
                .map(track => ({
                    id: track.track_id,
                    track_id: track.track_id,
                    name: track.title,
                    title: track.title,
                    artist: track.artist_name,
                    artist_name: track.artist_name,
                    image: track.trackimage_url || playlist.image_url,
                    preview_url: track.audio_url,
                    audio_url: track.audio_url,
                    trackimage_url: track.trackimage_url || playlist.image_url,
                    duration: track.duration,
                    type: 'track',
                    content_type: 'track'
                }));            if (formattedTracks.length > 0) {
                // Use addMultipleToQueue to add all tracks to queue
                const result = await addMultipleToQueue(formattedTracks, 'playlist', playlist.id, playlist.title);
                if (result && result.success) {
                    console.log(`Added ${formattedTracks.length} tracks from playlist "${playlist.title}" to queue`);
                }
            }        } catch (error) {
            console.error('Error playing artist playlist:', error);
            // Don't use fallback - just show error
            console.warn('Failed to add playlist to queue');
        }
    };
      // Handle track play
    const handleTrackPlay = (track, index) => {
        const formattedTrack = {
            ...track,
            id: track.track_id,
            name: track.title,
            artist: track.artist_name,
            image: track.trackimage_url,
            preview_url: track.audio_url,
            type: 'track',
            content_type: 'track'
        };
        
        // Simply play the individual track without setting current track or complex queue logic
        play(formattedTrack, 'track');
    };// Handle save playlist
    const handleSaveToggle = () => {
        if (!isLogin) {
            triggerLoginPrompt();
            return;
        }
        toggleSave();
    };      // Handle context menu for tracks
    const handleTrackContextMenu = (e, track) => {
        // Check if the right-click is on an interactive element
        const target = e.target;
        const isInteractive = target.tagName === 'A' || 
                              target.tagName === 'BUTTON' || 
                              target.closest('a') || 
                              target.closest('button');
        
        if (isInteractive && e.type === 'contextmenu') {
            return; // Don't show context menu on interactive elements when right-clicking
        }
        
        e.preventDefault();
        e.stopPropagation();

        // Format track data for context menu
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name,
            artist_id: track.artist_id,
            trackimage_url: track.trackimage_url,
            duration: track.duration,
            explicit: track.explicit,
            audio_url: track.audio_url,
            content_type: 'track'
        };

        setContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: formattedTrack,
        });
        
        // Set which track has context menu open
        setContextMenuTrackId(track.track_id);
    };const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
        });
        
        // Clear the context menu track ID
        setContextMenuTrackId(null);
    };

    // Close context menu on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (contextMenu.visible) {
                closeContextMenu();
            }
        };

        if (contextMenu.visible) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [contextMenu.visible]);
    
    if (loading) {
        return (
            <div className={cx('loading-container')}>
                <LoadingAnimation />
            </div>
        );
    }
    
    if (error) {
        return (
            <div className={cx('error-container')}>
                <h2>Error</h2>
                <p>{error}</p>
            </div>
        );
    }
    
    if (!playlist) {
        return (
            <div className={cx('error-container')}>
                <h2>Playlist Not Found</h2>
                <p>The playlist you're looking for doesn't exist.</p>
            </div>
        );    }
    
    // Track Favorite Button Component for reuse
    const TrackFavoriteButton = ({ track }) => {
        const { isFavorited, isLoading, toggleFavorite } = useFavorite(track, 'track');
        
        return (
            <div onClick={(e) => e.stopPropagation()}>
                <FavoriteButton
                    toggleFavorite={toggleFavorite}
                    isFavorited={isFavorited}
                    isLoading={isLoading}
                    className={cx('track-favorite-button')}
                    styles={styles}
                    title={isFavorited ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
                    size={16}
                />
            </div>
        );
    };
    
    return (
        <div className={cx('artist-playlist-detail')}>
            {/* Header Section */}
            <div className={cx('playlist-header')}>
                <div className={cx('header-content')}>
                    <div className={cx('playlist-image')}>
                        <img 
                            src={playlist.image_url} 
                            alt={playlist.title}
                            onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/300x300?text=Playlist';
                            }}
                        />
                    </div>
                    <div className={cx('playlist-info')}>
                        <div className={cx('playlist-type')}>Playlist</div>
                        <h1 className={cx('playlist-title')}>{playlist.title}</h1>
                        {playlist.description && (
                            <p className={cx('playlist-description')}>{playlist.description}</p>
                        )}
                        <div className={cx('playlist-meta')}>                            <Link to={`/artist/profile/${playlist.artist.id}`} className={cx('artist-link')}>
                                {playlist.artist.display_name || playlist.artist.name}
                            </Link>
                            <span className={cx('meta-separator')}>•</span>
                            <span>{formatDate(playlist.created_at)}</span>
                            <span className={cx('meta-separator')}>•</span>
                            <span>{playlist.total_tracks} songs</span>
                            <span className={cx('meta-separator')}>•</span>
                            <span>{formatTotalDuration(playlist.total_duration)}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Controls Section */}
            <div className={cx('playlist-controls')}>
                <div className={cx('main-controls')}>                    
                    <PlayButton
                        track={playlist}
                        type="playlist"
                        className={cx('play-button')}
                        onPlaylistAlbumPlay={handlePlayAll}
                        size="large"
                        showBackground={true}
                    />
                    <button 
                        className={cx('save-button', { 'saved': isSaved, 'loading': isSaveLoading })}
                        onClick={handleSaveToggle}
                        disabled={isSaveLoading}
                        title={isSaved ? 'Remove from Your Library' : 'Save to Your Library'}
                    >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                            <path 
                                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill={isSaved ? "currentColor" : "none"}
                                stroke="currentColor"
                                strokeWidth="1.5"
                            />
                        </svg>
                    </button>                    
                    <button 
                        className={cx('share-button')} 
                        title="Share"
                        onClick={() => handleShare('artist-playlist', playlistId)}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path>
                            <path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path>
                        </svg>
                    </button>
                </div>
                
                {/* View Mode Toggle */}
                <div className={cx('view-controls')}>
                    <button 
                        className={cx('view-toggle', { 'active': viewMode === 'list' })}
                        onClick={() => setViewMode('list')}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M2 3h12v1H2V3zm0 3h12v1H2V6zm0 3h12v1H2V9zm0 3h12v1H2v-1z" fill="currentColor"/>
                        </svg>
                        List
                    </button>
                    <button 
                        className={cx('view-toggle', { 'active': viewMode === 'compact' })}
                        onClick={() => setViewMode('compact')}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <rect x="2" y="2" width="5" height="5" fill="currentColor"/>
                            <rect x="9" y="2" width="5" height="5" fill="currentColor"/>
                            <rect x="2" y="9" width="5" height="5" fill="currentColor"/>
                            <rect x="9" y="9" width="5" height="5" fill="currentColor"/>                        </svg>
                        Compact
                    </button>
                </div>
            </div>              {/* Track List */}            <div className={cx('track-list', viewMode)}>                <div className={cx('track-list-header')}>
                    <div className={cx('header-index')}>#</div>
                    <div className={cx('header-title')}>Title</div>
                    {viewMode === 'compact' && (
                        <div className={cx('header-artist')}>Artist</div>
                    )}
                    {(viewMode === 'list' || viewMode === 'compact') && (
                        <div className={cx('header-date-added')}
                        style={{textAlign: 'center'}}
                        >Date added</div>
                    )}
                    <div className={cx('header-duration')}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z" fill="currentColor"/>
                            <path d="M8 3.25a.75.75 0 0 1 .75.75v3.25L11 9.5a.75.75 0 1 1-1 1.125L7.25 8.375V4A.75.75 0 0 1 8 3.25z" fill="currentColor"/>
                        </svg>
                    </div>
                </div>
                
                <div className={cx('tracks')}>
                    {tracks.map((track, index) => (                        <div 
                            key={track.track_id}
                            className={cx('track-item', { 
                                'playing': currentTrack?.track_id === track.track_id && isPlaying,
                                'has-context-menu': contextMenuTrackId === track.track_id
                            })}
                            onDoubleClick={() => handleTrackPlay(track, index)}
                            onContextMenu={(e) => handleTrackContextMenu(e, track)}
                        >
                            <div className={cx('track-index')}>
                                <div className={cx('track-number')}>
                                    {currentTrack?.track_id === track.track_id && isPlaying ? (
                                        <div className={cx('playing-animation')}>
                                            <div className={cx('bar')}></div>
                                            <div className={cx('bar')}></div>
                                            <div className={cx('bar')}></div>
                                        </div>
                                    ) : (
                                        <span>{index + 1}</span>
                                    )}
                                </div>
                                <PlayButton
                                    track={track}
                                    type="track"
                                    className={cx('track-play-button')}
                                    onClick={() => handleTrackPlay(track, index)}
                                    size="small"
                                    showBackground={false}
                                />
                            </div>
                              <div className={cx('track-info')}>
                                {viewMode === 'list' && (
                                    <div className={cx('track-image')}>
                                        <img 
                                            src={track.trackimage_url} 
                                            alt={track.title}
                                            onError={(e) => {
                                                e.target.src = 'https://via.placeholder.com/50x50?text=Track';
                                            }}
                                        />
                                    </div>
                                )}                                <div className={cx('track-details')}>
                                    <div className={cx('track-title')}>{track.title}</div>
                                    {viewMode === 'list' && (
                                        <div className={cx('track-artist')}>
                                            {track.artists && Array.isArray(track.artists) && track.artists.length > 0 ? (
                                                track.artists.map((artistObj, artistIndex) => (
                                                    <span key={artistObj.artist_id || artistIndex}>
                                                        <Link 
                                                            to={`/artist/profile/${artistObj.artist_id || track.artist_id}`} 
                                                            className={cx('track-artist-link')}
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            {artistObj.name}
                                                        </Link>
                                                        {artistIndex < track.artists.length - 1 && ', '}
                                                    </span>
                                                ))
                                            ) : track.artist_name ? (
                                                track.artist_name.split(',').map((artist, artistIndex) => (
                                                    <span key={artistIndex}>
                                                        <Link 
                                                            to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                                            className={cx('track-artist-link')}
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            {artist.trim()}
                                                        </Link>
                                                        {artistIndex < track.artist_name.split(',').length - 1 && ', '}
                                                    </span>
                                                ))
                                            ) : (
                                                <Link 
                                                    to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                                    className={cx('track-artist-link')}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    Unknown Artist
                                                </Link>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>                            {viewMode === 'compact' && (
                                <div className={cx('track-artist-column')}>
                                    {track.artists && Array.isArray(track.artists) && track.artists.length > 0 ? (
                                        track.artists.map((artistObj, artistIndex) => (
                                            <span key={artistObj.artist_id || artistIndex}>
                                                <Link 
                                                    to={`/artist/profile/${artistObj.artist_id || track.artist_id}`} 
                                                    className={cx('track-artist-link')}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {artistObj.name}
                                                </Link>
                                                {artistIndex < track.artists.length - 1 && ', '}
                                            </span>
                                        ))
                                    ) : track.artist_name ? (
                                        track.artist_name.split(',').map((artist, artistIndex) => (
                                            <span key={artistIndex}>
                                                <Link 
                                                    to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                                    className={cx('track-artist-link')}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {artist.trim()}
                                                </Link>
                                                {artistIndex < track.artist_name.split(',').length - 1 && ', '}
                                            </span>
                                        ))
                                    ) : (
                                        <Link 
                                            to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                            className={cx('track-artist-link')}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            Unknown Artist
                                        </Link>
                                    )}
                                </div>
                            )}
                            {(viewMode === 'list' || viewMode === 'compact') && (
                                <div className={cx('track-date-added')}
                                    style={{textAlign: 'center'}}
                                >
                                        {new Date(track.created_at).toLocaleDateString()}
                                </div>
                            )}
                            
                            <div className={cx('track-duration')}>
                                {formatDuration(track.duration)}
                            </div>                            
                            <div className={cx('track-actions')}>
                                <TrackFavoriteButton track={track} />
                                <button 
                                    className={cx('more-options')}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleTrackContextMenu(e, track);
                                    }}
                                    title="More options"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                        <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill="currentColor"/>
                                    </svg>
                                </button>
                            </div>
                        </div>                      
                    ))}
                </div>
            </div>            {/* Context Menu - Rendered outside container using portal */}
            {contextMenu.visible && createPortal(
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />,
                document.body
            )}
        </div>
    );
}

export default ArtistPlaylistDetail;
