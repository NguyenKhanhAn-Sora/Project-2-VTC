import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import axiosInstance from '../../services/axiosConfig';
import PlayButton from '../../components/PlayButton';
import LoadingAnimation from '../../components/LoadingAnimation';
import SimpleFavoriteButton from './SimpleFavoriteButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import { useFavorite } from '../../hooks/useFavorite';
import { useCreatorFollow } from '../../hooks/useCreatorFollow';
import { handleShare } from '../../utils/shareUtils';
import styles from './CreatorInfo.module.scss';
import classNames from 'classnames/bind';

// Category and language mapping functions
const getCategoryDisplayName = (categoryValue) => {
    const categoryMap = {
        'arts': 'Arts & Entertainment',
        'business': 'Business',
        'comedy': 'Comedy',
        'education': 'Education',
        'health': 'Health & Fitness',
        'history': 'History',
        'music': 'Music',
        'news': 'News',
        'science': 'Science',
        'sports': 'Sports',
        'technology': 'Technology',
        'trueCrime': 'True Crime',
        'societyculture': 'Society & Culture',
        'personal': 'Personal Development',
        'foodcooking': 'Food & Cooking',
        'storytelling': 'Story Telling'
    };
    return categoryMap[categoryValue] || categoryValue || 'General';
};

const getLanguageDisplayName = (languageValue) => {
    const languageMap = {
        'vi': 'Tiếng Việt',
        'en': 'English',
        'fr': 'Français',
        'de': 'Deutsch',
        'es': 'Español',
        'it': 'Italiano',
        'ja': '日本語',
        'ko': '한국어',
        'zh': '中文'
    };
    return languageMap[languageValue] || languageValue || 'English';
};

// API service functions
const getCreatorById = async (creatorId) => {
    try {
        const response = await axiosInstance.get(`/creators/${creatorId}`);
        return response.data;
    } catch (error) {
        return { status: 'error', message: error.response?.data?.message || error.message };
    }
};

const getPodcastsByCreator = async (creatorId, page = 1, limit = 5) => {
    try {
        const response = await axiosInstance.get(`/creators/${creatorId}/podcasts`, {
            params: { page, limit }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching creator podcasts:', error);
        return { status: 'error', message: error.response?.data?.message || error.message };
    }
};

const CreatorInfo = () => {
    const cx = classNames.bind(styles);
    const { creatorId } = useParams();
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();

    // Creator follow hook
    const { isFollowing, isLoading: isFollowLoading, toggleFollow } = useCreatorFollow(creatorId);

    // State management
    const [creator, setCreator] = useState(null);
    const [podcasts, setPodcasts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [podcastsLoading, setPodcastsLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMorePodcasts, setHasMorePodcasts] = useState(true);
      // Context menu state
    const [contextMenu, setContextMenu] = useState({
        show: false,
        position: { x: 0, y: 0 },
        track: null
    });

    // Fetch creator data and initial podcasts
    useEffect(() => {
        fetchCreatorData();
    }, [creatorId]);

    const fetchCreatorData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch creator details
            const creatorResponse = await getCreatorById(creatorId);
            if (creatorResponse.status === 'success') {
                setCreator(creatorResponse.data);
            } else {
                setError('Creator not found');
                return;
            }

            // Fetch initial podcasts
            const podcastsResponse = await getPodcastsByCreator(creatorId, 1, 5);
            if (podcastsResponse.status === 'success') {
                const podcastsData = podcastsResponse.data || [];
                setPodcasts(podcastsData);
                setHasMorePodcasts(podcastsData.length === 5);
            }

        } catch (err) {
            setError('Failed to load creator information');
            console.error('Error fetching creator data:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadMorePodcasts = async () => {
        if (podcastsLoading || !hasMorePodcasts) return;

        try {
            setPodcastsLoading(true);
            const nextPage = currentPage + 1;
            const podcastsResponse = await getPodcastsByCreator(creatorId, nextPage, 5);
            
            if (podcastsResponse.status === 'success') {
                const newPodcasts = podcastsResponse.data || [];
                setPodcasts(prev => [...prev, ...newPodcasts]);
                setCurrentPage(nextPage);
                setHasMorePodcasts(newPodcasts.length === 5);
            }
        } catch (err) {
            console.error('Error loading more podcasts:', err);
        } finally {
            setPodcastsLoading(false);
        }
    };

    const handlePlayPodcast = (podcast) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        const formattedPodcast = {
            ...podcast,
            content_type: 'podcast',
            type: 'podcast'
        };

        if (currentTrack && currentTrack.podcast_id === podcast.podcast_id && isPlaying) {
            togglePlay();
        } else {
            play(formattedPodcast, 'podcast');
        }
    };    const isCurrentPodcast = (podcast) => {
        return currentTrack && currentTrack.podcast_id === podcast.podcast_id;
    };

    // Context menu handlers
    const handleContextMenu = (e, podcast) => {
        e.preventDefault();
        e.stopPropagation();
        
        setContextMenu({
            show: true,
            position: { x: e.clientX, y: e.clientY },
            track: podcast
        });
    };

    const handleMoreOptionsClick = (e, podcast) => {
        e.preventDefault();
        e.stopPropagation();
        
        const rect = e.currentTarget.getBoundingClientRect();
        setContextMenu({
            show: true,
            position: { x: rect.left, y: rect.bottom + 5 },
            track: podcast
        });
    };

    const closeContextMenu = () => {
        setContextMenu({
            show: false,
            position: { x: 0, y: 0 },
            track: null
        });
    };    // Close context menu on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (contextMenu.show) {
                closeContextMenu();
            }
        };

        if (contextMenu.show) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [contextMenu.show]);

    // PodcastItem component with favorite button and context menu
    const PodcastItem = ({ podcast, index }) => {
        const { isFavorited, isLoading, toggleFavorite } = useFavorite(podcast, 'podcast');        return (
            <div 
                key={podcast.podcast_id} 
                className={cx('podcast-item')}
                onContextMenu={(e) => handleContextMenu(e, podcast)}
            >
                <div className={cx('podcast-image')}>
                    <img 
                        src={podcast.podcast_image_url || creator.creator_avata_url || 'https://via.placeholder.com/100'} 
                        alt={podcast.title}
                        onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/100';
                        }}
                    />
                    <div className={cx('play-overlay')}>
                        <PlayButton
                            isPlaying={isCurrentPodcast(podcast) && isPlaying}
                            onPlay={() => handlePlayPodcast(podcast)}
                            size="small"
                        />
                    </div>
                </div><div className={cx('podcast-details')}>
                    <h3 className={cx('podcast-title')}>{podcast.title}</h3>
                    <p className={cx('podcast-description')}>
                        {podcast.description}
                    </p>                    
                    <div className={cx('podcast-meta')}>
                        <span className={cx('release-date')}>
                            {formatDate(podcast.release_date)}
                        </span>
                        <span className={cx('divider')}>•</span>
                        <span className={cx('duration')}>
                            {formatDuration(podcast.duration)}
                        </span>
                        {podcast.explicit == true && (
                            <span className={cx('explicit-badge')}>E</span>
                        )}
                    </div>
                      <div className={cx('podcast-actions')}>                        
                        <SimpleFavoriteButton
                            toggleFavorite={toggleFavorite}
                            isFavorited={isFavorited}
                            isLoading={isLoading}
                            className={cx('simple-favorite-svg')}
                            styles={styles}
                            title={isFavorited ? 'Remove from Your Episodes' : 'Add to Your Episodes'}
                            size={16}
                        />
                        
                        <button
                            className={cx('more-options-btn')}
                            onClick={(e) => handleMoreOptionsClick(e, podcast)}
                            title="More options"
                        >
                            <svg 
                                data-encore-id="icon" 
                                role="img" 
                                aria-hidden="true" 
                                viewBox="0 0 16 16" 
                                width="18" 
                                height="18"
                                fill='white'
                            >
                                <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const formatDuration = (seconds) => {
        if (!seconds) return '';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    if (loading) {
        return (
            <div className={cx('creator-info-root')}>
                <LoadingAnimation text="Loading creator information..." />
            </div>
        );
    }

    if (error || !creator) {
        return (
            <div className={cx('creator-info-root')}>
                <div className={cx('error-message')}>
                    <h2>{error || 'Creator not found'}</h2>
                    <Link to="/browse" className={cx('back-link')}>← Back to Browse</Link>
                </div>
            </div>
        );
    }

    return (
        <div className={cx('creator-info-root')}>
            {/* Header Section */}
            <div className={cx('creator-header')}>
                <div className={cx('header-background')}>
                    <div 
                        className={cx('header-background-image')}
                        style={{
                            backgroundImage: `url(${creator.creator_avata_url || 'https://via.placeholder.com/500'})`,
                        }}
                    />
                    <div className={cx('header-overlay')} />
                </div>
                
                <div className={cx('header-content')}>

                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginLeft: '-20px'}}>
                        <div className={cx('creator-image-wrapper')}>
                        <div className={cx('creator-image')}>
                            <img 
                                src={creator.creator_avata_url || 'https://via.placeholder.com/300'} 
                                alt={creator.creator_name}
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/300';
                                }}
                            />
                        </div>
                    </div>                    
                    <div className={cx('creator-info')}>
                        <span className={cx('content-type')}>Creator</span>
                        <h1 className={cx('creator-name')}>{creator.publisher_name}</h1>                        
                        <div className={cx('creator-meta')}>
                            <span className={cx('creator-name-display')}>{creator.creator_name}</span>
                            <span className={cx('divider')}>•</span>
                            <span className={cx('language')}>{getLanguageDisplayName(creator.language)}</span>
                            <span className={cx('divider')}>•</span>
                            <span className={cx('category')}>{getCategoryDisplayName(creator.creator_category)}</span>
                        </div>
                    </div>                    </div>
                </div>            </div>

            {/* Action Buttons - Positioned below header and above podcast list */}
            <div className={cx('creator-actions')}>
                <button 
                    className={cx('follow-btn', { 'following': isFollowing })}
                    onClick={() => {
                        if (!isLogin) {
                            promptLogin();
                            return;
                        }
                        toggleFollow();
                    }}
                    disabled={isFollowLoading}
                >
                    {isFollowLoading ? 'Loading...' : (isFollowing ? 'Followed' : 'Follow')}
                </button>
                  <button 
                    className={cx('share-btn')}
                    onClick={() => handleShare('creator-profile', creator.creator_id)}
                    title="Share this creator"
                >
                    <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16" fill='white'><path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path><path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path></svg>
                </button>
            </div>

            {/* Content Section */}
            <div className={cx('creator-content')}>
                <div className={cx('content-container')}>
                    {/* Left Column - Podcasts */}
                    <div className={cx('podcasts-section')}>
                        <div className={cx('section-header')}>
                            <h2>Episodes</h2>
                            <span className={cx('episode-count')}>
                                {podcasts.length} episode{podcasts.length !== 1 ? 's' : ''}
                            </span>
                        </div>

                        {podcasts.length === 0 ? (
                            <div className={cx('no-podcasts')}>cua
                                <p>No episodes available yet.</p>
                            </div>                        ) : (
                            <div className={cx('podcasts-list')}>
                                {podcasts.map((podcast, index) => (
                                    <PodcastItem
                                        key={podcast.podcast_id}
                                        podcast={podcast}
                                        index={index}
                                    />
                                ))}

                                {hasMorePodcasts && (
                                    <div className={cx('load-more-section')}>
                                        <button 
                                            className={cx('load-more-btn')}
                                            onClick={loadMorePodcasts}
                                            disabled={podcastsLoading}
                                        >
                                            {podcastsLoading ? 'Loading...' : 'Show more'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right Column - About */}
                    <div className={cx('about-section')}>
                        <div className={cx('section-header')}>
                            <h2>About</h2>
                        </div>
                        
                        <div className={cx('about-content')}>
                            <div className={cx('about-description')}>
                                <p>{creator.description || 'No description available.'}</p>
                            </div>
                            
                            <div className={cx('about-details')}>
                                <div className={cx('detail-item')}>
                                    <span className={cx('detail-label')}>Publisher</span>
                                    <span className={cx('detail-value')}>{creator.publisher_name}</span>
                                </div>                                <div className={cx('detail-item')}>
                                    <span className={cx('detail-label')}>Language</span>
                                    <span className={cx('detail-value')}>{getLanguageDisplayName(creator.language)}</span>
                                </div>
                                <div className={cx('detail-item')}>
                                    <span className={cx('detail-label')}>Category</span>
                                    <span className={cx('detail-value')}>{getCategoryDisplayName(creator.creator_category)}</span>
                                </div>                                
                                <div className={cx('detail-item')}>
                                    <span className={cx('detail-label')}>Follows</span>
                                    <span className={cx('detail-value', 'followers')}>
                                        {creator.followers_count?.toLocaleString() || '0'} {creator.followers_count === 1 ? 'follower' : 'followers'}
                                    </span>
                                </div>
                            </div>
                        </div>                    
                    </div>
                </div>
            </div>            {/* Context Menu */}
            {contextMenu.show && createPortal(
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />,
                document.body
            )}
        </div>
    );
};

export default CreatorInfo;
