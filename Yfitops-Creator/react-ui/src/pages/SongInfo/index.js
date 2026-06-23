import styles from './SongInfo.module.scss';
import classNames from 'classnames/bind';
import LifeImg from '../../assets/img/Music-Image/Life.jfif';
import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getTrackById } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';
import { useAudio } from '../../store/AudioContext';
import useLoginPrompt from '../../hooks/useLoginPrompt';
import { useFavorite } from '../../hooks/useFavorite';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';
import TrackContextMenu from '../../components/TrackContextMenu';

function SongInfo() {
    const cx = classNames.bind(styles);
    const { trackId } = useParams();
    const [track, setTrack] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
    
    
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null
    });
    
    
    const { isFavorited, toggleFavorite, isLoading: isFavoriteLoading } = useFavorite(track, 'track');
    
    
    const { animationState: favoriteAnimationState, handleToggleWithAnimation, getAnimationClasses } = useFavoriteAnimation(
        toggleFavorite,
        isFavorited,
        isFavoriteLoading
    );
    useEffect(() => {
        const fetchTrackData = async () => {
            try {
                setLoading(true);
                const response = await getTrackById(trackId);
                
                console.log('Track response:', response); 
                
                if (response.status === 'success') {
                    console.log('Track data:', response.data); 
                    
                    const trackData = JSON.parse(JSON.stringify(response.data));
                    console.log('Cloned track data:', trackData);
                    
                    setTrack(trackData);
                } else {
                    setError('Failed to load track data');
                }
                
                setLoading(false);
            } catch (err) {
                console.error('Error fetching track data:', err);
                setError('An error occurred while loading track data');
                setLoading(false);
            }
        };
        
        fetchTrackData();
    }, [trackId]);
      
    const formatDuration = (seconds) => {
        if (!seconds) return '00:00';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    };
    
    
    const formatListens = (count) => {
        if (!count) return '0';
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        } else if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }
        return count.toString();
    };    
    
    const formatDate = (dateString) => {
        console.log('Date string received:', dateString, 'Type:', typeof dateString);
        
        if (!dateString) {
            console.log('No date string provided');
            return 'Unknown date';
        }
        
        try {
            const date = new Date(dateString);
            console.log('Parsing date:', dateString, 'Result:', date, 'Valid:', !isNaN(date.getTime()));
            
            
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
      
    const isCurrentTrackPlaying = () => {
        if (!currentTrack || !track) return false;
        
        return currentTrack.track_id === track.track_id && isPlaying;
    };
    
    
    const handlePlayClick = () => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        if (isCurrentTrackPlaying()) {
            
            togglePlay();
            return;
        }
        
        
        handlePlayTrack();
    };
        
    
    const handlePlayTrack = () => {
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name,
            audio_url: track.audio_url,
            trackimage_url: track.trackimage_url,
            duration: track.duration,
            content_type: 'track',
            isrc: track.isrc,
            created_at: track.created_at,
            play_count: track.play_count
        };
        
        play(formattedTrack, 'track');
    };
    
    
    const handleFavoriteClick = () => {
        if (!isLogin) {
            promptLogin();
            return;
        }
        handleToggleWithAnimation();
    };
    
    
    const handleContextMenuClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (!track) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        setContextMenu({
            visible: true,
            position: { 
                x: rect.left, 
                y: rect.bottom + 5 
            },
            track: track
        });
    };
    
    
    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null
        });
    };
    
    return (
        <div className={cx('song-info-root')}>
            <content>
                {loading ? (
                    <LoadingAnimation text="Loading track information..." />
                ) : error ? (
                    <div className={cx('error-message')}>
                        <p>{error}</p>
                        <Link to="/">Return to Home</Link>
                    </div>
                ) : track ? (
                    <div className={cx('song-info-wrapper')}>
                        <div className={cx('song-info-container')}>
                            <div className={cx('song-info-header')}>
                                <div className={cx('header--background-color')}></div>
                                <div className={cx('header--background')}></div>
                                <div className={cx('header--content')}>
                                    <div className={cx('song-image-wrapper')}>
                                        <div className={cx('song-image')}>
                                            <img src={track.trackimage_url || LifeImg} alt={track.title} />
                                        </div>
                                    </div>
                                    <div className={cx('song-info')}>
                                        <span className={cx('song-title')}>Song</span>
                                        <span className={cx('song-name', 'text-overflow-2-lines')}>
                                            <h1>{track.title}</h1>
                                        </span>                                            <div className={cx('song-detail')}>
                                            <span className={cx('song-artist')}>
                                                {track.artists && track.artists.length > 0 
                                                    ? track.artists.map(artist => artist.name).join(', ')
                                                    : track.artist_name || 'Unknown Artist'
                                                }
                                            </span>
                                            <span className={cx('song-date-add')}>
                                                {formatDate(track.created_at)}
                                            </span>
                                            <span className={cx('song-duration')}>{formatDuration(track.duration)}</span>
                                            <span className={cx('song-listened')}>{formatListens(track.play_count)} listened</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className={cx('song-info-content')}>
                                <div className={cx('content--background')}></div>
                                <div>
                                    <div className={cx('song-info-content--control')}>
                                        <div className={cx('song-info-content--control-wrapper')}>                                            <div className={cx('control--wrapper')}>
                                                <button 
                                                    className={cx('btn-play-playlist', { 'playing': isCurrentTrackPlaying() })} 
                                                    onClick={handlePlayClick}
                                                    aria-label={isCurrentTrackPlaying() ? 'Pause' : 'Play'}
                                                >
                                                    <div className={cx('btn-will-play')}>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                        </svg>
                                                    </div>
                                                    <div className={cx('btn-will-pause')}>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path d="M5.7 3a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7H5.7zm10 0a.7.7 0 0 0-.7.7v16.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V3.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                                        </svg>
                                                    </div>
                                                </button>
                                                  <button 
                                                    className={cx('btn-favorite', getAnimationClasses().favorited ? 'favorited' : '', getAnimationClasses())}
                                                    onClick={handleFavoriteClick}
                                                    disabled={isFavoriteLoading}
                                                    title={isFavorited ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
                                                >
                                                    <span>
                                                        {isFavorited ? (
                                                            
                                                            <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16">
                                                                <path d="M15.724 4.22A4.313 4.313 0 0 0 12.192.814a4.269 4.269 0 0 0-3.622 1.13.837.837 0 0 1-1.14 0 4.272 4.272 0 0 0-6.21 5.855l5.916 7.05a1.128 1.128 0 0 0 1.728 0l5.916-7.05a4.228 4.228 0 0 0 .945-3.577z"></path>
                                                            </svg>
                                                        ) : (
                                                            
                                                            <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16">
                                                                <path d="M1.69 2A4.582 4.582 0 0 1 8 2.023 4.583 4.583 0 0 1 11.88.817h.002a4.618 4.618 0 0 1 3.782 3.65v.003a4.543 4.543 0 0 1-1.011 3.84L9.35 14.629a1.765 1.765 0 0 1-2.093.464 1.762 1.762 0 0 1-.605-.463L1.348 8.309A4.582 4.582 0 0 1 1.689 2zm3.158.252A3.082 3.082 0 0 0 2.49 7.337l.005.005L8 13.928l5.506-6.587a3.043 3.043 0 0 0 .68-1.928 3.618 3.618 0 0 0-3.621-3.614 3.082 3.082 0 0 0-2.66 1.511l-.006.008-.665.847-.665-.847-.006-.008zm-.706 8.849L8 15.927l.006-.008z"></path>
                                                            </svg>
                                                        )}
                                                    </span>
                                                </button>
                                                
                                                <button 
                                                    className={cx('btn-more-option')}
                                                    onClick={handleContextMenuClick}
                                                    title="More options"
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
                                            </div>
                                        </div>
                                    </div>                                    <section className={cx('song-desc')}>
                                        <div className={cx('song-desc-wrapper')}>
                                            {track.artists && track.artists.length > 0 ? (
                                                track.artists.map((artist, index) => (
                                                    <div key={artist.artist_id || index} className={cx('song-desc-item')}>
                                                        <div className={cx('song-desc-item-wrapper')}>                                            <div className={cx('song-artist-avatar')}>
                                                                <div className={cx('song-artist-avatar-wrapper')}>
                                                                    <Link to={`/artist/profile/${artist.artist_id || 'unknown'}`}>
                                                                        <img 
                                                                            src={artist.profile_image_url || LifeImg} 
                                                                            alt={artist.name || 'Artist'} 
                                                                        />
                                                                    </Link>
                                                                </div>
                                                            </div>
                                                            <div className={cx('song-artist-info')}>
                                                                <div className={cx('song-artist-role')}>
                                                                    <span>
                                                                        {artist.role ? `${artist.role.charAt(0).toUpperCase() + artist.role.slice(1)} Artist` : 'Artist'}
                                                                    </span>
                                                                </div>
                                                                <div className={cx('song-artist-name')}>
                                                                    <Link to={`/artist/profile/${artist.artist_id || 'unknown'}`}>
                                                                        <span>{artist.name || 'Unknown Artist'}</span>
                                                                    </Link>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className={cx('song-desc-item')}>
                                                    <div className={cx('song-desc-item-wrapper')}>                                                        <div className={cx('song-artist-avatar')}>
                                                            <div className={cx('song-artist-avatar-wrapper')}>
                                                                <Link to={`/artist/profile/unknown`}>
                                                                    <img 
                                                                        src={LifeImg} 
                                                                        alt="Unknown Artist" 
                                                                    />
                                                                </Link>
                                                            </div>
                                                        </div>
                                                        <div className={cx('song-artist-info')}>
                                                            <div className={cx('song-artist-role')}>
                                                                <span>Artist</span>
                                                            </div>
                                                            <div className={cx('song-artist-name')}>
                                                                <Link to={`/artist/profile/unknown`}>
                                                                    <span>Unknown Artist</span>
                                                                </Link>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </div>
                    </div>                ) : (
                    <div className={cx('error-message')}>
                        <p>No track data found</p>
                        <Link to="/">Return to Home</Link>
                    </div>
                )}
            </content>
            
            {/* Context Menu */}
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

export default SongInfo;
