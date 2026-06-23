import styles from './PodcastContextMenu.module.scss';
import classNames from 'classnames/bind';
import { useState, useEffect, useContext } from 'react';
import { handleShare } from '../../utils/shareUtils';
import { 
    addToFavorites, 
    removeFromFavorites, 
    checkIfFavorited,
    getUserPlaylists
} from '../../services/api';
import { Context } from '../../store/Context';

function PodcastContextMenu({ podcast, position, onClose }) {
    const cx = classNames.bind(styles);
    const { isLogin } = useContext(Context);
    
    const [isFavorited, setIsFavorited] = useState(false);
    const [playlists, setPlaylists] = useState([]);
    const [showPlaylistSubmenu, setShowPlaylistSubmenu] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isLogin && podcast) {
            checkFavoriteStatus();
            fetchPlaylists();
        }
    }, [podcast, isLogin]);

    const checkFavoriteStatus = async () => {
        try {
            const response = await checkIfFavorited(podcast.podcast_id, 'podcast');
            if (response.success) {
                setIsFavorited(response.is_favorited);
            }
        } catch (error) {
            console.error('Error checking favorite status:', error);
        }
    };

    const fetchPlaylists = async () => {
        try {
            const response = await getUserPlaylists();
            if (response.success) {
                setPlaylists(response.podcastPlaylists || []);
            }
        } catch (error) {
            console.error('Error fetching playlists:', error);
        }
    };    const handleToggleFavorite = async () => {
        if (loading) return;
        
        try {
            setLoading(true);
            const newStatus = !isFavorited;
            
            if (isFavorited) {
                await removeFromFavorites(podcast.podcast_id, 'podcast');
            } else {
                await addToFavorites(podcast.podcast_id, 'podcast');
            }
            
            setIsFavorited(newStatus);
            
            // Dispatch event to notify other components
            window.dispatchEvent(new CustomEvent('playlistUpdated', { 
                detail: { 
                    action: newStatus ? 'add' : 'remove',
                    contentId: String(podcast.podcast_id),
                    contentType: 'podcast',
                    playlistType: 'favorites',
                    playlistTitle: 'Your Episodes'
                }
            }));
            
            onClose();
        } catch (error) {
            console.error('Error toggling favorite:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCopyLink = () => {
        handleShare('podcast', podcast.podcast_id);
        onClose();
    };

    const handleAddToPlaylist = (playlistId) => {
        // Implementation for adding to playlist
        console.log('Add to playlist:', playlistId);
        onClose();
    };

    // Add scroll disable effect for consistency with TrackContextMenu
    useEffect(() => {
        // Scroll disabling function
        const disableScroll = () => {
            // Store current scroll position
            const scrollY = window.scrollY;
            const scrollX = window.scrollX;
            
            // Add classes for CSS-based scroll prevention
            document.body.classList.add('context-menu-open');
            document.documentElement.classList.add('context-menu-open');
            
            // Store values for restoration later
            document.body.setAttribute('data-scroll-y', scrollY.toString());
            document.body.setAttribute('data-scroll-x', scrollX.toString());
        };
        
        const enableScroll = () => {
            // Remove scroll prevention classes
            document.body.classList.remove('context-menu-open');
            document.documentElement.classList.remove('context-menu-open');
            
            // Restore scroll position 
            const scrollY = parseInt(document.body.getAttribute('data-scroll-y') || '0', 10);
            const scrollX = parseInt(document.body.getAttribute('data-scroll-x') || '0', 10);
            
            // Restore scroll position
            window.scrollTo(scrollX, scrollY);
            
            // Clean up attributes
            document.body.removeAttribute('data-scroll-y');
            document.body.removeAttribute('data-scroll-x');
        };
        
        // Prevent scroll events
        const preventScroll = (e) => {
            // Allow scrolling within context menu
            if (e.target.closest('.context-menu') || 
                e.target.closest('.modal-overlay') || 
                e.target.closest('.modal-content')) {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
            return false;
        };
        
        // Prevent keyboard scroll
        const preventKeyboardScroll = (e) => {
            // Allow scrolling within context menu and modals
            if (e.target.closest('.context-menu') || 
                e.target.closest('.modal-overlay') || 
                e.target.closest('.modal-content') ||
                e.target.tagName === 'INPUT' ||
                e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            // Keys that cause scrolling
            const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40];
            if (scrollKeys.includes(e.keyCode)) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
        };
        
        // Apply scroll disable
        disableScroll();
        
        // Add event listeners to prevent scrolling
        document.addEventListener('wheel', preventScroll, { passive: false });
        document.addEventListener('touchmove', preventScroll, { passive: false });
        document.addEventListener('keydown', preventKeyboardScroll, { passive: false });
        
        // Cleanup on unmount
        return () => {
            enableScroll();
            document.removeEventListener('wheel', preventScroll);
            document.removeEventListener('touchmove', preventScroll);
            document.removeEventListener('keydown', preventKeyboardScroll);
        };
    }, []); 

    return (
        <div 
            className={cx('context-menu')} 
            style={{ 
                left: position.x, 
                top: position.y 
            }}
        >
            <div className={cx('menu-item')} onClick={handleToggleFavorite}>
                <div className={cx('menu-icon')}>
                    {isFavorited ? (
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                    )}
                </div>
                <span>{isFavorited ? 'Remove from Your Episodes' : 'Save to Your Episodes'}</span>
            </div>

            <div 
                className={cx('menu-item', 'submenu-trigger')} 
                onMouseEnter={() => setShowPlaylistSubmenu(true)}
                onMouseLeave={() => setShowPlaylistSubmenu(false)}
            >
                <div className={cx('menu-icon')}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14,10H2V12H14V10M14,6H2V8H14V6M2,16H10V14H2V16M21.5,11.5L23,13L16,20L11.5,15.5L13,14L16,17L21.5,11.5Z"/>
                    </svg>
                </div>
                <span>Add to playlist</span>
                <div className={cx('submenu-arrow')}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                    </svg>
                </div>
                
                {showPlaylistSubmenu && (
                    <div className={cx('submenu')}>
                        {playlists.length > 0 ? (
                            playlists.map((playlist) => (
                                <div
                                    key={playlist.playlist_id}
                                    className={cx('submenu-item')}
                                    onClick={() => handleAddToPlaylist(playlist.playlist_id)}
                                >
                                    <img 
                                        src={playlist.playlist_image_url} 
                                        alt={playlist.title}
                                        className={cx('playlist-thumb')}
                                    />
                                    <span>{playlist.title}</span>
                                </div>
                            ))
                        ) : (
                            <div className={cx('submenu-item', 'disabled')}>
                                <span>No podcast playlists</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className={cx('menu-divider')}></div>

            <div className={cx('menu-item')} onClick={handleCopyLink}>
                <div className={cx('menu-icon')}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
                    </svg>
                </div>
                <span>Copy podcast link</span>
            </div>
        </div>
    );
}

export default PodcastContextMenu;
