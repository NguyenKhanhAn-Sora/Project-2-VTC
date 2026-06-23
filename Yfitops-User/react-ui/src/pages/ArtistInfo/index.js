import styles from './ArtistInfo.module.scss';
import classNames from 'classnames/bind';
import LifeImg from '../../assets/img/Music-Image/Life.jfif';
import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getArtistById, getArtistTopTracks, checkFollowingArtist, followUnfollowArtist } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';
import FavoriteButton from '../../components/FavoriteButton';
import TrackContextMenu from '../../components/TrackContextMenu';
import { useFavorite } from '../../hooks/useFavorite';
import { useAudio } from '../../store/AudioContext';
import { handleShare } from '../../utils/shareUtils';

function ArtistInfo() {
    const cx = classNames.bind(styles);
    const { artistId } = useParams();
    const { play, togglePlay, currentTrack, isPlaying, addMultipleToQueue } = useAudio();
    const [artist, setArtist] = useState(null);
    const [topTracks, setTopTracks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    // Context menu state
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
    });

    // Fetch artist data and top tracks
    useEffect(() => {
        const fetchArtistData = async () => {
            try {
                setLoading(true); // Get artist details
                const artistResponse = await getArtistById(artistId);
                if (artistResponse.status === 'success') {
                    setArtist(artistResponse.data);

                    // Use top_tracks from artist data instead of separate API call
                    if (artistResponse.data.top_tracks) {
                        setTopTracks(artistResponse.data.top_tracks);
                    } else if (artistResponse.data.tracks) {
                        setTopTracks(artistResponse.data.tracks);
                    }
                } else {
                    setError('Failed to load artist data');
                    setLoading(false);
                    return;
                }

                // Check if user follows this artist
                const followResponse = await checkFollowingArtist(artistId);
                if (followResponse.status === 'success') {
                    setIsFollowing(followResponse.isFollowing);
                }

                setLoading(false);
            } catch (err) {
                console.error('Error fetching artist data:', err);
                setError('An error occurred while loading artist data');
                setLoading(false);
            }
        };

        if (artistId && artistId !== 'unknown') {
            fetchArtistData();
        } else {
            setError('Invalid artist ID');
            setLoading(false);
        }
    }, [artistId]);
    // Handle follow/unfollow functionality
    const handleFollowToggle = async () => {
        if (followLoading) return;

        try {
            setFollowLoading(true);
            const response = await followUnfollowArtist(artistId, !isFollowing);

            if (response.status === 'success') {
                setIsFollowing(!isFollowing);
                console.log(`Artist ${!isFollowing ? 'followed' : 'unfollowed'} successfully`);
            }
        } catch (error) {
            console.error('Error toggling follow status:', error);
            // Optionally show toast notification here
        } finally {
            setFollowLoading(false);
        }
    };
    // Format number of monthly listeners
    const formatListenerCount = (count) => {
        if (!count) return '0';
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        } else if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }
        return count.toString();
    };

    // Format play count
    const formatPlayCount = (count) => {
        if (!count || count === 0) return '0';
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        } else if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }
        return count.toString();
    };

    // Format duration from seconds to MM:SS
    const formatDuration = (seconds) => {
        if (!seconds) return '00:00';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Handle context menu for tracks
    const handleTrackContextMenu = (e, track) => {
        e.preventDefault();
        e.stopPropagation();

        // Format track data for context menu
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: artist.name,
            artist_id: artist.artist_id,
            trackimage_url: track.trackimage_url,
            duration: track.duration,
            explicit: track.explicit,
            audio_url: track.audio_url,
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

    // Track Favorite Component for reuse
    const TrackFavoriteButton = ({ track }) => {
        const { isFavorited, isLoading, toggleFavorite } = useFavorite(track, 'track');
        return (
            <FavoriteButton
                toggleFavorite={toggleFavorite}
                isFavorited={isFavorited}
                isLoading={isLoading}
                styles={styles}
                title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                size={14}
            />
        );
    };

    // Check if a track is currently playing
    const isCurrentTrack = (track) => {
        if (!currentTrack || !track) return false;
        return currentTrack.track_id === track.track_id;
    }; // Handle play/pause for individual tracks
    const handleTrackPlay = (track) => {


        if (isCurrentTrack(track)) {
            togglePlay();
        } else {
            // Format track data for AudioContext
            const formattedTrack = {
                track_id: track.track_id,
                title: track.title,
                artist_name: track.artist_name || artist.name,
                artist_id: track.artist_id || artist.artist_id,
                trackimage_url: track.trackimage_url,
                duration: track.duration,
                explicit: track.explicit,
                audio_url: track.audio_url,
            };
            play(formattedTrack, 'track');
        }
    };    // Handle play all tracks from this artist
    const handlePlayAllTracks = async () => {
        if (topTracks.length > 0) {
            try {
                const formattedTracks = topTracks.map(track => ({
                    track_id: track.track_id,
                    title: track.title,
                    artist_name: artist.name,
                    artist_id: artist.artist_id,
                    trackimage_url: track.trackimage_url,
                    duration: track.duration,
                    explicit: track.explicit,
                    audio_url: track.audio_url,
                    content_type: 'track',
                    type: 'track'
                }));
                
                const result = await addMultipleToQueue(formattedTracks, 'artist', artist.artist_id, `${artist.name} - Top Tracks`);
                if (result && result.success) {
                    console.log(`✅ Added ${formattedTracks.length} tracks from ${artist.name} to queue`);
                }
            } catch (error) {
                console.error('Error adding tracks to queue:', error);
            }
        }
    };

    return (
        <div className={cx('artist-info-root')}>
            <content>
                {loading ? (
                    <LoadingAnimation text="Loading artist information..." />
                ) : error ? (
                    <div className={cx('error-message')}>
                        <p>{error}</p>
                        <Link to="/">Return to Home</Link>
                    </div>
                ) : artist ? (
                    <div className={cx('artist-info-wrapper')}>
                        <div className={cx('artist-info-container')}>
                            <div className={cx('artist-info-header')}>
                                <div className={cx('header--content')}>
                                    <div className={cx('artist-theme-image')}>
                                        <img src={artist.header_image_url || LifeImg} alt={artist.name} />
                                    </div>
                                    <div className={cx('artist-info')}>
                                        <span className={cx('artist-verified')}>
                                            {artist.verified ? (
                                                <>
                                                    <span className={cx('verified-icon')}>
                                                        <svg
                                                            data-encore-id="verifiedBadge"
                                                            role="img"
                                                            aria-hidden="false"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <title>Verified account</title>
                                                            <path d="M10.814.5a1.658 1.658 0 0 1 2.372 0l2.512 2.572 3.595-.043a1.658 1.658 0 0 1 1.678 1.678l-.043 3.595 2.572 2.512c.667.65.667 1.722 0 2.372l-2.572 2.512.043 3.595a1.658 1.658 0 0 1-1.678 1.678l-3.595-.043-2.512 2.572a1.658 1.658 0 0 1-2.372 0l-2.512-2.572-3.595.043a1.658 1.658 0 0 1-1.678-1.678l.043-3.595L.5 13.186a1.658 1.658 0 0 1 0-2.372l2.572-2.512-.043-3.595a1.658 1.658 0 0 1 1.678-1.678l3.595.043L10.814.5zm6.584 9.12a1 1 0 0 0-1.414-1.413l-6.011 6.01-1.894-1.893a1 1 0 0 0-1.414 1.414l3.308 3.308 7.425-7.425z"></path>
                                                        </svg>
                                                    </span>
                                                    Verified Artist
                                                </>
                                            ) : (
                                                'Unverified Artist'
                                            )}
                                        </span>
                                        <span className={cx('artist-name', 'text-overflow-2-lines')}>
                                            <h1>{artist.name}</h1>
                                        </span>
                                        <div className={cx('artist-detail')}>
                                            <span className={cx('artist-listened')}>
                                                {formatListenerCount(artist.monthly_listeners || 'unknow')} monthly
                                                listeners
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className={cx('artist-info-content')}>
                                <div className={cx('content--background')}></div>
                                <div>
                                    <div className={cx('artist-info-content--control')}>
                                        <div className={cx('artist-info-content--control-wrapper')}>
                                            {' '}
                                            <div className={cx('control--wrapper')}>
                                                <button
                                                    className={cx('btn-play-playlist')}
                                                    onClick={handlePlayAllTracks}
                                                    title="Play all tracks"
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
                                                <button
                                                    onClick={handleFollowToggle}
                                                    disabled={followLoading}
                                                    className={cx('btn-follow-artist', {
                                                        followed: isFollowing,
                                                        loading: followLoading,
                                                    })}
                                                >
                                                    <span className={cx('follow')}>Follow</span>
                                                    <span className={cx('followed')}>Followed</span>
                                                </button>
                                                <button 
                                                    className={cx('btn-share')} 
                                                    title="Share artist"
                                                    onClick={() => handleShare('artist-profile', artistId)}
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
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <section className={cx('popular-music-artist')}>
                                        <div className={cx('popular-music-artist--wrapper')}>
                                            <div className={cx('section-title')}>
                                                <h3>Popular</h3>
                                            </div>
                                            <div className={cx('popular-music-list')}>
                                                <div className={cx('popular-music-list--wrapper')}>
                                                    {topTracks.length > 0 ? (
                                                        topTracks.map((track, index) => (
                                                            <div
                                                                key={track.track_id || index}
                                                                className={cx('popular-music-item', {
                                                                    'is-playing': isCurrentTrack(track) && isPlaying,
                                                                    'is-paused': isCurrentTrack(track) && !isPlaying,
                                                                })}
                                                            >
                                                                <div className={cx('popular-music-item--wrapper')}>
                                                                    {' '}
                                                                    <div className={cx('item-index')}>
                                                                        <div className={cx('item-index-show')}>
                                                                            <span className={cx('track-number')}>
                                                                                {index + 1}
                                                                            </span>
                                                                            <svg
                                                                                className={cx('playing-indicator')}
                                                                                viewBox="0 0 16 16"
                                                                                xmlns="http://www.w3.org/2000/svg"
                                                                            >
                                                                                <rect
                                                                                    className={cx('bar')}
                                                                                    x="1"
                                                                                    y="4"
                                                                                    width="2"
                                                                                    height="8"
                                                                                />
                                                                                <rect
                                                                                    className={cx('bar')}
                                                                                    x="5"
                                                                                    y="2"
                                                                                    width="2"
                                                                                    height="12"
                                                                                />
                                                                                <rect
                                                                                    className={cx('bar')}
                                                                                    x="9"
                                                                                    y="6"
                                                                                    width="2"
                                                                                    height="4"
                                                                                />
                                                                                <rect
                                                                                    className={cx('bar')}
                                                                                    x="13"
                                                                                    y="1"
                                                                                    width="2"
                                                                                    height="14"
                                                                                />
                                                                            </svg>
                                                                            <span style={{ display: 'none' }}>
                                                                                <img
                                                                                    src={
                                                                                        track.trackimage_url || LifeImg
                                                                                    }
                                                                                    alt={track.title}
                                                                                />
                                                                            </span>
                                                                        </div>
                                                                        <div className={cx('item-index-hover')}>
                                                                            <button
                                                                                className={cx('btn-will-play', {
                                                                                    playing:
                                                                                        isCurrentTrack(track) &&
                                                                                        isPlaying,
                                                                                })}
                                                                                onClick={() => handleTrackPlay(track)}
                                                                                title={
                                                                                    isCurrentTrack(track) && isPlaying
                                                                                        ? 'Pause'
                                                                                        : 'Play'
                                                                                }
                                                                            >
                                                                                <span className={cx('play-icon')}>
                                                                                    <svg
                                                                                        data-encore-id="icon"
                                                                                        role="img"
                                                                                        aria-hidden="true"
                                                                                        viewBox="0 0 24 24"
                                                                                    >
                                                                                        <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                                    </svg>
                                                                                </span>
                                                                                <span className={cx('pause-icon')}>
                                                                                    <svg
                                                                                        data-encore-id="icon"
                                                                                        role="img"
                                                                                        aria-hidden="true"
                                                                                        viewBox="0 0 24 24"
                                                                                    >
                                                                                        <path d="M5.7 3a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7H5.7zm10 0a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                                                                    </svg>
                                                                                </span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                    <div className={cx('item-info')}>
                                                                        <div className={cx('item-info-wrapper')}>
                                                                            <div className={cx('item-image')}>
                                                                                <div
                                                                                    className={cx('item-image-wrapper')}
                                                                                >
                                                                                    <Link
                                                                                        to={`/song/${track.track_id}`}
                                                                                    >
                                                                                        <img
                                                                                            src={
                                                                                                track.trackimage_url ||
                                                                                                LifeImg
                                                                                            }
                                                                                            alt={track.title}
                                                                                        />
                                                                                    </Link>
                                                                                </div>
                                                                            </div>
                                                                            <div className={cx('item-detail')}>
                                                                                <div className={cx('item-name')}>
                                                                                    <Link
                                                                                        to={`/song/${track.track_id}`}
                                                                                    >
                                                                                        <span>{track.title}</span>
                                                                                    </Link>
                                                                                </div>
                                                                            </div>{' '}
                                                                        </div>
                                                                    </div>
                                                                    <div className={cx('item-actions')}>
                                                                        <div className={cx('item-actions-wrapper')}>
                                                                            <TrackFavoriteButton track={track} />
                                                                            <button
                                                                                className={cx('btn-more-options')}
                                                                                onClick={(e) =>
                                                                                    handleTrackContextMenu(e, track)
                                                                                }
                                                                                title="More options"
                                                                            >
                                                                                <span>
                                                                                    <svg
                                                                                        data-encore-id="icon"
                                                                                        role="img"
                                                                                        aria-hidden="true"
                                                                                        viewBox="0 0 24 24"
                                                                                        width="16"
                                                                                        height="16"
                                                                                    >
                                                                                        <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"></path>
                                                                                    </svg>
                                                                                </span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                    <div className={cx('item-listened')}>
                                                                        <span>{formatPlayCount(track.play_count)}</span>
                                                                    </div>
                                                                    <div className={cx('item-duration')}>
                                                                        <span>{formatDuration(track.duration)}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className={cx('no-tracks-message')}>
                                                            <p>No popular tracks found for this artist.</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : null}
            </content>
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

export default ArtistInfo;
