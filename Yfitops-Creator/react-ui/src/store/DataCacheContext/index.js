import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const DataCacheContext = createContext();

export const useDataCache = () => {
    const context = useContext(DataCacheContext);
    if (!context) {
        throw new Error('useDataCache must be used within a DataCacheProvider');
    }
    return context;
};

export const DataCacheProvider = ({ children }) => {      const [homeData, setHomeData] = useState({
        newReleases: [],
        popularTracks: [],
        podcasts: [],
        featuredAlbums: [],
        popularArtistPlaylists: [],
        popularArtists: [],
        isLoaded: false,
        isLoading: false
    });    const [musicPageData, setMusicPageData] = useState({
        newReleases: [],
        popularTracks: [],
        featuredAlbums: [],
        popularArtistPlaylists: [],
        recentlyPlayed: [], // Add recently played tracks
        topArtists: [], // Add top artists
        topArtistsMeta: {}, // Add top artists meta for "See All" logic
        moreFromArtist: [], // Add more from artist content
        moreFromArtistData: null, // Store artist info
        moreFromArtistMeta: {}, // Store meta info for "See All" logic
        moreFromArtistLastUpdate: null, // Store timestamp of last update
        trendingTracks: [], // Add trending tracks
        trendingMeta: {}, // Store trending meta info
        recommendedTracks: [], // Add recommended tracks
        recommendedMeta: {}, // Store recommendation meta info
        recommendedLastUpdate: null, // Store timestamp of last update
        isLoaded: false,
        isLoading: false
    });

    const [podcastData, setPodcastData] = useState({
        podcasts: [],
        isLoaded: false,
        isLoading: false
    });

    // Thêm banner data vào cache
    const [bannerData, setBannerData] = useState({
        track: null,
        podcast: null,
        album: null,
        isLoaded: false,
        isLoading: false
    });    const clearHomeData = useCallback(() => {
        setHomeData({
            newReleases: [],
            popularTracks: [],
            podcasts: [],
            featuredAlbums: [],
            popularArtistPlaylists: [],
            popularArtists: [],
            isLoaded: false,
            isLoading: false
        });
    }, []);    const clearMusicPageData = useCallback(() => {
        setMusicPageData({
            newReleases: [],
            popularTracks: [],
            featuredAlbums: [],
            popularArtistPlaylists: [],
            recentlyPlayed: [], // Add recently played to clear function
            topArtists: [], // Add top artists to clear function
            topArtistsMeta: {}, // Add top artists meta to clear function
            moreFromArtist: [], // Add more from artist to clear function
            moreFromArtistData: null, // Add artist data to clear function
            moreFromArtistMeta: {}, // Add meta to clear function
            moreFromArtistLastUpdate: null, // Add timestamp to clear function
            trendingTracks: [], // Add trending tracks to clear function
            trendingMeta: {}, // Add trending meta to clear function
            recommendedTracks: [], // Add recommended tracks to clear function
            recommendedMeta: {}, // Add recommended meta to clear function
            recommendedLastUpdate: null, // Add timestamp to clear function
            isLoaded: false,
            isLoading: false
        });
    }, []);

    const clearPodcastData = useCallback(() => {
        setPodcastData({
            podcasts: [],
            isLoaded: false,
            isLoading: false
        });
    }, []);

    // Thêm hàm xóa dữ liệu banner
    const clearBannerData = useCallback(() => {
        setBannerData({
            track: null,
            podcast: null,
            album: null,
            isLoaded: false,
            isLoading: false
        });
    }, []);    const clearAllCache = useCallback(() => {
        clearHomeData();
        clearMusicPageData();
        clearPodcastData();
        clearBannerData(); // Xóa dữ liệu banner khi xóa cache toàn bộ
    }, [clearHomeData, clearMusicPageData, clearPodcastData, clearBannerData]);

    // New function to update a single podcast's favorite status without clearing the entire cache
    const updatePodcastFavoriteStatus = useCallback((podcastId, isFavorited) => {
        if (!podcastData.isLoaded || !podcastData.podcasts.length) return;

        setPodcastData(prevData => {
            // Create a new array with the updated podcast
            const updatedPodcasts = prevData.podcasts.map(podcast => {
                if (podcast.podcast_id === podcastId) {
                    // Only update the podcast that matches the ID
                    return { ...podcast, is_favorited: isFavorited };
                }
                return podcast;
            });

            // Return new state with updated podcasts array
            return {
                ...prevData,
                podcasts: updatedPodcasts
            };
        });
    }, [podcastData.isLoaded, podcastData.podcasts]);

    // Function to refresh recently played tracks
    const refreshRecentlyPlayed = useCallback(() => {
        if (musicPageData.isLoaded) {
            setMusicPageData(prev => ({
                ...prev,
                recentlyPlayed: [],
                isLoaded: false // This will trigger a refetch
            }));
        }
    }, [musicPageData.isLoaded]);

    // Listen for playlist updates and selectively invalidate cache
    useEffect(() => {
        const handlePlaylistUpdate = (event) => {
            const { detail } = event;
            
            if (!detail) return;            if (detail.playlistType === 'favorites') {
                // Only invalidate if we have cached data to avoid unnecessary refetches
                if (homeData.isLoaded) {
                    clearHomeData();
                }
                if (musicPageData.isLoaded) {
                    clearMusicPageData();
                }
                
                // If it's a podcast favorites update, update just that podcast instead of clearing the entire cache
                if (detail.contentType === 'podcast' && podcastData.isLoaded) {
                    const podcastId = detail.contentId;
                    const isFavorited = detail.action === 'add';
                    updatePodcastFavoriteStatus(podcastId, isFavorited);
                }
            }
        };

        // Listen for favorite status changes from other components
        const handleFavoriteStatusChanged = (event) => {
            const { detail } = event;
            
            if (!detail || detail.contentType !== 'podcast') return;
            
            
            if (podcastData.isLoaded) {
                updatePodcastFavoriteStatus(detail.contentId, detail.isFavorited);
            }
        };

        // Listen for user login/logout events that should clear all cache
        const handleAuthChange = () => {
            clearAllCache();
        };

        // Listen for recently played updates
        const handleRecentlyPlayedUpdate = () => {
            refreshRecentlyPlayed();
        };

        // Add event listeners
        window.addEventListener('playlistUpdated', handlePlaylistUpdate);
        window.addEventListener('favoriteStatusChanged', handleFavoriteStatusChanged);
        window.addEventListener('userLoggedOut', handleAuthChange);
        window.addEventListener('userLoggedIn', handleAuthChange);
        window.addEventListener('recentlyPlayedUpdated', handleRecentlyPlayedUpdate);

        return () => {
            window.removeEventListener('playlistUpdated', handlePlaylistUpdate);
            window.removeEventListener('favoriteStatusChanged', handleFavoriteStatusChanged);
            window.removeEventListener('userLoggedOut', handleAuthChange);
            window.removeEventListener('userLoggedIn', handleAuthChange);
            window.removeEventListener('recentlyPlayedUpdated', handleRecentlyPlayedUpdate);
        };
    }, [homeData.isLoaded, musicPageData.isLoaded, podcastData.isLoaded, clearHomeData, clearMusicPageData, updatePodcastFavoriteStatus, clearAllCache]);

    const value = {
        homeData,
        setHomeData,
        musicPageData,
        setMusicPageData,
        podcastData,
        setPodcastData,
        bannerData, // Thêm bannerData vào context value
        setBannerData, // Thêm setBannerData vào context value
        clearHomeData,
        clearMusicPageData,        clearPodcastData,
        clearAllCache,
        updatePodcastFavoriteStatus,
        refreshRecentlyPlayed
    };

    return (
        <DataCacheContext.Provider value={value}>
            {children}
        </DataCacheContext.Provider>
    );
};

export default DataCacheContext;
