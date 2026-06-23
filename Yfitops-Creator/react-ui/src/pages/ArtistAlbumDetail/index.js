import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './ArtistAlbumDetail.module.scss';
import PlayButton from '../../components/PlayButton';
import FavoriteButton from '../../components/FavoriteButton';
import TrackItem from './components/TrackItem';
import TrackContextMenu from '../../components/TrackContextMenu';
import { createPortal } from 'react-dom';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import Context from '../../store/Context';
import LoadingAnimation from '../../components/LoadingAnimation';
import { getAlbumById, incrementAlbumListened } from '../../services/api';
import { useSaveAlbumSync } from '../../hooks/useSaveAlbumSync';
import { useFavorite } from '../../hooks/useFavorite';
import { handleShare } from '../../utils/shareUtils';

const cx = classNames.bind(styles);

function ArtistAlbumDetail() {
    const { albumId } = useParams();
    const { addToQueue, isPlaying, currentTrack, addMultipleToQueue, play } = useAudio();
    const { promptLogin } = useLoginPrompt();
    const { isLogin } = useContext(Context);
    
    // State declarations first
    const [album, setAlbum] = useState(null);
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
    
    // Use the save album hook - simple and direct
    const { isSaved, isLoading: isSaveLoading, toggleSave } = useSaveAlbumSync(albumId);

    // Fetch album details
    useEffect(() => {
        const fetchAlbumDetails = async () => {
            try {
                setLoading(true);
                
                // Use actual API call to get album details
                const response = await getAlbumById(albumId);
                  if (response && response.success && response.album) {
                    const albumData = response.album;                    // Debug log to see the data structure
                    console.log('Album data received from backend:', albumData);
                    console.log('Artist data:', albumData.artist);
                    console.log('Artist name from album:', albumData.artist_name);
                    console.log('Artist ID:', albumData.artist_id);
                    
                    console.log('Final artist object:', albumData.artist);                    // Set album data with proper structure
                    setAlbum({
                        ...albumData,
                        // Ensure we have an id field for PlayButton and addMultipleToQueue
                        id: albumData.album_id || albumData.id,
                        album_id: albumData.album_id,
                        // Create artist object from available data
                        artist: albumData.artist || {
                            id: albumData.artist_id,
                            name: albumData.artist_name,
                            display_name: albumData.artist_name
                        },
                        title: albumData.title,
                        description: albumData.description || '',
                        image_url: albumData.image_url,
                        created_at: albumData.release_date || albumData.created_at,
                        total_tracks: albumData.total_tracks || (albumData.tracks ? albumData.tracks.length : 0),
                        total_duration: albumData.total_duration || 0
                    });
                      // Set tracks data
                    if (albumData.tracks && Array.isArray(albumData.tracks)) {
                        setTracks(albumData.tracks.map(track => ({
                            ...track,
                            // Ensure proper format for frontend
                            content_type: 'track',
                            // Add artist_id from album data if not present in track
                            artist_id: track.artist_id || albumData.artist_id
                        })));
                    } else {
                        setTracks([]);
                    }
                } else {
                    throw new Error('No data received');
                }
                
            } catch (err) {
                setError('Failed to load album');
                console.error('Error fetching album:', err);
            } finally {
                setLoading(false);
            }
        };        if (albumId) {
            fetchAlbumDetails();
        }
    }, [albumId]);    // Format duration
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
    };    // Handle play all
    const handlePlayAll = async (albumData, contentType) => {
        // Check if user is logged in
        if (!isLogin) {
            promptLogin();
            return;
        }

        if (!tracks || tracks.length === 0) {
            console.warn('No tracks available to play');
            return;
        }

        try {
            // Increment listened count for this album
            if (album && album.album_id) {
                await incrementAlbumListened(album.album_id);
                console.log('Album listened count incremented');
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
                    image: track.trackimage_url || album.image_url,
                    preview_url: track.audio_url,
                    audio_url: track.audio_url,
                    trackimage_url: track.trackimage_url || album.image_url,
                    duration: track.duration,
                    type: 'track',
                    content_type: 'track'
                }));            if (formattedTracks.length > 0) {
                // Use addMultipleToQueue to add all tracks to queue
                const result = await addMultipleToQueue(formattedTracks, 'album', album.album_id || album.id, album.title);
                if (result && result.success) {
                    console.log(`Added ${formattedTracks.length} tracks from album "${album.title}" to queue`);
                }
            }        } catch (error) {
            console.error('Error playing album:', error);
            // Simple fallback: just log the error, don't use complex queue logic
            console.warn('Failed to add album to queue');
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
    };
      // Handle save album
    const handleSaveToggle = () => {
        if (!isLogin) {
            promptLogin();
            return;
        }
        toggleSave();
    };    // Handle context menu for tracks
    const handleTrackContextMenu = (e, track) => {
        console.log('handleTrackContextMenu called', { e, track });
        e.preventDefault();
        e.stopPropagation();

        // Format track data for context menu
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name || (album.artist && album.artist.display_name) || (album.artist && album.artist.name) || 'Unknown Artist',
            artist_id: track.artist_id || (album.artist && album.artist.id),
            trackimage_url: track.trackimage_url || album.image_url,
            duration: track.duration,
            explicit: track.explicit,
            audio_url: track.audio_url,
            content_type: 'track'
        };

        console.log('Setting context menu:', {
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: formattedTrack,
        });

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
    };    // Close context menu on outside click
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
    
    if (!album) {
        return (
            <div className={cx('not-found')}>
                <h2>Album Not Found</h2>
                <p>The album you're looking for doesn't exist.</p>
            </div>
        );
    }    return (
        <>
            <div className={cx('artist-playlist-detail')}>
                {/* Header Section */}
                <div className={cx('playlist-header')}>
                    <div className={cx('header-content')}>
                        <div className={cx('playlist-image')}>
                            <img 
                                src={album.image_url} 
                                alt={album.title}
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/280x280?text=Album';
                                }}
                            />
                        </div>
                        <div className={cx('playlist-info')}>
                            <div className={cx('playlist-type')}>Album</div>
                            <h1 className={cx('playlist-title')}>{album.title}</h1>
                            {album.description && (
                                <p className={cx('playlist-description')}>{album.description}</p>
                            )}                        <div className={cx('playlist-meta')}>
                                {album.artist && album.artist.artist_id ? (
                                    <Link to={`/artist/profile/${album.artist.artist_id}`} className={cx('artist-link')}>
                                        {album.artist.display_name || album.artist.name || 'Unknown Artist'}
                                    </Link>
                                ) : (
                                    <span className={cx('artist-link')}>Unknown Artist</span>
                                )}
                                <span className={cx('created-date')}>{formatDate(album.created_at)}</span>
                                <span className={cx('track-count')}>{album.total_tracks} songs</span>
                                <span className={cx('duration')}>{formatTotalDuration(album.total_duration)}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Controls Section */}
                <div className={cx('playlist-controls')}>
                    <div className={cx('main-controls')}>                    
                        <PlayButton
                            track={album}
                            type="album"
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
                            onClick={() => handleShare('artist-album', albumId)}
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
                            <span className={cx('view-text')}>List</span>
                        </button>
                        <button 
                            className={cx('view-toggle', { 'active': viewMode === 'compact' })}
                            onClick={() => setViewMode('compact')}
                        >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <rect x="2" y="2" width="5" height="5" fill="currentColor"/>
                                <rect x="9" y="2" width="5" height="5" fill="currentColor"/>
                                <rect x="2" y="9" width="5" height="5" fill="currentColor"/>
                                <rect x="9" y="9" width="5" height="5" fill="currentColor"/>
                            </svg>
                            <span className={cx('view-text')}>Compact</span>
                        </button>
                    </div>
                </div>

                {/* Track List */}
                <div className={cx('track-list', viewMode)}>                
                    <div className={cx('track-list-header')}>
                        <div className={cx('header-index')}>#</div>
                        <div className={cx('header-title')}>Title</div>
                        {viewMode === 'compact' && (
                            <div className={cx('header-artist')}>Artist</div>
                        )}
                        {(viewMode === 'list' || viewMode === 'compact') && (
                            <div className={cx('header-date-added')}>Date added</div>
                        )}
                        <div className={cx('header-duration')}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z" fill="currentColor"/>
                                <path d="M8 3.25a.75.75 0 0 1 .75.75v3.25L11 9.5a.75.75 0 1 1-1 1.125L7.25 8.375V4A.75.75 0 0 1 8 3.25z" fill="currentColor"/>
                            </svg>
                        </div>
                    </div>                    <div className={cx('tracks')}>
                        {tracks.map((track, index) => (
                            <TrackItem
                                key={track.track_id}
                                track={track}
                                index={index}
                                album={album}
                                viewMode={viewMode}
                                currentTrack={currentTrack}
                                isPlaying={isPlaying}
                                onTrackPlay={handleTrackPlay}
                                onContextMenu={handleTrackContextMenu}
                                formatDuration={formatDuration}
                                hasContextMenuOpen={contextMenuTrackId === track.track_id}
                                styles={styles}
                            />
                        ))}
                    </div>
                </div>            {/* Footer Section */}
                <div className={cx('playlist-footer')}>                
                    <div className={cx('playlist-credits')}>
                        <p className={cx('created-info')}>
                            Album by {album.artist && (album.artist.display_name || album.artist.name) || 'Unknown Artist'}
                        </p>
                        <p>Released {formatDate(album.created_at)}</p>
                    </div>
                </div>
            </div>            {/* Context Menu - Outside the main container to avoid CSS interference */}
            {contextMenu.visible && createPortal(
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />,
                document.body
            )}
        </>
    );
}

export default ArtistAlbumDetail;
