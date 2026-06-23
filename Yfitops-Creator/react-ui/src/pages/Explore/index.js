import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './Explore.module.scss';
import { Link } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import LoadingAnimation from '../../components/LoadingAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';
import { createPortal } from 'react-dom';
import { 
    getNewReleases, 
    getAllTracks, 
    getFeaturedAlbums, 
    getPopularArtistPlaylists, 
    getPodcasts,
    getAlbumById,
    getArtistPlaylistById,
    getPlaylistDetails,
    incrementAlbumListened,
    incrementArtistPlaylistListened,
    getTopArtistsForUser,
    getMoreFromFollowedArtist,
    getAllFromFollowedArtist,
    getTrendingTracks
} from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import Context from '../../store/Context';

const cx = classNames.bind(styles);

// Category configurations - Increase initial fetch limit and add pagination support
const CATEGORIES = {
    'new-releases': {
        title: 'New Releases',
        description: 'Latest tracks from your favorite artists',
        fetchFunction: (limit) => getNewReleases(limit),
        type: 'track'
    },
    'featured-albums': {
        title: 'Featured Albums',
        description: 'Discover amazing albums',
        fetchFunction: (limit) => getFeaturedAlbums(limit),
        type: 'album'
    },
    'popular-playlists': {
        title: 'Popular Playlists',
        description: 'Trending playlists from top artists',
        fetchFunction: (limit) => getPopularArtistPlaylists(limit),
        type: 'playlist'
    },
    'popular-tracks': {
        title: 'Popular Tracks',
        description: 'Most listened tracks right now',
        fetchFunction: (limit) => getAllTracks(limit),
        type: 'track'
    },
    'podcasts': {
        title: 'Podcasts',
        description: 'Latest episodes and shows',
        fetchFunction: (limit) => getPodcasts(limit),
        type: 'podcast'
    },
    'top-artists': {
        title: 'Top Artists',
        description: 'Most popular artists based on listening activity',
        fetchFunction: (limit) => getTopArtistsForUser(limit),
        type: 'artist'
    },    'more-from-artist': {
        title: 'More from Artist',
        description: 'Discover more content from your followed artists',
        fetchFunction: (limit) => getMoreFromFollowedArtist(limit),
        type: 'mixed' // Mixed content type
    },
    'trending': {
        title: '🔥 Trending Now',
        description: 'Hottest tracks trending in the last 24 hours',
        fetchFunction: (limit) => getTrendingTracks(limit, 24),
        type: 'track'
    }
};

function Explore() {
    const { category, artistId } = useParams(); // Add artistId from URL params
    const navigate = useNavigate();
    const { addToQueue, addMultipleToQueue, play } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
    const { playlistUpdateCallback } = useContext(Context);    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [artistInfo, setArtistInfo] = useState(null); // Add artist info state
    const itemsPerPage = 30; // Increase items per page
    const initialLoadSize = 24; // Initial load size

    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
        sourceType: null,
        sourceId: null,
        sourceTitle: null,
        allTracks: null,
        hideIndividualQueue: false
    });

    const categoryConfig = CATEGORIES[category];    useEffect(() => {
        if (!categoryConfig) {
            setError('Category not found');
            setLoading(false);
            return;
        }
        
        // Reset state when category changes
        setItems([]);
        setPage(1);
        setHasMore(true);
        setError(null);
        
        fetchItems(true);
    }, [category]);    const fetchItems = async (isInitial = false) => {
        try {
            if (isInitial) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }
            setError(null);
            
            // Use a much higher limit to ensure we get more data than Home page
            // Start with a high limit and increase for pagination
            const baseLimit = isInitial ? 100 : Math.max(200, page * 50);
            console.log(`[Explore Debug] Category: ${category}, Initial: ${isInitial}, Requested Limit: ${baseLimit}`);
            const response = await categoryConfig.fetchFunction(baseLimit);
            let formattedItems = [];

            if (response.status === 'success' || response.success) {
                const data = response.data || response.albums || response.playlists || [];
                console.log(`[Explore Debug] API returned ${data.length} items for ${category}`);
                
                switch (categoryConfig.type) {
                    case 'track':
                        formattedItems = data.map(track => ({
                            id: track.track_id,
                            name: track.title,
                            artist: track.artist_name || 'Unknown Artist',
                            artist_id: track.artist_id,
                            artist_name: track.artist_name || 'Unknown Artist',
                            artists: track.artists || [],
                            image: track.trackimage_url || 'https://via.placeholder.com/300',
                            audio_url: track.audio_url,
                            type: 'track',
                            content_type: 'track',
                            preview_url: track.audio_url,
                            track_id: track.track_id
                        }));
                        break;
                        
                    case 'album':
                        formattedItems = data.map(album => ({
                            id: album.id,
                            name: album.title,
                            artist: album.artist_name || 'Unknown Artist',
                            artist_id: album.artist_id,
                            image: album.image_url || 'https://via.placeholder.com/300',
                            type: 'album',
                            content_type: 'album',
                            total_tracks: album.total_tracks || 0,
                            total_duration: album.total_duration || 0,
                            created_at: album.created_at
                        }));
                        break;
                        
                    case 'playlist':
                        formattedItems = data.map(playlist => ({
                            id: playlist.id,
                            name: playlist.title,
                            artist: playlist.artist_name || 'Unknown Artist',
                            artist_id: playlist.artist_id,
                            image: playlist.image_url || 'https://via.placeholder.com/300',
                            type: 'playlist',
                            content_type: 'playlist',
                            total_tracks: playlist.total_tracks || 0,
                            total_duration: playlist.total_duration || 0,
                            created_at: playlist.created_at
                        }));
                        break;
                        
                    case 'podcast':
                        formattedItems = data.map(podcast => ({
                            ...podcast,
                            content_type: 'podcast',
                            type: 'podcast'
                        }));
                        break;
                          case 'artist':
                        formattedItems = data.map(artist => ({
                            id: artist.artist_id,
                            name: artist.name,
                            artist: artist.name,
                            artist_id: artist.artist_id,
                            image: artist.image || artist.profile_image_url || 'https://via.placeholder.com/300',
                            type: 'artist',
                            content_type: 'artist',
                            verified: artist.verified || false,
                            total_score: artist.total_score || 0
                        }));
                        break;
                        
                    case 'mixed':
                        // Handle mixed content (tracks, albums, playlists)
                        formattedItems = data.map(item => ({
                            id: item.id,
                            name: item.name,
                            artist: item.artist_name || 'Unknown Artist',
                            artist_id: item.artist_id,
                            artist_name: item.artist_name,
                            artists: item.artists || [],
                            image: item.image || 'https://via.placeholder.com/300',
                            type: item.type || item.content_type,
                            content_type: item.content_type || item.type,
                            audio_url: item.audio_url,
                            track_id: item.type === 'track' ? item.id : undefined,
                            created_at: item.created_at
                        }));
                        
                        // Store artist info if available
                        if (response.artist) {
                            setArtistInfo(response.artist);
                        }
                        break;
                }
                
                // For popular tracks, shuffle the array only on initial load
                if (category === 'popular-tracks' && isInitial) {
                    formattedItems = [...formattedItems].sort(() => 0.5 - Math.random());
                }
                
                console.log(`[Explore Debug] Formatted ${formattedItems.length} items for display`);
            }

            if (isInitial) {
                // Display first batch (24 items)
                const initialItems = formattedItems.slice(0, initialLoadSize);
                console.log(`[Explore Debug] Initial load: showing ${initialItems.length} of ${formattedItems.length} items`);
                setItems(initialItems);
                setHasMore(formattedItems.length > initialLoadSize);
                
                // Store remaining items for pagination (if any)
                if (formattedItems.length > initialLoadSize) {
                    // We can store remaining items or fetch fresh each time
                    // For now, we'll fetch fresh each time to get newest data
                }
            } else {
                // For pagination, show more items from the full set
                const startIndex = (page - 1) * itemsPerPage;
                const endIndex = page * itemsPerPage;
                const newItems = formattedItems.slice(startIndex, endIndex);
                console.log(`[Explore Debug] Pagination: page ${page}, showing items ${startIndex}-${endIndex}, got ${newItems.length} new items`);
                
                if (newItems.length > 0) {
                    setItems(prevItems => [...prevItems, ...newItems]);
                    setHasMore(endIndex < formattedItems.length);
                } else {
                    setHasMore(false);
                }
            }
            
        } catch (error) {
            console.error('Error fetching items:', error);
            setError('Failed to load items');
        } finally {
            if (isInitial) {
                setLoading(false);
            } else {
                setLoadingMore(false);
            }
        }
    };    const loadMoreItems = async () => {
        if (loadingMore || !hasMore) return;
        
        const nextPage = page + 1;
        setPage(nextPage);
        
        try {
            setLoadingMore(true);
            setError(null);
            
            // Fetch with higher limit to get more data
            const newLimit = Math.max(200, nextPage * 50);
            const response = await categoryConfig.fetchFunction(newLimit);
            let allFormattedItems = [];

            if (response.status === 'success' || response.success) {
                const data = response.data || response.albums || response.playlists || [];
                
                switch (categoryConfig.type) {
                    case 'track':
                        allFormattedItems = data.map(track => ({
                            id: track.track_id,
                            name: track.title,
                            artist: track.artist_name || 'Unknown Artist',
                            artist_id: track.artist_id,
                            artist_name: track.artist_name || 'Unknown Artist',
                            artists: track.artists || [],
                            image: track.trackimage_url || 'https://via.placeholder.com/300',
                            audio_url: track.audio_url,
                            type: 'track',
                            content_type: 'track',
                            preview_url: track.audio_url,
                            track_id: track.track_id
                        }));
                        break;
                        
                    case 'album':
                        allFormattedItems = data.map(album => ({
                            id: album.id,
                            name: album.title,
                            artist: album.artist_name || 'Unknown Artist',
                            artist_id: album.artist_id,
                            image: album.image_url || 'https://via.placeholder.com/300',
                            type: 'album',
                            content_type: 'album',
                            total_tracks: album.total_tracks || 0,
                            total_duration: album.total_duration || 0,
                            created_at: album.created_at
                        }));
                        break;
                        
                    case 'playlist':
                        allFormattedItems = data.map(playlist => ({
                            id: playlist.id,
                            name: playlist.title,
                            artist: playlist.artist_name || 'Unknown Artist',
                            artist_id: playlist.artist_id,
                            image: playlist.image_url || 'https://via.placeholder.com/300',
                            type: 'playlist',
                            content_type: 'playlist',
                            total_tracks: playlist.total_tracks || 0,
                            total_duration: playlist.total_duration || 0,
                            created_at: playlist.created_at
                        }));
                        break;
                        
                    case 'podcast':
                        allFormattedItems = data.map(podcast => ({
                            ...podcast,
                            content_type: 'podcast',
                            type: 'podcast'
                        }));
                        break;
                        
                    case 'artist':
                        allFormattedItems = data.map(artist => ({
                            id: artist.artist_id,
                            name: artist.name,
                            artist: artist.name,
                            artist_id: artist.artist_id,
                            image: artist.image || artist.profile_image_url || 'https://via.placeholder.com/300',
                            type: 'artist',
                            content_type: 'artist',
                            verified: artist.verified || false,
                            total_score: artist.total_score || 0
                        }));
                        break;
                }
                
                // Get the slice for the current page
                const startIndex = items.length; // Start from where we left off
                const endIndex = startIndex + itemsPerPage;
                const newItems = allFormattedItems.slice(startIndex, endIndex);
                
                if (newItems.length > 0) {
                    setItems(prevItems => [...prevItems, ...newItems]);
                    // Check if there are more items beyond current page
                    setHasMore(endIndex < allFormattedItems.length);
                } else {
                    setHasMore(false);
                }
            } else {
                setHasMore(false);
            }
            
        } catch (error) {
            console.error('Error loading more items:', error);
            setError('Failed to load more items');
        } finally {
            setLoadingMore(false);
        }
    };

    // Infinite scroll effect
    useEffect(() => {
        const handleScroll = () => {
            if (loadingMore || !hasMore || loading) return;
            
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;
            
            // Load more when user is near the bottom (within 300px)
            if (scrollTop + windowHeight >= documentHeight - 300) {
                loadMoreItems();
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [loadingMore, hasMore, loading, items.length, page]);

    const handleTrackRightClick = async (e, item) => {
        e.preventDefault();
        e.stopPropagation();
        
        const itemType = item.type || item.content_type || 'track';
        
        if (itemType === 'playlist' || itemType === 'album') {
            try {
                let tracks = [];
                let sourceData = {
                    sourceType: itemType,
                    sourceId: item.id,
                    sourceTitle: item.name || item.title,
                    allTracks: []
                };
                
                const isArtistPlaylist = itemType === 'playlist' && !!item.artist_id;
                
                if (itemType === 'playlist') {
                    if (isArtistPlaylist) {
                        const response = await getArtistPlaylistById(item.id);
                        if (response.status === 'success' && response.data && response.data.tracks) {
                            tracks = response.data.tracks
                                .map(track => ({
                                    track_id: track.track_id,
                                    title: track.title || 'Unknown Track',
                                    artist_name: track.artist_name || 'Unknown Artist',
                                    audio_url: track.audio_url || track.file_url || track.track_url || '#',
                                    trackimage_url: track.trackimage_url || track.image_url || item.image,
                                    duration: track.duration || 0,
                                    content_type: 'track'
                                }));
                        }
                    } else {
                        const response = await getPlaylistDetails(item.id);
                        if (response.success && response.playlist.content) {
                            tracks = response.playlist.content
                                .filter(contentItem => contentItem.audio_url)
                                .map(contentItem => ({
                                    track_id: contentItem.content_id,
                                    title: contentItem.title || 'Unknown Track',
                                    artist_name: contentItem.artist_name || 'Unknown Artist',
                                    audio_url: contentItem.audio_url,
                                    trackimage_url: contentItem.trackimage_url || item.image,
                                    duration: contentItem.duration || 0,
                                    content_type: 'track'
                                }));
                        }
                    }
                } else if (itemType === 'album') {
                    const response = await getAlbumById(item.id);
                    if (response.success && response.album.tracks) {
                        tracks = response.album.tracks
                            .filter(track => track.audio_url)
                            .map(track => ({
                                track_id: track.track_id,
                                title: track.title,
                                artist_name: track.artist_name,
                                audio_url: track.audio_url,
                                trackimage_url: track.trackimage_url || item.image,
                                duration: track.duration,
                                content_type: 'track'
                            }));
                    }
                }
                
                setContextMenu({
                    visible: true,
                    position: { x: e.clientX, y: e.clientY },
                    track: {
                        ...item,
                        _isCollection: true,
                        _collectionType: itemType,
                        _tracks: tracks,
                        _isArtistPlaylist: isArtistPlaylist
                    },
                    sourceType: itemType,
                    sourceId: item.id,
                    sourceTitle: item.name || item.title,
                    allTracks: tracks,
                    hideIndividualQueue: itemType === 'album' || isArtistPlaylist
                });
                
            } catch (error) {
                console.error(`Error fetching ${itemType} details for context menu:`, error);
                setContextMenu({
                    visible: true,
                    position: { x: e.clientX, y: e.clientY },
                    track: item,
                    hideIndividualQueue: false
                });
            }
        } else {
            setContextMenu({
                visible: true,
                position: { x: e.clientX, y: e.clientY },
                track: item,
                hideIndividualQueue: false
            });
        }
    };

    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
            sourceType: null,
            sourceId: null,
            sourceTitle: null,
            allTracks: null,
            hideIndividualQueue: false
        });
    };

    const handlePlaylistAlbumPlay = async (item, itemType) => {
        try {
            let tracks = [];
            
            if (itemType === 'playlist') {
                const isArtistPlaylist = item.artist_id || item._isArtistPlaylist;
                
                if (isArtistPlaylist) {
                    await incrementArtistPlaylistListened(item.id);
                    const response = await getArtistPlaylistById(item.id);
                    if (response.status === 'success' && response.data.tracks) {
                        tracks = response.data.tracks
                            .filter(track => track.audio_url)
                            .map(track => ({
                                id: track.track_id,
                                track_id: track.track_id,
                                name: track.title,
                                title: track.title,
                                artist: track.artist_name,
                                artist_name: track.artist_name,
                                image: track.trackimage_url || item.image,
                                preview_url: track.audio_url,
                                audio_url: track.audio_url,
                                duration: track.duration,
                                type: 'track',
                                content_type: 'track'
                            }));
                    }
                } else {
                    const response = await getPlaylistDetails(item.id);
                    if (response.success && response.playlist.content) {
                        tracks = response.playlist.content
                            .filter(contentItem => contentItem.audio_url)
                            .map(contentItem => ({
                                id: contentItem.content_id,
                                track_id: contentItem.content_id,
                                name: contentItem.title || 'Unknown Track',
                                title: contentItem.title || 'Unknown Track',
                                artist: contentItem.artist_name || 'Unknown Artist',
                                artist_name: contentItem.artist_name || 'Unknown Artist',
                                image: contentItem.trackimage_url || item.image,
                                preview_url: contentItem.audio_url,
                                audio_url: contentItem.audio_url,
                                duration: contentItem.duration || 0,
                                type: 'track',
                                content_type: 'track'
                            }));
                    }
                }
            } else if (itemType === 'album') {
                await incrementAlbumListened(item.id);
                const response = await getAlbumById(item.id);
                if (response.success && response.album.tracks) {
                    tracks = response.album.tracks
                        .filter(track => track.audio_url)
                        .map(track => ({
                            id: track.track_id,
                            track_id: track.track_id,
                            name: track.title,
                            title: track.title,
                            artist: track.artist_name,
                            artist_name: track.artist_name,
                            image: track.trackimage_url || item.image,
                            preview_url: track.audio_url,
                            audio_url: track.audio_url,
                            duration: track.duration,
                            type: 'track',
                            content_type: 'track'
                        }));
                }
            }
              if (tracks.length > 0) {
                const result = await addMultipleToQueue(tracks, itemType, item.id, item.name || item.title);
                if (result && result.success) {
                    console.log(`✅ Successfully added ${tracks.length} tracks from "${item.name || item.title}" to queue`);
                }
            }
            
        } catch (error) {
            console.error(`Error playing ${itemType}:`, error);
        }
    };

    const renderMultipleArtistLinks = (track) => {
        if (!track) return <span>Unknown Artist</span>;
        
        if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
            return (
                <div className={cx('artist-links-wrapper')}>
                    {track.artists.map((artist, artistIndex) => {
                        const artistId = artist.id || artist.artist_id;
                        return (
                            <React.Fragment key={artistId || artistIndex}>
                                {artistId ? (
                                    <Link 
                                        to={`/artist/profile/${artistId}`} 
                                        className={cx('artist-link')}
                                    >
                                        {artist.name}
                                    </Link>
                                ) : (
                                    <span className={cx('artist-name')}>
                                        {artist.name}
                                    </span>
                                )}
                                {artistIndex < track.artists.length - 1 && (
                                    <span className={cx('artist-separator')}>, </span>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            );
        }
        
        if (track.type === 'album' || track.type === 'playlist') {
            return track.artist_id ? (
                <Link 
                    to={`/artist/profile/${track.artist_id}`} 
                    className={cx('artist-link')}
                >
                    {track.artist || 'Unknown Artist'}
                </Link>
            ) : (
                <span className={cx('artist-name')}>
                    {track.artist || 'Unknown Artist'}
                </span>
            );
        }
        
        if (track.artist_name) {
            if (track.artist_name.includes(',')) {
                const artistNames = track.artist_name.split(',').map(name => name.trim());
                return (
                    <div className={cx('artist-links-wrapper')}>
                        {artistNames.map((artistName, index) => (
                            <React.Fragment key={index}>
                                {track.artist_id && index === 0 ? (
                                    <Link 
                                        to={`/artist/profile/${track.artist_id}`} 
                                        className={cx('artist-link')}
                                    >
                                        {artistName}
                                    </Link>
                                ) : (
                                    <span className={cx('artist-name')}>
                                        {artistName}
                                    </span>
                                )}
                                {index < artistNames.length - 1 && (
                                    <span className={cx('artist-separator')}>, </span>
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                );
            } else {
                return track.artist_id ? (
                    <Link 
                        to={`/artist/profile/${track.artist_id}`} 
                        className={cx('artist-link')}
                    >
                        {track.artist_name}
                    </Link>
                ) : (
                    <span className={cx('artist-name')}>
                        {track.artist_name}
                    </span>
                );
            }
        }
        
        return <span>Unknown Artist</span>;
    };

    if (!categoryConfig) {
        return (
            <div className={cx('explore-container')}>
                <div className={cx('error-message')}>
                    <h2>Category not found</h2>
                    <button onClick={() => navigate('/')} className={cx('back-button')}>
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={cx('explore-container')}>
            <div className={cx('explore-header')}>
                <button onClick={() => navigate(-1)} className={cx('back-button')}>
                    <svg viewBox="0 0 24 24" width="24" height="24">
                        <path d="M15.54 21.15L5.095 12.23 15.54 3.31l.65.76-9.555 8.16 9.555 8.16-.65.76z"></path>
                    </svg>
                    Back
                </button>                <div className={cx('header-info')}>
                    <h1 className={cx('page-title')}>
                        {category === 'more-from-artist' && artistInfo 
                            ? `More from ${artistInfo.name}` 
                            : categoryConfig.title
                        }
                    </h1>
                    <p className={cx('page-description')}>
                        {category === 'more-from-artist' && artistInfo 
                            ? `Discover more tracks, albums, and playlists from ${artistInfo.name}` 
                            : categoryConfig.description
                        }
                    </p>
                </div>
            </div>

            {loading ? (
                <div className={cx('loading-container')}>
                    <LoadingAnimation />
                </div>
            ) : error ? (
                <div className={cx('error-message')}>
                    <h2>Error</h2>
                    <p>{error}</p>
                    <button onClick={fetchItems} className={cx('retry-button')}>
                        Retry
                    </button>
                </div>
            ) : (
                <div className={cx('items-grid')}>
                    {items.map((item, index) => (
                        <div
                            key={`${item.id || item.track_id || item.podcast_id}-${index}`}
                            className={cx('grid-item')}
                            onContextMenu={(e) => handleTrackRightClick(e, item)}
                        >                            <div className={cx('item-image')}>
                                {item.type === 'album' ? (
                                    <Link to={`/artist/album/${item.id}`}>
                                        <img src={item.image} alt={item.name} />
                                    </Link>
                                ) : item.type === 'playlist' ? (
                                    <Link to={`/artist/playlist/${item.id}`}>
                                        <img src={item.image} alt={item.name} />
                                    </Link>
                                ) : item.type === 'artist' ? (
                                    <Link to={`/artist/profile/${item.artist_id}`}>
                                        <img 
                                            src={item.image} 
                                            alt={item.name}
                                            style={{ borderRadius: '50%' }} // Circular avatar for artists
                                        />
                                    </Link>
                                ) : item.type === 'podcast' ? (
                                    <Link to={`/podcast/${item.podcast_id}`}>
                                        <img src={item.podcast_image_url || item.image} alt={item.title || item.name} />
                                    </Link>
                                ) : (
                                    <img src={item.image} alt={item.name} />
                                )}
                            </div>
                              <div className={cx('item-info')}>
                                {item.type === 'album' ? (
                                    <Link to={`/artist/album/${item.id}`}>
                                        <div className={cx('item-name')}>{item.name}</div>
                                    </Link>
                                ) : item.type === 'playlist' ? (
                                    <Link to={`/artist/playlist/${item.id}`}>
                                        <div className={cx('item-name')}>{item.name}</div>
                                    </Link>
                                ) : item.type === 'artist' ? (
                                    <Link to={`/artist/profile/${item.artist_id}`}>
                                        <div className={cx('item-name')}>{item.name}</div>
                                    </Link>
                                ) : item.type === 'podcast' ? (
                                    <Link to={`/podcast/${item.podcast_id}`}>
                                        <div className={cx('item-name')}>{item.title || item.name}</div>
                                    </Link>
                                ) : (
                                    <Link to={`/song/${item.track_id}`}>
                                        <div className={cx('item-name')}>{item.name}</div>
                                    </Link>
                                )}
                                
                                {item.type !== 'artist' && ( // Don't show artist info for artist items
                                    <div className={cx('item-artist')}>
                                        {item.type === 'podcast' ? (
                                            <span>{item.publisher_name || 'Unknown Publisher'}</span>
                                        ) : (
                                            renderMultipleArtistLinks(item)
                                        )}
                                    </div>
                                )}                            </div>
                            
                            {item.type !== 'artist' && ( // Don't show PlayButton for artists
                                <PlayButton 
                                    track={item}
                                    type={item.type || item.content_type || "track"}
                                    className={cx('play-button')}
                                    showBackground={true}
                                    size="normal"
                                    onPlaylistAlbumPlay={(item.type === 'playlist' || item.type === 'album') ? handlePlaylistAlbumPlay : undefined}
                                />
                            )}
                        </div>
                    ))}                </div>
            )}

            {/* No Results Message */}
            {!loading && !error && items.length === 0 && (
                <div className={cx('no-results')}>
                    <h3>No {categoryConfig?.title.toLowerCase()} found</h3>
                    <p>Try refreshing the page or check back later for new content.</p>
                </div>
            )}

            {/* Load More Loading State */}
            {loadingMore && (
                <div className={cx('load-more-container')}>
                    <LoadingAnimation />
                    <p>Loading more {categoryConfig?.title.toLowerCase()}...</p>
                </div>
            )}

            {/* End of Results Message */}
            {!loading && !loadingMore && !hasMore && items.length > 0 && (
                <div className={cx('end-message')}>
                    <p>You've reached the end! No more {categoryConfig?.title.toLowerCase()} to load.</p>
                </div>
            )}

            {/* Context Menu */}
            {contextMenu.visible && createPortal(
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                    sourceType={contextMenu.sourceType}
                    sourceId={contextMenu.sourceId}
                    sourceTitle={contextMenu.sourceTitle}
                    allTracks={contextMenu.allTracks}
                    hideIndividualQueue={contextMenu.hideIndividualQueue}
                />,
                document.body
            )}
        </div>
    );
}

export default Explore;
