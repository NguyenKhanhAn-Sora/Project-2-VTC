import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import classNames from 'classnames/bind';
import { createPortal } from 'react-dom';
import { searchItems, getAlbumById, getPlaylistDetails, getArtistPlaylistById, incrementAlbumListened, incrementArtistPlaylistListened } from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import Context from '../../store/Context';
import PlayButton from '../../components/PlayButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import PlaylistContextMenu from '../../components/PlaylistContextMenu';
import { useFavorite } from '../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';
import styles from './SearchResults.module.scss';

const cx = classNames.bind(styles);

// Podcast Favorite Button Component - identical to PodcastPage
const PodcastFavoriteButton = ({ podcast, styles, cx }) => {
    const { isFavorited, isLoading, toggleFavorite } = useFavorite(podcast, 'podcast');
    const { animationState, handleToggleWithAnimation, getAnimationClasses } = useFavoriteAnimation(
        toggleFavorite,
        isFavorited,
        isLoading
    );

    return (
        <button 
            className={cx(getAnimationClasses('btn-add-music-playlist'))}
            onClick={handleToggleWithAnimation}
            disabled={isLoading}
            title={isFavorited ? 'Remove from Your Episodes' : 'Add to Your Episodes'}
        >
            <span>
                {isFavorited ? (
                    // Filled heart icon
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                        />
                    </svg>
                ) : (
                    // Empty heart icon
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                        />
                    </svg>
                )}
            </span>
        </button>
    );
};

// Avatar colors for user profiles without images
const avatarColors = [
    '#1DB954',
    '#FF6B6B',
    '#4285F4',
    '#FBBC05',
    '#34A853',
    '#EA4335',
    '#9370DB',
    '#20B2AA',
    '#FF7F50',
    '#6A5ACD',
];
function SearchResults() {
    const location = useLocation();
    const navigate = useNavigate();
    const { query: urlQuery } = useParams();
    const { play, addMultipleToQueue, isPlaying, currentTrack, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();    const { currentUser } = useContext(Context);
    const [searchResults, setSearchResults] = useState({
        tracks: [],
        artists: [],
        podcasts: [],
        creators: [],
        albums: [],
        playlist_artists: [],
        playlists: [],
        profiles: []
    });    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('all');
    const [query, setQuery] = useState('');
    
    // Pagination for podcasts when showing all
    const [podcastPage, setPodcastPage] = useState(1);
    const [allPodcasts, setAllPodcasts] = useState([]);
    const [loadingMorePodcasts, setLoadingMorePodcasts] = useState(false);
    const [hasMorePodcasts, setHasMorePodcasts] = useState(true);
    
    // Context menu states
    const [trackContextMenu, setTrackContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null
    });
    
    const [playlistContextMenu, setPlaylistContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        playlist: null
    });
      // Track which item has context menu open
    const [contextMenuItemId, setContextMenuItemId] = useState(null);    // Helper function to filter out current user's content
    const filterCurrentUserContent = useCallback((results) => {
        if (!currentUser) return results;

        const currentUserId = currentUser.user_id;

        return {
            ...results,
            profiles: results.profiles ? results.profiles.filter(profile => 
                profile.user_id !== currentUserId
            ) : [],
            playlists: results.playlists ? results.playlists.filter(playlist => 
                playlist.creator_id !== currentUserId && 
                playlist.user_id !== currentUserId &&
                playlist.owner?.user_id !== currentUserId
            ) : []
        };
    }, [currentUser]);

    const performSearch = useCallback(async (searchQuery, searchType = 'all') => {
        if (!searchQuery.trim()) return;

        setLoading(true);
        setError(null);

        try {
            const response = await searchItems(searchQuery, searchType, 50);
              if (response.success === true) { 
                const rawResults = {
                    tracks: response.data.tracks || [],
                    artists: response.data.artists || [],
                    podcasts: response.data.podcasts || [],
                    creators: response.data.creators || [],
                    albums: response.data.albums || [],
                    playlist_artists: response.data.playlist_artists || [],
                    // Filter playlists to only show those with content
                    playlists: (response.data.playlists || []).filter(playlist => 
                        playlist.content_count > 0
                    ),
                    profiles: response.data.profiles || []
                };
                  // Filter out current user's content
                const filteredResults = filterCurrentUserContent(rawResults);
                setSearchResults(filteredResults);
                
                // If currently on podcast tab, also update allPodcasts
                if (activeTab === 'podcast' && filteredResults.podcasts.length > 0) {
                    setAllPodcasts(filteredResults.podcasts);
                    setPodcastPage(1);
                    setHasMorePodcasts(filteredResults.podcasts.length >= 50);
                }
            } else {
                setError(response.message || 'Search failed');
            }
        } catch (err) {
            console.error('💥 Search error:', err);
            setError('An error occurred while searching');        } finally {
            setLoading(false);
        }
    }, [filterCurrentUserContent, activeTab]);
    useEffect(() => {
        let searchQuery = '';
        let searchType = 'all';

        if (urlQuery) {
            
            searchQuery = decodeURIComponent(urlQuery);
        } else {
            
            const urlParams = new URLSearchParams(location.search);
            searchQuery = urlParams.get('q') || '';
            searchType = urlParams.get('type') || 'all';
        }
        
        if (searchQuery) {
            setQuery(searchQuery);
            setActiveTab(searchType);
            performSearch(searchQuery, searchType);
        }
    }, [location.search, urlQuery, performSearch]);const handleTabChange = (tab) => {
        setActiveTab(tab);
        
        // When switching to podcast tab, initialize allPodcasts with searchResults.podcasts
        if (tab === 'podcast' && searchResults.podcasts.length > 0) {
            setAllPodcasts(searchResults.podcasts);
            setPodcastPage(1);
            setHasMorePodcasts(searchResults.podcasts.length >= 50); // Assuming 50 is the limit per page
        }
        
        if (urlQuery) {
            
            navigate(`/search?q=${encodeURIComponent(query)}&type=${tab}`, { replace: true });
        } else {
            
            const urlParams = new URLSearchParams(location.search);
            urlParams.set('type', tab);
            navigate(`/search?${urlParams.toString()}`, { replace: true });
        }
    };

    const getTotalResults = () => {
        return searchResults.tracks.length + 
               searchResults.artists.length + 
               searchResults.podcasts.length + 
               searchResults.creators.length +
               searchResults.albums.length +
               searchResults.playlist_artists.length +
               searchResults.playlists.length +
               searchResults.profiles.length;
    };    const getTabResults = (tab) => {
        switch(tab) {
            case 'track':
                return searchResults.tracks;
            case 'artist':
                return searchResults.artists;
            case 'podcast':
                return searchResults.podcasts;
            case 'creator':
                return searchResults.creators;
            case 'album':
                return searchResults.albums;
            case 'playlist_artist':
                return searchResults.playlist_artists;
            case 'playlist':
                return searchResults.playlists;
            case 'profile':
                return searchResults.profiles;
            default:
                return [
                    ...searchResults.tracks.slice(0, 4),
                    ...searchResults.artists.slice(0, 4),
                    ...searchResults.albums.slice(0, 4),
                    ...searchResults.playlists.slice(0, 4),
                    ...searchResults.podcasts.slice(0, 4),
                    ...searchResults.creators.slice(0, 4),
                    ...searchResults.playlist_artists.slice(0, 4),
                    ...searchResults.profiles.slice(0, 4)
                ];
        }
    };    const formatDuration = (duration) => {
        if (!duration) return '';
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

      const handleAlbumPlay = async (album) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        try {
            // Increment listened count for this album
            await incrementAlbumListened(album.album_id);

            const response = await getAlbumById(album.album_id);
            if (response.success && response.album.tracks) {
                const tracks = response.album.tracks
                    .filter(track => track.audio_url) 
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
                    }));                
                    if (tracks.length > 0) {
                    const result = await addMultipleToQueue(tracks, 'album', album.album_id, album.title);
                    if (result && result.success) {
                        console.log(`✅ Successfully added ${tracks.length} tracks from album "${album.title}" to queue`);
                    }
                }
            }
        } catch (error) {
            console.error('Error playing album:', error);
        }
    };

    
    const handlePlaylistPlay = async (playlist) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        try {
            const response = await getPlaylistDetails(playlist.playlist_id);
            if (response.success && response.playlist.content) {
                
                const tracks = response.playlist.content
                    .filter(item => item.content_type === 'track') 
                    .map(item => ({
                        id: item.content_id,
                        track_id: item.content_id,
                        name: item.title || 'Unknown Track',
                        title: item.title || 'Unknown Track',
                        artist: 'Unknown Artist', 
                        artist_name: 'Unknown Artist',
                        image: playlist.image_url,
                        content_type: 'track',
                        type: 'track'
                    }));                
                    if (tracks.length > 0) {
                    const result = await addMultipleToQueue(tracks, 'playlist', playlist.playlist_id, playlist.title);
                    if (result && result.success) {
                        console.log(`✅ Successfully added ${tracks.length} tracks from playlist "${playlist.title}" to queue`);
                    }
                }
            }
        } catch (error) {
            console.error('Error playing playlist:', error);
        }
    };      const handleArtistPlaylistPlay = async (playlist) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        try {
            // Increment listened count for this artist playlist
            await incrementArtistPlaylistListened(playlist.playlist_id);            const response = await getArtistPlaylistById(playlist.playlist_id);
            if (response.status === 'success' && response.data.tracks) {
                const tracks = response.data.tracks
                    .filter(track => {
                        // Check for different possible audio URL properties
                        const hasAudio = track.audio_url || track.preview_url || track.file_url;
                        return hasAudio;
                    })
                    .map(track => {
                        // Handle different possible field names
                        const trackId = track.track_id || track.id;
                        const audioUrl = track.audio_url || track.preview_url || track.file_url;
                        const artistName = typeof track.artist_name === 'object' ? 
                            track.artist_name.name : track.artist_name;
                        const trackImage = track.trackimage_url || track.image_url || track.cover_image;
                        
                        return {
                            id: trackId,
                            track_id: trackId,
                            name: track.title,
                            title: track.title,
                            artist: artistName,
                            artist_name: artistName,
                            image: trackImage || playlist.image_url,
                            preview_url: audioUrl,
                            audio_url: audioUrl,
                            trackimage_url: trackImage || playlist.image_url,
                            duration: track.duration,
                            type: 'track',
                            content_type: 'track'
                        };
                    });                if (tracks.length > 0) {
                    const result = await addMultipleToQueue(tracks, 'playlist', playlist.playlist_id, playlist.title);
                    if (result && result.success) {
                        console.log(`✅ Successfully added ${tracks.length} tracks from artist playlist "${playlist.title}" to queue`);
                    }
                } else {
                    console.warn('No valid tracks found in artist playlist');
                }
            }        } catch (error) {
            console.error('Error playing artist playlist:', error);
        }
    };    // Helper function to render artist links with proper formatting
    const renderArtistLinks = (track) => {
        if (!track) return 'Unknown Artist';
        // Handle artists array with proper links
        if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
            
            return track.artists.map((artist, artistIndex) => {
                // Check if artist is object or string
                const artistName = typeof artist === 'string' ? artist : artist.name;
                const artistId = typeof artist === 'object' ? artist.artist_id : 
                    (track.artist_ids && track.artist_ids[artistIndex]) || null;
                
                return (
                    <React.Fragment key={artistId || artistIndex}>
                        {artistId ? (
                            <Link 
                                to={`/artist/profile/${artistId}`} 
                                className={cx('track-artist-link')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {artistName}
                            </Link>
                        ) : (
                            <span className={cx('track-artist')}>{artistName}</span>
                        )}
                        {artistIndex < track.artists.length - 1 && ', '}
                    </React.Fragment>
                );
            });
        }
        
        // Handle artist_name string with comma separation
        if (track.artist_name) {
            const artistNames = track.artist_name.split(',').map(name => name.trim());
            return artistNames.map((artist, artistIndex) => (
                <React.Fragment key={artistIndex}>
                    <Link 
                        to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                        className={cx('track-artist-link')}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {artist}
                    </Link>
                    {artistIndex < artistNames.length - 1 && ', '}
                </React.Fragment>
            ));
        }
        
        // Handle single artist field
        if (track.artist) {
            return (
                <Link 
                    to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                    className={cx('track-artist-link')}
                    onClick={(e) => e.stopPropagation()}
                >
                    {track.artist}
                </Link>
            );
        }
        
        // Fallback to Unknown Artist
        return (
            <span className={cx('track-artist')}>Unknown Artist</span>
        );
    };

    // Context menu handlers
    const handleTrackContextMenu = (e, track) => {
        e.preventDefault();
        e.stopPropagation();
        
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name,
            artist_id: track.artist_id,
            trackimage_url: track.cover_image,
            duration: track.duration,
            explicit: track.explicit,
            audio_url: track.audio_url,
            content_type: 'track'
        };

        setTrackContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: formattedTrack
        });
        
        setContextMenuItemId(track.track_id);
    };

    const closeTrackContextMenu = () => {
        setTrackContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null
        });
        setContextMenuItemId(null);
    };

    const handlePlaylistContextMenu = (e, playlist) => {
        e.preventDefault();
        e.stopPropagation();

        setPlaylistContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            playlist: playlist
        });
        
        setContextMenuItemId(playlist.playlist_id);
    };

    const closePlaylistContextMenu = () => {
        setPlaylistContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            playlist: null
        });
        setContextMenuItemId(null);
    };      // Row format for track list view (used in track-only tab)
    const renderTrackItem = (track) => (
        <div 
            key={track.track_id} 
            className={cx('track-item', { 
                'has-context-menu': contextMenuItemId === track.track_id 
            })}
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
                        <span>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                        </span>
                    )}
                </div>
                <PlayButton
                    track={{
                        id: track.track_id,
                        track_id: track.track_id,
                        name: track.title,
                        title: track.title,
                        artist: track.artist_name,
                        artist_name: track.artist_name,
                        image: track.cover_image,
                        audio_url: track.audio_url,
                        trackimage_url: track.cover_image,
                        preview_url: track.audio_url,
                        duration: track.duration
                    }}
                    type="track"
                    size="small"
                    showBackground={false}
                />
            </div>
            
            <div className={cx('track-info')}>
                <div className={cx('track-image')}>
                    <img 
                        src={track.cover_image || '/assets/images/default-track.png'} 
                        alt={track.title}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-track.png';
                        }}
                    />
                </div>
                <div className={cx('track-details')}>
                    <div className={cx('track-title')}>
                        <Link 
                            to={`/song/${track.track_id}`} 
                            className={cx('track-title-link')}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {track.title}
                        </Link>
                    </div>
                    <div className={cx('track-artist')}>
                        {renderArtistLinks(track)}
                    </div>
                </div>
            </div>
            
            <div className={cx('track-stats')}>
                <span className={cx('play-count')}>{track.play_count || 0} plays</span>
            </div>
            
            <div className={cx('track-duration')}>
                {formatDuration(track.duration)}
            </div>
            
            <div className={cx('track-actions')}>
                <button 
                    className={cx('context-menu-button')}
                    onClick={(e) => handleTrackContextMenu(e, track)}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2"/>
                        <circle cx="12" cy="12" r="2"/>
                        <circle cx="12" cy="19" r="2"/>
                    </svg>
                </button>
            </div>
        </div>
    );

    // Grid format for track cards (used in "all" tab overview)
    const renderTrackCard = (track) => (
        <div 
            key={track.track_id} 
            className={cx('track-card', { 
                'has-context-menu': contextMenuItemId === track.track_id 
            })}
            onContextMenu={(e) => handleTrackContextMenu(e, track)}
        >
            <div className={cx('track-card-image')}>
                <img 
                    src={track.cover_image || '/assets/images/default-track.png'} 
                    alt={track.title}
                    onError={(e) => {
                        e.target.src = '/assets/images/default-track.png';
                    }}
                />
                <div 
                    className={cx('play-button')}
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                >
                    <PlayButton
                        track={{
                            id: track.track_id,
                            track_id: track.track_id,
                            name: track.title,
                            title: track.title,
                            artist: track.artist_name,
                            artist_name: track.artist_name,
                            image: track.cover_image,
                            audio_url: track.audio_url,
                            trackimage_url: track.cover_image,
                            preview_url: track.audio_url,
                            duration: track.duration
                        }}
                        type="track"
                        size="medium"
                        showBackground={true}
                    />
                </div>
            </div>
            <div className={cx('track-card-info')}>
                <h4 className={cx('track-card-title')}>
                    <Link 
                        to={`/song/${track.track_id}`} 
                        className={cx('track-title-link')}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {track.title}
                    </Link>
                </h4>
                <p className={cx('track-card-artist')}>
                    {renderArtistLinks(track)}
                </p>
                <div className={cx('track-card-stats')}>
                    <span className={cx('play-count')}>{track.play_count || 0} plays</span>
                    <span className={cx('track-duration')}>{formatDuration(track.duration)}</span>
                </div>
            </div>
        </div>
    );const renderArtistItem = (artist) => (
        <Link to={`/artist/profile/${artist.artist_id}`} key={artist.artist_id}>
            <div className={cx('artist-item')}>
                <div className={cx('artist-image')}>
                    <img 
                        src={artist.profile_image_url} 
                        alt={artist.name}
                    />
                </div>
                <div className={cx('artist-info')}>
                    <h4 className={cx('artist-title')}>{artist.name}</h4>
                    <p className={cx('artist-subtitle')}>Artist</p>
                    <div className={cx('artist-stats')}>
                        <span className={cx('follow-count')}>{artist.followers || 0} followers</span>
                    </div>
                </div>
            </div>
        </Link>
    );    const renderAlbumItem = (album) => (
        <Link to={`/artist/album/${album.album_id}`} key={album.album_id}>
            <div className={cx('album-item')}>
                <div className={cx('album-image')}>
                    <img 
                        src={album.image_url || '/assets/images/default-album.png'} 
                        alt={album.title}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-album.png';
                        }}
                    />                    <div 
                        className={cx('play-button')}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAlbumPlay(album);
                        }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                        </svg>
                    </div>
                </div>
                <div className={cx('album-info')}>
                    <h4 className={cx('album-title')}>{album.title}</h4>
                    <p className={cx('album-subtitle')}>
                        {album.artist?.name ? (
                            <Link 
                                to={`/artist/profile/${album.artist.artist_id || 'unknown'}`}
                                className={cx('album-artist-link')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {album.artist.name}
                            </Link>
                        ) : 'Unknown Artist'}
                    </p>
                    <div className={cx('album-stats')}>
                        <span className={cx('listen-count')}>{album.listened || 0} listens</span>
                    </div>
                </div>
            </div>
        </Link>
    );const renderPlaylistArtistItem = (playlistArtist) => (
        <Link to={`/artist/playlist/${playlistArtist.playlist_id}`} key={playlistArtist.playlist_id}>
            <div 
                className={cx('playlist-artist-item', {
                    'has-context-menu': contextMenuItemId === playlistArtist.playlist_id
                })}
                onContextMenu={(e) => handlePlaylistContextMenu(e, {
                    ...playlistArtist,
                    playlist_id: playlistArtist.playlist_id,
                    content_type: 'track',
                    _isArtistPlaylist: true
                })}
            >
                <div className={cx('playlist-image')}>
                    <img 
                        src={playlistArtist.image_url || '/assets/images/default-playlist.png'} 
                        alt={playlistArtist.title}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-playlist.png';
                        }}
                    />                    <div 
                        className={cx('play-button')}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleArtistPlaylistPlay(playlistArtist);
                        }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z"/>
                        </svg>
                    </div>
                </div>
                <div className={cx('playlist-info')}>
                    <h4 className={cx('playlist-title')}>{playlistArtist.title}</h4>
                    <p className={cx('playlist-subtitle')}>
                        {playlistArtist.artist?.name ? (
                            <Link 
                                to={`/artist/profile/${playlistArtist.artist.artist_id || 'unknown'}`}
                                className={cx('playlist-artist-link')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {playlistArtist.artist.name}
                            </Link>
                        ) : 'Unknown Artist'}
                    </p>
                    <div className={cx('playlist-stats')}>
                        <span className={cx('listen-count')}>{playlistArtist.listened || 0} listens</span>
                    </div>
                </div>
            </div>
        </Link>
    );const renderPublicPlaylistItem = (playlist) => (
        <Link to={`/playlist/${playlist.content_type === 'podcast' ? 'podcast' : 'track'}/${playlist.playlist_id}`} key={playlist.playlist_id}>
            <div 
                className={cx('public-playlist-item', {
                    'has-context-menu': contextMenuItemId === playlist.playlist_id
                })}
                onContextMenu={(e) => handlePlaylistContextMenu(e, {
                    ...playlist,
                    content_type: playlist.content_type || 'track'
                })}
            >
                <div className={cx('playlist-image')}>
                    <img 
                        src={playlist.image_url || '/assets/images/default-playlist.png'} 
                        alt={playlist.title}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-playlist.png';
                        }}
                    />
                    <div 
                        className={cx('play-button')}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handlePlaylistPlay(playlist);
                        }}
                    >
                        <PlayButton
                            track={playlist}
                            type="playlist"
                            size="medium"
                            showBackground={true}
                        />
                    </div>
                </div>                
                <div className={cx('playlist-info')}>
                    <h4 className={cx('playlist-title')}>{playlist.title}</h4>                    
                    <p className={cx('playlist-creator')}>
                        By {playlist.owner?.name ? (
                            <Link 
                                to={`/user/profile/${playlist.owner.user_id || 'unknown'}`}
                                className={cx('playlist-creator-link')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {playlist.owner.name}
                            </Link>
                        ) : 'Unknown Creator'}
                    </p>
                    <div className={cx('playlist-bottom-row')}>
                        <p className={cx('playlist-type')}>
                            {playlist.content_type === 'podcast' ? 'Podcasts playlist' : 'Tracks playlist'}
                        </p>
                        <div className={cx('playlist-stats')}>
                            <span className={cx('save-count')}>{playlist.saves_count || 0} saves</span>
                        </div>
                    </div>
                </div>
            </div>
        </Link>    
        );    
        const renderProfileItem = (profile) => (
        <Link to={`/user/profile/${profile.user_id}`} key={profile.user_id}>
            <div className={cx('profile-item')}>
                <div className={cx('profile-image')}>
                    {generateUserAvatar(profile)}
                </div>
                <div className={cx('profile-info')}>
                    <h4 className={cx('profile-title')}>{profile.display_name}</h4>
                    <p className={cx('profile-subtitle')}>Profile</p>
                    <div className={cx('profile-stats')}>
                        <span className={cx('follow-count')}>{profile.followers_count || 0} followers</span>
                    </div>
                </div>
            </div>
        </Link>
    );

    // Close context menus when clicking outside
    useEffect(() => {
        const handleClickOutside = () => {
            if (trackContextMenu.visible) {
                closeTrackContextMenu();
            }
            if (playlistContextMenu.visible) {
                closePlaylistContextMenu();
            }        };

        if (trackContextMenu.visible || playlistContextMenu.visible) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [trackContextMenu.visible, playlistContextMenu.visible]);    const renderPodcastItem = (podcast) => (
        <div 
            key={podcast.podcast_id} 
            className={cx('podcast-item', {
                'has-context-menu': contextMenuItemId === podcast.podcast_id
            })}

        >
            <div className={cx('podcast-index')}>
                <div className={cx('podcast-number')}>
                    {currentTrack?.podcast_id === podcast.podcast_id && isPlaying ? (
                        <div className={cx('playing-animation')}>
                            <div className={cx('bar')}></div>
                            <div className={cx('bar')}></div>
                            <div className={cx('bar')}></div>
                        </div>
                    ) : (
                        <span>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                        </span>
                    )}
                </div>
                <PlayButton
                    track={{
                        podcast_id: podcast.podcast_id,
                        title: podcast.title,
                        audio_url: podcast.audio_url,
                        podcast_image_url: podcast.cover_image,
                        creator_name: podcast.publisher_name || podcast.creator_name,
                        duration: podcast.duration,
                        content_type: 'podcast',
                        type: 'podcast'
                    }}
                    type="podcast"
                    size="small"
                    showBackground={false}
                />
            </div>
            
            <div className={cx('podcast-info')}>
                <div className={cx('podcast-image')}>
                    <img 
                        src={podcast.cover_image || '/assets/images/default-podcast.png'} 
                        alt={podcast.title}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-podcast.png';
                        }}
                    />
                </div>
                <div className={cx('podcast-details')}>
                    <div className={cx('podcast-title')}>
                        <Link 
                            to={`/podcast/${podcast.podcast_id}`} 
                            className={cx('podcast-title-link')}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {podcast.title}
                        </Link>
                    </div>
                    <div className={cx('podcast-publisher')}>
                        {podcast.creator_id ? (
                            <Link 
                                to={`/creator/profile/${podcast.creator_id}`}
                                className={cx('podcast-publisher-link')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {podcast.publisher_name || podcast.creator_name}
                            </Link>
                        ) : (
                            <span>{podcast.publisher_name || podcast.creator_name || 'Unknown Publisher'}</span>
                        )}
                    </div>
                    {podcast.description && (
                        <div className={cx('podcast-description')}>
                            {podcast.description.length > 120 ? 
                                podcast.description.substring(0, 120) + '...' : 
                                podcast.description
                            }
                        </div>
                    )}
                </div>
            </div>
            
            <div className={cx('podcast-stats')}>
                <span className={cx('play-count')}>{podcast.play_count || 0} plays</span>
            </div>
            
            <div className={cx('podcast-duration')}>
                {formatDuration(podcast.duration)}
                {podcast.explicit && (
                    <span className={cx('explicit-badge')}>E</span>
                )}
            </div>
        </div>
    );    // New podcast card component for grid layout (100% identical to podcast page)
    const renderPodcastCard = (podcast) => {
        // Format date same as PodcastPage
        const formatDate = (dateString) => {
            if (!dateString) return '';

            const date = new Date(dateString);
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const month = monthNames[date.getMonth()];
            const year = date.getFullYear();

            return `${month} ${year}`;
        };

        // Format duration same as PodcastPage
        const formatDuration = (seconds) => {
            if (!seconds) return '';

            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = Math.floor(seconds % 60);
            return `${minutes} min ${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}sec`;
        };

        // Background style same as PodcastPage
        const getBackgroundStyle = (imageUrl) => {
            return {
                backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.8)), url(${imageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat'
            };
        };        // Handle playing a podcast same as PodcastPage
        const handlePlayPodcast = (podcast) => {
            if (!isLogin) {
                promptLogin(null, 'podcast');
                return;
            }

            if (currentTrack && currentTrack.podcast_id === podcast.podcast_id && isPlaying) {
                togglePlay();
            } else {
                // Normalize podcast data structure for AudioContext, MusicPlayer and Aside components
                const imageUrl = podcast.cover_image || podcast.podcast_image_url || 'https://via.placeholder.com/300';
                const publisherName = podcast.publisher_name || podcast.creator_name || 'Unknown Publisher';
                
                const normalizedPodcast = {
                    ...podcast,
                    // Ensure all required fields are present for different components
                    podcast_image_url: imageUrl,  // For MusicPlayer and Aside
                    trackimage_url: imageUrl,     // For Aside fallback
                    album_image_url: imageUrl,    // Additional fallback for Aside
                    creator_name: publisherName,
                    content_type: 'podcast',
                    type: 'podcast',
                    // Ensure creator object exists for MusicPlayer
                    creator: {
                        creator_name: publisherName
                    },
                    publisher_name: publisherName,
                    // Ensure artists array for compatibility
                    artists: [{ name: publisherName }]
                };
                
                play(normalizedPodcast, 'podcast');
            }
        };

        return (
            <div
                className={cx('podcast-item')}
                key={podcast.podcast_id}
                onContextMenu={(e) => {
                    e.preventDefault();
                    // Context menu functionality can be added later if needed
                }}
                style={{
                    display: 'unset'
                }}
            >
                <div className={cx('podcast-item-wrapper')}>
                    <div className={cx('podcast-item-container')}>
                        <div className={cx('podcast-item-header')}></div>
                        <div
                            className={cx('podcast-item-content')}
                            style={getBackgroundStyle(
                                podcast.cover_image || podcast.podcast_image_url || 'https://via.placeholder.com/300'
                            )}
                        >                                                
                            <div className={cx('podcast-item-backdrop')}></div>
                            <div className={cx('podcast-item-content-wrapper')}>
                                <div className={cx('podcast-item-content-header')}>
                                    <div className={cx('podcast-item-title')}>
                                        <Link 
                                            to={`/podcast/${podcast.podcast_id}`}
                                            className={cx('podcast-title-link')}
                                        >
                                            <span>{podcast.title}</span>
                                        </Link>                                                        
                                    </div>
                                    <div className={cx('podcast-item-artist')}>
                                        <span>Episode</span>
                                        <span> • </span>
                                        <Link 
                                            to={`/creator/profile/${podcast.creator_id || 'unknown'}`}
                                            className={cx('podcast-artist-link')}
                                        >
                                            <span className={cx('podcast-artist-name')}>
                                                {podcast.publisher_name || podcast.creator_name || 'Unknown Publisher'}
                                            </span>
                                        </Link>
                                    </div>
                                </div>
                                <div className={cx('podcast-item-content-main')}>
                                    <div className={cx('podcast-image')}>
                                        <div className={cx('podcast-image-wrapper')}>
                                            <img
                                                src={podcast.cover_image || podcast.podcast_image_url || 'https://via.placeholder.com/300'}
                                                alt={podcast.title}
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = 'https://via.placeholder.com/300';
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className={cx('podcast-item-content-footer')}>
                                    <div className={cx('podcast-item-footer-text')}>
                                        {' '}
                                        <span>
                                            <span className={cx('date-add')}>
                                                {formatDate(podcast.release_date)}{' '}
                                            </span>                                                                
                                            <span className={cx('duration')}>
                                                {formatDuration(podcast.duration)}{' '}
                                            </span>
                                            {(podcast.explicit === true || podcast.explicit === 1) && (
                                                <span className={cx('explicit-badge')}>E</span>
                                            )}
                                            <span className={cx('desc')}>
                                                {podcast.description}
                                            </span>
                                        </span>
                                    </div>                                    <div className={cx('podcast-item-footer-control')}>    
                                        <button 
                                            className={cx('btn-more-option')} 
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                // Handle more options if needed
                                            }}
                                        >
                                            <span>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"></path>
                                                </svg>
                                            </span>
                                        </button>
                                        <PodcastFavoriteButton 
                                            podcast={podcast} 
                                            styles={styles} 
                                            cx={cx} 
                                        />
                                        <button
                                            className={cx('btn-play-music', {
                                                playing:
                                                    currentTrack &&
                                                    currentTrack.podcast_id ===
                                                        podcast.podcast_id &&
                                                    isPlaying,
                                            })}
                                            onClick={() => handlePlayPodcast(podcast)}
                                        >
                                            <span className={cx('btn-will-play')}>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 16 16"
                                                >
                                                    <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"></path>
                                                </svg>
                                            </span>
                                            <span className={cx('btn-will-pause')}>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 16 16"
                                                >
                                                    <path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                                </svg>
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };const renderCreatorItem = (creator) => (
        <Link to={`/creator/profile/${creator.creator_id}`} key={creator.creator_id}>
            <div className={cx('creator-item')}>
                <div className={cx('creator-image')}>
                    <img 
                        src={creator.avatar_url || '/assets/images/default-creator.png'} 
                        alt={creator.publisher_name || creator.creator_name}
                        onError={(e) => {
                            e.target.src = '/assets/images/default-creator.png';
                        }}
                    />
                </div>
                <div className={cx('creator-info')}>
                    <h4 className={cx('creator-title')}>{creator.publisher_name || creator.creator_name}</h4>
                    <p className={cx('creator-subtitle')}>Publisher</p>
                    <div className={cx('creator-stats')}>
                        <span className={cx('followers-count')}>{creator.followers_count || 0} followers</span>
                    </div>
                </div>
            </div>
        </Link>
    );// Helper function to generate user avatar
    const generateUserAvatar = useCallback((profile) => {
        const displayName = profile.display_name || '';
        
        if (profile.profile_image_url) {
            return (
                <>
                    <img 
                        src={profile.profile_image_url} 
                        alt={profile.display_name}
                        onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                        }}
                    />
                    <div 
                        className={cx('user-initial')} 
                        style={{ 
                            backgroundColor: (() => {
                                if (!displayName) return avatarColors[0];
                                
                                const getHashCode = (str) => {
                                    let hash = 0;
                                    for (let i = 0; i < str.length; i++) {
                                        hash = str.charCodeAt(i) + ((hash << 5) - hash);
                                    }
                                    return Math.abs(hash);
                                };
                                
                                const colorIndex = getHashCode(displayName) % avatarColors.length;
                                return avatarColors[colorIndex];
                            })(),
                            display: 'none'
                        }}
                    >
                        {(() => {
                            if (!displayName) return 'U';
                            const nameParts = displayName.trim().split(' ');
                            const lastWord = nameParts[nameParts.length - 1];
                            return lastWord.charAt(0).toUpperCase();
                        })()}
                    </div>
                </>
            );
        }

        if (!displayName) {
            return (
                <div className={cx('user-initial')} style={{ backgroundColor: avatarColors[0] }}>
                    U
                </div>
            );
        }

        const nameParts = displayName.trim().split(' ');
        const lastWord = nameParts[nameParts.length - 1];
        const initial = lastWord.charAt(0).toUpperCase();

        const getHashCode = (str) => {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                hash = str.charCodeAt(i) + ((hash << 5) - hash);
            }
            return Math.abs(hash);
        };

        const colorIndex = getHashCode(displayName) % avatarColors.length;
        const randomColor = avatarColors[colorIndex];

        return (
            <div className={cx('user-initial')} style={{ backgroundColor: randomColor }}>
                {initial}
            </div>
        );
    }, []);    // Initialize allPodcasts when searchResults change and activeTab is 'podcast'
    useEffect(() => {
        
        if (activeTab === 'podcast' && searchResults.podcasts.length > 0) {
            setAllPodcasts(searchResults.podcasts);
            setPodcastPage(1);
            setHasMorePodcasts(searchResults.podcasts.length >= 50);
        }
    }, [searchResults.podcasts, activeTab]);

    if (loading) {
        return (
            <div className={cx('search-results')}>
                <div className={cx('loading')}>
                    <div className={cx('spinner')}></div>
                    <p>Searching...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={cx('search-results')}>
                <div className={cx('error')}>
                    <h3>Oops! Something went wrong</h3>
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>Try Again</button>
                </div>
            </div>
        );
    }    return (
        <div className={cx('search-results')}>
            <div className={cx('search-header')}>
                <h1>Search results for "{query}"</h1>
                <p className={cx('result-count')}>{getTotalResults()} results found</p>
            </div>

            <div className={cx('search-tabs')}>
                <button 
                    className={cx('tab', { active: activeTab === 'all' })}
                    onClick={() => handleTabChange('all')}
                >
                    All
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'track' })}
                    onClick={() => handleTabChange('track')}
                >
                    Songs ({searchResults.tracks.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'artist' })}
                    onClick={() => handleTabChange('artist')}
                >
                    Artists ({searchResults.artists.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'album' })}
                    onClick={() => handleTabChange('album')}
                >
                    Albums ({searchResults.albums.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'playlist' })}
                    onClick={() => handleTabChange('playlist')}
                >
                    Playlists ({searchResults.playlists.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'playlist_artist' })}
                    onClick={() => handleTabChange('playlist_artist')}
                >
                    Playlist Artists ({searchResults.playlist_artists.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'podcast' })}
                    onClick={() => handleTabChange('podcast')}
                >
                    Podcasts ({searchResults.podcasts.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'creator' })}
                    onClick={() => handleTabChange('creator')}
                >
                    Publishers ({searchResults.creators.length})
                </button>
                <button 
                    className={cx('tab', { active: activeTab === 'profile' })}
                    onClick={() => handleTabChange('profile')}
                >
                    Profiles ({searchResults.profiles.length})
                </button>
            </div>

            <div className={cx('search-content')}>
                {activeTab === 'all' && (
                    <div className={cx('all-results')}>                        {searchResults.tracks.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Songs</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=track`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>
                                <div className={cx('tracks-grid')}>
                                    {searchResults.tracks.slice(0, 6).map(renderTrackCard)}
                                </div>
                            </div>
                        )}

                        {searchResults.artists.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Artists</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=artist`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>                                <div className={cx('artists-grid')}>
                                    {searchResults.artists.slice(0, 6).map(renderArtistItem)}
                                </div>
                            </div>
                        )}

                        {searchResults.albums.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Albums</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=album`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>                                <div className={cx('albums-grid')}>
                                    {searchResults.albums.slice(0, 6).map(renderAlbumItem)}
                                </div>
                            </div>
                        )}

                        {searchResults.playlists.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Public Playlists</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=playlist`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>                                <div className={cx('playlists-grid')}>
                                    {searchResults.playlists.slice(0, 6).map(renderPublicPlaylistItem)}
                                </div>
                            </div>
                        )}

                        {searchResults.playlist_artists.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Playlist Artists</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=playlist_artist`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>
                                <div className={cx('playlist-artists-grid')}>
                                    {searchResults.playlist_artists.slice(0, 6).map(renderPlaylistArtistItem)}
                                </div>
                            </div>
                        )}                        
                        {searchResults.podcasts.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Podcasts</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=podcast`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>
                                <div className={cx('podcasts-grid')}>
                                    {searchResults.podcasts.slice(0, 6).map(renderPodcastCard)}
                                </div>
                            </div>
                        )}

                        {searchResults.creators.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Publishers</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=creator`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>
                                <div className={cx('creators-grid')}>
                                    {searchResults.creators.slice(0, 6).map(renderCreatorItem)}
                                </div>
                            </div>
                        )}

                        {searchResults.profiles.length > 0 && (
                            <div className={cx('section')}>
                                <div className={cx('section-header')}>
                                    <h2>Top Profiles</h2>
                                    <Link to={`/search?q=${encodeURIComponent(query)}&type=profile`} className={cx('show-all-link')}>
                                        Show all
                                    </Link>
                                </div>
                                <div className={cx('profiles-grid')}>
                                    {searchResults.profiles.slice(0, 6).map(renderProfileItem)}
                                </div>
                            </div>
                        )}
                    </div>
                )}                {/* Individual category results */}                {activeTab === 'track' && (
                    <div className={cx('tracks-grid')}>
                        {searchResults.tracks.map(renderTrackCard)}
                    </div>
                )}

                {activeTab === 'artist' && (
                    <div className={cx('artists-grid')}>
                        {searchResults.artists.map(renderArtistItem)}
                    </div>
                )}

                {activeTab === 'album' && (
                    <div className={cx('albums-grid')}>
                        {searchResults.albums.map(renderAlbumItem)}
                    </div>
                )}

                {activeTab === 'playlist' && (
                    <div className={cx('playlists-grid')}>
                        {searchResults.playlists.map(renderPublicPlaylistItem)}
                    </div>
                )}

                {activeTab === 'playlist_artist' && (
                    <div className={cx('playlist-artists-grid')}>
                        {searchResults.playlist_artists.map(renderPlaylistArtistItem)}
                    </div>
                )}                {activeTab === 'podcast' && (
                    <div className={cx('podcasts-grid-container')}>
                        <div className={cx('podcasts-grid')}>
                            {/* Use allPodcasts if available, otherwise fallback to searchResults.podcasts */}
                            {(allPodcasts.length > 0 ? allPodcasts : searchResults.podcasts).map(renderPodcastCard)}
                        </div>
                        {loadingMorePodcasts && (
                            <div className={cx('loading-more')}>
                                <div className={cx('spinner')}></div>
                                <p>Loading more podcasts...</p>
                            </div>
                        )}
                        {!hasMorePodcasts && allPodcasts.length > 0 && (
                            <div className={cx('no-more-results')}>
                                <p>No more podcasts to load</p>
                            </div>
                        )}
                        {allPodcasts.length === 0 && searchResults.podcasts.length === 0 && !loadingMorePodcasts && (
                            <div className={cx('no-results')}>
                                <p>No podcasts found</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'creator' && (
                    <div className={cx('creators-grid')}>
                        {searchResults.creators.map(renderCreatorItem)}
                    </div>
                )}

                {activeTab === 'profile' && (
                    <div className={cx('profiles-grid')}>
                        {searchResults.profiles.map(renderProfileItem)}
                    </div>
                )}

                {getTotalResults() === 0 && !loading && (
                    <div className={cx('no-results')}>
                        <div className={cx('no-results-icon')}>
                            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="21 21l-4.35-4.35"></path>
                            </svg>
                        </div>                        <h3>No results found for "{query}"</h3>
                        <p>Try searching for something else, check your spelling, or use different keywords.</p>
                    </div>
                )}
            </div>
            
            {/* Context Menus */}
            {trackContextMenu.visible && createPortal(
                <TrackContextMenu
                    track={trackContextMenu.track}
                    position={trackContextMenu.position}
                    onClose={closeTrackContextMenu}
                />,
                document.body
            )}
            
            {playlistContextMenu.visible && createPortal(
                <PlaylistContextMenu
                    playlist={playlistContextMenu.playlist}
                    position={playlistContextMenu.position}
                    onClose={closePlaylistContextMenu}
                />,
                document.body
            )}
        </div>
    );
}

export default SearchResults;
