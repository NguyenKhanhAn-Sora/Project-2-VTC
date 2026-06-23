import React, { useState, useEffect } from 'react';
import { useAudio } from '../../store/AudioContext';
import styles from './ResumePlayback.module.scss';
import classNames from 'classnames/bind';

function ResumePlayback() {
    const cx = classNames.bind(styles);
    const { resumeFromSavedPosition, currentTrack } = useAudio();
    const [showPrompt, setShowPrompt] = useState(false);
    const [trackInfo, setTrackInfo] = useState(null);

    useEffect(() => {
        const checkSavedState = async () => {
            try {
                // Check if there's a saved playback state
                const hasState = await resumeFromSavedPosition(false);

                if (hasState && currentTrack) {
                    setTrackInfo({
                        title: currentTrack.title,
                        artist: currentTrack.artists
                            ? currentTrack.artists.map((a) => a.name).join(', ')
                            : 'Unknown Artist',
                    });
                    setShowPrompt(true);
                }
            } catch (error) {
                console.error('Error checking saved playback state:', error);
            }
        };

        checkSavedState();
    }, []);

    const handleResumePlayback = async () => {
        try {
            await resumeFromSavedPosition(true);
        } catch (error) {
            console.error('Error resuming playback:', error);
        } finally {
            setShowPrompt(false);
        }
    };

    const handleDismiss = () => {
        setShowPrompt(false);
    };

    if (!showPrompt) {
        return null;
    }

    return (
        <div className={cx('resume-playback')}>
            <div className={cx('playback-card')}>
                <div className={cx('message')}>
                    <span className={cx('resume-icon')}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </span>
                    <div className={cx('info')}>
                        <div className={cx('prompt')}>Resume playback</div>
                        <div className={cx('track-info')}>
                            {trackInfo?.title} • {trackInfo?.artist}
                        </div>
                    </div>
                </div>
                <div className={cx('actions')}>
                    <button className={cx('btn-dismiss')} onClick={handleDismiss}>
                        Not now
                    </button>
                    <button className={cx('btn-resume')} onClick={handleResumePlayback}>
                        Resume
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ResumePlayback;
