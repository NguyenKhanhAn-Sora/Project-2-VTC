import styles from './PodcastInfos.module.scss';
import classNames from 'classnames/bind';
import LifeImg from '../../assets/img/Music-Image/Life.jfif';
import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getPodcastById } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';
import { useAudio } from '../../store/AudioContext';
import useLoginPrompt from '../../hooks/useLoginPrompt';
import { useFavorite } from '../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';

function PodcastInfo() {
    const cx = classNames.bind(styles);
    const { podcastId } = useParams();
    const [podcast, setPodcast] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
    
    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null
    });
    
    // Favorite functionality for the podcast
    const { isFavorited, toggleFavorite, isLoading: isFavoriteLoading } = useFavorite(podcast, 'podcast');
    
    // Enhanced favorite animation hook
    const { animationState: favoriteAnimationState, handleToggleWithAnimation, getAnimationClasses } = useFavoriteAnimation(
        toggleFavorite,
        isFavorited,
        isFavoriteLoading
    );    useEffect(() => {
        const fetchPodcastData = async () => {
            try {
                setLoading(true);
                const response = await getPodcastById(podcastId);
                
                console.log('Podcast response:', response); // Debug log
                
                if (response.status === 'success') {
                    console.log('Podcast data:', response.data); // Debug log
                    
                    // Backend now returns data in the correct format with all transformations
                    const podcastData = {
                        ...response.data,
                        content_type: 'podcast',
                        // Map fields for compatibility
                        podcastimage_url: response.data.podcast_image_url,
                        created_at: response.data.release_date,
                    };
                    
                    console.log('Final podcast data:', podcastData);
                    setPodcast(podcastData);
                } else {
                    setError(response.message || 'Failed to load podcast');
                }
            } catch (error) {
                console.error('Error fetching podcast:', error);
                setError('An error occurred while loading the podcast');
            } finally {
                setLoading(false);
            }
        };

        if (podcastId) {
            fetchPodcastData();
        }
    }, [podcastId]);// Helper functions
    const formatDuration = (seconds) => {
        if (!seconds || isNaN(seconds)) return '0:00';
        
        const totalSeconds = parseInt(seconds);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const remainingSeconds = totalSeconds % 60;
        
        if (hours > 0) {
            return `${hours}hr ${minutes}min ${remainingSeconds}sec`;
        } else if (minutes > 0) {
            return `${minutes}min ${remainingSeconds}sec`;
        } else {
            return `${remainingSeconds}sec`;
        }
    };

    const formatDate = (dateString) => {
        try {
            console.log('Input date string:', dateString);
            
            if (!dateString) {
                console.log('No date string provided');
                return 'Unknown date';
            }
            
            const date = new Date(dateString);
            console.log('Parsed date:', date);
            
            if (isNaN(date.getTime())) {
                console.log('Invalid date');
                return 'Unknown date';
            }
            
            const formatted = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            console.log('Formatted date:', formatted);
            return formatted;
        } catch (error) {
            console.error('Error formatting date:', error);
            return 'Unknown date';
        }
    };

    // Check if the current podcast is playing
    const isCurrentPodcastPlaying = () => {
        if (!currentTrack || !podcast) return false;
        
        return currentTrack.podcast_id === podcast.podcast_id && isPlaying;
    };
    
    // Handle play/pause button click
    const handlePlayClick = () => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        if (isCurrentPodcastPlaying()) {
            // If the current podcast is already playing, just toggle play/pause
            togglePlay();
            return;
        }
        
        // If it's a different podcast or not playing, play this podcast
        handlePlayPodcast();
    };
        
    // Format podcast data to match what AudioContext expects
    const handlePlayPodcast = () => {
        const formattedPodcast = {
            podcast_id: podcast.podcast_id,
            title: podcast.title,
            creator_name: podcast.creator_name,
            audio_url: podcast.audio_url,
            podcastimage_url: podcast.podcastimage_url,
            duration: podcast.duration,
            content_type: 'podcast',
            description: podcast.description,
            category: podcast.category,
            created_at: podcast.created_at
        };

        console.log('Playing podcast:', formattedPodcast);
        play(formattedPodcast);
    };    // Handle context menu
    const handleContextMenu = (event) => {
        event.preventDefault();
        event.stopPropagation();
        
        if (!podcast) return;

        // Use viewport coordinates for absolute positioning
        setContextMenu({
            visible: true,
            position: {
                x: event.clientX,
                y: event.clientY
            },
            track: {
                ...podcast,
                content_type: 'podcast'
            }
        });
    };    const closeContextMenu = () => {
        setContextMenu(prev => ({ ...prev, visible: false }));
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
            <div className={cx('podcast-info-root')}>
                <LoadingAnimation />
            </div>
        );
    }

    return (
        <div className={cx('podcast-info-root')}>
            <div className={cx('podcast-info-wrapper')}>
                {error ? (
                    <div className={cx('error-message')}>
                        <p>{error}</p>
                        <Link to="/">Return to Home</Link>
                    </div>
                ) : podcast ? (
                    <div className={cx('podcast-info-wrapper')}>
                        <div className={cx('podcast-info-container')}>
                            <div className={cx('podcast-info-header')}>
                                <div className={cx('header--background-color')}></div>
                                <div className={cx('header--background')}></div>
                                <div className={cx('header--content')}>
                                    <div className={cx('podcast-image-wrapper')}>
                                        <div className={cx('podcast-image')}>
                                            <img src={podcast.podcastimage_url || LifeImg} alt={podcast.title} />
                                        </div>
                                    </div>
                                    <div className={cx('podcast-info')}>
                                        <span className={cx('podcast-title')}>Podcast</span>
                                        <span className={cx('podcast-name', 'text-overflow-2-lines')}>
                                            <h1>{podcast.title}</h1>
                                        </span>
                                        <div className={cx('podcast-detail')}>
                                            <div className={cx('creator-info')}>
                                                <div className={cx('creator-avatar')}>
                                                    <Link to={`/creator/profile/${podcast.creator_id || 'unknown'}`}>                                                        <img 
                                                            src={podcast.creator_avatar || LifeImg} 
                                                            alt={podcast.publisher_name || 'Publisher'} 
                                                        />
                                                    </Link>
                                                </div>                                                <span className={cx('creator-name')}>
                                                    <Link to={`/creator/profile/${podcast.creator_id || 'unknown'}`}>
                                                        {podcast.publisher_name || 'Unknown Publisher'}
                                                    </Link>
                                                </span>
                                            </div>
                                            <span className={cx('podcast-category')}>
                                                {podcast.category || 'Uncategorized'}
                                            </span>                                            <span className={cx('podcast-date-add')}>
                                                {formatDate(podcast.created_at)}
                                            </span>
                                            <span className={cx('podcast-duration')}>{formatDuration(podcast.duration)}</span>
                                            {podcast.explicit === true && (
                                                <span className={cx('explicit-badge')}>E</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className={cx('podcast-info-content')}>
                                <div className={cx('content--background')}></div>
                                <div>
                                    <div className={cx('podcast-info-content--control')}>
                                        <div className={cx('podcast-info-content--control-wrapper')}>
                                            <div className={cx('control--wrapper')}>
                                                <button 
                                                    className={cx('btn-play-playlist', { 'playing': isCurrentPodcastPlaying() })} 
                                                    onClick={handlePlayClick}
                                                    aria-label={isCurrentPodcastPlaying() ? 'Pause' : 'Play'}
                                                >
                                                    <div className={cx('btn-will-play')}>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            viewBox="0 0 24 24"
                                                            className={cx('play-icon')}
                                                        >
                                                            {isCurrentPodcastPlaying() ? (
                                                                <path d="M5.7 3a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7H5.7zm10 0a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                                            ) : (
                                                                <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                            )}
                                                        </svg>
                                                    </div>
                                                </button>
                                                <button 
                                                    className={cx('btn-heart', getAnimationClasses())}
                                                    onClick={handleToggleWithAnimation}
                                                    disabled={isFavoriteLoading}
                                                    aria-label={isFavorited ? 'Remove from Your Episodes' : 'Save to Your Episodes'}
                                                >
                                                    <div className={cx('btn-will-heart')}>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            viewBox="0 0 16 16"
                                                            className={cx('heart-icon', { 'favorited': isFavorited })}
                                                        >
                                                            <path d="M15.724 4.22A4.313 4.313 0 0 0 12.192.814a4.269 4.269 0 0 0-3.622 1.13.837.837 0 0 1-1.14 0 4.272 4.272 0 0 0-6.21 5.855l5.916 7.05a1.128 1.128 0 0 0 1.728 0l5.916-7.05a4.228 4.228 0 0 0 .945-3.577z"></path>
                                                        </svg>
                                                    </div>
                                                </button>
                                                <button 
                                                    className={cx('btn-context-menu')}
                                                    onClick={handleContextMenu}
                                                    aria-label="More options"
                                                >
                                                    <span>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            viewBox="0 0 24 24"
                                                            className={cx('more-icon')}
                                                        >
                                                            <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"></path>
                                                        </svg>
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    {podcast.description && (
                                        <section className={cx('episode-description')}>
                                            <div className={cx('episode-description-wrapper')}>
                                                <h2>Episode Description</h2>
                                                <div className={cx('description-content')}>
                                                    <p>{podcast.description}</p>
                                                </div>
                                            </div>
                                        </section>
                                    )}
                                </div>
                            </div>                        </div>
                    </div>
                ) : (
                    <div className={cx('error-message')}>
                        <p>Podcast not found</p>
                        <Link to="/">Return to Home</Link>
                    </div>
                )}
            </div>
            
            {/* Context Menu rendered in portal */}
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

export default PodcastInfo;
