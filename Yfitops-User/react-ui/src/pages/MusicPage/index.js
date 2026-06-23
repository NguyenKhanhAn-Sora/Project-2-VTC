import styles from './MusicPage.module.scss';
import classNames from 'classnames/bind';
import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import {
    getNewReleases,
    getFeaturedAlbums,
    getPopularArtistPlaylists,
    getAllTracks,
    getPlaylistTracks,
    getAlbumById,
    getArtistPlaylistById,
    incrementAlbumListened,
    incrementArtistPlaylistListened,
    getRecentlyPlayedTracksSection,
    getTopArtistsForUser,
    getMoreFromFollowedArtist,
    getTrendingTracks,
    getRecommendationsForUser, // Add new import
} from '../../services/api.js';
import Context from '../../store/Context';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { useDataCache } from '../../store/DataCacheContext';
import LoadingSection from '../../components/LoadingSection';
import ScrollableTrackSection from '../../components/ScrollableTrackSection';
import PlayButton from '../../components/PlayButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import { createPortal } from 'react-dom';
import React from 'react';

function MusicPage() {
    const cx = classNames.bind(styles);
    const { addToQueue, addMultipleToQueue, play } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
    const { playlistUpdateCallback } = useContext(Context);
    const { musicPageData, setMusicPageData } = useDataCache(); // Get data from musicPageData context (separate from Home page)    
    const {
        newReleases,
        popularTracks,
        featuredAlbums,
        popularArtistPlaylists,
        recentlyPlayed,
        topArtists,
        moreFromArtist,
        moreFromArtistData,
        moreFromArtistMeta,
        trendingTracks,
        trendingMeta,
        recommendedTracks,
        recommendedMeta,
        isLoaded,
        isLoading,
    } = musicPageData;
    // Loading states
    const [loadingStates, setLoadingStates] = useState({
        recentlyPlayed: false,
        newReleases: false,
        featuredAlbums: false,
        popularPlaylists: false,
        popularTracks: false,
        topArtists: false,
        moreFromArtist: false,
        trendingTracks: false,
        recommended: false,
    });

    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
        sourceType: null,
        sourceId: null,
        sourceTitle: null,
        allTracks: null,
        hideIndividualQueue: false,
    }); // Load data functions (same logic as Home page)
    const fetchNewReleases = async () => {
        // Check current state instead of destructured value
        if (musicPageData.newReleases.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, newReleases: true }));
            const newReleasesResponse = await getNewReleases();
            let formattedNewReleases = [];

            if (newReleasesResponse.status === 'success') {
                formattedNewReleases = newReleasesResponse.data.map((track) => {
                    return {
                        id: track.track_id,
                        track_id: track.track_id,
                        name: track.title,
                        image:
                            track.trackimage_url ||
                            'https://via.placeholder.com/300?text=' + encodeURIComponent(track.title),
                        artist: track.artist_name || 'Unknown Artist',
                        artist_name: track.artist_name || 'Unknown Artist',
                        artist_id: track.artist_id,
                        artists: track.artists || [],
                        type: 'track',
                        content_type: 'track',
                        audio_url: track.audio_url,
                    };
                });
            }

            setMusicPageData((prev) => ({
                ...prev,
                newReleases: formattedNewReleases,
            }));
        } catch (error) {
            console.error('Error loading new releases:', error);
            setMusicPageData((prev) => ({
                ...prev,
                newReleases: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, newReleases: false }));
        }
    };

    const fetchFeaturedAlbums = async () => {
        if (musicPageData.featuredAlbums.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, featuredAlbums: true }));
            const response = await getFeaturedAlbums(10);
            let formattedAlbums = [];

            if (response.success && response.albums) {
                formattedAlbums = response.albums.map((album) => {
                    return {
                        id: album.id,
                        name: album.title,
                        image:
                            album.image_url ||
                            'https://via.placeholder.com/300?text=' + encodeURIComponent(album.title),
                        artist: album.artist_name || 'Unknown Artist',
                        artist_name: album.artist_name || 'Unknown Artist',
                        artist_id: album.artist_id,
                        artists: album.artists || [],
                        type: 'album',
                        content_type: 'album',
                        total_tracks: album.total_tracks || 0,
                        total_duration: album.total_duration || 0,
                        created_at: album.created_at,
                    };
                });
            }

            setMusicPageData((prev) => ({
                ...prev,
                featuredAlbums: formattedAlbums,
            }));
        } catch (error) {
            console.error('Error loading featured albums:', error);
            setMusicPageData((prev) => ({
                ...prev,
                featuredAlbums: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, featuredAlbums: false }));
        }
    };

    const fetchPopularPlaylists = async () => {
        if (musicPageData.popularArtistPlaylists.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, popularPlaylists: true }));
            const response = await getPopularArtistPlaylists(10);
            let formattedPlaylists = [];

            if (response.success && response.playlists) {
                formattedPlaylists = response.playlists.map((playlist) => {
                    return {
                        id: playlist.id,
                        name: playlist.title,
                        image:
                            playlist.image_url ||
                            'https://via.placeholder.com/300?text=' + encodeURIComponent(playlist.title),
                        artist: playlist.artist_name || 'Unknown Artist',
                        artist_name: playlist.artist_name || 'Unknown Artist',
                        artist_id: playlist.artist_id,
                        artists: playlist.artists || [],
                        type: 'playlist',
                        content_type: 'playlist',
                        total_tracks: playlist.total_tracks || 0,
                        total_duration: playlist.total_duration || 0,
                        created_at: playlist.created_at,
                    };
                });
            }

            setMusicPageData((prev) => ({
                ...prev,
                popularArtistPlaylists: formattedPlaylists,
            }));
        } catch (error) {
            console.error('Error loading popular playlists:', error);
            setMusicPageData((prev) => ({
                ...prev,
                popularArtistPlaylists: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, popularPlaylists: false }));
        }
    };

    const fetchPopularTracks = async () => {
        if (musicPageData.popularTracks.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, popularTracks: true }));
            const response = await getAllTracks();
            let formattedTracks = [];

            if (response.status === 'success') {
                const shuffled = [...response.data].sort(() => 0.5 - Math.random());
                formattedTracks = shuffled.slice(0, 10).map((track) => ({
                    id: track.track_id,
                    track_id: track.track_id,
                    name: track.title,
                    image:
                        track.trackimage_url ||
                        'https://via.placeholder.com/300?text=' + encodeURIComponent(track.title),
                    artist: track.artist_name || 'Unknown Artist',
                    artist_name: track.artist_name || 'Unknown Artist',
                    artist_id: track.artist_id,
                    artists: track.artists || [],
                    type: 'track',
                    content_type: 'track',
                    audio_url: track.audio_url,
                }));
            }

            setMusicPageData((prev) => ({
                ...prev,
                popularTracks: formattedTracks,
            }));
        } catch (error) {
            console.error('Error loading popular tracks:', error);
            setMusicPageData((prev) => ({
                ...prev,
                popularTracks: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, popularTracks: false }));
        }
    };
    const fetchRecentlyPlayed = async () => {
        if (musicPageData.recentlyPlayed.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, recentlyPlayed: true }));
            const response = await getRecentlyPlayedTracksSection(10); // Use new optimized endpoint
            let formattedTracks = [];

            if (response.status === 'success' && response.data) {
                // Data is already formatted from backend
                formattedTracks = response.data;
            }

            setMusicPageData((prev) => ({
                ...prev,
                recentlyPlayed: formattedTracks,
            }));
        } catch (error) {
            console.error('Error loading recently played tracks:', error);
            setMusicPageData((prev) => ({
                ...prev,
                recentlyPlayed: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, recentlyPlayed: false }));
        }
    };

    const fetchTopArtists = async () => {
        if (musicPageData.topArtists.length > 0) return;

        try {
            setLoadingStates((prev) => ({ ...prev, topArtists: true }));
            const response = await getTopArtistsForUser(10); // Limit to 10 items
            let formattedArtists = [];

            if (response.status === 'success' && response.data) {
                // Data is already formatted from backend
                formattedArtists = response.data;
            }

            setMusicPageData((prev) => ({
                ...prev,
                topArtists: formattedArtists,
                topArtistsMeta: response.meta || {}, // Store meta for "See All" button logic
            }));
        } catch (error) {
            console.error('Error loading top artists:', error);
            setMusicPageData((prev) => ({
                ...prev,
                topArtists: [],
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, topArtists: false }));
        }
    };    const fetchMoreFromArtist = async () => {
        // Check if we already have data and it's still fresh (30 minutes)
        const now = Date.now();
        const thirtyMinutes = 30 * 60 * 1000;
        
        if (musicPageData.moreFromArtist.length > 0 && 
            musicPageData.moreFromArtistLastUpdate && 
            (now - musicPageData.moreFromArtistLastUpdate) < thirtyMinutes) {
            return; // Use cached data
        }

        try {
            setLoadingStates((prev) => ({ ...prev, moreFromArtist: true }));
            const response = await getMoreFromFollowedArtist(10); // Limit to 10 items
            let formattedItems = [];
            let artistData = null;
            let metaData = {};            if (response.status === 'success') {
                formattedItems = response.data || [];
                artistData = response.artist;
                metaData = response.meta || {};

                // Format items to ensure consistency
                formattedItems = formattedItems.map((item) => ({
                    ...item,
                    track_id: item.type === 'track' ? item.id : undefined,
                    podcast_id: item.type === 'podcast' ? item.id : undefined,
                    // Ensure proper image fallback
                    image: item.image || `https://via.placeholder.com/300?text=${encodeURIComponent(item.name)}`,
                }));
            }

            setMusicPageData((prev) => ({
                ...prev,
                moreFromArtist: formattedItems,
                moreFromArtistData: artistData,
                moreFromArtistMeta: metaData,
                moreFromArtistLastUpdate: now,
            }));        } catch (error) {
            console.error('Error loading more from artist:', error);
            console.error('Error details:', error.response?.data);
            
            setMusicPageData((prev) => ({
                ...prev,
                moreFromArtist: [],
                moreFromArtistData: null,
                moreFromArtistMeta: {},
                moreFromArtistLastUpdate: null,
            }));
        } finally {
            setLoadingStates((prev) => ({ ...prev, moreFromArtist: false }));
        }
    };    const fetchTrending = async () => {
        if (musicPageData.trendingTracks.length > 0) return;
        
        try {
            setLoadingStates(prev => ({ ...prev, trendingTracks: true }));
            const response = await getTrendingTracks(10, 24); // Get 10 trending tracks from last 24 hours
            
            let formattedTracks = [];
            let metaData = {};
            
            if (response.status === 'success') {
                formattedTracks = response.data || [];
                metaData = response.meta || {};
                
                // Format tracks to ensure consistency with other sections
                formattedTracks = formattedTracks.map(track => ({
                    ...track,
                    // Ensure all required fields for track items
                    track_id: track.track_id || track.id,
                    image: track.image || track.trackimage_url,
                    name: track.name || track.title,
                    // Add trending badge
                    is_trending: true,
                    trending_rank: track.trending_score || 0
                }));
            } else {
                return;
            }

            setMusicPageData(prev => ({
                ...prev,
                trendingTracks: formattedTracks,
                trendingMeta: metaData
            }));
        } catch (error) {
            console.error('Error loading trending tracks:', error);
            setMusicPageData(prev => ({
                ...prev,
                trendingTracks: [],
                trendingMeta: {}
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, trendingTracks: false }));
        }
    };    // Fetch recommended tracks
    const fetchRecommended = async () => {
        
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        
        if (musicPageData.recommendedTracks.length > 0 && 
            musicPageData.recommendedLastUpdate && 
            (now - musicPageData.recommendedLastUpdate) < oneHour) {
            return; // Use cached data
        }

        try {
            setLoadingStates(prev => ({ ...prev, recommended: true }));
            const response = await getRecommendationsForUser(10); // Get 10 recommended tracks
            
            
            let formattedTracks = [];
            let metaData = {};
            
            if (response.status === 'success') {
                formattedTracks = response.data || [];
                metaData = response.meta || {};
                                
                // Format tracks to ensure consistency with other sections
                formattedTracks = formattedTracks.map(track => ({
                    ...track,
                    // Ensure all required fields for track items
                    track_id: track.track_id || track.id,
                    image: track.image || track.trackimage_url,
                    name: track.name || track.title,
                    // Add recommendation metadata
                    is_recommended: true,
                    recommendation_reason: track.recommendation_reason || 'Personalized for you'
                }));
                
            } else {
                return;
            }

            setMusicPageData(prev => ({
                ...prev,
                recommendedTracks: formattedTracks,
                recommendedMeta: metaData,
                recommendedLastUpdate: now,
            }));
            
        } catch (error) {
            setMusicPageData(prev => ({
                ...prev,
                recommendedTracks: [],
                recommendedMeta: {},
                recommendedLastUpdate: null,
            }));
        } finally {
            setLoadingStates(prev => ({ ...prev, recommended: false }));
        }
    };

// Load all data on component mount
    useEffect(() => {
        if (!isLogin) {
            return;
        }

        // If data is already loaded, don't fetch again
        if (isLoaded) {
            return;
        }

        // Mark as loading
        setMusicPageData((prev) => ({ ...prev, isLoading: true }));

        // Load data progressively
        fetchNewReleases();

        const timer1 = setTimeout(() => {
            fetchPopularTracks();
        }, 300);

        const timer2 = setTimeout(() => {
            fetchFeaturedAlbums();
        }, 600);

        const timer3 = setTimeout(() => {
            fetchPopularPlaylists();
        }, 900);

        const timer4 = setTimeout(() => {
            fetchRecentlyPlayed();
        }, 1200);

        const timer5 = setTimeout(() => {
            fetchRecommended(); // Move recommended to load early (position 1)
        }, 1500);

        const timer6 = setTimeout(() => {
            fetchTopArtists();
        }, 1800);

        const timer7 = setTimeout(() => {
            fetchMoreFromArtist();
        }, 2100);

        const timer8 = setTimeout(() => {
            fetchTrending();
        }, 2400);

        // Mark as loaded after all data is fetched
        const finalTimer = setTimeout(() => {
            setMusicPageData((prev) => ({ ...prev, isLoaded: true, isLoading: false }));
        }, 2700);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
            clearTimeout(timer4);
            clearTimeout(timer5);
            clearTimeout(timer6);
            clearTimeout(timer7);
            clearTimeout(timer8);
            clearTimeout(finalTimer);
        };
    }, [isLogin, isLoaded]);

    // Handle playlist/album play    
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
                    const response = await getPlaylistTracks(item.id);
                    if (response.status === 'success') {
                        tracks = response.data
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
            } else if (itemType === 'album') {
                // Increment listened count for album
                await incrementAlbumListened(item.id);
                
                const response = await getAlbumById(item.id);
                if (response.success && response.album && response.album.tracks) {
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

    // Handle track right click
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
                    allTracks: [],
                };
                const isArtistPlaylist = itemType === 'playlist' && !!item.artist_id;

                if (itemType === 'playlist') {
                    if (isArtistPlaylist) {
                        const response = await getArtistPlaylistById(item.id);
                        if (response.status === 'success' && response.data && response.data.tracks) {
                            tracks = response.data.tracks;
                        }
                    } else {
                        const response = await getPlaylistTracks(item.id);
                        if (response.status === 'success') {
                            tracks = response.data;
                        }
                    }                } else if (itemType === 'album') {
                    const response = await getAlbumById(item.id);
                    if (response.success && response.album && response.album.tracks) {
                        tracks = response.album.tracks;
                    }
                }

                sourceData.allTracks = tracks;

                setContextMenu({
                    visible: true,
                    position: { x: e.clientX, y: e.clientY },
                    track: item,
                    sourceType: sourceData.sourceType,
                    sourceId: sourceData.sourceId,
                    sourceTitle: sourceData.sourceTitle,
                    allTracks: sourceData.allTracks,
                    hideIndividualQueue: true,
                });
            } catch (error) {
                console.error('Error loading tracks for context menu:', error);
            }
        } else {
            setContextMenu({
                visible: true,
                position: { x: e.clientX, y: e.clientY },
                track: item,
                sourceType: null,
                sourceId: null,
                sourceTitle: null,
                allTracks: null,
                hideIndividualQueue: false,
            });
        }
    }; // Render multiple artist links (same as Home)
    const renderMultipleArtistLinks = (song, sectionIndex = null) => {
        // For popular playlists (section 3), show single artist link to profile
        if (sectionIndex === 3) {
            const artistId = song.artist_id;
            const artistName = song.artist_name || song.artist || 'Unknown Artist';

            if (artistId) {
                return (
                    <Link to={`/artist/profile/${artistId}`} className={cx('artist-link')}>
                        {artistName}
                    </Link>
                );
            }
            return artistName;
        }        // For "More from Artist" section (section 6), handle different content types
        if (sectionIndex === 6) {
            if (song.type === 'track') {
                // For tracks, handle multiple artists like other sections
                if (!song.artists || song.artists.length === 0) {
                    return song.artist_name || song.artist || 'Unknown Artist';
                }                return song.artists.map((artist, index) => (
                    <React.Fragment key={artist.id || index}>
                        <Link to={`/artist/profile/${artist.id}`} className={cx('artist-link')}>
                            {artist.name}
                        </Link>
                        {index < song.artists.length - 1 && <span>, </span>}
                    </React.Fragment>
                ));
            } else if (song.type === 'album' || song.type === 'playlist') {
                // For albums/playlists, show artist name without link (already handled in title)
                const artistName = song.artist_name || song.artist || 'Unknown Artist';
                const artistId = song.artist_id;
                
                if (artistId) {
                    return (
                        <Link to={`/artist/profile/${artistId}`} className={cx('artist-link')}>
                            {artistName}
                        </Link>
                    );
                }
                return artistName;
            }
            return song.artist_name || song.artist || 'Unknown Artist';
        }

        // For other sections, handle multiple artists as before
        if (!song.artists || song.artists.length === 0) {
            return song.artist_name || song.artist || 'Unknown Artist';
        }        return song.artists.map((artist, index) => (
            <React.Fragment key={artist.id || index}>
                <Link to={`/artist/profile/${artist.id}`} className={cx('artist-link')}>
                    {artist.name}
                </Link>
                {index < song.artists.length - 1 && <span>, </span>}
            </React.Fragment>
        ));
    }; // Get section data
    const getSectionData = (index) => {
        const data = (() => {
            switch (index) {
                case 0:
                    return {
                        title: 'Your Recently Played',
                        songs: recentlyPlayed,
                        isLoading: loadingStates.recentlyPlayed,
                        category: 'recently-played',
                    };
                case 1:
                    return {
                        title: '🎵 Recommended for You',
                        songs: recommendedTracks,
                        isLoading: loadingStates.recommended,
                        category: 'recommended',
                        showSeeAll: false, // Personal recommendations don't need "See All"
                    };
                case 2:
                    return {
                        title: 'New Releases',
                        songs: newReleases,
                        isLoading: loadingStates.newReleases,
                        category: 'new-releases',
                    };
                case 3:
                    return {
                        title: 'Featured Albums',
                        songs: featuredAlbums,
                        isLoading: loadingStates.featuredAlbums,
                        category: 'featured-albums',
                    };
                case 4:
                    return {
                        title: 'Popular Playlists',
                        songs: popularArtistPlaylists,
                        isLoading: loadingStates.popularPlaylists,
                        category: 'popular-playlists',
                    };
                case 5:
                    return {
                        title: 'Popular Tracks',
                        songs: popularTracks,
                        isLoading: loadingStates.popularTracks,
                        category: 'popular-tracks',
                    };
                case 6:
                    return {
                        title: 'Top Artists',
                        songs: topArtists,
                        isLoading: loadingStates.topArtists,
                        category: 'top-artists',
                        showSeeAll: musicPageData.topArtistsMeta?.has_more || false,
                    };                
                case 7:
                    return {
                        title: moreFromArtistData ? `More from ${moreFromArtistData.name}` : 'More from Artist',
                        songs: moreFromArtist,
                        isLoading: loadingStates.moreFromArtist,
                        category: 'more-from-artist',
                        showSeeAll: musicPageData.moreFromArtistMeta?.has_more || false,
                    };
                case 8:
                    return {
                        title: '🔥 Trending Now',
                        songs: trendingTracks,
                        isLoading: loadingStates.trendingTracks,
                        category: 'trending',
                        showSeeAll: false, // No see all for trending as it's time-sensitive
                    };
                default:
                    return { title: '', songs: [], isLoading: false, category: '' };
            }
        })();

        return data;
    };
    return (
        <div className={cx('music-page--root')}>
            <content>
                {' '}
                <div className={cx('sections-container')} style={{ padding: '20px 30px' }}>
                    {' '}                      {/* Music sections with progressive loading (same as Home) */}
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((sectionIndex) => {
                        const sectionData = getSectionData(sectionIndex);

                        if (sectionData.isLoading) {
                            return (
                                <LoadingSection
                                    key={`loading-${sectionIndex}`}
                                    title={sectionData.title}
                                    type="cards"
                                    count={6}
                                />
                            );
                        }

                        if (sectionData.songs.length > 0) {
                            return (
                                <ScrollableTrackSection
                                    key={sectionIndex}
                                    title={sectionData.title}                                    
                                    className={cx('section-container', {
                                        'top-artists-section': sectionIndex === 6,
                                        'more-from-artist-section': sectionIndex === 7,
                                        'trending-section': sectionIndex === 8,
                                        'recommended-section': sectionIndex === 1
                                    })}
                                    showSeeAll={
                                        sectionIndex === 0
                                            ? false // No "See All" for recently played
                                            : sectionIndex === 6
                                            ? sectionData.showSeeAll || false // Custom logic for Top Artists
                                            : sectionIndex === 7
                                            ? sectionData.showSeeAll || false // Custom logic for More from Artist
                                            : sectionData.songs.length > 5 // Default logic for other sections
                                    }
                                    seeAllLink={
                                        sectionIndex === 0
                                            ? undefined // No link for recently played
                                            : sectionIndex === 7
                                            ? moreFromArtistData
                                                ? `/artist/profile/${moreFromArtistData.artist_id}`
                                                : undefined // Link to artist profile for More from Artist
                                            : `/explore/${sectionData.category}` // Default link for other sections
                                    }
                                >
                                    {sectionData.songs.map((song, songIndex) => (                                        
                                        <div
                                            className={cx('section-item-list--item')}
                                            key={`${sectionIndex}-${songIndex}`}
                                            onContextMenu={(e) => handleTrackRightClick(e, song)}
                                            data-content-type={
                                                sectionIndex === 7 ? song.type || song.content_type :
                                                sectionIndex === 8 ? 'track' : // Trending only has tracks
                                                sectionIndex === 1 ? 'track' : // Recommended only has tracks
                                                undefined
                                            }
                                        >
                                            <div className={cx('item-wrapper-image')}>
                                                {sectionIndex === 2 ? (
                                                    <Link to={`/artist/album/${song.id}`}>
                                                        <img src={song.image} alt={song.name} />
                                                    </Link>
                                                ) : sectionIndex === 3 ? (
                                                    <Link to={`/artist/playlist/${song.id}`}>
                                                        <img src={song.image} alt={song.name} />
                                                    </Link>
                                                ) : sectionIndex === 6 ? (
                                                    <Link to={`/artist/profile/${song.artist_id}`}>
                                                        <img
                                                            src={song.image}
                                                            alt={song.name}
                                                            style={{ borderRadius: '50%' }} // Circular avatar for artists
                                                        />
                                                    </Link>
                                                ) : sectionIndex === 7 ? (
                                                    // Handle different content types for "More from Artist" section
                                                    song.type === 'album' ? (
                                                        <Link to={`/artist/album/${song.id}`}>
                                                            <img src={song.image} alt={song.name} />
                                                        </Link>
                                                    ) : song.type === 'playlist' ? (
                                                        <Link to={`/artist/playlist/${song.id}`}>
                                                            <img src={song.image} alt={song.name} />
                                                        </Link>
                                                    ) : song.type === 'track' ? (
                                                        <img src={song.image} alt={song.name} />
                                                    ) : (
                                                        <img src={song.image} alt={song.name} />
                                                    )
                                                ) : (
                                                    <img src={song.image} alt={song.name} />
                                                )}
                                            </div>

                                            <div className={cx('item-wrapper-info')}>
                                                {sectionIndex === 2 ? (
                                                    <Link to={`/artist/album/${song.id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : sectionIndex === 3 ? (
                                                    <Link to={`/artist/playlist/${song.id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : sectionIndex === 6 ? (
                                                    <Link to={`/artist/profile/${song.artist_id}`}>
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : sectionIndex === 7 ? (
                                                    // Handle different content types for "More from Artist" section
                                                    song.type === 'album' ? (
                                                        <Link to={`/artist/album/${song.id}`}>
                                                            <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                        </Link>
                                                    ) : song.type === 'playlist' ? (
                                                        <Link to={`/artist/playlist/${song.id}`}>
                                                            <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                        </Link>
                                                    ) : song.type === 'track' && (song.track_id || song.id) ? (
                                                        <Link to={`/song/${song.track_id || song.id}`}>
                                                            <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                        </Link>
                                                    ) : (
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    )                                                ) : (sectionIndex === 0 || sectionIndex === 1 || sectionIndex === 2 || sectionIndex === 5 || sectionIndex === 8) &&
                                                  (song.track_id || song.podcast_id) ? (
                                                    <Link
                                                        to={
                                                            song.content_type === 'podcast'
                                                                ? `/podcast/${song.podcast_id}`
                                                                : `/song/${song.track_id}`
                                                        }
                                                    >
                                                        <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                    </Link>
                                                ) : (
                                                    <div className={cx('item-wrapper-name')}>{song.name}</div>
                                                )}{' '}
                                                {sectionIndex !== 6 &&
                                                    sectionIndex !== 7 &&
                                                    sectionIndex !== 1 && ( // Don't show artist info for Top Artists, More from Artist, and Recommended sections
                                                        <div className={cx('item-wrapper-artist')}>
                                                            {renderMultipleArtistLinks(song, sectionIndex)}
                                                        </div>
                                                    )}
                                                {sectionIndex === 7 &&
                                                    song.type === 'track' && ( // Only show artist info for tracks in More from Artist section
                                                        <div className={cx('item-wrapper-artist')}>
                                                            {renderMultipleArtistLinks(song, sectionIndex)}
                                                        </div>
                                                    )}
                                                {sectionIndex === 1 && ( // Show artist info for Recommended section (all tracks)
                                                    <div className={cx('item-wrapper-artist')}>
                                                        {renderMultipleArtistLinks(song, sectionIndex)}
                                                    </div>
                                                )}
                                            </div>
                                            {sectionIndex !== 6 && ( // Don't show play button for Top Artists section only
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'flex-end',
                                                        flexGrow: 1,
                                                    }}
                                                >
                                                    <PlayButton
                                                        track={song}
                                                        type={song.type || song.content_type || 'track'}
                                                        className={cx('btn-hover-scale-1-1')}
                                                        showBackground={true}
                                                        size="normal"
                                                        onPlaylistAlbumPlay={
                                                            song.type === 'playlist' || song.type === 'album'
                                                                ? handlePlaylistAlbumPlay
                                                                : undefined
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </ScrollableTrackSection>
                            );
                        }

                        return null;
                    })}
                </div>
            </content>

            {/* Context Menu */}
            {contextMenu.visible &&
                createPortal(
                    <TrackContextMenu
                        track={contextMenu.track}
                        position={contextMenu.position}
                        onClose={() => setContextMenu((prev) => ({ ...prev, visible: false }))}
                        sourceType={contextMenu.sourceType}
                        sourceId={contextMenu.sourceId}
                        sourceTitle={contextMenu.sourceTitle}
                        allTracks={contextMenu.allTracks}
                        hideIndividualQueue={contextMenu.hideIndividualQueue}
                    />,
                    document.body,
                )}
        </div>
    );
}

export default MusicPage;
