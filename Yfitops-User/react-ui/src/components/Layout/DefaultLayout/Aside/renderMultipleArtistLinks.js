// Helper function to render multiple artist links for tracks
import styles from './Aside.module.scss'
import classNames from 'classnames/bind';

const renderMultipleArtistLinks = useCallback((track) => {
    
    const cx = classNames.bind(styles);

    if (!track) return <span className={cx('music-artist', 'text-overflow-1-lines', 'no-link')}>Unknown Artist</span>;
    
    // Handle podcast type content
    if (track.podcast_id || track.content_type === 'podcast') {
        const publisherId = track.publisher_id;
        const publisherName = track.publisher_name || 'Unknown Publisher';
        
        if (publisherId) {
            return (
                <div className={cx('music-artist-wrapper')}>
                    <Link to={`/creator/profile/${publisherId}`} className={cx('artist-link')}>
                        <span className={cx('music-artist', 'text-overflow-1-lines')}>
                            {publisherName}
                        </span>
                    </Link>
                </div>
            );
        } else {
            return (
                <span className={cx('music-artist', 'text-overflow-1-lines', 'no-link')}>
                    {publisherName}
                </span>
            );
        }
    }
    
    // For tracks, handle multiple artists
    const artists = getPrimaryArtists(track);
    
    if (!artists || artists.length === 0) {
        return <span className={cx('music-artist', 'text-overflow-1-lines', 'no-link')}>Unknown Artist</span>;
    }
    
    return (
        <div className={cx('music-artist-wrapper')}>
            {artists.map((artist, index) => {
                const hasArtistId = artist.artist_id !== null && artist.artist_id !== undefined;
                
                // Add comma and space if not the last artist
                const separator = index < artists.length - 1 ? (
                    <span className={cx('artist-separator')}>, </span>
                ) : null;
                
                if (hasArtistId) {
                    return (
                        <React.Fragment key={`artist-${index}`}>
                            <Link to={`/artist/profile/${artist.artist_id}`} className={cx('artist-link')}>
                                <span className={cx('music-artist')}>
                                    {artist.name}
                                </span>
                            </Link>
                            {separator}
                        </React.Fragment>
                    );
                } else {
                    return (
                        <React.Fragment key={`artist-${index}`}>
                            <span className={cx('music-artist', 'no-link')}>
                                {artist.name}
                            </span>
                            {separator}
                        </React.Fragment>
                    );
                }
            })}
        </div>
    );
}, [cx, getPrimaryArtists]);
