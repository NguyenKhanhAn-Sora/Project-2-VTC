import React from 'react';
import classNames from 'classnames/bind';
import { Link } from 'react-router-dom';
import { useFollow } from '../../../../hooks/useFollow';

const ArtistCredit = ({ artist, role = 'Primary Artist', styles, onArtistClick }) => {
    const cx = classNames.bind(styles);
    const { isFollowing, isLoading, toggleFollow } = useFollow(artist?.artist_id);

    const handleFollowClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFollow();
    };

    const handleArtistClick = (e) => {
        if (onArtistClick) {
            onArtistClick(artist);
        }
    };

    if (!artist) return null;

    return (
        <div className={cx('music-credit-wrapper')}>
            <div className={cx('music-credit-info')}>
                {artist.artist_id ? (
                    <Link 
                        to={`/artist/profile/${artist.artist_id}`}
                        className={cx('music-credit-name-link')}
                        onClick={handleArtistClick}
                    >
                        <span className={cx('music-credit-name', 'text-overflow-1-lines')}>
                            {artist.name || 'Unknown Artist'}
                        </span>
                    </Link>
                ) : (
                    <span className={cx('music-credit-name', 'text-overflow-1-lines')}>
                        {artist.name || 'Unknown Artist'}
                    </span>
                )}
                <span className={cx('music-credit-artist-role', 'text-overflow-1-lines')}>
                    {role}
                </span>
            </div>
            {artist.artist_id && (
                <button 
                    className={cx('music-credit-follow', {
                        'following': isFollowing,
                        'loading': isLoading
                    })}
                    onClick={handleFollowClick}
                    disabled={isLoading}
                    title={isFollowing ? 'Unfollow' : 'Follow'}
                >
                    <span>{isFollowing ? 'Followed' : 'Follow'}</span>
                </button>
            )}
        </div>
    );
};

export default ArtistCredit;
