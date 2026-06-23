import React, { useState, useEffect } from 'react';
import classNames from 'classnames/bind';
import styles from './BannerSection.module.scss';
import { getBannerContent } from '../../services/api';
import PlayButton from '../PlayButton';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { useFavorite } from '../../hooks/useFavorite';
import TrackContextMenu from '../TrackContextMenu';

const cx = classNames.bind(styles);

function BannerSection() {
    const [bannerData, setBannerData] = useState({
        track: null,
        podcast: null,
        album: null
    });
    const [loading, setLoading] = useState(true);
    const [contextMenuData, setContextMenuData] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        item: null,
        type: null
    });

    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();

    
    const trackFavorite = useFavorite(bannerData.track, 'track');
    const podcastFavorite = useFavorite(bannerData.podcast, 'podcast');

    useEffect(() => {
        fetchBannerContent();
    }, []);

    const fetchBannerContent = async () => {
        try {
            setLoading(true);
            const response = await getBannerContent();
            if (response.status === 'success') {
                setBannerData(response.data);
            }
        } catch (error) {
            console.error('Error fetching banner content:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePlay = (item, type) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        
        const isCurrentTrack = currentTrack && 
            ((type === 'track' && currentTrack.track_id === item.track_id) ||
             (type === 'podcast' && currentTrack.podcast_id === item.podcast_id));

        if (isCurrentTrack && isPlaying) {
            togglePlay();
        } else {
            play(item, type);
        }
    };    const handleFavoriteToggle = async (item, type) => {
        if (!isLogin) {
            promptLogin();
            return;
        }

        if (type === 'track') {
            await trackFavorite.toggleFavorite();
        } else if (type === 'podcast') {
            await podcastFavorite.toggleFavorite();
        }
    };

    const handleContextMenu = (e, item, type) => {
        e.preventDefault();
        setContextMenuData({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            item,
            type
        });
    };

    const closeContextMenu = () => {
        setContextMenuData({
            visible: false,
            position: { x: 0, y: 0 },
            item: null,
            type: null
        });
    };

    const renderBannerItem = (item, type, title) => {
        if (!item) return null;

        const isCurrentItem = currentTrack && 
            ((type === 'track' && currentTrack.track_id === item.track_id) ||
             (type === 'podcast' && currentTrack.podcast_id === item.podcast_id));

        const imageUrl = item.trackimage_url || item.podcast_image_url || item.image_url || 
                        'https://via.placeholder.com/300?text=' + encodeURIComponent(item.title || item.name || 'Unknown');

        return (
            <div key={type} className={cx('banner-item')} onContextMenu={(e) => handleContextMenu(e, item, type)}>
                <div className={cx('banner-content')}>
                    <div className={cx('banner-image')}>
                        <img
                            src={imageUrl}
                            alt={item.title || item.name}
                            onError={(e) => {
                                e.target.src = 'https://via.placeholder.com/300?text=' + 
                                    encodeURIComponent(item.title || item.name || 'Unknown');
                            }}
                        />
                        <div className={cx('banner-overlay')}>
                            <h3 className={cx('banner-title')}>{title}</h3>
                        </div>
                    </div>
                    <div className={cx('banner-info')}>
                        <h4 className={cx('item-title')}>{item.title || item.name}</h4>
                        <p className={cx('item-artist')}>{item.artist_name || 'Unknown Artist'}</p>
                        {item.play_count && (
                            <p className={cx('item-stats')}>{item.play_count} plays in last 3 days</p>
                        )}
                        {item.listened && type === 'album' && (
                            <p className={cx('item-stats')}>{item.listened} total listens</p>
                        )}
                    </div>
                </div>
                
                {type !== 'album' && (
                    <div className={cx('banner-actions')}>
                        <PlayButton
                            className={cx('play-btn')}
                            isPlaying={isCurrentItem && isPlaying}
                            onClick={() => handlePlay(item, type)}
                            withBackground={true}
                        />                        <button
                            className={cx('favorite-btn', { 'favorited': 
                                type === 'track' ? trackFavorite.isFavorited : podcastFavorite.isFavorited 
                            })}
                            onClick={() => handleFavoriteToggle(item, type)}
                            disabled={type === 'track' ? trackFavorite.isLoading : podcastFavorite.isLoading}
                        >
                            {(type === 'track' ? trackFavorite.isFavorited : podcastFavorite.isFavorited) ? 
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M13.797 2.727a4.057 4.057 0 00-5.488-.253.558.558 0 01-.31.112.531.531 0 01-.311-.112 4.054 4.054 0 00-5.487.253c-.77.77-1.194 1.794-1.194 2.883s.424 2.113 1.168 2.855l4.462 5.223a1.791 1.791 0 002.726 0l4.435-5.195a4.052 4.052 0 001.195-2.883 4.057 4.057 0 00-1.196-2.883z" fill="#a073ff"></path>
                                </svg> : 
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M1.69 2A4.582 4.582 0 018 2.023 4.583 4.583 0 0114.31 2c1.899 0 2.69 1.865 2.69 4.286 0 3.965-4.286 7.52-7.59 9.373a2.024 2.024 0 01-1.82 0C3.286 13.806-1 10.251-1 6.286-1 3.865-.209 2 1.69 2zm0 1.5c-1.086 0-1.19.945-1.19 2.786 0 3.136 3.5 6.17 6.5 7.755 3-1.585 6.5-4.619 6.5-7.755 0-1.841-.104-2.786-1.19-2.786A3.082 3.082 0 008 5.977 3.082 3.082 0 001.69 3.5z"></path>
                                </svg>}
                        </button>                        <button
                            className={cx('menu-btn')}
                            onClick={(e) => handleContextMenu(e, item, type)}
                        >
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M3 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm6.5 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z"></path>
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        );
    };

    if (loading) {
        return (
            <div className={cx('banner-section')}>
                <div className={cx('loading')}>Loading banners...</div>
            </div>
        );
    }

    return (
        <div className={cx('banner-section')}>
            <div className={cx('banner-grid')}>
                {renderBannerItem(bannerData.track, 'track', 'Most Played Track')}
                {renderBannerItem(bannerData.podcast, 'podcast', 'Most Played Podcast')}
                {renderBannerItem(bannerData.album, 'album', 'Most Listened Album')}
            </div>

            {contextMenuData.visible && contextMenuData.type !== 'album' && (
                <TrackContextMenu
                    isVisible={contextMenuData.visible}
                    position={contextMenuData.position}
                    track={contextMenuData.item}
                    onClose={closeContextMenu}
                    trackType={contextMenuData.type}
                />
            )}
        </div>
    );
}

export default BannerSection;
