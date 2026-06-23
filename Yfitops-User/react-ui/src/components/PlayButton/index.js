import { useState } from 'react';
import classNames from 'classnames/bind';
import styles from './PlayButton.module.scss';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';

/**
 * Reusable PlayButton component to be used across all pages
 * 
 * @param {Object} props
 * @param {Object} props.track - Track object with id, title, artist_name, etc.
 * @param {string} props.type - The type of content ('track', 'podcast', 'playlist', 'album')
 * @param {string} [props.className] - Optional CSS class name for styling
 * @param {boolean} [props.showBackground=true] - Whether to show background color (default: true)
 * @param {string} [props.size='normal'] - Size of the button ('small', 'normal', 'large')
 * @param {Function} [props.onPlaylistAlbumPlay] - Callback for playlist/album play actions
 * @returns {JSX.Element}
 */
function PlayButton({ track, type = 'track', className, showBackground = true, size = 'normal', onPlaylistAlbumPlay }) {
    const cx = classNames.bind(styles);
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();    
    const isCurrentTrack = () => {
        if (!currentTrack || !track) return false;
        
        
        
        if (type === 'playlist' || type === 'album') return false;
        
        
        const currentType = currentTrack.podcast_id ? 'podcast' : 'track';
        if (currentType !== type) return false;
        
        
        if (type === 'podcast') {
            return currentTrack.podcast_id === track.podcast_id;
        } else {
            return currentTrack.track_id === track.id || currentTrack.track_id === track.track_id;
        }
    };
    const handlePlay = () => {
        if (!track) {
            console.warn('PlayButton: No track provided');
            return;
        }
        
        if (!isLogin) {
            promptLogin(null, type);
            return;
        }

        
        if ((type === 'playlist' || type === 'album') && onPlaylistAlbumPlay) {
            onPlaylistAlbumPlay(track, type);
            return;
        }

        
        if (isCurrentTrack()) {
            togglePlay();
            return;
        }
        
        
        let formattedTrack;
        
        if (type === 'podcast') {
            formattedTrack = track; 
        } else {
            
            formattedTrack = {
                track_id: track.id || track.track_id,
                title: track.name || track.title,
                artist_name: track.artist || track.artist_name,
                artists: track.artists || [{ name: track.artist || track.artist_name }],
                album: track.album || { images: [{ url: track.image || track.trackimage_url }] },
                audio_url: track.audio_url || track.preview_url,
                trackimage_url: track.image || track.trackimage_url,
                preview_url: track.audio_url || track.preview_url
            };
        }
        
        play(formattedTrack, type);
    };
    
    return (
        <button
            className={cx('play-button', className, {
                'playing': isCurrentTrack() && isPlaying,
                'with-bg': showBackground,
                'small': size === 'small',
                'large': size === 'large'
            })}
            onClick={handlePlay}
            aria-label={isCurrentTrack() && isPlaying ? 'Pause' : 'Play'}
            title={isCurrentTrack() && isPlaying ? 'Pause' : 'Play'}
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
    );
}

export default PlayButton;
