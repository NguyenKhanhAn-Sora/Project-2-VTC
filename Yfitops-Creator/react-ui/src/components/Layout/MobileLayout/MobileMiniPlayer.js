import React from 'react';
import classNames from 'classnames/bind';
import styles from './MobileMiniPlayer.module.scss';
import { useAudio } from '../../../store/AudioContext';
import useSwipeGesture from '../../../hooks/useSwipeGesture';

const cx = classNames.bind(styles);

function MobileMiniPlayer({ onExpand }) {
    const {
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        togglePlay,
        skipToEnd,
        playPreviousTrack,
        sessionHistory,
        trackType
    } = useAudio();

    // Swipe gestures for mini player
    const swipeHandlers = useSwipeGesture(
        onExpand, // Swipe up to expand
        null, // Swipe down (not used in mini player)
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

    if (!currentTrack) return null;

    const imageUrl = trackType === 'podcast'
        ? currentTrack.podcast_image_url
        : currentTrack.trackimage_url || currentTrack.album_image_url || currentTrack.album?.images?.[0]?.url;

    const contentName = currentTrack.title;
    const artistName = trackType === 'podcast'
        ? currentTrack.creator?.creator_name || currentTrack.publisher_name
        : currentTrack.artists?.map((artist) => artist.name).join(', ') || currentTrack.artist_name;

    const defaultAlbumArt = 'https://community.spotify.com/t5/image/serverpage/image-id/55829iC2AD64ADB887E2A5/image-size/large';

    // Calculate progress percentage
    const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
        <div 
            className={cx('mini-player')} 
            onClick={onExpand}
            {...swipeHandlers}
        >
            <div className={cx('mini-player-content')}>
                {/* Track Info */}
                <div className={cx('track-info')}>
                    <img
                        src={imageUrl || defaultAlbumArt}
                        alt={contentName}
                        className={cx('track-image')}
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = defaultAlbumArt;
                        }}
                    />
                    <div className={cx('track-details')}>
                        <div className={cx('track-name')}>{contentName}</div>
                        <div className={cx('artist-name')}>{artistName}</div>
                    </div>
                </div>

                {/* Play Button */}
                <button
                    className={cx('play-button')}
                    onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                    }}
                >
                    {isPlaying ? (
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>
            </div>

            {/* Progress Bar */}
            <div className={cx('progress-indicator')}>
                <div 
                    className={cx('progress')} 
                    style={{ 
                        width: `${progressPercentage}%` 
                    }}
                />
            </div>

            {/* Swipe indicator */}
            <div className={cx('swipe-indicator')}>
                <div className={cx('swipe-line')} />
            </div>
        </div>
    );
}

export default MobileMiniPlayer;
