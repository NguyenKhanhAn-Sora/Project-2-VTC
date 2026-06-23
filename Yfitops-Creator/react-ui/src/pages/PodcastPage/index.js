import styles from './PodcastPage.module.scss';
import classNames from 'classnames/bind';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAudio } from '../../store/AudioContext';
import { getPodcasts } from '../../services/api';
import { useLoginPrompt } from '../../store/LoginContext';
import { useDataCache } from '../../store/DataCacheContext';
import LoadingAnimation from '../../components/LoadingAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';
import { useFavorite } from '../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';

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

function PodcastPage() {
    const cx = classNames.bind(styles);

    // Use cached podcast data
    const { podcastData, setPodcastData } = useDataCache();
    const { podcasts, isLoaded, isLoading } = podcastData;

    const [error, setError] = useState(null);
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
    });

    // Context menu open state for podcast items (to maintain hover state)
    const [contextMenuOpenForPodcast, setContextMenuOpenForPodcast] = useState(null);    // Podcast hover states (using state instead of CSS :hover for better control)
    const [podcastHoverStates, setPodcastHoverStates] = useState({});
      // State to track if podcasts have been shuffled
    const [isShuffled, setIsShuffled] = useState(false);
    const [isShuffling, setIsShuffling] = useState(false);// Function to handle right-click on a podcast
    const handlePodcastRightClick = (e, podcast) => {
        e.preventDefault();
        e.stopPropagation();

        setContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: podcast,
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
    };    // Function to close the context menu
    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
        });

        // Clear the podcast hover state tracking and force clear hover state
        if (contextMenuOpenForPodcast !== null) {
            setPodcastHoverStates(prev => ({
                ...prev,
                [contextMenuOpenForPodcast]: false
            }));
            setContextMenuOpenForPodcast(null);
        }
    };    // Function to handle more options button click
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
    };    // Function to create background style with gradient overlay (matches SearchResults)
    const getBackgroundStyle = (imageUrl) => {
        return {
            backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.8)), url(${imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
        };
    };

    // Format duration from seconds to minutes and seconds
    const formatDuration = (seconds) => {
        if (!seconds) return '';

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes} min ${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}sec`;
    };    // Format date to readable format
    const formatDate = (dateString) => {
        if (!dateString) return '';

        const date = new Date(dateString);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();

        return `${month} ${year}`;
    };

    // Shuffle array using Fisher-Yates algorithm
    const shuffleArray = (array) => {
        const shuffled = [...array]; // Create a copy to avoid mutating original
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    };    // Handle shuffle podcasts manually
    const handleShufflePodcasts = async () => {
        if (podcasts.length > 0 && !isShuffling) {
            setIsShuffling(true);
            
            // Add a small delay for visual feedback
            setTimeout(() => {
                const shuffledPodcasts = shuffleArray(podcasts);
                setPodcastData(prev => ({
                    ...prev,
                    podcasts: shuffledPodcasts
                }));
                setIsShuffled(true);
                setIsShuffling(false);
            }, 300);
        }
    };

    // Handle playing a podcast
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
    }; // Fetch podcasts with caching
    useEffect(() => {
        // Skip fetching if data is already loaded
        if (isLoaded) {
            return;
        }

        // Skip if already loading
        if (isLoading) {
            return;
        }

        const fetchPodcasts = async () => {
            try {
                // Set loading state
                setPodcastData((prev) => ({ ...prev, isLoading: true }));               
                 const data = await getPodcasts();                if (data.status === 'success') {
                    
                    // Format podcast data
                    const formattedPodcasts = data.data.map((podcast) => {
                        
                        return {
                            ...podcast,
                            content_type: 'podcast',
                            type: 'podcast',
                        };
                    });                    // Shuffle the podcasts array for random display order
                    const shuffledPodcasts = shuffleArray(formattedPodcasts);

                    setPodcastData({
                        podcasts: shuffledPodcasts,
                        isLoaded: true,
                        isLoading: false,
                    });
                    setIsShuffled(true); // Mark as shuffled since we shuffle on initial load
                    setError(null);
                } else {
                    setError('Failed to fetch podcasts');
                    setPodcastData({
                        podcasts: [],
                        isLoaded: true,
                        isLoading: false,
                    });
                }
            } catch (err) {
                console.error('Error fetching podcasts:', err);
                setError('Error loading podcasts. Please try again later.');
                setPodcastData({
                    podcasts: [],
                    isLoaded: true, // Mark as loaded even on error to prevent infinite retries
                    isLoading: false,
                });
            }
        };        fetchPodcasts();
    }, [isLoaded, isLoading, setPodcastData]);

    if (isLoading) {
        return (
            <div className={cx('podcastpage--root')}>
                <LoadingAnimation text="Loading podcasts..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className={cx('podcastpage--root')}>
                <div className={cx('error')}>{error}</div>
            </div>
        );
    }    return (
        <div className={cx('podcastpage--root')}>
            <section className={cx('podcastpage-section')}>
                <div className={cx('podcastpage-wrapper')}>
                    {/* Header with shuffle button */}
                    {podcasts.length > 0 && (
                        <div className={cx('podcastpage-header')}>
                            <h2 className={cx('page-title')}>All Podcasts</h2>                            
                        </div>
                    )}
                    <div className={cx('podcastpage-content')}>
                        {podcasts.length === 0 ? (
                            <div className={cx('no-podcasts')}>No podcasts available</div>
                        ) : (
                            podcasts.map((podcast, index) => (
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
                                                style={getBackgroundStyle(
                                                    podcast.podcast_image_url || 'https://via.placeholder.com/300',
                                                )}
                                            >                                                
                                            <div className={cx('podcast-item-backdrop')}></div>
                                                <div 
                                                    className={cx('podcast-item-content-wrapper', {
                                                        'force-hover': contextMenuOpenForPodcast === podcast.podcast_id,
                                                        'hover-active': podcastHoverStates[podcast.podcast_id]
                                                    })}
                                                    onMouseEnter={() => handlePodcastMouseEnter(podcast.podcast_id)}
                                                    onMouseLeave={() => handlePodcastMouseLeave(podcast.podcast_id)}
                                                ><div className={cx('podcast-item-content-header')}>
                                                        <div className={cx('podcast-item-title')}>
                                                            <Link 
                                                                to={`/podcast/${podcast.podcast_id}`}
                                                                className={cx('podcast-title-link')}
                                                            >
                                                                <span>{podcast.title}</span>
                                                            </Link>                                                        </div><div className={cx('podcast-item-artist')}>
                                                            <span>Episode</span>
                                                            <span> • </span>
                                                            <Link 
                                                                to={`/creator/profile/${podcast.creator_id || 'unknown'}`}
                                                                className={cx('podcast-artist-link')}
                                                            >
                                                                <span className={cx('podcast-artist-name')}>
                                                                    {podcast.publisher_name ||
                                                                        podcast.creator?.creator_name}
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
                                                        </div>
                                                        <div className={cx('podcast-item-footer-control')}>    
                                                            <button className={cx('btn-more-option')} onClick={(e) => handleMoreOptionsClick(e, podcast)}>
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
                        )}
                    </div>
                </div>{' '}
            </section>
            {contextMenu.visible && (
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />
            )}
        </div>
    );
}

export default PodcastPage;
