import { useRef, useEffect, useState, useContext } from 'react';
import classNames from 'classnames/bind';
import styles from './MusicPlayer.module.scss';
import { useAudio } from '../../store/AudioContext';
import Context from '../../store/Context';

function MusicPlayer() {
    const cx = classNames.bind(styles);    const {
        currentTrack,
        isPlaying,
        duration,
        currentTime,
        volume,
        repeatMode,
        isShuffleOn,
        trackType,
        playbackRate,
        queue,
        togglePlay,
        seek,
        setVolume,
        cycleRepeatMode,
        toggleShuffle,
        skipForward,
        skipBackward,
        rewindToStart,
        skipToEnd,
        setPlaybackRate,
        userSeekPosition,
        setUserSeekPosition,        playPreviousTrack,
        sessionHistory,
        getPreviousTrack,
    } = useAudio();

    const progressBarRef = useRef(null);
    const volumeBarRef = useRef(null);
    const [previousVolume, setPreviousVolume] = useState(0.5);
    const [hoverPosition, setHoverPosition] = useState(null);
    const [showSpeedDropdown, setShowSpeedDropdown] = useState(false);    
    const { showAside, setShowAside, showQueueView, setShowQueueView } = useContext(Context);    const [isDraggingProgress, setIsDraggingProgress] = useState(false);
    const [isDraggingVolume, setIsDraggingVolume] = useState(false);
    const [localProgress, setLocalProgress] = useState(null);
    const [isPreviousDisabled, setIsPreviousDisabled] = useState(true);
    const [isNextDisabled, setIsNextDisabled] = useState(true);const formatTime = (seconds) => {
        if (isNaN(seconds) || seconds === 0) return '0:00';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    };
    useEffect(() => {
        const checkPreviousAvailable = () => {
            const hasSessionHistory = sessionHistory.length > 0;
            const isAtBeginning = currentTime < 3;
            
            // Previous button should only be enabled when:
            // 1. There's session history (actual previous tracks in current session), OR
            // 2. Current track has played for >= 3 seconds (to allow rewind to start)
            // Don't use persistent history from database for determining button state
            setIsPreviousDisabled(!hasSessionHistory && isAtBeginning);
        };

        checkPreviousAvailable();
    }, [currentTrack, sessionHistory, currentTime]);    useEffect(() => {
        const checkNextAvailable = () => {
            const hasQueue = queue && queue.length > 0;
            
            // Next button logic:
            // - Always enabled if repeat track mode (mode 2) - will repeat current track
            // - Enabled if there are tracks in queue
            // - Disabled only when queue is empty AND repeat is off (mode 0)
            if (repeatMode === 2) {
                // Repeat track mode - always can next (will repeat current track)
                setIsNextDisabled(false);
            } else if (repeatMode === 1) {
                // Repeat playlist mode - can next if has queue or will fallback to recently played
                setIsNextDisabled(false);
            } else {
                // No repeat mode - only can next if has queue
                setIsNextDisabled(!hasQueue);
            }
        };

        checkNextAvailable();
    }, [queue, repeatMode]);
    useEffect(() => {
        if (isPlaying && userSeekPosition !== null) {
            setUserSeekPosition(null);
        }
    }, [isPlaying, userSeekPosition, setUserSeekPosition]);

    const handleProgressBarClick = (e) => {
        if (!progressBarRef.current || !duration) return;
        const rect = progressBarRef.current.getBoundingClientRect();
        const clickPosition = (e.clientX - rect.left) / rect.width;
        const seekTime = clickPosition * duration;
        
        if (isPlaying) {
            seek(seekTime);
        } else {
            setUserSeekPosition(seekTime);
            setLocalProgress(seekTime);
        }
    };

    const handleProgressHandleMouseDown = (e) => {
        e.stopPropagation();
        setIsDraggingProgress(true);
        setLocalProgress(currentTime);
    };

    const handleVolumeHandleMouseDown = (e) => {
        e.stopPropagation();
        setIsDraggingVolume(true);
    };

    useEffect(() => {
        let animationFrameId = null;
        let lastUpdateTime = 0;
        const throttleMs = 16;

        const handleMouseMove = (e) => {
            const currentTime = Date.now();
            
            if (isDraggingProgress && progressBarRef.current && duration) {
                if (currentTime - lastUpdateTime >= throttleMs) {
                    if (animationFrameId) {
                        cancelAnimationFrame(animationFrameId);
                    }
                    
                    animationFrameId = requestAnimationFrame(() => {
                        const rect = progressBarRef.current.getBoundingClientRect();
                        const clickPosition = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        const seekTime = clickPosition * duration;
                        setLocalProgress(seekTime);
                        lastUpdateTime = currentTime;
                    });
                }
            }

            if (isDraggingVolume && volumeBarRef.current) {
                if (currentTime - lastUpdateTime >= throttleMs) {
                    if (animationFrameId) {
                        cancelAnimationFrame(animationFrameId);
                    }
                    
                    animationFrameId = requestAnimationFrame(() => {
                        const rect = volumeBarRef.current.getBoundingClientRect();
                        const clickPosition = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        setVolume(clickPosition);
                        lastUpdateTime = currentTime;
                    });
                }
            }
        };        const handleMouseUp = () => {
            if (isDraggingProgress && localProgress !== null) {
                if (isPlaying) {
                    seek(localProgress);
                    setLocalProgress(null);
                } else {
                    setUserSeekPosition(localProgress);
                    setLocalProgress(null);
                }
            }
            setIsDraggingProgress(false);
            setIsDraggingVolume(false);
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
        };

        if (isDraggingProgress || isDraggingVolume) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.body.style.userSelect = 'none';
            document.body.style.cursor = 'grabbing';
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.userSelect = '';
            document.body.style.cursor = '';
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
        };
    }, [isDraggingProgress, isDraggingVolume, duration, seek, setVolume, localProgress, isPlaying]);

    const handleVolumeChange = (e) => {
        if (!volumeBarRef.current) return;
        const rect = volumeBarRef.current.getBoundingClientRect();
        const clickPosition = (e.clientX - rect.left) / rect.width;
        const newVolume = Math.max(0, Math.min(1, clickPosition));
        setVolume(newVolume);
    };

    const handleVolumeIconClick = () => {
        if (volume > 0) {
            setPreviousVolume(volume);
            setVolume(0);
        } else {
            setVolume(previousVolume);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!currentTrack) return;

            switch (e.code) {
                case 'Space':
                    if (e.target === document.body) {
                        e.preventDefault();
                        togglePlay();
                    }
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    if (e.ctrlKey || e.metaKey) {
                        // Next track (Ctrl + →)
                        if (!isNextDisabled) {
                            skipToEnd();
                        }
                    } else {
                        // Skip forward 10 seconds (→)
                        skipForward();
                    }
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    if (e.ctrlKey || e.metaKey) {
                        // Previous track (Ctrl + ←)
                        if (isPreviousDisabled) return;
                        
                        if (sessionHistory.length > 0) {
                            playPreviousTrack();
                        } else if (currentTime >= 3) {
                            rewindToStart();
                        }
                    } else {
                        // Skip backward 10 seconds (←)
                        skipBackward();
                    }
                    break;
                case 'KeyL':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        cycleRepeatMode();
                    }
                    break;
                case 'KeyR':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        toggleShuffle();
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    const newVolumeUp = Math.min(1, volume + 0.1);
                    setVolume(newVolumeUp);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    const newVolumeDown = Math.max(0, volume - 0.1);
                    setVolume(newVolumeDown);
                    break;
                case 'Home':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        rewindToStart();
                    }
                    break;                
                    case 'End':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        if (!isNextDisabled) {
                            skipToEnd();
                        }
                    }
                    break;
                case 'KeyM':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        handleVolumeIconClick();
                    }
                    break;
                default:
                    break;
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };    }, [
        currentTrack,
        togglePlay,
        skipForward,
        skipBackward,
        cycleRepeatMode,
        toggleShuffle,
        volume,
        setVolume,
        previousVolume,
        rewindToStart,
        skipToEnd,        
        handleVolumeIconClick,
        isNextDisabled,
    ]);

    if (!currentTrack) {
        return null;
    }

    const imageUrl =
        trackType === 'podcast'
            ? currentTrack.podcast_image_url
            : currentTrack.trackimage_url || currentTrack.album_image_url || currentTrack.album?.images?.[0]?.url;

    const contentName = currentTrack.title;
    const artistName =
        trackType === 'podcast'
            ? currentTrack.creator?.creator_name || currentTrack.publisher_name
            : currentTrack.artists?.map((artist) => artist.name).join(', ') || currentTrack.artist_name;

    const handleProgressBarHover = (e) => {
        if (!progressBarRef.current || !duration) return;
        const rect = progressBarRef.current.getBoundingClientRect();
        const hoverPos = (e.clientX - rect.left) / rect.width;
        const hoverTime = hoverPos * duration;
        setHoverPosition(hoverTime);
    };

    const handleProgressBarLeave = () => {
        setHoverPosition(null);
    };

    const handlePlaybackRateChange = (rate) => {
        setPlaybackRate(rate);
        setShowSpeedDropdown(false);
    };

    const defaultAlbumArt =
        'https://community.spotify.com/t5/image/serverpage/image-id/55829iC2AD64ADB887E2A5/image-size/large';    const getDisplayTime = () => {
        if (isDraggingProgress && localProgress !== null) {
            return localProgress;
        }
        if (!isPlaying && userSeekPosition !== null) {
            return userSeekPosition;
        }
        return currentTime;
    };

    const getDisplayProgress = () => {
        if (isDraggingProgress && localProgress !== null) {
            return localProgress;
        }
        if (!isPlaying && userSeekPosition !== null) {
            return userSeekPosition;        }
        return currentTime;
    };

    return (
        <div className={cx('player-container')}>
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

            <div className={cx('player-controls')}>
                <div className={cx('control-buttons')}>
                    <button
                        className={cx('control-button', { active: isShuffleOn })}
                        onClick={toggleShuffle}
                        title={isShuffleOn ? 'Shuffle On (Ctrl+R)' : 'Shuffle Off (Ctrl+R)'}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17 3L22 7L17 11V8H16C14.9 8 14.1 8.9 13.5 9.5L5.5 18.5C4.8 19.2 3.9 20 2.5 20H2V18H2.5C3.3 18 3.8 17.5 4.5 16.8L12.5 7.8C13.2 7.1 14.5 6 16 6H17V3M2 6H2.5C3.9 6 4.8 6.8 5.5 7.5L6.2 8.2L4.8 9.6L4.1 8.9C3.4 8.2 2.9 7.7 2.2 7.5C2.1 7.5 2.1 7.5 2 7.4V6M22 17L17 21V18H16C14.6 18 13.9 17.2 13.2 16.5L12.5 15.8L13.9 14.4L14.6 15.1C15.4 15.9 15.9 16 16.8 16H17V13L22 17Z" />
                        </svg>
                    </button>                    <button
                        className={cx('control-button', { disabled: isPreviousDisabled })}                        onClick={() => {
                            if (isPreviousDisabled) return;
                            
                            // Check if we have session history first
                            if (sessionHistory.length > 0) {
                                playPreviousTrack();
                            } else if (currentTime >= 3) {
                                // If no session history but track has played >= 3 seconds, rewind to start
                                rewindToStart();
                            }
                        }}
                        disabled={isPreviousDisabled}                        title={
                            isPreviousDisabled 
                                ? "No previous track available"
                                : sessionHistory.length > 0 
                                    ? "Previous track (Ctrl+←)" 
                                    : "Rewind to start (Ctrl+←)"
                        }
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6zm9 6h2V6h-2v12z" />
                        </svg>
                    </button>                    <button
                        className={cx('control-button')}
                        onClick={skipBackward}
                        title="Skip 10 seconds backward (←)"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M12 3.5A8.5 8.5 0 0 0 3.5 12" strokeWidth="1.5" />
                            <path d="M3.5 9.5V12h2.5" strokeWidth="1.5" />
                            <path d="M20.5 12A8.5 8.5 0 0 0 12 3.5" strokeWidth="1.5" />
                            <text x="12" y="14" textAnchor="middle" fontSize="7" fontWeight="bold" fill="currentColor" stroke="none">10</text>
                        </svg>
                    </button>
                    <button
                        className={cx('play-button')}
                        onClick={togglePlay}
                        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    >
                        {isPlaying ? (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                        )}
                    </button>                    <button
                        className={cx('control-button')}
                        onClick={skipForward}
                        title="Skip 10 seconds forward (→)"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" strokeWidth="1.5" />
                            <path d="M20.5 9.5V12h-2.5" strokeWidth="1.5" />
                            <path d="M3.5 12A8.5 8.5 0 0 1 12 3.5" strokeWidth="1.5" />
                            <text x="12" y="14" textAnchor="middle" fontSize="7" fontWeight="bold" fill="currentColor" stroke="none">10</text>                        </svg>
                    </button>
                    
                    <button 
                        className={cx('control-button', { disabled: isNextDisabled })} 
                        onClick={() => {
                            if (isNextDisabled) return;
                            skipToEnd();
                        }}
                        disabled={isNextDisabled}
                        title={
                            isNextDisabled 
                                ? "No next track available" 
                                : "Next track (Ctrl+→)"
                        }
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 6v12l8.5-6L8 6zm10 12h2V6h-2v12z" />
                        </svg>
                    </button>
                    <button
                        className={cx('control-button', { active: repeatMode > 0 })}
                        onClick={cycleRepeatMode}
                        title={
                            repeatMode === 0
                                ? 'Repeat Off (Ctrl+L)'
                                : repeatMode === 1
                                ? 'Repeat Playlist (Ctrl+L)'
                                : 'Repeat Track (Ctrl+L)'
                        }
                    >
                        {repeatMode === 0 && (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                            </svg>
                        )}
                        {repeatMode === 1 && (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                            </svg>
                        )}
                        {repeatMode === 2 && (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7z" />
                                <path d="M17 17H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                                <path d="M12 12.5a.5.5 0 01-.5-.5v-3a.5.5 0 01.5-.5.5.5 0 01.5.5v3a.5.5 0 01-.5.5z" />
                                <circle cx="12" cy="12" r="1" />
                            </svg>
                        )}
                    </button>
                </div>
                <div className={cx('progress-container')}>
                    <span className={cx('time')}>{formatTime(getDisplayTime())}</span>
                    <div
                        className={cx('progress-bar')}
                        ref={progressBarRef}
                        onClick={handleProgressBarClick}
                        onMouseMove={handleProgressBarHover}
                        onMouseLeave={handleProgressBarLeave}
                    >
                        <div
                            className={cx('progress')}
                            style={{ 
                                width: `${duration > 0 ? (getDisplayProgress() / duration) * 100 : 0}%`,
                                transition: isDraggingProgress ? 'none' : 'width 0.1s ease-out'
                            }}
                        ></div>
                        <div
                            className={cx('progress-handle', { dragging: isDraggingProgress })}
                            style={{ 
                                left: `${duration > 0 ? (getDisplayProgress() / duration) * 100 : 0}%`,
                                transition: isDraggingProgress ? 'none' : 'left 0.1s ease-out'
                            }}
                            onMouseDown={handleProgressHandleMouseDown}
                        ></div>
                        {hoverPosition !== null && !isDraggingProgress && (
                            <>
                                <div
                                    className={cx('hover-position')}
                                    style={{ left: `${(hoverPosition / duration) * 100}%` }}
                                ></div>
                                <div
                                    className={cx('hover-time')}
                                    style={{ left: `${(hoverPosition / duration) * 100}%` }}
                                >
                                    {formatTime(hoverPosition)}
                                </div>
                            </>
                        )}
                    </div>
                    <span className={cx('time')}>{formatTime(duration)}</span>
                </div>
            </div>

            <div className={cx('right-controls')}>
                <div className={cx('volume-container')}>
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className={cx('volume-icon')}
                        title={
                            volume === 0
                                ? 'Unmute (Ctrl+M)'
                                : 'Mute (Ctrl+M) - Volume: ' + Math.round(volume * 100) + '% (↑/↓)'
                        }
                        onClick={handleVolumeIconClick}
                    >
                        <path
                            d={
                                volume === 0
                                    ? 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z'
                                    : volume < 0.5
                                    ? 'M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z'
                                    : 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'
                            }
                        ></path>
                    </svg>
                    <div className={cx('volume-slider')} ref={volumeBarRef} onClick={handleVolumeChange}>
                        <div className={cx('volume-progress')} style={{ width: `${volume * 100}%` }}></div>
                        <div 
                            className={cx('volume-handle', { dragging: isDraggingVolume })} 
                            style={{ left: `${volume * 100}%` }} 
                            onMouseDown={handleVolumeHandleMouseDown}
                        ></div>
                    </div>
                </div>
                <div className={cx('aside-controls')}>                    
                    <button className={cx('btn-playing-view', { active: showAside })} 
                    onClick={() => {
                        setShowAside(!showAside);
                        setShowQueueView(false);
                    }}
                        title="Overview"
                    >
                        <span aria-hidden="true">
                            <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16">
                                <path d="M11.196 8 6 5v6l5.196-3z"></path>
                                <path d="M15.002 1.75A1.75 1.75 0 0 0 13.252 0h-10.5a1.75 1.75 0 0 0-1.75 1.75v12.5c0 .966.783 1.75 1.75 1.75h10.5a1.75 1.75 0 0 0 1.75-1.75V1.75zm-1.75-.25a.25.25 0 0 1 .25.25v12.5a.25.25 0 0 1-.25.25h-10.5a.25.25 0 0 1-.25-.25V1.75a.25.25 0 0 1 .25-.25h10.5z"></path>
                            </svg>
                        </span>
                    </button>
                    <button className={cx('btn-queue', { active: showQueueView })}
                        onClick={() => {
                            setShowAside(false);
                            setShowQueueView(!showQueueView);
                        }}
                        title="Queue"
                    >
                        <span>
                            <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16">
                                <path d="M15 15H1v-1.5h14V15zm0-4.5H1V9h14v1.5zm-14-7A2.5 2.5 0 0 1 3.5 1h9a2.5 2.5 0 0 1 0 5h-9A2.5 2.5 0 0 1 1 3.5zm2.5-1a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9z"></path>
                            </svg>
                        </span>
                    </button>
                </div>
                <div className={cx('playback-speed-container')}>
                    <button
                        className={cx('playback-speed-button')}
                        onClick={() => setShowSpeedDropdown((prev) => !prev)}
                        title="Tốc độ phát: thay đổi tốc độ phát nội dung"
                    >
                        {playbackRate}x
                    </button>
                    {showSpeedDropdown && (
                        <div className={cx('playback-speed-dropdown')}>
                            {[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0].map((rate) => (
                                <div
                                    key={rate}
                                    className={cx('playback-speed-option', {
                                        active: rate === playbackRate,
                                    })}
                                    onClick={() => handlePlaybackRateChange(rate)}
                                >
                                    {rate}x
                                </div>
                            ))}
                        </div>
                    )}                </div>
            </div>
        </div>
    );
}

export default MusicPlayer;
