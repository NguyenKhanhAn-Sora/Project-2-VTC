import styles from './Home.module.scss';
import classNames from 'classnames/bind';
import { useEffect, useState, useRef, useContext, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PlayButton from '../../components/PlayButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import { createPortal } from 'react-dom';
import { getNewReleases, getPlaylistTracks, getAllTracks, getPodcasts, getFeaturedAlbums, getPopularArtistPlaylists, getBannerContent, checkIfFavorited, addToFavorites, removeFromFavorites, getPlaylistDetails, getAlbumById, getArtistPlaylistById, incrementAlbumListened, incrementArtistPlaylistListened, getPopularArtists } from '../../services/api.js';
import Context from '../../store/Context';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { useDataCache } from '../../store/DataCacheContext';
import LoadingAnimation from '../../components/LoadingAnimation';
import LoadingSection from '../../components/LoadingSection';
import ScrollableTrackSection from '../../components/ScrollableTrackSection';
import React from 'react';

function Home() {
    const cx = classNames.bind(styles);    
    const { addToQueue, addMultipleToQueue, play } = useAudio();
    const { homeData, setHomeData, bannerData, setBannerData } = useDataCache();
    const { promptLogin, isLogin } = useLoginPrompt();
    const { playlistUpdateCallback } = useContext(Context);    const [loadingStates, setLoadingStates] = useState({
        newReleases: false,
        popularTracks: false,
        podcasts: false,
        featuredAlbums: false,
        popularArtistPlaylists: false,
        popularArtists: false
    });
      
    const [bannerFavoriteStatus, setBannerFavoriteStatus] = useState({
        track: false,
        podcast: false
    });    
    const [bannerFavoriteAnimationState, setBannerFavoriteAnimationState] = useState({
        track: '', 
        podcast: ''
    });
    const [podcastFavoriteStates, setPodcastFavoriteStates] = useState({});
    const [podcastFavoriteAnimations, setPodcastFavoriteAnimations] = useState({});    
    const [contextMenuOpenForPodcast, setContextMenuOpenForPodcast] = useState(null);

    
    const [podcastHoverStates, setPodcastHoverStates] = useState({});

    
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

    
    const [bannerContextMenu, setBannerContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null
    });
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
                                
                                .map((track, index) => {
                                    return track;
                                })
                                
                                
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
            }        } else {
            
            setContextMenu({
                visible: true,
                position: { x: e.clientX, y: e.clientY },
                track: item,
                hideIndividualQueue: false
            });

            
            if (item.podcast_id) {
                setContextMenuOpenForPodcast(item.podcast_id);
            }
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
        
        
        if (contextMenuOpenForPodcast !== null) {
            setPodcastHoverStates(prev => ({
                ...prev,
                [contextMenuOpenForPodcast]: false
            }));
            setContextMenuOpenForPodcast(null);
        }
    };

    
    const handleBannerControlMenuClick = (e, item, bannerType) => {
        e.preventDefault();
        e.stopPropagation();
        
        
        let formattedTrack = null;
        
        if (bannerType === 'track' && item) {
            formattedTrack = {
                track_id: item.track_id,
                title: item.title,
                artist_name: item.artist_name,
                artist_id: item.artist_id,
                trackimage_url: item.trackimage_url || item.album_image_url,
                audio_url: item.audio_url,
                content_type: 'track',
                type: 'track'
            };
        } else if (bannerType === 'podcast' && item) {
            formattedTrack = {
                podcast_id: item.podcast_id,
                title: item.title,
                publisher_name: item.publisher_name || item.creator?.creator_name,
                podcast_image_url: item.podcast_image_url,
                audio_url: item.audio_url,
                content_type: 'podcast',
                type: 'podcast'
            };
        }
        
        if (formattedTrack) {
            setBannerContextMenu({
                visible: true,
                position: { x: e.clientX, y: e.clientY },
                track: formattedTrack
            });
        }
    };

    
    const closeBannerContextMenu = () => {
        setBannerContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null
        });
    };    const fetchBannerData = async () => {
        // Kiểm tra nếu banner data đã được cache
        if (bannerData.isLoaded && bannerData.track) {
            await checkBannerFavoriteStatus(bannerData);
            return;
        }

        try {
            setBannerData(prev => ({ ...prev, isLoading: true }));
            
            const response = await getBannerContent();
            if (response.status === 'success') {
                setBannerData({
                    track: response.data.track,
                    podcast: response.data.podcast,
                    album: response.data.album,
                    isLoaded: true,
                    isLoading: false
                });
                
                await checkBannerFavoriteStatus(response.data);
            }
        } catch (error) {
            console.error('Error fetching banner content:', error);
            setBannerData(prev => ({ ...prev, isLoading: false }));
        }
    };
    const checkBannerFavoriteStatus = async (data) => {
        try {
            const newFavoriteStatus = { track: false, podcast: false };
            
            if (data.track?.track_id) {
                const trackResponse = await checkIfFavorited(data.track.track_id, 'track');
                if (trackResponse.success) {
                    newFavoriteStatus.track = trackResponse.is_favorited;
                }
            }
            
            if (data.podcast?.podcast_id) {
                const podcastResponse = await checkIfFavorited(data.podcast.podcast_id, 'podcast');
                if (podcastResponse.success) {
                    newFavoriteStatus.podcast = podcastResponse.is_favorited;
                }
            }
            
            setBannerFavoriteStatus(newFavoriteStatus);
        } catch (error) {
            console.error('Error checking banner favorite status:', error);
        }
    };

    
    const checkPodcastFavoriteStatuses = async (podcastList) => {
        if (!podcastList || podcastList.length === 0) return;
        
        try {
            const favoriteStatuses = {};
            
            
            for (const podcast of podcastList) {
                if (podcast.podcast_id) {
                    try {
                        const response = await checkIfFavorited(podcast.podcast_id, 'podcast');
                        if (response.success) {
                            favoriteStatuses[podcast.podcast_id] = response.is_favorited;
                        }
                    } catch (error) {
                        console.error(`Error checking favorite status for podcast ${podcast.podcast_id}:`, error);
                        favoriteStatuses[podcast.podcast_id] = false;
                    }
                }
            }
            
            setPodcastFavoriteStates(favoriteStatuses);
        } catch (error) {
            console.error('Error checking podcast favorite statuses:', error);
        }
    };    
    const { newReleases, popularTracks, podcasts, featuredAlbums, popularArtistPlaylists, popularArtists, isLoaded, isLoading } = homeData;

    
    const clientId = '716212da027a4052bcfe4246b2ef3e2e';
    const clientSecret = 'b6acf5a5c31b4441a6b41fb07ef612b8';

      const fetchNewReleases = async () => {
        if (newReleases.length > 0) return; 
        
        try {
            setLoadingStates(prev => ({ ...prev, newReleases: true }));
            
            const newReleasesResponse = await getNewReleases(20); // Get 20 items but only show 10
            let formattedNewReleases = [];

            if (newReleasesResponse.status === 'success') {
                formattedNewReleases = newReleasesResponse.data
                    .slice(0, 10) // Limit to 10 items for Home page
                    .map(track => ({
                        id: track.track_id,
                        name: track.title,
                        artist: track.artist_name || 'Unknown Artist',
                        artist_id: track.artist_id, // Don't fallback to 'unknown' here
                        artist_name: track.artist_name || 'Unknown Artist',
                        artists: track.artists || [], // Include artists array from backend
                        image: track.trackimage_url || 'https://via.placeholder.com/300?text=' + encodeURIComponent(track.title),
                        audio_url: track.audio_url,
                        type: 'track',
                        content_type: 'track',
                        preview_url: track.audio_url,
                        track_id: track.track_id
                    }));
                
            }
            
            setHomeData(prev => ({
                ...prev,
                newReleases: formattedNewReleases
            }));
            
        } catch (error) {
            console.error('Error fetching new releases:', error);
            setHomeData(prev => ({
                ...prev,
                newReleases: []
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, newReleases: false }));
        }
    };    const fetchPopularTracks = async () => {
        if (popularTracks.length > 0) return; 
        
        try {
            setLoadingStates(prev => ({ ...prev, popularTracks: true }));
            
            const popularTracksResponse = await getAllTracks(50); // Get 50 items but only show 10
            let formattedPopularTracks = [];

            if (popularTracksResponse.status === 'success') {
                // Shuffle and limit to 10 items for Home page
                const shuffled = [...popularTracksResponse.data].sort(() => 0.5 - Math.random());
                formattedPopularTracks = shuffled.slice(0, 10).map(track => ({
                    id: track.track_id,
                    name: track.title,
                    artist: track.artist_name || 'Unknown Artist',
                    artist_id: track.artist_id, // Don't fallback to 'unknown' here
                    artist_name: track.artist_name || 'Unknown Artist',
                    artists: track.artists || [], // Include artists array from backend
                    image: track.trackimage_url || 'https://via.placeholder.com/300?text=' + encodeURIComponent(track.title),
                    audio_url: track.audio_url,
                    type: 'track',
                    content_type: 'track',
                    preview_url: track.audio_url,
                    track_id: track.track_id
                }));
                
                // Debug log to check track data
            }
              setHomeData(prev => ({
                ...prev,
                popularTracks: formattedPopularTracks
            }));
            
        } catch (error) {
            console.error('Error fetching popular tracks:', error);
            setHomeData(prev => ({
                ...prev,
                popularTracks: []
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, popularTracks: false }));
        }
    };

    const fetchPodcasts = async () => {
        if (podcasts.length > 0) return; 
        
        try {
            setLoadingStates(prev => ({ ...prev, podcasts: true }));
            
            const podcastsResponse = await getPodcasts(20); // Get 20 items but only show 12
            let formattedPodcasts = [];
            if (podcastsResponse.status === 'success') {
                formattedPodcasts = podcastsResponse.data.map(podcast => ({
                    ...podcast,
                    content_type: 'podcast',
                    type: 'podcast'
                })).slice(0, 12); // Limit to 12 items for Home page
            }
                setHomeData(prev => ({
                ...prev,
                podcasts: formattedPodcasts
            }));
            
            
            if (formattedPodcasts.length > 0) {
                await checkPodcastFavoriteStatuses(formattedPodcasts);
            }
            
        } catch (error) {
            console.error('Error fetching podcasts:', error);
            setHomeData(prev => ({
                ...prev,
                podcasts: []
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, podcasts: false }));
        }
    };    const fetchFeaturedAlbums = async () => {
        if (featuredAlbums?.length > 0) return; 
        
        try {
            setLoadingStates(prev => ({ ...prev, featuredAlbums: true }));
            
            const albumsResponse = await getFeaturedAlbums(20); // Get 20 items but only show 10
            let formattedAlbums = [];
            
            if (albumsResponse.success && albumsResponse.albums) {
                formattedAlbums = albumsResponse.albums
                    .slice(0, 10) // Limit to 10 items for Home page
                    .map(album => ({
                        id: album.id,
                        name: album.title,
                        artist: album.artist_name || 'Unknown Artist',
                        artist_id: album.artist_id,
                        image: album.image_url || 'https://via.placeholder.com/300?text=' + encodeURIComponent(album.title),
                        type: 'album',
                        content_type: 'album',
                        total_tracks: album.total_tracks || 0,
                        total_duration: album.total_duration || 0,
                        created_at: album.created_at
                    }));
                
            }
            
            setHomeData(prev => ({
                ...prev,
                featuredAlbums: formattedAlbums
            }));
            
        } catch (error) {
            console.error('Error fetching featured albums:', error);
            setHomeData(prev => ({
                ...prev,
                featuredAlbums: []
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, featuredAlbums: false }));
        }
    };      const fetchPopularArtistPlaylists = async () => {
        if (popularArtistPlaylists?.length > 0) return; 
        
        try {
            setLoadingStates(prev => ({ ...prev, popularArtistPlaylists: true }));
            
            const playlistsResponse = await getPopularArtistPlaylists(20); // Get 20 items but only show 10
            let formattedPlaylists = [];

            if (playlistsResponse.success && playlistsResponse.playlists) {
                // Debug log to check raw playlist data from backend
                
                formattedPlaylists = playlistsResponse.playlists
                    .slice(0, 10) // Limit to 10 items for Home page
                    .map(playlist => ({
                        id: playlist.id,
                    name: playlist.title,
                    artist: playlist.artist_name || 'Unknown Artist',
                    artist_id: playlist.artist_id,
                    image: playlist.image_url || 'https://via.placeholder.com/300?text=' + encodeURIComponent(playlist.title),
                    type: 'playlist',
                    content_type: 'playlist',
                    total_tracks: playlist.total_tracks || 0,
                    total_duration: playlist.total_duration || 0,
                    created_at: playlist.created_at
                }));
                
                // Debug log to check playlist data
            }
            
            setHomeData(prev => ({
                ...prev,
                popularArtistPlaylists: formattedPlaylists
            }));
            
        } catch (error) {
            console.error('Error fetching popular artist playlists:', error);
            setHomeData(prev => ({
                ...prev,
                popularArtistPlaylists: []
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, popularArtistPlaylists: false }));
        }
    };    
    const bannerItemsRef = useRef([]);    
    const createBannerList = () => {
        const banners = [];
        
        
        if (bannerData.track) {
            banners.push({
                type: 'track',
                data: bannerData.track,
                title: 'Most Popular Track',
                subtitle: 'Trending now'
            });
        }
        
        
        if (bannerData.podcast) {
            banners.push({
                type: 'podcast', 
                data: bannerData.podcast,
                title: 'Featured Podcast',
                subtitle: 'Don\'t miss out'
            });
        } else if (podcasts && podcasts.length > 0) {
            
            banners.push({
                type: 'podcast',
                data: podcasts[0],
                title: 'Featured Podcast',
                subtitle: 'Don\'t miss out'
            });
        }
                
        
        return banners.length > 0 ? banners : [
            { type: 'default', title: 'Discover Music', subtitle: 'Explore new sounds' },
            { type: 'default', title: 'Trending Now', subtitle: 'What\'s hot today' },
            { type: 'default', title: 'Your Music', subtitle: 'Personal collection' }
        ];
    };
    
    const bannerLists = createBannerList();
    const [bannerTransFormValue, setBannerTransFormValue] = useState(0);
    const bannerItemWidth = bannerItemsRef.current[0]?.offsetWidth || 0;

    let interval;

    const handleButtonBannerClick = (index) => {
        setBannerTransFormValue(index);
        clearInterval(interval);
    };      // Helper function to render multiple artist links
    const renderMultipleArtistLinks = useCallback((track) => {
        if (!track) return <span>Unknown Artist</span>;
        
        // For tracks with artists array, render individual artist links
        if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
            return (
                <div className={cx('artist-links-wrapper')}>
                    {track.artists.map((artist, artistIndex) => {
                        // Backend returns both 'id' and 'artist_id', prefer 'id' first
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
        // For albums and playlists, use the artist field directly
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
        
        // Fallback to artist_name string
        if (track.artist_name) {
            // If artist_name contains commas, split and create links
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
                // Single artist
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
        
        // Final fallback
        return <span>Unknown Artist</span>;
    }, [cx]);      
    const getSectionData = (index) => {
        switch (index) {
            case 0:
                return {
                    title: 'New Releases',
                    songs: newReleases,
                    isLoading: loadingStates.newReleases,
                    category: 'new-releases',
                    hasMore: newReleases.length >= 10 // Show "Show All" if we have 10 items (meaning there might be more)
                };
            case 1:
                return {
                    title: 'Album Featured',
                    songs: featuredAlbums,
                    isLoading: loadingStates.featuredAlbums,
                    category: 'featured-albums',
                    hasMore: featuredAlbums.length >= 10
                };
            case 2:
                return {
                    title: 'Popular Playlist',
                    songs: popularArtistPlaylists,
                    isLoading: loadingStates.popularArtistPlaylists,
                    category: 'popular-playlists',
                    hasMore: popularArtistPlaylists.length >= 10
                };
            case 3:
                return {
                    title: 'Popular Tracks',
                    songs: popularTracks,
                    isLoading: loadingStates.popularTracks,
                    category: 'popular-tracks',
                    hasMore: popularTracks.length >= 10
                };
            default:
                return { title: '', songs: [], isLoading: false, category: '', hasMore: false };
        }    };
    useEffect(() => {
        // Load banner data only if not cached and user is logged in
        fetchBannerData();
    }, []);

    // Load other sections progressively when user logs in
    useEffect(() => {
        if (!isLogin) return;

        // Load other data
        fetchNewReleases();
        
        
        const timer1 = setTimeout(() => {
            fetchPopularTracks();
        }, 500);
        
        const timer2 = setTimeout(() => {
            fetchPodcasts();
        }, 1000);
        
        const timer3 = setTimeout(() => {
            fetchFeaturedAlbums();
        }, 1500);
        
        const timer4 = setTimeout(() => {
            fetchPopularArtistPlaylists();
        }, 2000);
        
        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
            clearTimeout(timer4);
        };
    }, [isLogin]); // Depend on isLogin để load banner khi user login

    
    const [selectedSongPlaying, setSelectedSongPlaying] = useState(null);
    const [isHaveMusicPlaying, setIsHaveMusicPlaying] = useState(false);

    

    const [activeSectionScroll, setactiveSectionScroll] = useState([]);
    const sectionItemListRefs = useRef([]);
    const songItemRefs = useRef([]);

    const [songItemWidth, setSongItemWidth] = useState(0);
    const [sectionItemListWidth, setSectionItemListWidth] = useState(0);
    const [sectionOffset, setSectionOffset] = useState([]);

    const calculateContainerWidth = () => {
        const containerEl = sectionItemListRefs.current[0];
        const songItemEl = songItemRefs.current[0];
        if (containerEl && songItemEl) {
            const containerWidth = containerEl.offsetWidth;
            const songItemWidth = songItemEl.offsetWidth;
            setSongItemWidth(songItemWidth);
            setSectionItemListWidth(containerWidth);
        }
    };    
    const handleNextSectionScroll = (sectionIndex) => {
        const sectionData = getSectionData(sectionIndex);
        const totalWidth = sectionData.songs.length * songItemWidth;
        const currentOffset = sectionOffset[sectionIndex] || 0;

        if (currentOffset + sectionItemListWidth < totalWidth) {
            setSectionOffset((prev) => ({
                ...prev,
                [sectionIndex]: currentOffset + sectionItemListWidth,
            }));
        }
    };

    const handlePrevSectionScroll = (sectionIndex) => {
        const currentOffset = sectionOffset[sectionIndex] || 0;
        if (currentOffset > 0) {
            setSectionOffset((prev) => ({
                ...prev,
                [sectionIndex]: currentOffset - sectionItemListWidth,
            }));
        }
    };    
    useEffect(() => {
        
        calculateContainerWidth();

        
        window.addEventListener('resize', calculateContainerWidth());

        
        const handleClickOutside = (event) => {
            
            if (contextMenu.visible) {
                closeContextMenu();
            }
            
            if (bannerContextMenu.visible) {
                closeBannerContextMenu();
            }
        };

        document.addEventListener('click', handleClickOutside);

        return () => {
            window.removeEventListener('resize', calculateContainerWidth());
            document.removeEventListener('click', handleClickOutside);
        };
    }, [contextMenu.visible, bannerContextMenu.visible]);    
    
    useEffect(() => {
        const handlePlaylistUpdate = (event) => {
            const { detail } = event;
            if (detail && detail.playlistType === 'favorites') {
                const { contentId, contentType, action } = detail;
                
                
                let shouldUpdateBanner = false;
                
                setBannerFavoriteStatus(prev => {
                    const newStatus = { ...prev };
                    
                    if (contentType === 'track' && bannerData.track?.track_id === contentId) {
                        const newValue = action === 'add';
                        if (newStatus.track !== newValue) {
                            newStatus.track = newValue;
                            shouldUpdateBanner = true;
                        }
                    }
                    
                    if (contentType === 'podcast' && bannerData.podcast?.podcast_id === contentId) {
                        const newValue = action === 'add';
                        if (newStatus.podcast !== newValue) {
                            newStatus.podcast = newValue;
                            shouldUpdateBanner = true;
                        }
                    }
                    
                    return newStatus;
                });
                
                
                if (shouldUpdateBanner) {
                    window.dispatchEvent(new CustomEvent('favoriteStatusChanged', {
                        detail: {
                            contentId,
                            contentType,
                            isFavorited: action === 'add',
                            action,
                            source: 'banner-sync'
                        }
                    }));
                }

                
                if (bannerContextMenu.visible && bannerContextMenu.track) {
                    const trackContentId = bannerContextMenu.track.track_id || bannerContextMenu.track.podcast_id;
                    const trackContentType = bannerContextMenu.track.track_id ? 'track' : 'podcast';
                    
                    if (String(trackContentId) === String(contentId) && trackContentType === contentType) {
                        
                        setTimeout(() => {
                            closeBannerContextMenu();
                        }, 500);
                    }
                }
            }
        };

        window.addEventListener('playlistUpdated', handlePlaylistUpdate);
        
        return () => {
            window.removeEventListener('playlistUpdated', handlePlaylistUpdate);
        };
    }, [bannerData.track?.track_id, bannerData.podcast?.podcast_id, bannerContextMenu.visible, bannerContextMenu.track]);

    
    useEffect(() => {
        const handleFavoriteStatusChange = (event) => {
            const { detail } = event;
            if (detail && detail.contentType === 'podcast' && detail.source !== 'podcast-section') {
                const podcastId = detail.contentId;
                setPodcastFavoriteStates(prev => ({
                    ...prev,
                    [podcastId]: detail.isFavorited
                }));
            }
        };

        const handlePlaylistUpdate = (event) => {
            const { detail } = event;
            if (detail && detail.playlistType === 'favorites' && detail.contentType === 'podcast' && detail.source !== 'podcast-section') {
                const podcastId = detail.contentId;
                setPodcastFavoriteStates(prev => ({
                    ...prev,
                    [podcastId]: detail.action === 'add'
                }));
            }
        };        window.addEventListener('favoriteStatusChanged', handleFavoriteStatusChange);
        window.addEventListener('playlistUpdated', handlePlaylistUpdate);
        
        return () => {
            window.removeEventListener('favoriteStatusChanged', handleFavoriteStatusChange);
            window.removeEventListener('playlistUpdated', handlePlaylistUpdate);
        };
    }, []);

    
    useEffect(() => {
        const handleClickOutside = () => {
            if (contextMenu.visible) {
                closeContextMenu();
            }
            if (bannerContextMenu.visible) {
                closeBannerContextMenu();
            }
        };

        if (contextMenu.visible || bannerContextMenu.visible) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [contextMenu.visible, bannerContextMenu.visible]);
    const handleBannerFavoriteToggle = async (item, type) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        
        const contentId = type === 'track' ? item.track_id : item.podcast_id;
        const contentType = type; 
        const isCurrentlyFavorited = bannerFavoriteStatus[type];


        
        setBannerFavoriteAnimationState(prev => ({
            ...prev,
            [type]: isCurrentlyFavorited ? 'removing' : 'adding'
        }));

        try {
            let response;
            if (isCurrentlyFavorited) {
                response = await removeFromFavorites(contentId, contentType);
            } else {
                response = await addToFavorites(contentId, contentType);
            }
            
            if (response.success) {
                
                setBannerFavoriteStatus(prev => ({
                    ...prev,
                    [type]: !isCurrentlyFavorited
                }));

                
                setTimeout(() => {
                    setBannerFavoriteAnimationState(prev => ({
                        ...prev,
                        [type]: 'success'
                    }));
                    
                    
                    setTimeout(() => {
                        setBannerFavoriteAnimationState(prev => ({
                            ...prev,
                            [type]: ''
                        }));                    }, 600);
                }, isCurrentlyFavorited ? 700 : 1000); 
                  const newAction = isCurrentlyFavorited ? 'remove' : 'add';
                const defaultPlaylistTitle = contentType === 'track' ? 'Liked Song' : 'Your Episodes';
                
                // Dispatch event for playlist updates
                const playlistEvent = new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: newAction,
                        contentId: String(contentId), 
                        contentType: contentType,
                        playlistType: 'favorites',
                        playlistTitle: defaultPlaylistTitle,
                        isDefaultPlaylist: true,
                        targetPlaylistTitle: defaultPlaylistTitle
                    } 
                });
                window.dispatchEvent(playlistEvent);
                
                
                
                const favoriteEvent = new CustomEvent('favoriteStatusChanged', {
                    detail: {
                        contentId: String(contentId),
                        contentType: contentType,
                        isFavorited: !isCurrentlyFavorited,
                        action: newAction,
                        source: 'banner'
                    }
                });                window.dispatchEvent(favoriteEvent);
                
                // NOTE: Removed playlistUpdateCallback calls since we now use realtime events
                
            }
        } catch (error) {
            
            
            setBannerFavoriteAnimationState(prev => ({
                ...prev,
                [type]: 'error'
            }));
            
            
            setTimeout(() => {
                setBannerFavoriteAnimationState(prev => ({
                    ...prev,
                    [type]: ''
                }));
            }, 500);
            
            
            if (error.response?.data?.already_favorited) {
                setBannerFavoriteStatus(prev => ({ ...prev, [type]: true }));
                
                
                window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: 'add',
                        contentId: String(contentId),
                        contentType: contentType,
                        playlistType: 'favorites',
                        playlistTitle: contentType === 'track' ? 'Liked Song' : 'Your Episodes'
                    } 
                }));
                
                window.dispatchEvent(new CustomEvent('favoriteStatusChanged', {
                    detail: {
                        contentId: String(contentId),
                        contentType: contentType,
                        isFavorited: true,
                        action: 'add'
                    }
                }));
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onUpdate) {
                    playlistUpdateCallback.onUpdate();
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback();
                }
            } else if (error.response?.data?.already_removed) {
                setBannerFavoriteStatus(prev => ({ ...prev, [type]: false }));
                
                
                window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: 'remove',
                        contentId: String(contentId),
                        contentType: contentType,
                        playlistType: 'favorites',
                        playlistTitle: contentType === 'track' ? 'Liked Song' : 'Your Episodes'
                    } 
                }));
                
                window.dispatchEvent(new CustomEvent('favoriteStatusChanged', {
                    detail: {
                        contentId: String(contentId),
                        contentType: contentType,
                        isFavorited: false,
                        action: 'remove'
                    }
                }));
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onUpdate) {
                    playlistUpdateCallback.onUpdate();
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback();
                }            }        }
    };

    
    const handlePodcastFavoriteToggle = async (podcast) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        const podcastId = podcast.podcast_id;
        const isCurrentlyFavorited = podcastFavoriteStates[podcastId] || false;

        
        setPodcastFavoriteAnimations(prev => ({
            ...prev,
            [podcastId]: isCurrentlyFavorited ? 'removing' : 'adding'
        }));

        try {
            let response;
            if (isCurrentlyFavorited) {
                response = await removeFromFavorites(podcastId, 'podcast');
            } else {
                response = await addToFavorites(podcastId, 'podcast');
            }

            if (response.success) {
                
                setPodcastFavoriteStates(prev => ({
                    ...prev,
                    [podcastId]: !isCurrentlyFavorited
                }));

                
                setTimeout(() => {
                    setPodcastFavoriteAnimations(prev => ({
                        ...prev,
                        [podcastId]: 'success'
                    }));
                    
                    
                    setTimeout(() => {
                        setPodcastFavoriteAnimations(prev => ({
                            ...prev,
                            [podcastId]: ''
                        }));
                    }, 600);
                }, isCurrentlyFavorited ? 700 : 1000);                const newAction = isCurrentlyFavorited ? 'remove' : 'add';
                const defaultPlaylistTitle = 'Your Episodes';
                
                // Dispatch event for playlist updates
                const playlistEvent = new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: newAction,
                        contentId: String(podcastId),
                        contentType: 'podcast',
                        playlistType: 'favorites',
                        playlistTitle: defaultPlaylistTitle,
                        isDefaultPlaylist: true,
                        targetPlaylistTitle: defaultPlaylistTitle
                    } 
                });
                window.dispatchEvent(playlistEvent);
                
                const favoriteEvent = new CustomEvent('favoriteStatusChanged', {
                    detail: {
                        contentId: String(podcastId),
                        contentType: 'podcast',
                        isFavorited: !isCurrentlyFavorited,
                        action: newAction,
                        source: 'podcast-section'
                    }
                });                window.dispatchEvent(favoriteEvent);
                
                // NOTE: Removed playlistUpdateCallback calls since we now use realtime events
            }
        } catch (error) {
            console.error('Error toggling podcast favorite:', error);
            
            
            setPodcastFavoriteAnimations(prev => ({
                ...prev,
                [podcastId]: 'error'
            }));
            
            
            setTimeout(() => {
                setPodcastFavoriteAnimations(prev => ({
                    ...prev,
                    [podcastId]: ''
                }));
            }, 500);
              
            if (error.response?.data?.already_favorited) {
                setPodcastFavoriteStates(prev => ({ ...prev, [podcastId]: true }));
                
                
                window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                    detail: { 
                        action: 'add',
                        contentId: String(podcastId),
                        contentType: 'podcast',
                        playlistType: 'favorites',
                        playlistTitle: 'Your Episodes'
                    } 
                }));
                
                if (playlistUpdateCallback && typeof playlistUpdateCallback === 'object' && playlistUpdateCallback.onUpdate) {
                    playlistUpdateCallback.onUpdate();
                } else if (playlistUpdateCallback && typeof playlistUpdateCallback === 'function') {
                    playlistUpdateCallback();
                }
            }
        }
    };

    
    const handlePodcastMouseEnter = (podcastId) => {
        setPodcastHoverStates(prev => ({
            ...prev,
            [podcastId]: true
        }));
    };

    const handlePodcastMouseLeave = (podcastId) => {
        
        if (contextMenuOpenForPodcast !== podcastId) {
            setPodcastHoverStates(prev => ({
                ...prev,
                [podcastId]: false
            }));
        }
    };

      const handlePlaylistAlbumPlay = async (item, itemType) => {
        
        try {
            let tracks = [];
            
            if (itemType === 'playlist') {
                // Check if it's an artist playlist
                const isArtistPlaylist = item.artist_id || item._isArtistPlaylist;
                
                if (isArtistPlaylist) {
                    // Handle artist playlist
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
                    // Handle regular playlist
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
                // Increment listened count for album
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
              // Add tracks to queue if we have any
            if (tracks.length > 0) {
                const result = await addMultipleToQueue(tracks, itemType, item.id, item.name || item.title);
                if (result && result.success) {
                    console.log(`✅ Successfully added ${tracks.length} tracks from "${item.name || item.title}" to queue`);
                }
            }
            
        } catch (error) {
            console.error(`🎵 Error playing ${itemType}:`, error);
        }
    };

    // Helper function to render multiple artist links
    const renderArtistLinks = (track) => {
        // Check if track has artists array with valid data
        if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
            return track.artists.map((artist, artistIndex) => (
                <React.Fragment key={artist.id || artist.artist_id || artistIndex}>
                    <Link 
                        to={`/artist/profile/${artist.id || artist.artist_id}`} 
                        className={cx('artist-link')}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span>{artist.name}</span>
                    </Link>
                    {artistIndex < track.artists.length - 1 && (
                        <span className={cx('artist-separator')}>, </span>
                    )}
                </React.Fragment>
            ));
        }
        
        // Fallback: if no artists array, try to parse artist_name or artist
        const artistName = track.artist_name || track.artist || 'Unknown Artist';
        if (artistName.includes(',')) {
            // Split comma-separated artist names and create links
            const artistNames = artistName.split(',').map(name => name.trim());
            return artistNames.map((name, artistIndex) => (
                <React.Fragment key={artistIndex}>
                    <Link 
                        to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                        className={cx('artist-link')}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span>{name}</span>
                    </Link>
                    {artistIndex < artistNames.length - 1 && (
                        <span className={cx('artist-separator')}>, </span>
                    )}
                </React.Fragment>
            ));
        } else {
            // Single artist
            return (
                <Link 
                    to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                    className={cx('artist-link')}
                    onClick={(e) => e.stopPropagation()}
                >
                    <span>{artistName}</span>
                </Link>
            );
        }
    };    
    
    return (
        <div className={cx('home--root')}>
            <content>                 
                <div className={cx('banner--main')}>
                    {bannerData.isLoading ? (
                        <div className={cx('banner-loading')}>
                            <LoadingAnimation />
                        </div>
                    ) : (
                        <>
                            <div
                                className={cx('banner-wrapper-list')}
                                style={{
                                    transform: `translateX(-${bannerTransFormValue * bannerItemWidth}px)`,
                                }}
                            >{bannerLists.map((item, index) => {
                            const getBannerItemData = () => {
                                if (item.type === 'default') {
                                    return {
                                        image: "https://img4.thuthuatphanmem.vn/uploads/2020/05/13/anh-nen-4k-anime_062606240.jpg",
                                        title: item.title,
                                        artist: item.subtitle,
                                        playable: false
                                    };
                                }
                                
                                const data = item.data;
                                if (item.type === 'track') {
                                    return {
                                        image: data.trackimage_url || data.album_image_url || "https://via.placeholder.com/300?text=" + encodeURIComponent(data.title),
                                        title: data.title,
                                        artist: data.artist_name || 'Unknown Artist',
                                        playable: true,
                                        track: data,
                                        type: 'track'
                                    };
                                } else if (item.type === 'podcast') {
                                    return {
                                        image: data.podcast_image_url || "https://via.placeholder.com/300?text=" + encodeURIComponent(data.title),
                                        title: data.title,
                                        artist: data.publisher_name || 'Unknown Publisher',
                                        playable: true,
                                        track: data,
                                        type: 'podcast'
                                    };
                                } else if (item.type === 'album') {
                                    return {
                                        image: data.image_url || "https://via.placeholder.com/300?text=" + encodeURIComponent(data.title),
                                        title: data.title,
                                        artist: data.artist_name || 'Unknown Artist',
                                        playable: false,
                                        track: data,
                                        type: 'album'
                                    };
                                }
                            };
                            
                            const bannerItemData = getBannerItemData();
                              return (
                            <div
                                key={index}
                                ref={(el) => (bannerItemsRef.current[index] = el)}
                                className={cx('banner-wrapper-item')}
                            >
                                <div className={cx('card')}>
                                    {/* Banner type label */}
                                    {item.type !== 'default' && (
                                        <div className={cx('banner-type-label')}>
                                            {item.type === 'track' && '🔥 Hot Tracks'}
                                            {item.type === 'podcast' && '🎙️ Hot Podcast'}
                                            {item.type === 'album' && '🎵 Hot Album'}
                                        </div>
                                    )}
                                      <div className={cx('card-images')}>
                                        <div className={cx('card-image', 'main-image')}>
                                            <img
                                                src={bannerItemData.image}
                                                alt={bannerItemData.title}
                                                onError={(e) => {
                                                    e.target.src = "https://img4.thuthuatphanmem.vn/uploads/2020/05/13/anh-nen-4k-anime_062606240.jpg";
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <div className={cx('card-desc')}>
                                        <div className={cx('card-info')}>
                                            {/* Title with link */}
                                            {item.type === 'track' ? (
                                                <Link 
                                                    to={`/song/${item.data.track_id}`} 
                                                    className={cx('card-info-name', 'banner-title-link')}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {bannerItemData.title}
                                                </Link>
                                            ) : item.type === 'podcast' ? (
                                                <Link 
                                                    to={`/podcast/${item.data.podcast_id}`} 
                                                    className={cx('card-info-name', 'banner-title-link')}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {bannerItemData.title}
                                                </Link>
                                            ) : (
                                                <span className={cx('card-info-name')}>{bannerItemData.title}</span>
                                            )}
                                            
                                            {/* Artist/Publisher with links */}
                                            <div className={cx('card-info-artist')}>
                                                {item.type === 'track' ? (
                                                    // Multiple artists handling for tracks
                                                    item.data.artists && Array.isArray(item.data.artists) && item.data.artists.length > 0 ? (
                                                        <div className={cx('banner-artist-links-wrapper')}>
                                                            {item.data.artists.map((artist, artistIndex) => {
                                                                const artistId = artist.id || artist.artist_id;
                                                                return (
                                                                    <React.Fragment key={artistId || artistIndex}>
                                                                        {artistId ? (
                                                                            <Link 
                                                                                to={`/artist/profile/${artistId}`} 
                                                                                className={cx('banner-artist-link')}
                                                                                onClick={(e) => e.stopPropagation()}
                                                                            >
                                                                                <span>{artist.name || artist.artist_name}</span>
                                                                            </Link>
                                                                        ) : (
                                                                            <span>{artist.name || artist.artist_name}</span>
                                                                        )}
                                                                        {artistIndex < item.data.artists.length - 1 && (
                                                                            <span className={cx('banner-artist-separator')}>, </span>
                                                                        )}
                                                                    </React.Fragment>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        // Single artist fallback
                                                        item.data.artist_id ? (
                                                            <Link 
                                                                to={`/artist/profile/${item.data.artist_id}`} 
                                                                className={cx('banner-artist-link')}
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <span>{bannerItemData.artist}</span>
                                                            </Link>
                                                        ) : (
                                                            <span>{bannerItemData.artist}</span>
                                                        )
                                                    )
                                                ) : item.type === 'podcast' ? (
                                                    // Publisher link for podcasts
                                                    item.data.creator_id ? (
                                                        <Link 
                                                            to={`/creator/profile/${item.data.creator_id}`} 
                                                            className={cx('banner-artist-link')}
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <span>{bannerItemData.artist}</span>
                                                        </Link>
                                                    ) : (
                                                        <span>{bannerItemData.artist}</span>
                                                    )
                                                ) : (
                                                    <span>{bannerItemData.artist}</span>
                                                )}
                                            </div>
                                        </div>                                        <div className={cx('card-control')}>
                                            <button 
                                                className={cx('btn-control-menu', 'btn-hover-scale-1-1')}
                                                onClick={(e) => {
                                                    if (item.type !== 'default' && item.data) {
                                                        handleBannerControlMenuClick(e, item.data, item.type);
                                                    }
                                                }}
                                                disabled={item.type === 'default'}
                                            >
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-hidden="true"
                                                        viewBox="0 0 16 16"
                                                        width="16"
                                                        height="16"
                                                    >
                                                        <path d="M15 15H1v-1.5h14V15zm0-4.5H1V9h14v1.5zm-14-7A2.5 2.5 0 0 1 3.5 1h9a2.5 2.5 0 0 1 0 5h-9A2.5 2.5 0 0 1 1 3.5zm2.5-1a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9z"></path>
                                                    </svg>
                                                </span>
                                            </button>                                            <button 
                                                className={cx('btn-control-follow', 'btn-favorite', 'btn-hover-scale-1-1', {
                                                    'favorited': item.type === 'track' ? bannerFavoriteStatus.track : 
                                                               item.type === 'podcast' ? bannerFavoriteStatus.podcast : false,
                                                    'adding': item.type === 'track' ? bannerFavoriteAnimationState.track === 'adding' :
                                                            item.type === 'podcast' ? bannerFavoriteAnimationState.podcast === 'adding' : false,
                                                    'removing': item.type === 'track' ? bannerFavoriteAnimationState.track === 'removing' :
                                                              item.type === 'podcast' ? bannerFavoriteAnimationState.podcast === 'removing' : false,
                                                    'success': item.type === 'track' ? bannerFavoriteAnimationState.track === 'success' :
                                                             item.type === 'podcast' ? bannerFavoriteAnimationState.podcast === 'success' : false,
                                                    'error': item.type === 'track' ? bannerFavoriteAnimationState.track === 'error' :
                                                           item.type === 'podcast' ? bannerFavoriteAnimationState.podcast === 'error' : false
                                                })}
                                                onClick={() => {
                                                    if (item.type !== 'default' && item.type !== 'album' && item.data) {
                                                        
                                                        handleBannerFavoriteToggle(item.data, item.type);
                                                    }
                                                }}
                                                disabled={item.type === 'default' || item.type === 'album'}
                                            >
                                                <span>
                                                    {(item.type === 'track' ? bannerFavoriteStatus.track : 
                                                      item.type === 'podcast' ? bannerFavoriteStatus.podcast : false) ? (
                                                        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                                            <path d="M13.797 2.727a4.057 4.057 0 00-5.488-.253.558.558 0 01-.31.112.531.531 0 01-.311-.112 4.054 4.054 0 00-5.487.253c-.77.77-1.194 1.794-1.194 2.883s.424 2.113 1.168 2.855l4.462 5.223a1.791 1.791 0 002.726 0l4.435-5.195a4.052 4.052 0 001.195-2.883 4.057 4.057 0 00-1.196-2.883z" fill="#a073ff"></path>
                                                        </svg>
                                                    ) : (
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            strokeWidth={1.5}
                                                            stroke="currentColor"
                                                            width="16"
                                                            height="16"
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
                                            {bannerItemData.playable && (
                                                <PlayButton 
                                                    track={{
                                                        id: bannerItemData.track.track_id || bannerItemData.track.podcast_id || 'banner-track',
                                                        name: bannerItemData.title,
                                                        artist: bannerItemData.artist,
                                                        image: bannerItemData.image,
                                                        audio_url: bannerItemData.track.audio_url || '',
                                                        ...bannerItemData.track
                                                    }}
                                                    type={bannerItemData.type}
                                                    className={cx('btn-control-play', 'btn-play', 'btn-hover-scale-1-1')}
                                                    showBackground={true}
                                                    size="large"
                                                    onPlaylistAlbumPlay={bannerItemData.type === 'playlist' || bannerItemData.type === 'album' ? handlePlaylistAlbumPlay : undefined}
                                                />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            );
                        })}                    
                        </div>
                    <div className={cx('banner-nav')}>
                        {bannerLists.map((item, index) => (                            
                            <button
                                key={index}
                                onClick={() => {
                                    handleButtonBannerClick(index);
                                }}
                                className={
                                    index === bannerTransFormValue
                                        ? cx('btn-banner-nav', 'active')
                                        : cx('btn-banner-nav')
                                }
                            >
                                <span></span>
                            </button>
                        ))}
                    </div>
                        </>
                    )}
                </div>

                {/* Music sections with progressive loading */}
                <div className={cx('home-section-wrapper')}>
                    {[0, 1, 2, 3].map((sectionIndex) => {
                        const sectionData = getSectionData(sectionIndex);
                          
                        if (sectionData.isLoading) {
                            return (
                                <LoadingSection 
                                    key={`loading-${sectionIndex}`}
                                    title={sectionData.title}
                                    type="cards"
                                    count={6}
                                />
                            );                        }
                          
                        if (sectionData.songs.length > 0) {                            
                            return (                                
                                <ScrollableTrackSection 
                                    key={sectionIndex}
                                    title={sectionData.title} 
                                    className={cx('section-container')}
                                    showSeeAll={sectionData.hasMore}
                                    onSeeAll={() => {
                                        // This will be handled by Link component in ScrollableTrackSection
                                    }}
                                    seeAllLink={`/explore/${sectionData.category}`}
                                >
                                    {sectionData.songs.map((song, songIndex) => (
                                        <div
                                            className={cx('section-item-list--item')}
                                            key={`${sectionIndex}-${songIndex}`}
                                            onContextMenu={(e) => handleTrackRightClick(e, song)}
                                        >                                        
                                        <div className={cx('item-wrapper-image')}>
                                                {sectionIndex === 1 ? (
                                                    <Link to={`/artist/album/${song.id}`}>
                                                        <img src={song.image} alt={song.name} />
                                                    </Link>
                                                ) : sectionIndex === 2 ? (
                                                    <Link to={`/artist/playlist/${song.id}`}>
                                                        <img src={song.image} alt={song.name} />
                                                    </Link>
                                                ) : (
                                                    <img src={song.image} alt={song.name} />
                                                )}
                                            </div>                                            
                                            <div className={cx('item-wrapper-info')}>
                                                {sectionIndex === 1 ? (
                                                    <Link to={`/artist/album/${song.id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : sectionIndex === 2 ? (
                                                    <Link to={`/artist/playlist/${song.id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : (
                                                    <Link to={`/song/${song.track_id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>                                                
                                                )}                                                
                                                <div className={cx('item-wrapper-artist')}>
                                                    {renderMultipleArtistLinks(song)}
                                                </div>
                                            </div>                                            
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'flex-end',
                                                flexGrow: 1,
                                            }}>
                                                <PlayButton 
                                                track={song}
                                                type={song.type || song.content_type || "track"}
                                                className={cx('btn-hover-scale-1-1')}
                                                showBackground={true}
                                                size="normal"
                                                onPlaylistAlbumPlay={(song.type === 'playlist' || song.type === 'album') ? handlePlaylistAlbumPlay : undefined}
                                            />
                                            </div>
                                        </div>
                                    ))}
                                </ScrollableTrackSection>
                            );
                        }
                        
                        
                        return null;
                    })}
                </div>
                  {/* Podcast section with loading */}                
                  <div className={cx('podcast-section-wrapper')} style={{ padding: '0 30px' }}>
                    {loadingStates.podcasts ? (
                        <LoadingSection 
                            title="Podcasts"
                            type="podcast"
                            count={4}
                        />                    
                    ) : 
                    podcasts.length > 0 
                    ? 
                    (                        <div>                            <div className={cx('section-item-header')} style={{display: 'flex', justifyContent: 'space-between', padding: '0 10px'}}>
                                <div className={cx('section-item-title')}>
                                    <span>Podcasts</span>
                                </div>
                            </div>
                            <div className={cx('podcast-grid')}>
                                {podcasts.map((podcast, index) => (
                                    <div 
                                        className={cx('podcast-item')} 
                                        key={podcast.podcast_id}
                                        onContextMenu={(e) => handleTrackRightClick(e, podcast)}
                                    >
                                        {/* ...existing podcast content... */}
                                        <div className={cx('podcast-item-wrapper')}>
                                            <div className={cx('podcast-item-container')}>
                                                <div className={cx('podcast-item-header')}></div>                                                  <div
                                                    className={cx('podcast-item-content')}
                                                    style={{
                                                        backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.8)), url(${podcast.podcast_image_url || 'https://via.placeholder.com/300'})`,
                                                        backgroundSize: 'cover',
                                                        backgroundPosition: 'center',
                                                        backgroundRepeat: 'no-repeat'
                                                    }}
                                                    >
                                                    <div className={cx('podcast-item-backdrop')}></div>                                                    <div 
                                                        className={cx('podcast-item-content-wrapper', {
                                                            'force-hover': contextMenuOpenForPodcast === podcast.podcast_id,
                                                            'hover-active': podcastHoverStates[podcast.podcast_id]
                                                        })}
                                                        onMouseEnter={() => handlePodcastMouseEnter(podcast.podcast_id)}
                                                        onMouseLeave={() => handlePodcastMouseLeave(podcast.podcast_id)}
                                                    >                                                        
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
                                                                        {podcast.publisher_name}
                                                                    </span>
                                                                </Link>
                                                            </div>
                                                        </div>
                                                        <div className={cx('podcast-item-content-main')}>
                                                            <div className={cx('podcast-image')}>
                                                                <div className={cx('podcast-image-wrapper')}>
                                                                    <img
                                                                        src={podcast.podcast_image_url}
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
                                                            <div className={cx('podcast-item-footer-text')}>                                                                <span>
                                                                    <span className={cx('date-add')}>{new Date(podcast.release_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} </span>
                                                                    <span className={cx('duration')}>{Math.floor(podcast.duration / 60)} min {podcast.duration % 60}sec</span>
                                                                    {podcast.explicit == true && (
                                                                        <span className={cx('explicit-badge')}>E</span>
                                                                    )}
                                                                    <span className={cx('desc')}>{podcast.description}</span>
                                                                </span>
                                                            </div>                                                        
                                                            <div className={cx('podcast-item-footer-control')}>
                                                            <button 
                                                                className={cx('btn-more-option')}
                                                                onClick={(e) => handleTrackRightClick(e, podcast)}
                                                            >
                                                                <span>
                                                                    <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 24 24">
                                                                        <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"></path>
                                                                    </svg>
                                                                </span>
                                                            </button>
                                                            <button 
                                                                className={cx('btn-add-to-favorites', 'btn-favorite', {
                                                                    'favorited': podcastFavoriteStates[podcast.podcast_id] || false,
                                                                    'adding': podcastFavoriteAnimations[podcast.podcast_id] === 'adding',
                                                                    'removing': podcastFavoriteAnimations[podcast.podcast_id] === 'removing', 
                                                                    'success': podcastFavoriteAnimations[podcast.podcast_id] === 'success',
                                                                    'error': podcastFavoriteAnimations[podcast.podcast_id] === 'error'
                                                                })}
                                                                onClick={() => handlePodcastFavoriteToggle(podcast)}
                                                            >
                                                                <span>
                                                                    {podcastFavoriteStates[podcast.podcast_id] ? (
                                                                        <svg viewBox="0 0 16 16" width="32" height="32" fill="currentColor">
                                                                            <path d="M13.797 2.727a4.057 4.057 0 00-5.488-.253.558.558 0 01-.31.112.531.531 0 01-.311-.112 4.054 4.054 0 00-5.487.253c-.77.77-1.194 1.794-1.194 2.883s.424 2.113 1.168 2.855l4.462 5.223a1.791 1.791 0 002.726 0l4.435-5.195a4.052 4.052 0 001.195-2.883 4.057 4.057 0 00-1.196-2.883z" fill="#a073ff"></path>
                                                                        </svg>
                                                                    ) : (
                                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="32" height="32" strokeWidth="2">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path>
                                                                        </svg>
                                                                    )}
                                                                </span>
                                                            </button>
                                                            <PlayButton
                                                                track={podcast}
                                                                type="podcast"
                                                                className={cx('btn-play-music')}
                                                                showBackground={true}
                                                                size="normal"
                                                            />
                                                        </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}                            
                                </div>
                        </div>
                    ) : null}
                </div>
            </content>              {/* Context Menu */}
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

            {/* Banner Context Menu */}
            {bannerContextMenu.visible && createPortal(
                <TrackContextMenu
                    track={bannerContextMenu.track}
                    position={bannerContextMenu.position}
                    onClose={closeBannerContextMenu}
                />,
                document.body
            )}
        </div>
    );
}

export default Home;
