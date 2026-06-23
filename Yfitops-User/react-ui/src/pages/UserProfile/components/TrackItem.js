import React from 'react';
import { Link } from 'react-router-dom';
import classNames from 'classnames/bind';
import PlayButton from '../../../components/PlayButton';
import FavoriteButton from '../../../components/FavoriteButton';
import { useFavorite } from '../../../hooks/useFavorite';

const TrackItem = ({ 
    track, 
    index, 
    currentTrack, 
    isPlaying, 
    onTrackPlay, 
    onContextMenu,
    formatDuration, 
    hasContextMenuOpen,
    styles 
}) => {
    const cx = classNames.bind(styles);
    
    // Use favorite hook for this specific track
    const { isFavorited, toggleFavorite, isLoading: isFavoriteLoading } = useFavorite(track, 'track');

    const handleTrackPlay = () => {
        onTrackPlay(track, index);
    };

    const handleRowContextMenu = (e) => {
        // Check if the right-click is on an interactive element
        const target = e.target;
        const isInteractive = target.tagName === 'A' || 
                              target.tagName === 'BUTTON' || 
                              target.closest('a') || 
                              target.closest('button');
        
        if (isInteractive) {
            return; // Don't show context menu on interactive elements
        }
        
        e.preventDefault();
        e.stopPropagation();
        onContextMenu && onContextMenu(e, track);
    };

    return (
        <div 
            className={cx('trackItem', { 
                'playing': currentTrack?.track_id === track.track_id && isPlaying,
                'hasContextMenu': hasContextMenuOpen
            })}
            onDoubleClick={handleTrackPlay}
            onContextMenu={handleRowContextMenu}
        >
            <div className={cx('trackIndex')}>
                <div className={cx('trackNumber')}>
                    {currentTrack?.track_id === track.track_id && isPlaying ? (
                        <div className={cx('playingAnimation')}>
                            <div className={cx('bar')}></div>
                            <div className={cx('bar')}></div>
                            <div className={cx('bar')}></div>
                        </div>
                    ) : (
                        <span>{index + 1}</span>
                    )}
                </div>
                <PlayButton
                    track={track}
                    type="track"
                    className={cx('trackPlayButton')}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleTrackPlay();
                    }}
                    size="small"
                    showBackground={false}
                />
            </div>

            <div className={cx('trackInfo')}>
                <div className={cx('trackImage')}>
                    <img 
                        src={track.trackimage_url || track.album_image_url} 
                        alt={track.title}
                        onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/48x48?text=Track';
                        }}
                    />
                </div>
                <div className={cx('trackDetails')}>
                    <div className={cx('trackTitle')}>
                        <Link 
                            to={`/song/${track.track_id}`} 
                            className={cx('trackTitleLink')}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {track.title}
                        </Link>
                    </div>
                    <div className={cx('trackArtist')}>
                        {track.artists && Array.isArray(track.artists) && track.artists.length > 0 ? (
                            track.artists.map((artistObj, artistIndex) => (
                                <span key={artistObj.artist_id || artistIndex}>
                                    <Link 
                                        to={`/artist/profile/${artistObj.artist_id || track.artist_id}`} 
                                        className={cx('trackArtistLink')}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {artistObj.name}
                                    </Link>
                                    {artistIndex < track.artists.length - 1 && ', '}
                                </span>
                            ))
                        ) : track.artist_name ? (
                            track.artist_name.split(',').map((artist, artistIndex) => (
                                <span key={artistIndex}>
                                    <Link 
                                        to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                        className={cx('trackArtistLink')}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {artist.trim()}
                                    </Link>
                                    {artistIndex < track.artist_name.split(',').length - 1 && ', '}
                                </span>
                            ))
                        ) : (
                            <Link 
                                to={`/artist/profile/${track.artist_id || 'unknown'}`} 
                                className={cx('trackArtistLink')}
                                onClick={(e) => e.stopPropagation()}
                            >
                                Unknown Artist
                            </Link>
                        )}
                    </div>                </div>
            </div>

            <div className={cx('trackDuration')}>
                {formatDuration(track.duration)}
            </div>

            <div className={cx('trackActions')}>
                <button 
                    className={cx('moreOptions')}
                    onClick={(e) => {
                        e.stopPropagation();
                        onContextMenu && onContextMenu(e, track);
                    }}
                    title="More options"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill="currentColor"/>
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default TrackItem;
