import styles from './Aside.module.scss';
import skeletonStyles from './SkeletonLoading.module.scss';
import classNames from 'classnames/bind';
import PremiumIcon from '../../../../assets/img/icon/premium.png';
import { Link, useNavigate } from 'react-router-dom';
import { Fragment } from 'react';
import { useState, useContext, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Context from '../../../../store/Context';
import { logout } from '../../../../services/authService';
import { useAudio } from '../../../../store/AudioContext';
import DefaultAlbumCover from '../../../../assets/img/Music-Image/Life.jfif';
import SkeletonLoading, { NowPlayingSkeletonLoading } from './SkeletonLoading';
import QueueTrackItem from './QueueTrackItem';
import { useFavorite } from '../../../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../../../hooks/useFavoriteAnimation';
import { useFollow } from '../../../../hooks/useFollow';
import { useShuffleAnimation } from '../../../../hooks/useShuffleAnimation';
import TrackContextMenu from '../../../TrackContextMenu';
import ArtistCredit from './ArtistCredit';
import { handleShare } from '../../../../utils/shareUtils';

const Aside = () => {
    const FollowButton = ({ artistId }) => {
        const { isFollowing, isLoading, toggleFollow } = useFollow(artistId);

        if (!artistId) return null;

        return (
            <button
                className={cx('credit-modal-follow-btn', {
                    following: isFollowing,
                    loading: isLoading,
                })}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleFollow();
                }}
                disabled={isLoading}
                title={isFollowing ? 'Unfollow' : 'Follow'}
            >
                <span>{isFollowing ? 'Followed' : 'Follow'}</span>
            </button>
        );
    };
    const cx = classNames.bind(styles);
    const skeletonCx = classNames.bind(skeletonStyles);
    const navigate = useNavigate();
    const { isLogin, setIsLogin, currentUser } = useContext(Context);
    const [showUserNav, setShowUserNav] = useState(false);
    const [showCreditModal, setShowCreditModal] = useState(false);
    const { showAside, setShowAside, showQueueView, setShowQueueView } = useContext(Context);
    const userNavRef = useRef(null);
    const [user, setUser] = useState(null);
    const {
        currentTrack,
        queue,
        isPlaying,
        play,
        togglePlay,
        addToQueue,
        removeFromQueue,
        isAddingToQueue,
        playTrackFromQueue,
        clearQueue,
        registerShuffleAnimationCallback,
        unregisterShuffleAnimationCallback,
        isShuffling,
    } = useAudio();
    const [loadingTracks, setLoadingTracks] = useState(new Set());
    const [newItemId, setNewItemId] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const [removingTracks, setRemovingTracks] = useState(new Set());
    const [promotingTrack, setPromotingTrack] = useState(null);

    const { startShuffleAnimation, getTrackAnimationClass, clearAnimations, animatingTracks } = useShuffleAnimation();

    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
    });

    const [queueContextMenu, setQueueContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
        queueIndex: null,
    });

    const isValidTrack = useCallback((track) => {
        return track && typeof track === 'object' && !Array.isArray(track) && (track.title || track.name);
    }, []);

    const safeCurrentTrack = useMemo(() => {
        return isValidTrack(currentTrack) ? currentTrack : null;
    }, [currentTrack, isValidTrack]);
    const {
        isFavorited: isCurrentTrackFavorited,
        toggleFavorite: toggleCurrentTrackFavorite,
        isLoading: isFavoriteLoading,
    } = useFavorite(safeCurrentTrack, safeCurrentTrack?.podcast_id ? 'podcast' : 'track');
    const {
        animationState: favoriteAnimationState,
        handleToggleWithAnimation,
        getAnimationClasses,
    } = useFavoriteAnimation(toggleCurrentTrackFavorite, isCurrentTrackFavorited, isFavoriteLoading);

    const getContentTypeDisplay = useCallback(() => {
        if (!safeCurrentTrack) {
            return 'Nothing Playing';
        }

        if (safeCurrentTrack.podcast_id || safeCurrentTrack.content_type === 'podcast') {
            return 'Podcast';
        }

        if (safeCurrentTrack.track_id || safeCurrentTrack.content_type === 'track') {
            return 'Song';
        }

        return 'Nothing Playing';
    }, [safeCurrentTrack]);
    const safeQueue = useMemo(() => {
        if (!Array.isArray(queue)) return [];

        return queue
            .filter((track) => isValidTrack(track))
            .map((track) => {
                const processedTrack = { ...track };

                processedTrack.title = processedTrack.title || processedTrack.name || 'Unknown Title';
                processedTrack.name = processedTrack.name || processedTrack.title || 'Unknown Title';

                if (!processedTrack.content_type) {
                    processedTrack.content_type = processedTrack.podcast_id ? 'podcast' : 'track';
                }

                processedTrack.trackimage_url =
                    processedTrack.trackimage_url ||
                    processedTrack.album_image_url ||
                    processedTrack.podcast_image_url ||
                    (processedTrack.album && processedTrack.album.image_url) ||
                    null;

                processedTrack.album_image_url =
                    processedTrack.album_image_url ||
                    processedTrack.trackimage_url ||
                    (processedTrack.album && processedTrack.album.image_url) ||
                    null;

                if (!processedTrack.artist_name || processedTrack.artist_name === 'Unknown Artist') {
                    if (
                        processedTrack.artists &&
                        Array.isArray(processedTrack.artists) &&
                        processedTrack.artists.length > 0
                    ) {
                        processedTrack.artist_name = processedTrack.artists.map((artist) => artist.name).join(', ');
                    } else if (processedTrack.publisher_name) {
                        processedTrack.artist_name = processedTrack.publisher_name;
                    }
                }

                if (
                    !processedTrack.artists ||
                    !Array.isArray(processedTrack.artists) ||
                    processedTrack.artists.length === 0
                ) {
                    if (processedTrack.artist_name) {
                        if (processedTrack.artist_name.includes(',')) {
                            processedTrack.artists = processedTrack.artist_name
                                .split(',')
                                .map((name) => ({ name: name.trim() }));
                        } else {
                            processedTrack.artists = [{ name: processedTrack.artist_name }];
                        }
                    } else {
                        processedTrack.artists = [{ name: 'Unknown Artist' }];
                        processedTrack.artist_name = 'Unknown Artist';
                    }
                }

                if (!processedTrack.album && processedTrack.content_type === 'track') {
                    processedTrack.album = {
                        name: processedTrack.album_name || 'Unknown Album',
                        image_url: processedTrack.album_image_url || processedTrack.trackimage_url,
                    };
                }

                return processedTrack;
            });
    }, [queue, isValidTrack]);

    const getArtistDisplay = useCallback((track) => {
        if (!track) return 'Unknown Artist';

        try {
            if (track.artist_name) {
                return track.artist_name;
            }

            if (track.artists) {
                if (Array.isArray(track.artists) && track.artists.length > 0) {
                    return track.artists.map((artist) => artist.name).join(', ');
                }
                if (typeof track.artists === 'string') {
                    return track.artists;
                }
            }

            if (track.content_type === 'podcast' || track.podcast_id) {
                return track.publisher_name || 'Unknown Publisher';
            }

            return 'Unknown Artist';
        } catch (error) {
            console.error('Error displaying artist:', error);
            return 'Unknown Artist';
        }
    }, []);
    const parseTrackArtists = useCallback((track) => {
        if (!track) return [];

        try {
            if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
                return track.artists.map((artist) => ({
                    name: artist.name || 'Unknown Artist',
                    artist_id: artist.artist_id || artist.id || null,
                    role: artist.role || 'primary',
                }));
            }

            if (track.artist_name && typeof track.artist_name === 'string') {
                const artistNames = track.artist_name.split(',').map((name) => name.trim());
                return artistNames.map((name, index) => ({
                    name: name || 'Unknown Artist',
                    artist_id: index === 0 ? track.artist_id : null,
                    role: 'primary',
                }));
            }

            if (track.artist_id || track.artist_name) {
                return [
                    {
                        name: track.artist_name || 'Unknown Artist',
                        artist_id: track.artist_id || null,
                        role: 'primary',
                    },
                ];
            }

            if (track.content_type === 'podcast' || track.podcast_id) {
                return [
                    {
                        name: track.publisher_name || 'Unknown Publisher',
                        artist_id: track.publisher_id || null,
                        role: 'primary',
                    },
                ];
            }

            return [
                {
                    name: 'Unknown Artist',
                    artist_id: null,
                    role: 'primary',
                },
            ];
        } catch (error) {
            console.error('Error parsing track artists:', error);
            return [
                {
                    name: 'Unknown Artist',
                    artist_id: null,
                    role: 'primary',
                },
            ];
        }
    }, []); // Helper component to render artist links
    const renderArtistLinks = useCallback(
        (track) => {
            if (!track) return <span className={cx('music-artist')}>Unknown Artist</span>;

            // If it's a podcast, show publisher name with link to creator profile
            if (track.podcast_id || track.content_type === 'podcast') {
                const publisherName = track.publisher_name || track.creator_name || 'Unknown Publisher';
                const creatorId = track.creator_id || track.publisher_id;

                if (creatorId) {
                    return (
                        <Link to={`/creator/profile/${creatorId}`}>
                            <span className={cx('music-artist')}>{publisherName}</span>
                        </Link>
                    );
                } else {
                    return <span className={cx('music-artist')}>{publisherName}</span>;
                }
            }

            // If it's a track, show individual artist links
            const artists = parseTrackArtists(track);
            if (artists.length === 0) {
                return <span className={cx('music-artist')}>Unknown Artist</span>;
            }

            return (
                <span className={cx('music-artist')}>
                    {artists.map((artist, index) => (
                        <Fragment key={`${artist.artist_id || 'unknown'}-${index}`}>
                            {artist.artist_id ? (
                                <Link to={`/artist/profile/${artist.artist_id}`}>
                                    <span className={cx('artist-link')}>{artist.name}</span>
                                </Link>
                            ) : (
                                <span>{artist.name}</span>
                            )}
                            {index < artists.length - 1 && <span>, </span>}
                        </Fragment>
                    ))}
                </span>
            );
        },
        [parseTrackArtists, cx],
    );

    const getArtistsByRole = useCallback((artists, role) => {
        return artists.filter((artist) => artist.role === role);
    }, []);

    const getPrimaryArtists = useCallback(
        (track) => {
            const artists = parseTrackArtists(track);
            return getArtistsByRole(artists, 'primary');
        },
        [parseTrackArtists, getArtistsByRole],
    );

    const getWriterArtists = useCallback(
        (track) => {
            const artists = parseTrackArtists(track);
            return getArtistsByRole(artists, 'writer');
        },
        [parseTrackArtists, getArtistsByRole],
    );

    const getProducerArtists = useCallback(
        (track) => {
            const artists = parseTrackArtists(track);
            return getArtistsByRole(artists, 'producer');
        },
        [parseTrackArtists, getArtistsByRole],
    );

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

    useEffect(() => {
        if (Array.isArray(queue) && queue.length > 0) {
            const latestTrack = queue[queue.length - 1];

            if (latestTrack?.track_id && (!newItemId || latestTrack.track_id !== newItemId)) {
                setNewItemId(latestTrack.track_id);

                const animationTimer = setTimeout(() => {
                    setNewItemId(null);
                }, 2000);
                return () => clearTimeout(animationTimer);
            }
        }
    }, [queue, newItemId]);
    useEffect(() => {
        if (Array.isArray(queue)) {
            const minLoadingTimer = setTimeout(() => {
                setIsLoading(false);
            }, 1200);
            return () => clearTimeout(minLoadingTimer);
        } else {
            setIsLoading(true);
        }
    }, [queue]);
    useEffect(() => {
        function handleClickOutside(event) {
            if (userNavRef.current && !userNavRef.current.contains(event.target)) {
                setShowUserNav(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleUpgradeToPremium = useCallback(() => {
        setShowUserNav(false);
        navigate(`/settings/${currentUser?.user_id}`, {
            state: { showPayPalModal: true },
        });
    }, [navigate, currentUser]);

    const handleContextMenuClick = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const formattedTrack = {
            track_id: safeCurrentTrack.track_id,
            podcast_id: safeCurrentTrack.podcast_id,
            title: safeCurrentTrack.title || safeCurrentTrack.name,
            artist_name: getArtistDisplay(safeCurrentTrack),
            artist_id: safeCurrentTrack.artist_id,
            trackimage_url:
                safeCurrentTrack.trackimage_url ||
                safeCurrentTrack.album_image_url ||
                safeCurrentTrack.podcast_image_url,
            duration: safeCurrentTrack.duration,
            explicit: safeCurrentTrack.explicit,
            audio_url: safeCurrentTrack.audio_url,
            content_type: safeCurrentTrack.podcast_id ? 'podcast' : 'track',
            type: safeCurrentTrack.podcast_id ? 'podcast' : 'track',
        };

        setContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: formattedTrack,
        });
    };
    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
        });
    };

    const handleQueueContextMenuClick = (e, track, queueIndex) => {
        e.preventDefault();
        e.stopPropagation();

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const menuWidth = 280;
        const menuHeight = 400;

        let x = e.clientX;
        let y = e.clientY;

        x = Math.min(x, viewportWidth - menuWidth - 20);

        if (y + menuHeight > viewportHeight) {
            y = viewportHeight - menuHeight - 20;
        }

        x = Math.max(20, x);
        y = Math.max(20, y);

        const formattedTrack = {
            track_id: track.track_id,
            podcast_id: track.podcast_id,
            title: track.title || track.name,
            artist_name: getArtistDisplay(track),
            artist_id: track.artist_id,
            trackimage_url: track.trackimage_url || track.album_image_url || track.podcast_image_url,
            duration: track.duration,
            explicit: track.explicit,
            audio_url: track.audio_url,
            content_type: track.podcast_id ? 'podcast' : 'track',
            type: track.podcast_id ? 'podcast' : 'track',
        };

        setQueueContextMenu({
            visible: true,
            position: { x, y },
            track: formattedTrack,
            queueIndex,
        });
    };

    const closeQueueContextMenu = () => {
        setQueueContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
            queueIndex: null,
        });
    };
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (contextMenu.visible) {
                closeContextMenu();
            }
            if (queueContextMenu.visible) {
                closeQueueContextMenu();
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, [contextMenu.visible, queueContextMenu.visible]);
    useEffect(() => {
        if (registerShuffleAnimationCallback && startShuffleAnimation) {
            registerShuffleAnimationCallback(startShuffleAnimation);

            return () => {
                if (unregisterShuffleAnimationCallback && startShuffleAnimation) {
                    unregisterShuffleAnimationCallback(startShuffleAnimation);
                }
            };
        }
    }, [registerShuffleAnimationCallback, unregisterShuffleAnimationCallback, startShuffleAnimation]);

    const userAvatar = useMemo(() => {
        if (!user) return null;

        if (user && user.profile_image_url) {
            return <img src={user.profile_image_url} alt="User Avatar" />;
        }

        const displayName = user && user.display_name ? user.display_name : '';
        if (!displayName) return <div className={cx('user-initial')}>U</div>;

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
    }, [user, cx]);

    const accountType = useMemo(() => {
        if (!user) return null;

        const type = user && user.account_type ? user.account_type : 'free';
        if (type.toLowerCase() === 'premium') {
            return (
                <div className={cx('user-subs', 'premium')}>
                    <svg
                        className={cx('premium-crown-icon')}
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        style={{
                            width: '16px !important',
                            height: '16px !important',
                        }}
                    >
                        <path
                            d="M5 16L3 4L7.5 8L12 4L16.5 8L21 4L19 16H5Z"
                            fill="url(#premiumGold)"
                            stroke="url(#premiumGoldStroke)"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M5 16H19V20H5V16Z"
                            fill="url(#premiumGold)"
                            stroke="url(#premiumGoldStroke)"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <defs>
                            <linearGradient id="premiumGold" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#fbbf24" />
                                <stop offset="50%" stopColor="#f59e0b" />
                                <stop offset="100%" stopColor="#d97706" />
                            </linearGradient>
                            <linearGradient id="premiumGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#f59e0b" />
                                <stop offset="100%" stopColor="#b45309" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <span className={cx('premium-text')}>PREMIUM</span>
                </div>
            );
        } else {
            return (
                <div
                    className={cx('user-subs', 'free')}
                    onClick={() => alert('Nâng cấp lên Premium để trải nghiệm tốt hơn!')}
                >
                    <span>Free</span>
                    <svg
                        className={cx('free-icon')}
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM17 13H7V11H17V13Z" />
                    </svg>
                </div>
            );
        }
    }, [user, cx, PremiumIcon]);

    const renderContent = (content) => {
        try {
            return content;
        } catch (error) {
            console.error('Render error:', error);
            return null;
        }
    };

    useEffect(() => {
        if (!Array.isArray(queue) || queue.length === 0) return;

        const latestTrack = queue[queue.length - 1];
        if (!latestTrack || !latestTrack.track_id) return;

        if (!loadingTracks.has(latestTrack.track_id)) {
            setLoadingTracks((prev) => {
                const newSet = new Set(prev);
                newSet.add(latestTrack.track_id);
                return newSet;
            });

            setTimeout(() => {
                setLoadingTracks((prev) => {
                    const newSet = new Set(prev);
                    newSet.delete(latestTrack.track_id);
                    return newSet;
                });
            }, 2000);
        }
    }, [queue, loadingTracks]);

    const handlePlayFromQueue = useCallback(
        async (index) => {
            if (index < 0 || index >= safeQueue.length) {
                console.error('Invalid queue index:', index);
                return;
            }

            const trackToPlay = safeQueue[index];
            if (!trackToPlay) {
                console.error('No track found at index:', index);
                return;
            }

            const tracksToRemove = safeQueue.slice(0, index + 1);
            const removingTrackIds = new Set(tracksToRemove.map((track) => track.track_id));

            setRemovingTracks(removingTrackIds);

            if (index > 0) {
                setPromotingTrack(trackToPlay.track_id);
            }

            await playTrackFromQueue(index, {
                animationDelay: 600,
                onComplete: () => {
                    setRemovingTracks(new Set());
                    setPromotingTrack(null);
                },
            });
        },
        [safeQueue, playTrackFromQueue],
    );
    const renderQueue = () => {
        if (isLoading) {
            return Array(3)
                .fill(null)
                .map((_, index) => <QueueTrackItem key={`skeleton-${index}`} isLoading={true} />);
        }

        return safeQueue.map((track, index) => {
            let animationClass = '';
            if (removingTracks.has(track.track_id)) {
                animationClass = 'queue-track-removing';
            } else if (promotingTrack === track.track_id) {
                animationClass = 'queue-track-promoting';
            }

            return (
                <QueueTrackItem
                    key={track.track_id}
                    track={track}
                    isLoading={loadingTracks.has(track.track_id)}
                    onRemove={removeFromQueue}
                    onClick={() => handlePlayFromQueue(index)}
                    animationClass={animationClass}
                />
            );
        });
    };
    useEffect(() => {
        if (isLogin) {
            if (currentUser) {
                setUser(currentUser);
            } else {
                const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                setUser(storedUser);
            }
        } else {
            setUser(null);
        }
    }, [isLogin, currentUser]);
    return (
        <>
            <aside className={cx('aside--root')}>
                {showAside || showQueueView ? (
                    <header>
                        <div className={cx('header--aside')}>
                            <div className={cx('header--aside-wrapper')}>
                                {isLogin && user ? (
                                    <div className={cx('header-logged')} ref={userNavRef}>
                                        <div
                                            className={cx('header-logged-wrapper', { active: showUserNav })}
                                            onClick={() => setShowUserNav(!showUserNav)}
                                        >
                                            <div className={cx('user-avatar')}>{userAvatar}</div>
                                            <div className={cx('user-info')}>
                                                <div className={cx('user-name')}>{user.display_name || 'User'}</div>
                                                {accountType}
                                            </div>
                                            <button
                                                className={cx('btn-acheron-dow', 'user-more-info', {
                                                    rotated: showUserNav,
                                                })}
                                            >
                                                <span>
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth="1.5"
                                                        stroke="currentColor"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                                        />
                                                    </svg>
                                                </span>
                                            </button>
                                        </div>
                                        {showUserNav && (
                                            <div className={cx('header-logged-nav')}>
                                                <div className={cx('header-logged-nav-wrapper')}>
                                                    {' '}
                                                    <div className={cx('header-nav-content')}>
                                                        <Link to={`/user/profile/${user.user_id}`}>
                                                            <button className={cx('nav-item')}>
                                                                <span>Profile</span>
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    fill="none"
                                                                    viewBox="0 0 24 24"
                                                                    strokeWidth="1.5"
                                                                    stroke="currentColor"
                                                                    class="size-6"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        </Link>
                                                        <Link to={`/settings/${currentUser?.user_id}`}>
                                                            <button className={cx('nav-item')}>
                                                                <span>Settings</span>
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    viewBox="0 0 24 24"
                                                                    strokeWidth="1.5"
                                                                    stroke="currentColor"
                                                                    style={{
                                                                        fill: 'transparent !important',
                                                                    }}
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"
                                                                    />
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        </Link>
                                                        {/* Only show Upgrade to Premium for free accounts */}
                                                        {user?.account_type?.toLowerCase() !== 'premium' && (
                                                            <button
                                                                className={cx('nav-item', 'upgrade-premium')}
                                                                onClick={handleUpgradeToPremium}
                                                            >
                                                                <span>Upgrade to Premium</span>
                                                                <svg
                                                                    className={cx('premium-crown-icon')}
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    style={{
                                                                        width: '16px !important',
                                                                        height: '16px !important',
                                                                    }}
                                                                >
                                                                    <path
                                                                        d="M5 16L3 4L7.5 8L12 4L16.5 8L21 4L19 16H5Z"
                                                                        fill="url(#premiumGold)"
                                                                        stroke="url(#premiumGoldStroke)"
                                                                        strokeWidth="1.5"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    />
                                                                    <path
                                                                        d="M5 16H19V20H5V16Z"
                                                                        fill="url(#premiumGold)"
                                                                        stroke="url(#premiumGoldStroke)"
                                                                        strokeWidth="1.5"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    />
                                                                    <defs>
                                                                        <linearGradient
                                                                            id="premiumGold"
                                                                            x1="0%"
                                                                            y1="0%"
                                                                            x2="100%"
                                                                            y2="100%"
                                                                        >
                                                                            <stop offset="0%" stopColor="#fbbf24" />
                                                                            <stop offset="50%" stopColor="#f59e0b" />
                                                                            <stop offset="100%" stopColor="#d97706" />
                                                                        </linearGradient>
                                                                        <linearGradient
                                                                            id="premiumGoldStroke"
                                                                            x1="0%"
                                                                            y1="0%"
                                                                            x2="100%"
                                                                            y2="100%"
                                                                        >
                                                                            <stop offset="0%" stopColor="#f59e0b" />
                                                                            <stop offset="100%" stopColor="#b45309" />
                                                                        </linearGradient>
                                                                    </defs>
                                                                </svg>
                                                            </button>
                                                        )}                                                        
                                                        <button 
                                                            className={cx('nav-item')}
                                                            onClick={() => window.open('https://artist.yfitops.online', '_blank')}
                                                        >
                                                            <span>Become an Artist</span>
                                                            <svg
                                                                xmlns="http://www.w3.org/2000/svg"
                                                                fill="none"
                                                                viewBox="0 0 24 24"
                                                                strokeWidth="1.5"
                                                                stroke="currentColor"
                                                                class="size-6"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z"
                                                                />
                                                            </svg>
                                                        </button>                                                        <button 
                                                            className={cx('nav-item')}
                                                            onClick={() => window.open('https://creator.yfitops.online', '_blank')}
                                                        >
                                                            <span>Become a Creator</span>
                                                            <svg
                                                                xmlns="http://www.w3.org/2000/svg"
                                                                fill="none"
                                                                viewBox="0 0 24 24"
                                                                strokeWidth="1.5"
                                                                stroke="currentColor"
                                                                class="size-6"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
                                                                />
                                                            </svg>
                                                        </button>
                                                    </div>                                                    
                                                    <div className={cx('header-nav-footer')}>
                                                        {' '}
                                                        <button
                                                            className={cx('btn-logout')}
                                                            onClick={
                                                                async () => {
                                                                await logout();
                                                                setIsLogin(false);
                                                                setShowUserNav(false);
                                                                // Navigate to login page immediately
                                                                navigate('/login');
                                                            }}
                                                        >
                                                            <span>Log out</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className={cx('header-unlogged')}>
                                        <button className={cx('btn-sign-up')}>
                                            <Link to="/signup">
                                                <a href="">Sign up</a>
                                            </Link>
                                        </button>
                                        <button className={cx('btn-login')}>
                                            <Link to="/login">
                                                <a href="">Log in</a>
                                            </Link>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>
                ) : null}
                {showAside && (
                    <>
                        <div className={cx('music-info--aside')}>
                            <div className={cx('music-info-header')}>
                                {isLoading ? (
                                    <div
                                        className={cx('skeleton-text', 'skeleton-pulse')}
                                        style={{ width: '200px' }}
                                    ></div>
                                ) : (
                                    <span className={cx('music-name')}>{getContentTypeDisplay()}</span>
                                )}
                                {safeCurrentTrack && (
                                    <div className={cx('music-info-nav')}>
                                        <button className={cx('btn-more-info--music')} onClick={handleContextMenuClick}>
                                            <span>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 16 16"
                                                >
                                                    <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                                                </svg>
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>{' '}
                            <div className={cx('music-image')}>
                                {isLoading ? (
                                    <div
                                        className={cx('skeleton-album', 'skeleton-pulse')}
                                        style={{ width: '100%', height: '100%', borderRadius: '4px' }}
                                    ></div>
                                ) : safeCurrentTrack ? (
                                    <img
                                        src={
                                            safeCurrentTrack.trackimage_url ||
                                            safeCurrentTrack.album_image_url ||
                                            safeCurrentTrack.podcast_image_url ||
                                            DefaultAlbumCover
                                        }
                                        alt={safeCurrentTrack.title || 'Cover Image'}
                                    />
                                ) : (
                                    <div className={cx('empty-album-cover')}>
                                        <svg
                                            data-encore-id="icon"
                                            role="img"
                                            aria-hidden="true"
                                            data-testid="playlist"
                                            viewBox="0 0 24 24"
                                            fill="var(--spotify-primary-color)"
                                        >
                                            <path d="M6 3h15v15.167a3.5 3.5 0 1 1-3.5-3.5H19V5H8v13.167a3.5 3.5 0 1 1-3.5-3.5H6V3zm0 13.667H4.5a1.5 1.5 0 1 0 1.5 1.5v-1.5zm13 0h-1.5a1.5 1.5 0 1 0 1.5 1.5v-1.5z"></path>
                                        </svg>
                                    </div>
                                )}
                            </div>{' '}
                            <div className={cx('music-info-wrapper')}>
                                <div className={cx('music-info')}>
                                    {isLoading ? (
                                        <>
                                            <div
                                                className={cx('skeleton-text', 'skeleton-pulse')}
                                                style={{ width: '80%', marginBottom: '8px' }}
                                            ></div>
                                            <div
                                                className={cx('skeleton-text', 'short', 'skeleton-pulse')}
                                                style={{ width: '60%' }}
                                            ></div>
                                        </>
                                    ) : safeCurrentTrack ? (
                                        <>
                                            {' '}
                                            <Link
                                                to={
                                                    safeCurrentTrack.podcast_id
                                                        ? `/podcast/${safeCurrentTrack.podcast_id}`
                                                        : `/song/${safeCurrentTrack.track_id}`
                                                }
                                            >
                                                <span className={cx('music-name')}>{safeCurrentTrack.title}</span>
                                            </Link>
                                            {renderArtistLinks(safeCurrentTrack)}
                                        </>
                                    ) : (
                                        <div className={cx('empty-track-info')}>
                                            <span className={cx('empty-track-title')}>Start listening!</span>
                                            <span className={cx('empty-track-subtitle')}>
                                                Pick a song to see details here
                                            </span>
                                        </div>
                                    )}
                                </div>
                                {safeCurrentTrack && (
                                    <div className={cx('music-option')}>                                        
                                    <button 
                                    className={cx('btn-share-music')}
                                    onClick={() => {
                                        const shareType = safeCurrentTrack.podcast_id ? 'podcast' : 'track';
                                        const shareId = safeCurrentTrack.podcast_id || safeCurrentTrack.track_id;
                                        handleShare(shareType, shareId);
                                    }}
                                        >
                                            <span>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 16 16"
                                                >
                                                    <path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path>
                                                    <path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path>
                                                </svg>
                                            </span>
                                        </button>{' '}
                                        <button
                                            className={cx(getAnimationClasses('btn-favorite-music'))}
                                            onClick={handleToggleWithAnimation}
                                            disabled={isFavoriteLoading}
                                            title={
                                                isCurrentTrackFavorited
                                                    ? `Remove from ${
                                                          safeCurrentTrack?.podcast_id ? 'Your Episodes' : 'Liked Songs'
                                                      }`
                                                    : `Add to ${
                                                          safeCurrentTrack?.podcast_id ? 'Your Episodes' : 'Liked Songs'
                                                      }`
                                            }
                                        >
                                            <span>
                                                {isCurrentTrackFavorited ? (
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="none"
                                                        width="32"
                                                        height="32"
                                                        strokeWidth="2"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                                                        ></path>
                                                    </svg>
                                                ) : (
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="none"
                                                        width="32"
                                                        height="32"
                                                        strokeWidth="2"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                                                        ></path>
                                                    </svg>
                                                )}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>
                            {safeCurrentTrack?.artist_name && (
                                <div className={cx('music-credit')}>
                                    <div className={cx('music-credit-header')}>
                                        <span>Credits</span>
                                        <button
                                            className={cx('btn-show-music-credit')}
                                            onClick={() => {
                                                setShowCreditModal(true);
                                            }}
                                        >
                                            <span className={cx('transition-0-3')}>Show All</span>
                                        </button>
                                    </div>

                                    {/* Enhanced Credits Section with Multiple Artists Support */}
                                    {(() => {
                                        const trackArtists = parseTrackArtists(safeCurrentTrack);
                                        const displayedArtists = trackArtists.slice(0, 3);
                                        const hasMoreArtists = trackArtists.length > 3;

                                        return (
                                            <div className={cx('music-credit-artists-wrapper')}>
                                                {displayedArtists.map((artist, index) => (
                                                    <ArtistCredit
                                                        key={`${artist.artist_id || 'unknown'}-${index}`}
                                                        artist={artist}
                                                        role={index === 0 ? 'Primary Artist' : 'Artist'}
                                                        styles={styles}
                                                    />
                                                ))}
                                                {hasMoreArtists && (
                                                    <div className={cx('music-credit-more')}>
                                                        <span>+{trackArtists.length - 3} more artists</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                        <div className={cx('music-next-queue')}>
                            <div className={cx('music-next-queue--header')}>
                                <span>Next in queue</span>
                                <button
                                    className={cx('btn-open-queue')}
                                    onClick={() => {
                                        setShowQueueView(true);
                                        setShowAside(false);
                                    }}
                                >
                                    <span className={cx('transition-0-3')}>Open queue</span>
                                </button>
                            </div>
                            {isLoading ? (
                                <SkeletonLoading />
                            ) : safeQueue.length > 0 && safeQueue[0] ? (
                                <div className={cx('music-next-queue--wrapper', 'queue-wrapper')}>
                                    <div className={cx('music-next-image', 'queue-image')}>
                                        <img
                                            src={
                                                safeQueue[0]?.trackimage_url ||
                                                safeQueue[0]?.album_image_url ||
                                                DefaultAlbumCover
                                            }
                                            alt={safeQueue[0]?.title || 'Next track'}
                                        />{' '}
                                        <div className={cx('music-next-queue--over', 'queue--over')}>
                                            <button onClick={() => safeQueue[0] && handlePlayFromQueue(0)}>
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-hidden="true"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                    </svg>
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                    <div className={cx('music-next-info', 'queue-info')}>
                                        <div className={cx('music-next-name', 'queue-name')}>
                                            <span>{safeQueue[0]?.title || safeQueue[0]?.name || 'Unknown Track'}</span>
                                        </div>
                                        <div className={cx('music-next-artist', 'queue-desc')}>
                                            <span>{getArtistDisplay(safeQueue[0])}</span>
                                        </div>
                                    </div>
                                    <button
                                        className={cx('btn-queue-music')}
                                        onClick={(e) => handleQueueContextMenuClick(e, safeQueue[0], 0)}
                                        title="More options"
                                    >
                                        <span>
                                            <svg role="img" aria-hidden="true" viewBox="0 0 16 16">
                                                <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                                            </svg>
                                        </span>
                                    </button>
                                </div>
                            ) : (
                                <div className={cx('queue-empty-state')}>
                                    <div className={cx('empty-queue-icon')}>
                                        <svg
                                            width="48"
                                            height="48"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            xmlns="http://www.w3.org/2000/svg"
                                        >
                                            <path
                                                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM9.5 8.5c0-.28.22-.5.5-.5s.5.22.5.5-.22.5-.5.5-.5-.22-.5-.5zm5 0c0-.28.22-.5.5-.5s.5.22.5.5-.22.5-.5.5-.5-.22-.5-.5zM12 17.5c-2.33 0-4.31-1.46-5.11-3.5h10.22c-.8 2.04-2.78 3.5-5.11 3.5z"
                                                fill="currentColor"
                                                opacity="0.6"
                                            />
                                        </svg>
                                    </div>
                                    <div className={cx('empty-queue-content')}>
                                        <p className={cx('empty-queue-title')}>Your queue is empty</p>
                                        <p className={cx('empty-queue-subtitle')}>Add songs to see them here</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}
                {/* Debug loading state when isLoading is true */}
                {/* {isLoading && <div style={{position: 'absolute', top: 10, right: 10, color: 'white', background: '#333', padding: '5px', zIndex: 10000}}>Loading...</div>} */}
                {showQueueView && (
                    <div className={cx('queue-view-wrapper')}>
                        <div className={cx('queue-view-header')}>
                            <div className={cx('queue-view-header-wrapper')}>
                                <h3>Queue</h3>
                                <button
                                    className={cx('btn-close-queue')}
                                    onClick={() => {
                                        setShowQueueView(false);
                                    }}
                                >
                                    <span>
                                        <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16">
                                            <path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06Z"></path>
                                        </svg>
                                    </span>
                                </button>
                            </div>
                        </div>
                        <div className={cx('queue-view-content')}>
                            <div className={cx('queue-view-content-wrapper')}>
                                {/* Now Playing Section */}
                                <div className={cx('queue-view-playing')}>
                                    <div className={cx('queue-view-playing-wrapper')}>
                                        <div className={cx('queue-view-playing-header')}>
                                            <span>Now playing</span>
                                        </div>{' '}
                                        {safeCurrentTrack ? (
                                            <div className={cx('queue-view-playing-content')}>
                                                <div className={cx('queue-view-playing-item')}>
                                                    <div className={cx('queue-view-playing-item-wrapper')}>
                                                        <div className={cx('queue-view-playing-image')}>
                                                            <div className={cx('queue-view-playing-image-wrapper')}>
                                                                <img
                                                                    src={
                                                                        safeCurrentTrack.trackimage_url ||
                                                                        safeCurrentTrack.album_image_url ||
                                                                        safeCurrentTrack.podcast_image_url ||
                                                                        DefaultAlbumCover
                                                                    }
                                                                    alt={safeCurrentTrack.title || 'Now Playing'}
                                                                />
                                                                <div className={cx('queue--over')}>
                                                                    <button onClick={() => togglePlay()}>
                                                                        <span>
                                                                            <svg
                                                                                data-encore-id="icon"
                                                                                role="img"
                                                                                aria-hidden="true"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                {isPlaying ? (
                                                                                    <path d="M5.7 3a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7H5.7zm10 0a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                                                                ) : (
                                                                                    <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                                )}
                                                                            </svg>
                                                                        </span>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className={cx('queue-view-playing-info')}>
                                                            <h2
                                                                className={cx(
                                                                    'queue-view-playing-name',
                                                                    'text-overflow-1-lines',
                                                                )}
                                                            >
                                                                {safeCurrentTrack.title || 'Unknown Track'}
                                                            </h2>
                                                            <span
                                                                className={cx(
                                                                    'queue-view-playing-artist',
                                                                    'text-overflow-1-lines',
                                                                )}
                                                            >
                                                                {getArtistDisplay(safeCurrentTrack)}
                                                            </span>
                                                        </div>
                                                        <button
                                                            className={cx('btn-more-option')}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();

                                                                const viewportWidth = window.innerWidth;
                                                                const viewportHeight = window.innerHeight;
                                                                const menuWidth = 280;
                                                                const menuHeight = 400;

                                                                let x = e.clientX;
                                                                let y = e.clientY;

                                                                x = Math.min(x, viewportWidth - menuWidth - 20);
                                                                if (y + menuHeight > viewportHeight) {
                                                                    y = viewportHeight - menuHeight - 20;
                                                                }
                                                                x = Math.max(20, x);
                                                                y = Math.max(20, y);

                                                                const formattedTrack = {
                                                                    track_id: safeCurrentTrack.track_id,
                                                                    podcast_id: safeCurrentTrack.podcast_id,
                                                                    title:
                                                                        safeCurrentTrack.title || safeCurrentTrack.name,
                                                                    artist_name: getArtistDisplay(safeCurrentTrack),
                                                                    artist_id: safeCurrentTrack.artist_id,
                                                                    trackimage_url:
                                                                        safeCurrentTrack.trackimage_url ||
                                                                        safeCurrentTrack.album_image_url ||
                                                                        safeCurrentTrack.podcast_image_url,
                                                                    duration: safeCurrentTrack.duration,
                                                                    explicit: safeCurrentTrack.explicit,
                                                                    audio_url: safeCurrentTrack.audio_url,
                                                                    content_type: safeCurrentTrack.podcast_id
                                                                        ? 'podcast'
                                                                        : 'track',
                                                                    type: safeCurrentTrack.podcast_id
                                                                        ? 'podcast'
                                                                        : 'track',
                                                                };

                                                                setContextMenu({
                                                                    visible: true,
                                                                    position: { x, y },
                                                                    track: formattedTrack,
                                                                });
                                                            }}
                                                        >
                                                            <span>
                                                                <svg
                                                                    data-encore-id="icon"
                                                                    role="img"
                                                                    aria-hidden="true"
                                                                    viewBox="0 0 16 16"
                                                                >
                                                                    <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                                                                </svg>
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className={cx('queue-view-empty-state')}>
                                                <div className={cx('empty-playing-icon')}>
                                                    <svg
                                                        width="64"
                                                        height="64"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                    >
                                                        <path
                                                            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
                                                            fill="currentColor"
                                                            opacity="0.4"
                                                        />
                                                    </svg>
                                                </div>
                                                <div className={cx('empty-playing-content')}>
                                                    <h3>Nothing playing</h3>
                                                    <p>Choose a song to start listening</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Next Up Section */}
                                <div className={cx('queue-view-nextup')}>
                                    <div className={cx('queue-view-nextup-wrapper')}>
                                        <div
                                            className={cx('queue-view-playing-header', {
                                                shuffling: isShuffling || animatingTracks,
                                            })}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span>Next Up</span>
                                                {(isShuffling || animatingTracks) && (
                                                    <div className={cx('shuffle-indicator')}>
                                                        <svg viewBox="0 0 16 16" fill="currentColor">
                                                            <path d="M13.151.922a.75.75 0 1 0-1.06 1.06L13.109 3H11.16a3.75 3.75 0 0 0-2.873 1.34l-6.173 7.356A2.25 2.25 0 0 1 .39 12.5H0V14h.391a3.75 3.75 0 0 0 2.873-1.34l6.173-7.356a2.25 2.25 0 0 1 1.724-.804h1.947l-1.017 1.018a.75.75 0 0 0 1.06 1.06L15.98 3.75 13.151.922zM.391 3.5H0V2h.391c1.109 0 2.16.49 2.873 1.34L4.89 5.277l-.979 1.167L1.287 4.84A2.25 2.25 0 0 0 .39 3.5z" />
                                                            <path d="m7.5 10.723.98-1.167.957 1.14a2.25 2.25 0 0 0 1.724.804h1.947l-1.017-1.018a.75.75 0 1 1 1.06-1.06l2.829 2.828-2.829 2.828a.75.75 0 1 1-1.06-1.06L13.109 13H11.16a3.75 3.75 0 0 1-2.873-1.34l-.787-.938z" />
                                                        </svg>
                                                        Shuffling...
                                                    </div>
                                                )}
                                            </div>
                                            {safeQueue.length > 0 && (
                                                <button
                                                    className={cx('btn-clear-queue')}
                                                    onClick={() => window.showClearQueueModal(true)}
                                                    title="Clear queue"
                                                >
                                                    Clear queue
                                                </button>
                                            )}
                                        </div>
                                        <div className={cx('queue-view-playing-content')}>
                                            {isAddingToQueue && (
                                                <div className={cx('queue-view-playing-item', 'loading-item')}>
                                                    <div className={cx('queue-view-playing-item-wrapper')}>
                                                        <div className={cx('queue-view-playing-image')}>
                                                            <div className={cx('queue-view-playing-image-wrapper')}>
                                                                <div
                                                                    className={skeletonCx(
                                                                        'skeleton-album',
                                                                        'skeleton-pulse',
                                                                    )}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                        <div className={cx('queue-view-playing-info')}>
                                                            <div
                                                                className={skeletonCx(
                                                                    'skeleton-text',
                                                                    'skeleton-pulse',
                                                                )}
                                                            ></div>
                                                            <div
                                                                className={skeletonCx(
                                                                    'skeleton-text',
                                                                    'short',
                                                                    'skeleton-pulse',
                                                                )}
                                                            ></div>
                                                        </div>
                                                        <div
                                                            className={skeletonCx('skeleton-button', 'skeleton-pulse')}
                                                        ></div>
                                                    </div>
                                                </div>
                                            )}{' '}
                                            {safeQueue.length > 0 ? (
                                                safeQueue.map((track, index) => {
                                                    const animationClass = getTrackAnimationClass(track);

                                                    return (
                                                        <div
                                                            className={cx('queue-view-playing-item', {
                                                                'new-item-loading': track.track_id === newItemId,
                                                                'shuffle-transitioning': isShuffling || animatingTracks,
                                                                [animationClass]: !!animationClass,
                                                            })}
                                                            key={`${track.track_id || track.podcast_id}-${index}`}
                                                            style={{
                                                                animationDelay: animationClass
                                                                    ? `${index * 50}ms`
                                                                    : '0ms',
                                                            }}
                                                        >
                                                            <div className={cx('queue-view-playing-item-wrapper')}>
                                                                <div className={cx('queue-view-playing-image')}>
                                                                    <div
                                                                        className={cx(
                                                                            'queue-view-playing-image-wrapper',
                                                                        )}
                                                                    >
                                                                        <img
                                                                            src={
                                                                                track?.trackimage_url ||
                                                                                track?.album_image_url ||
                                                                                track?.podcast_image_url ||
                                                                                DefaultAlbumCover
                                                                            }
                                                                            alt={track?.title || 'Queue Item'}
                                                                        />
                                                                        <div className={cx('queue--over')}>
                                                                            <button
                                                                                onClick={() =>
                                                                                    handlePlayFromQueue(index)
                                                                                }
                                                                            >
                                                                                <span>
                                                                                    <svg
                                                                                        data-encore-id="icon"
                                                                                        role="img"
                                                                                        aria-hidden="true"
                                                                                        viewBox="0 0 24 24"
                                                                                    >
                                                                                        <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                                    </svg>
                                                                                </span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className={cx('queue-view-playing-info')}>
                                                                    <h2
                                                                        className={cx(
                                                                            'queue-view-playing-name',
                                                                            'text-overflow-1-lines',
                                                                        )}
                                                                    >
                                                                        {track?.title || track?.name || 'Unknown Track'}
                                                                    </h2>
                                                                    <span
                                                                        className={cx(
                                                                            'queue-view-playing-artist',
                                                                            'text-overflow-1-lines',
                                                                        )}
                                                                    >
                                                                        {getArtistDisplay(track)}
                                                                    </span>
                                                                </div>{' '}
                                                                <button
                                                                    className={cx('btn-more-option')}
                                                                    onClick={(e) =>
                                                                        handleQueueContextMenuClick(e, track, index)
                                                                    }
                                                                    title="More options"
                                                                >
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 16 16"
                                                                        >
                                                                            <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            ) : !isAddingToQueue ? (
                                                <div className={cx('queue-view-empty-state')}>
                                                    <div className={cx('empty-queue-icon')}>
                                                        <svg
                                                            width="56"
                                                            height="56"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                d="M19 7H5c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-7 6c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-4 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm8 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
                                                                fill="currentColor"
                                                                opacity="0.5"
                                                            />
                                                        </svg>
                                                    </div>
                                                    <div className={cx('empty-queue-content')}>
                                                        <span className={cx('empty-queue-title')}>
                                                            Your queue is empty
                                                        </span>
                                                        <p className={cx('empty-queue-subtitle')}>
                                                            Add songs to your queue to see them here
                                                        </p>
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {/* Modal moved to DefaultLayout */}
            </aside>{' '}
            {/* Context Menu for currently playing track - rendered outside aside using portal */}
            {contextMenu.visible &&
                createPortal(
                    <TrackContextMenu
                        track={contextMenu.track}
                        position={contextMenu.position}
                        onClose={closeContextMenu}
                        hidePlay={true}
                        hideViewQueue={true}
                    />,
                    document.body,
                )}
            {/* Context Menu for queue items - rendered outside aside using portal */}
            {queueContextMenu.visible &&
                createPortal(
                    <TrackContextMenu
                        track={queueContextMenu.track}
                        position={queueContextMenu.position}
                        onClose={closeQueueContextMenu}
                        hidePlay={true}
                        hideViewQueue={true}
                        hideReport={queueContextMenu.track?.content_type === 'podcast'}
                        queueIndex={queueContextMenu.queueIndex}
                        onRemoveFromQueue={removeFromQueue}
                        submenuDirection="left"
                    />,
                    document.body,
                )}
            {/* Credits Modal - rendered outside aside using portal */}
            {showCreditModal &&
                createPortal(
                    <div className={cx('show-credit-modal', 'modal')}>
                        <div className={cx('show-credit-modal-wrapper', 'modal-wrapper')}>
                            <div className={cx('show-credit-content', 'modal-content')}>
                                <div className={cx('show-credit-content-wrapper', 'modal-content-wrapper')}>
                                    <div className={cx('credit-content-header')}>
                                        <p>Credits</p>
                                        <button
                                            className={cx('btn-close-modal')}
                                            onClick={() => {
                                                setShowCreditModal(false);
                                            }}
                                        >
                                            <span>
                                                <svg
                                                    width="18"
                                                    height="18"
                                                    viewBox="0 0 32 32"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                >
                                                    <path
                                                        d="M31.098 29.794L16.955 15.65 31.097 1.51 29.683.093 15.54 14.237 1.4.094-.016 1.508 14.126 15.65-.016 29.795l1.414 1.414L15.54 17.065l14.144 14.143"
                                                        fill="white"
                                                        fillRule="evenodd"
                                                    ></path>
                                                </svg>
                                            </span>
                                        </button>
                                    </div>
                                    <hr />
                                    <div className={cx('credit-content-main')}>
                                        <div className={cx('credit-modal-header-info')}>
                                            <div className={cx('credit-modal-track-image')}>
                                                <img
                                                    src={
                                                        safeCurrentTrack?.trackimage_url ||
                                                        safeCurrentTrack?.album_image_url ||
                                                        safeCurrentTrack?.podcast_image_url
                                                    }
                                                    alt={safeCurrentTrack?.title || 'Track'}
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                    }}
                                                />
                                            </div>
                                            <div className={cx('credit-modal-track-info')}>
                                                <p className={cx('credit-modal-track-title')}>
                                                    {safeCurrentTrack?.title || 'Unknown Track'}
                                                </p>
                                                <p className={cx('credit-modal-content-type')}>
                                                    {getContentTypeDisplay()}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Role-based Artists Display */}
                                        {(() => {
                                            const primaryArtists = getPrimaryArtists(safeCurrentTrack);
                                            const writerArtists = getWriterArtists(safeCurrentTrack);
                                            const producerArtists = getProducerArtists(safeCurrentTrack);
                                            const renderArtistSection = (artists, title, keyPrefix) => {
                                                if (!artists || artists.length === 0) return null;

                                                return (
                                                    <div className={cx('credit-modal-section')}>
                                                        <span className={cx('credit-modal-title')}>{title}</span>
                                                        <div className={cx('credit-modal-artists-list')}>
                                                            {artists.map((artist, index) => (
                                                                <div
                                                                    key={`${keyPrefix}-${
                                                                        artist.artist_id || 'unknown'
                                                                    }-${index}`}
                                                                    className={cx('credit-modal-artist-item')}
                                                                >
                                                                    {artist.artist_id ? (
                                                                        <Link
                                                                            to={`/artist/profile/${artist.artist_id}`}
                                                                            className={cx('credit-modal-artist-link')}
                                                                            onClick={() => {
                                                                                setShowCreditModal(false);
                                                                            }}
                                                                        >
                                                                            <span className={cx('credit-modal-artist')}>
                                                                                {artist.name}
                                                                            </span>
                                                                        </Link>
                                                                    ) : (
                                                                        <span className={cx('credit-modal-artist')}>
                                                                            {artist.name}
                                                                        </span>
                                                                    )}
                                                                    {artist.artist_id && (
                                                                        <FollowButton artistId={artist.artist_id} />
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            };

                                            return (
                                                <div className={cx('credit-modal-sections')}>
                                                    {renderArtistSection(primaryArtists, 'Performed by', 'performed')}
                                                    {renderArtistSection(writerArtists, 'Written by', 'written')}
                                                    {renderArtistSection(producerArtists, 'Produced by', 'produced')}

                                                    {primaryArtists.length === 0 &&
                                                        writerArtists.length === 0 &&
                                                        producerArtists.length === 0 && (
                                                            <div className={cx('credit-modal-empty')}>
                                                                <span>No artist credits available</span>
                                                            </div>
                                                        )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
};

export default Aside;
