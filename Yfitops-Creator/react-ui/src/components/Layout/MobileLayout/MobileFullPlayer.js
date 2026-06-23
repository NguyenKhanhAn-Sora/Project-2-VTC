import React, { useState, useRef, useEffect } from 'react';
import classNames from 'classnames/bind';
import styles from './MobileFullPlayer.module.scss';
import { useAudio } from '../../../store/AudioContext';
import useSwipeGesture from '../../../hooks/useSwipeGesture';

const cx = classNames.bind(styles);

function MobileFullPlayer({ onClose }) {
    const {
        currentTrack,
        isPlaying,
        duration,
        currentTime,
        volume,
        repeatMode,
        isShuffleOn,
        trackType,
        togglePlay,
        seek,
        setVolume,
        cycleRepeatMode,
        toggleShuffle,
        skipForward,
        skipBackward,
        skipToEnd,
        playPreviousTrack,
        sessionHistory
    } = useAudio();

    const [isDragging, setIsDragging] = useState(false);
    const [localProgress, setLocalProgress] = useState(null);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);
    const progressRef = useRef(null);
    const volumeRef = useRef(null);

    // Swipe gestures for full player
    const swipeHandlers = useSwipeGesture(
        null, // Swipe up (not used)
        onClose, // Swipe down to close
        () => {
            // Swipe left for next track
            skipToEnd();
        },
        () => {
            // Swipe right for previous track
            if (sessionHistory.length > 0) {
                playPreviousTrack();
            }
        }
    );

    const formatTime = (seconds) => {
        if (isNaN(seconds) || seconds === 0) return '0:00';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    };

    const handleProgressClick = (e) => {
        if (!progressRef.current || !duration) return;
        const rect = progressRef.current.getBoundingClientRect();
        const clickPosition = (e.clientX - rect.left) / rect.width;
        const seekTime = clickPosition * duration;
        seek(seekTime);
    };

    const handleVolumeChange = (newVolume) => {
        setVolume(Math.max(0, Math.min(1, newVolume)));
    };

    useEffect(() => {
        const handleTouchMove = (e) => {
            if (isDragging && progressRef.current && duration) {
                const rect = progressRef.current.getBoundingClientRect();
                const touchPosition = Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / rect.width));
                const seekTime = touchPosition * duration;
                setLocalProgress(seekTime);
            }
        };

        const handleTouchEnd = () => {
            if (isDragging && localProgress !== null) {
                seek(localProgress);
                setLocalProgress(null);
            }
            setIsDragging(false);
        };

        if (isDragging) {
            document.addEventListener('touchmove', handleTouchMove, { passive: false });
            document.addEventListener('touchend', handleTouchEnd);
        }

        return () => {
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handleTouchEnd);
        };
    }, [isDragging, duration, seek, localProgress]);

    if (!currentTrack) return null;

    const imageUrl = trackType === 'podcast'
        ? currentTrack.podcast_image_url
        : currentTrack.trackimage_url || currentTrack.album_image_url || currentTrack.album?.images?.[0]?.url;

    const contentName = currentTrack.title;
    const artistName = trackType === 'podcast'
        ? currentTrack.creator?.creator_name || currentTrack.publisher_name
        : currentTrack.artists?.map((artist) => artist.name).join(', ') || currentTrack.artist_name;

    const defaultAlbumArt = 'https://community.spotify.com/t5/image/serverpage/image-id/55829iC2AD64ADB887E2A5/image-size/large';

    const displayProgress = isDragging && localProgress !== null ? localProgress : currentTime;
    const progressPercentage = duration > 0 ? (displayProgress / duration) * 100 : 0;

    return (
        <div className={cx('full-player-overlay')} {...swipeHandlers}>
            <div className={cx('full-player')}>
                {/* Header */}
                <div className={cx('header')}>
                    <button className={cx('close-button')} onClick={onClose}>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                    </button>
                    <div className={cx('header-title')}>Now Playing</div>
                    <button className={cx('more-button')}>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                        </svg>
                    </button>
                </div>

                {/* Swipe indicator */}
                <div className={cx('swipe-indicator-top')}>
                    <div className={cx('swipe-line')} />
                </div>

                {/* Album Art */}
                <div className={cx('album-art-container')}>
                    <img
                        src={imageUrl || defaultAlbumArt}
                        alt={contentName}
                        className={cx('album-art')}
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = defaultAlbumArt;
                        }}
                    />
                </div>

                {/* Track Info */}
                <div className={cx('track-info')}>
                    <h1 className={cx('track-title')}>{contentName}</h1>
                    <p className={cx('artist-name')}>{artistName}</p>
                </div>

                {/* Progress */}
                <div className={cx('progress-section')}>
                    <div
                        ref={progressRef}
                        className={cx('progress-bar')}
                        onClick={handleProgressClick}
                        onTouchStart={(e) => {
                            setIsDragging(true);
                            setLocalProgress(currentTime);
                        }}
                    >
                        <div
                            className={cx('progress-fill')}
                            style={{ width: `${progressPercentage}%` }}
                        />
                        <div
                            className={cx('progress-handle')}
                            style={{ left: `${progressPercentage}%` }}
                        />
                    </div>
                    <div className={cx('time-info')}>
                        <span>{formatTime(displayProgress)}</span>
                        <span>{formatTime(duration)}</span>
                    </div>
                </div>

                {/* Controls */}
                <div className={cx('controls')}>
                    <button
                        className={cx('control-btn', { active: isShuffleOn })}
                        onClick={toggleShuffle}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17 3L22 7L17 11V8H16C14.9 8 14.1 8.9 13.5 9.5L5.5 18.5C4.8 19.2 3.9 20 2.5 20H2V18H2.5C3.3 18 3.8 17.5 4.5 16.8L12.5 7.8C13.2 7.1 14.5 6 16 6H17V3M2 6H2.5C3.9 6 4.8 6.8 5.5 7.5L6.2 8.2L4.8 9.6L4.1 8.9C3.4 8.2 2.9 7.7 2.2 7.5C2.1 7.5 2.1 7.5 2 7.4V6M22 17L17 21V18H16C14.6 18 13.9 17.2 13.2 16.5L12.5 15.8L13.9 14.4L14.6 15.1C15.4 15.9 15.9 16 16.8 16H17V13L22 17Z"/>
                        </svg>
                    </button>

                    <button
                        className={cx('control-btn')}
                        onClick={() => {
                            if (sessionHistory.length > 0) {
                                playPreviousTrack();
                            }
                        }}
                        disabled={sessionHistory.length === 0}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z"/>
                        </svg>
                    </button>

                    <button className={cx('play-btn')} onClick={togglePlay}>
                        {isPlaying ? (
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z"/>
                            </svg>
                        )}
                    </button>

                    <button className={cx('control-btn')} onClick={skipToEnd}>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 18l8.5-6L6 6v12zm10-12v12h2V6h-2z"/>
                        </svg>
                    </button>

                    <button
                        className={cx('control-btn', { active: repeatMode > 0 })}
                        onClick={cycleRepeatMode}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
                        </svg>
                        {repeatMode === 2 && (
                            <span className={cx('repeat-indicator')}>1</span>
                        )}
                    </button>
                </div>

                {/* Volume */}
                <div className={cx('volume-section')}>
                    <button
                        className={cx('volume-btn')}
                        onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d={volume === 0
                                ? "M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"
                                : volume < 0.5
                                ? "M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"
                                : "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"
                            }/>
                        </svg>
                    </button>
                    {showVolumeSlider && (
                        <div className={cx('volume-slider')}>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={volume}
                                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                                className={cx('volume-input')}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default MobileFullPlayer;
