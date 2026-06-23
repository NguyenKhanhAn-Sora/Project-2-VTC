import styles from './BrowsePodcast.module.scss';
import classNames from 'classnames/bind';
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getGenreById, getPodcastsByGenre } from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { useFavorite } from '../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';
import LoadingAnimation from '../../components/LoadingAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';

// Podcast Favorite Button Component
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

function BrowsePodcast() {
    const cx = classNames.bind(styles);
    const { genreId } = useParams();
    const navigate = useNavigate();
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
      // States
    const [genre, setGenre] = useState(null);
    const [podcasts, setPodcasts] = useState([]);
    const [loadingGenre, setLoadingGenre] = useState(true);
    const [loadingPodcasts, setLoadingPodcasts] = useState(true);
    const [error, setError] = useState(null);
    
    // Context menu and hover states
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null
    });
    
    // Track which podcast has context menu open for hover state maintenance
    const [contextMenuOpenForPodcast, setContextMenuOpenForPodcast] = useState(null);
    
    // Podcast hover states (using state instead of CSS :hover for better control)
    const [podcastHoverStates, setPodcastHoverStates] = useState({});    useEffect(() => {
        if (genreId) {
            fetchGenreData();
            fetchPodcasts();
        }
    }, [genreId]);

    const fetchGenreData = async () => {
        try {
            setLoadingGenre(true);
            const response = await getGenreById(genreId);
            if (response.success && response.data) {
                setGenre(response.data);
            } else {
                setError('Failed to load genre information');
            }
        } catch (error) {
            console.error('Error fetching genre:', error);
            setError('Failed to load genre information');
        } finally {
            setLoadingGenre(false);
        }
    };

    const fetchPodcasts = async () => {
        try {
            setLoadingPodcasts(true);
            const response = await getPodcastsByGenre(genreId, 50);
            if (response.success && response.data) {
                // Format podcast data to match PodcastPage format
                const formattedPodcasts = response.data.map(podcast => ({
                    ...podcast,
                    content_type: 'podcast',
                    type: 'podcast'
                }));
                setPodcasts(formattedPodcasts);
            } else {
                setError('Failed to load podcasts');
            }
        } catch (error) {
            console.error('Error fetching podcasts:', error);
            setError('Failed to load podcasts');
        } finally {
            setLoadingPodcasts(false);
        }
    };// Handle podcast play
    const handlePlayPodcast = (podcast) => {
        if (!isLogin) {
            promptLogin(null, 'podcast');
            return;
        }

        if (currentTrack && currentTrack.podcast_id === podcast.podcast_id && isPlaying) {
            togglePlay();
        } else {
            play(podcast, 'podcast');
        }
    };

    // Handle podcast click (navigate to podcast detail)
    const handlePodcastClick = (podcast) => {
        navigate(`/podcast/${podcast.podcast_id}`);
    };    // Handle context menu
    const handlePodcastRightClick = (e, podcast) => {
        e.preventDefault();
        e.stopPropagation();
        
        setContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: podcast
        });

        // Track which podcast has context menu open for hover state maintenance
        setContextMenuOpenForPodcast(podcast.podcast_id);
    };

    // Mouse event handlers for podcast items
    const handlePodcastMouseEnter = (podcastId) => {
        setPodcastHoverStates(prev => ({
            ...prev,
            [podcastId]: true
        }));
    };

    const handlePodcastMouseLeave = (podcastId) => {
        // Only clear hover state if context menu is not open for this podcast
        if (contextMenuOpenForPodcast !== podcastId) {
            setPodcastHoverStates(prev => ({
                ...prev,
                [podcastId]: false
            }));
        }
    };

    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null
        });

        // Clear the podcast hover state tracking and force clear hover state
        if (contextMenuOpenForPodcast !== null) {
            setPodcastHoverStates(prev => ({
                ...prev,
                [contextMenuOpenForPodcast]: false
            }));
            setContextMenuOpenForPodcast(null);
        }
    };

    // Function to handle more options button click
    const handleMoreOptionsClick = (e, podcast) => {
        e.preventDefault();
        e.stopPropagation();
        
        // Get the position of the button for proper menu placement
        const rect = e.currentTarget.getBoundingClientRect();
        
        setContextMenu({
            visible: true,
            position: { x: rect.left, y: rect.bottom + 5 },
            track: podcast,
        });

        // Track which podcast has context menu open for hover state maintenance
        setContextMenuOpenForPodcast(podcast.podcast_id);
    };// Format duration from seconds to minutes and seconds
    const formatDuration = (seconds) => {
        if (!seconds) return '';

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes} min ${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}sec`;
    };

    // Format date to readable format
    const formatDate = (dateString) => {
        if (!dateString) return '';

        const date = new Date(dateString);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();

        return `${month} ${year}`;
    };    // Function to create background style with gradient overlay (matches PodcastPage)
    const getBackgroundStyle = (imageUrl) => {
        return {
            backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.8)), url(${imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
        };
    };// Loading state
    if (loadingGenre) {
        return (
            <div className={cx('browse-podcast--root')}>
                <div className={cx('loading-container')}>
                    <LoadingAnimation text="Loading podcasts..." />
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className={cx('browse-podcast--root')}>
                <div className={cx('error-container')}>
                    <h2>Something went wrong</h2>
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>
                        Try Again
                    </button>
                </div>
            </div>
        );    }

    return (
        <div className={cx('browse-podcast--root')}>
            {/* Hero Section */}
            <div className={cx('hero-section')}>
                <div className={cx('hero-background')}>
                    <img src={genre?.genre_image_url} alt={genre?.name} />
                    <div className={cx('hero-overlay')}></div>
                </div>
                <div className={cx('hero-content')}>
                    <div className={cx('hero-text')}>
                        <span className={cx('hero-label')}>Podcast Genre</span>
                        <h1 className={cx('hero-title')}>{genre?.name}</h1>
                        <p className={cx('hero-description')}>
                            Discover amazing podcasts in {genre?.name}
                        </p>
                        <div className={cx('hero-stats')}>
                            <span>{podcasts.length} podcasts available</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Podcasts Section */}
            <section className={cx('podcastpage-section')}>
                <div className={cx('podcastpage-wrapper')}>
                    <div className={cx('podcastpage-content')}>
                        {loadingPodcasts ? (
                            <div className={cx('loading-container')}>
                                <LoadingAnimation />
                            </div>
                        ) : podcasts.length > 0 ? (                            podcasts.map((podcast) => (
                                <div 
                                    className={cx('podcast-item')} 
                                    key={podcast.podcast_id}
                                    onContextMenu={(e) => handlePodcastRightClick(e, podcast)}
                                >
                                    <div className={cx('podcast-item-wrapper')}>
                                        <div className={cx('podcast-item-container')}>
                                            <div className={cx('podcast-item-header')}></div>                                            
                                            <div
                                                className={cx('podcast-item-content')}
                                                style={getBackgroundStyle(podcast.podcast_image_url || 'https://via.placeholder.com/300')}
                                            >
                                                <div className={cx('podcast-item-backdrop')}></div>
                                                <div 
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
                                                                    {podcast.creator_name || podcast.publisher_name || 'Unknown Creator'}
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
                                                                        e.target.src =
                                                                            'https://via.placeholder.com/300';
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className={cx('podcast-item-content-footer')}>
                                                        <div className={cx('podcast-item-footer-text')}>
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
                                                        </div>
                                                        <div className={cx('podcast-item-footer-control')}>
                                                            <button 
                                                                className={cx('btn-more-option')}
                                                                onClick={(e) => handleMoreOptionsClick(e, podcast)}
                                                                style={{
                                                                    width: '30px',
                                                                    height: '30px',
                                                                    display: 'flex',
                                                                    alignItem: 'center',
                                                                    justifyContent:'center'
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
                            ))
                        ) : (
                            <div className={cx('empty-state')}>
                                <div className={cx('empty-icon')}>
                                    <svg viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                                    </svg>
                                </div>
                                <h3>No podcasts found</h3>
                                <p>There are no podcasts available in this genre yet.</p>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Context Menu */}
            {contextMenu.visible && contextMenu.track && (
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />
            )}
        </div>
    );
}

export default BrowsePodcast;
