import styles from './BrowseTrack.module.scss';
import classNames from 'classnames/bind';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { 
    getGenreById, 
    getTracksByGenre, 
    getArtistPlaylistsByGenre,
    addToFavorites,
    removeFromFavorites,
    checkIfFavorited 
} from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import LoadingAnimation from '../../components/LoadingAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';
import PlayButton from '../../components/PlayButton';
import InlineNotification from '../../components/InlineNotification';

function BrowseTrack() {
    const cx = classNames.bind(styles);
    const { genreId } = useParams();
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    
    // States
    const [genre, setGenre] = useState(null);
    const [newReleases, setNewReleases] = useState([]);
    const [popularTracks, setPopularTracks] = useState([]);
    const [featuredTracks, setFeaturedTracks] = useState([]);
    const [bestEverTracks, setBestEverTracks] = useState([]);
    const [featuredPlaylists, setFeaturedPlaylists] = useState([]);
    
    // Loading states
    const [loadingGenre, setLoadingGenre] = useState(true);
    const [loadingStates, setLoadingStates] = useState({
        newReleases: true,
        popular: true,
        featured: true,
        bestEver: true,
        playlists: true
    });
    
    // Notification state
    const [showEmptyMessage, setShowEmptyMessage] = useState(false);
    const [emptyMessage, setEmptyMessage] = useState('');
    
    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        track: null
    });
    
    // Scroll references
    const scrollRefs = {
        newReleases: useRef(null),
        popular: useRef(null),
        featured: useRef(null),
        bestEver: useRef(null),
        playlists: useRef(null)
    };

    useEffect(() => {
        if (genreId) {
            fetchGenreData();
            fetchAllSections();
        }
    }, [genreId]);

    useEffect(() => {
        checkForEmptyResults();
    }, [loadingStates, newReleases, popularTracks, featuredTracks, bestEverTracks, featuredPlaylists, genre]);

    const fetchGenreData = async () => {
        try {
            setLoadingGenre(true);
            const response = await getGenreById(genreId);
            if (response.success && response.data) {
                setGenre(response.data);
            }
        } catch (error) {
            console.error('Error fetching genre:', error);
        } finally {
            setLoadingGenre(false);
        }
    };

    const fetchAllSections = async () => {
        await Promise.all([
            fetchNewReleases(),
            fetchPopularTracks(),
            fetchFeaturedTracks(),
            fetchBestEverTracks(),
            fetchFeaturedPlaylists()
        ]);
        
        // Check if all sections are empty after loading
        checkForEmptyResults();
    };

    const fetchNewReleases = async () => {
        try {
            setLoadingStates(prev => ({ ...prev, newReleases: true }));
            const response = await getTracksByGenre(genreId, 'new-release', 15);
            if (response.success && response.data) {
                setNewReleases(response.data);
            }
        } catch (error) {
            console.error('Error fetching new releases:', error);
        } finally {
            setLoadingStates(prev => ({ ...prev, newReleases: false }));
        }
    };

    const fetchPopularTracks = async () => {
        try {
            setLoadingStates(prev => ({ ...prev, popular: true }));
            const response = await getTracksByGenre(genreId, 'popular', 15);
            if (response.success && response.data) {
                setPopularTracks(response.data);
            }
        } catch (error) {
            console.error('Error fetching popular tracks:', error);
        } finally {
            setLoadingStates(prev => ({ ...prev, popular: false }));
        }
    };

    const fetchFeaturedTracks = async () => {
        try {
            setLoadingStates(prev => ({ ...prev, featured: true }));
            const response = await getTracksByGenre(genreId, 'featured', 15);
            if (response.success && response.data) {
                setFeaturedTracks(response.data);
            }
        } catch (error) {
            console.error('Error fetching featured tracks:', error);
        } finally {
            setLoadingStates(prev => ({ ...prev, featured: false }));
        }
    };

    const fetchBestEverTracks = async () => {
        try {
            setLoadingStates(prev => ({ ...prev, bestEver: true }));
            const response = await getTracksByGenre(genreId, 'best-ever', 15);
            if (response.success && response.data) {
                setBestEverTracks(response.data);
            }
        } catch (error) {
            console.error('Error fetching best ever tracks:', error);
        } finally {
            setLoadingStates(prev => ({ ...prev, bestEver: false }));
        }
    };

    const fetchFeaturedPlaylists = async () => {
        try {
            setLoadingStates(prev => ({ ...prev, playlists: true }));
            const response = await getArtistPlaylistsByGenre(genreId, 15);
            if (response.success && response.data) {
                setFeaturedPlaylists(response.data);
            }
        } catch (error) {
            console.error('Error fetching featured playlists:', error);
        } finally {
            setLoadingStates(prev => ({ ...prev, playlists: false }));
        }
    };

    const checkForEmptyResults = () => {
        const allLoadingComplete = Object.values(loadingStates).every(loading => !loading);
        
        if (allLoadingComplete) {
            const hasAnyTracks = newReleases.length > 0 || 
                               popularTracks.length > 0 || 
                               featuredTracks.length > 0 || 
                               bestEverTracks.length > 0 || 
                               featuredPlaylists.length > 0;
            
            if (!hasAnyTracks && genre) {
                setEmptyMessage(`Hiện tại không có tracks nào thuộc thể loại "${genre.name}". Hãy thử khám phá các thể loại khác nhé!`);
                setShowEmptyMessage(true);
            } else {
                setShowEmptyMessage(false);
            }
        }
    };

    // Handle track play
    const handleTrackPlay = (track) => {
        if (currentTrack && currentTrack.track_id === track.track_id) {
            togglePlay();
        } else {
            play(track);
        }
    };

    // Handle context menu
    const handleContextMenu = (e, track) => {
        e.preventDefault();
        e.stopPropagation();
        
        setContextMenu({
            visible: true,
            x: e.clientX,
            y: e.clientY,
            track: track
        });
    };

    const handleCloseContextMenu = () => {
        setContextMenu({
            visible: false,
            x: 0,
            y: 0,
            track: null
        });
    };

    // Scroll functions
    const scrollLeft = (sectionRef) => {
        if (sectionRef.current) {
            sectionRef.current.scrollBy({ left: -300, behavior: 'smooth' });
        }
    };

    const scrollRight = (sectionRef) => {
        if (sectionRef.current) {
            sectionRef.current.scrollBy({ left: 300, behavior: 'smooth' });
        }
    };

    // Render track item
    const renderTrackItem = (track) => (
        <div key={track.track_id} className={cx('track-item')}>
            <div className={cx('track-cover')} onClick={() => handleTrackPlay(track)}>
                <img 
                    src={track.trackimage_url} 
                    alt={track.title}
                    onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/300x300?text=Track';
                    }}
                />
                <div className={cx('track-overlay')}>
                    <PlayButton 
                        isPlaying={currentTrack?.track_id === track.track_id && isPlaying}
                        size="medium"
                    />
                </div>
            </div>
            <div className={cx('track-info')}>
                <h4 className={cx('track-title')}>{track.title}</h4>
                <p className={cx('track-artist')}>{track.artist_name}</p>
            </div>
            <div 
                className={cx('track-menu')}
                onClick={(e) => handleContextMenu(e, track)}
            >
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                </svg>
            </div>
        </div>
    );

    // Render playlist item
    const renderPlaylistItem = (playlist) => (
        <div key={playlist.playlist_id} className={cx('playlist-item')}>
            <div className={cx('playlist-cover')}>
                <img 
                    src={playlist.playlist_image_url} 
                    alt={playlist.title}
                    onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/300x300?text=Playlist';
                    }}
                />
                <div className={cx('playlist-overlay')}>
                    <PlayButton size="medium" />
                </div>
            </div>
            <div className={cx('playlist-info')}>
                <h4 className={cx('playlist-title')}>{playlist.title}</h4>
                <p className={cx('playlist-description')}>{playlist.description}</p>
            </div>
        </div>
    );

    // Render section - only render if loading or has items
    const renderSection = (title, items, sectionRef, isLoading, renderItem) => {
        // Don't render if not loading and no items
        if (!isLoading && items.length === 0) {
            return null;
        }
        
        return (
            <section className={cx('browse-section')}>
                <div className={cx('section-header')}>
                    <h2 className={cx('section-title')}>{title}</h2>
                    <div className={cx('section-controls')}>
                        <button 
                            className={cx('scroll-btn', 'scroll-left')}
                            onClick={() => scrollLeft(sectionRef)}
                            disabled={isLoading}
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
                            </svg>
                        </button>
                        <button 
                            className={cx('scroll-btn', 'scroll-right')}
                            onClick={() => scrollRight(sectionRef)}
                            disabled={isLoading}
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div className={cx('section-content')}>
                    <div className={cx('fade-overlay', 'fade-left')}></div>
                    <div className={cx('fade-overlay', 'fade-right')}></div>
                    <div className={cx('items-container')} ref={sectionRef}>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, index) => (
                                <div key={index} className={cx('item-skeleton')}>
                                    <div className={cx('skeleton-cover')}></div>
                                    <div className={cx('skeleton-info')}>
                                        <div className={cx('skeleton-title')}></div>
                                        <div className={cx('skeleton-subtitle')}></div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            items.map(renderItem)
                        )}
                    </div>
                </div>
            </section>
        );
    };

    if (loadingGenre) {
        return (
            <div className={cx('browse-track--root')}>
                <div className={cx('loading-container')}>
                    <LoadingAnimation />
                </div>
            </div>
        );
    }

    return (
        <div className={cx('browse-track--root')}>
            {/* Hero Section */}
            <div className={cx('hero-section')}>
                <div className={cx('hero-background')}>
                    <img src={genre?.genre_image_url} alt={genre?.name} />
                    <div className={cx('hero-overlay')}></div>
                </div>
                <div className={cx('hero-content')}>                    <div className={cx('hero-text')}>
                        <span className={cx('hero-label')}>Genre</span>
                        <h1 className={cx('hero-title')}>{genre?.name}</h1>
                        <p className={cx('hero-description')}>
                            Discover the best tracks in {genre?.name}
                        </p>
                        <div className={cx('hero-stats')}>
                            <span>
                                {(newReleases.length + popularTracks.length + featuredTracks.length + bestEverTracks.length)} tracks available
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Browse Sections */}
            <div className={cx('browse-container')}>
                {showEmptyMessage ? (
                    <InlineNotification
                        visible={true}
                        message={emptyMessage}
                        type="empty"
                    />
                ) : (
                    <>
                        {renderSection(
                            'New Releases', 
                            newReleases, 
                            scrollRefs.newReleases, 
                            loadingStates.newReleases, 
                            renderTrackItem
                        )}

                        {renderSection(
                            'Popular This Month', 
                            popularTracks, 
                            scrollRefs.popular, 
                            loadingStates.popular, 
                            renderTrackItem
                        )}

                        {renderSection(
                            'Featured This Week', 
                            featuredTracks, 
                            scrollRefs.featured, 
                            loadingStates.featured, 
                            renderTrackItem
                        )}

                        {renderSection(
                            'Best Ever', 
                            bestEverTracks, 
                            scrollRefs.bestEver, 
                            loadingStates.bestEver, 
                            renderTrackItem
                        )}

                        {renderSection(
                            'Playlist Featured', 
                            featuredPlaylists, 
                            scrollRefs.playlists, 
                            loadingStates.playlists, 
                            renderPlaylistItem
                        )}
                    </>
                )}
            </div>

            {/* Context Menu */}
            {contextMenu.visible && contextMenu.track && (
                <TrackContextMenu
                    track={contextMenu.track}
                    position={{ x: contextMenu.x, y: contextMenu.y }}
                    onClose={handleCloseContextMenu}
                />
            )}
        </div>
    );
}

export default BrowseTrack;
