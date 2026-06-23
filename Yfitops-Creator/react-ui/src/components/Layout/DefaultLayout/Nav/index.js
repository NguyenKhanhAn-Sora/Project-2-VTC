import styles from './Nav.module.scss';
import classNames from 'classnames/bind';
import { Fragment, useState, useContext, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Context from '../../../../store/Context';
import { usePlaylistManager } from '../../../../store/PlaylistContext';
import { useAlbumManager } from '../../../../store/AlbumContext';
import { useArtistPlaylistManager } from '../../../../store/ArtistPlaylistContext';
import { useSavedPlaylistsProfile } from '../../../../store/SavedPlaylistsProfileContext';
import { getRandomGenresForNav } from '../../../../services/api';
import CreatePlaylistButton from '../../../CreatePlaylistButton';
import PlaylistContextMenu from '../../../PlaylistContextMenu';
import LibraryContextMenu from '../../../LibraryContextMenu';
import EditPlaylistModal from '../../../EditPlaylistModal';

function Nav() {
    const cx = classNames.bind(styles);
    
    const { isLogin, setIsLogin, setPlaylistUpdateCallback, setLibraryRefreshCallback } = useContext(Context);    const { 
        trackPlaylists, 
        podcastPlaylists, 
        loading, 
        refreshPlaylists, 
        deletePlaylist,
        updatePlaylistContentCount
    } = usePlaylistManager();
    
    const {
        savedAlbums,
        loading: albumsLoading,
        refreshSavedAlbums
    } = useAlbumManager();
      const {
        savedArtistPlaylists,
        loading: artistPlaylistsLoading,
        refreshSavedArtistPlaylists
    } = useArtistPlaylistManager();
    
    const {
        savedPlaylistsProfile,
        loading: savedPlaylistsProfileLoading,
        fetchSavedPlaylistsProfile
    } = useSavedPlaylistsProfile();
    
    const [showPlaylist, setShowPlaylist] = useState(false);
    const [showPodcastList, setShowPodcastList] = useState(false);
    const [showAlbumList, setShowAlbumList] = useState(false);
    const [showArtistPlaylistList, setShowArtistPlaylistList] = useState(false);
    const [showSavedPlaylistsProfile, setShowSavedPlaylistsProfile] = useState(false);
    const [showNoticePlaylist, setShowNoticePlaylist] = useState(false);
    const [showNoticePodcast, setShowNoticePodcast] = useState(false);
    
    // Genres state
    const [genres, setGenres] = useState([]);
    const [genresLoading, setGenresLoading] = useState(false);

    
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        playlist: null
    });    
    const [editModal, setEditModal] = useState({
        visible: false,
        playlist: null
    });    
    const [libraryContextMenu, setLibraryContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        playlist: null
    });    
    useEffect(() => {
        // Playlists are now managed by PlaylistProvider, no need to call refresh here
    }, [isLogin]);

    
    useEffect(() => {
        if (isLogin) {
            fetchRandomGenres();
        }
    }, [isLogin]);

    
    const fetchRandomGenres = async () => {
        if (genres.length > 0) return; 
        
        try {
            setGenresLoading(true);
            const response = await getRandomGenresForNav();
            
            if (response.success && response.data) {
                setGenres(response.data);
            } else {
                console.error('Failed to fetch genres:', response.message);
                
                setGenres([]);
            }
        } 
        
        catch (error) {
            console.error('Error fetching genres:', error);
            setGenres([]);        
        } 
        finally 
        {
            setGenresLoading(false);
        }
    };    // Debounce ref to prevent excessive refreshes
    const refreshTimeoutRef = useRef(null);
    
    const handlePlaylistCreated = (newPlaylist) => {
        // Clear any pending refresh
        if (refreshTimeoutRef.current) {
            clearTimeout(refreshTimeoutRef.current);
        }
        
        // Debounced refresh to prevent multiple rapid calls
        refreshTimeoutRef.current = setTimeout(() => {
            refreshPlaylists(true);
        }, 300);
    };
    
    const handlePlaylistContentUpdated = () => {
        // Clear any pending refresh
        if (refreshTimeoutRef.current) {
            clearTimeout(refreshTimeoutRef.current);
        }
        
        // Debounced refresh to prevent multiple rapid calls
        refreshTimeoutRef.current = setTimeout(() => {
            refreshPlaylists(true);
        }, 300);
    };
    const handleContextMenu = (e, playlist) => {
        e.preventDefault();
        e.stopPropagation();
        
        
        setContextMenu({
            visible: true,
            x: e.clientX,
            y: e.clientY,
            playlist: playlist
        });
    };

    const handleCloseContextMenu = () => {
        setContextMenu({
            visible: false,
            x: 0,
            y: 0,
            playlist: null
        });
    };

    // Library context menu handlers
    const handleLibraryContextMenu = (e, item, itemType) => {
        e.preventDefault();
        e.stopPropagation();
        
        setLibraryContextMenu({
            visible: true,
            x: e.clientX,
            y: e.clientY,
            item: item,
            itemType: itemType
        });
    };

    const handleCloseLibraryContextMenu = () => {
        setLibraryContextMenu({
            visible: false,
            x: 0,
            y: 0,
            item: null,
            itemType: null
        });
    };
    
    const handlePlaylistDeleted = async (deletedPlaylistId) => {
        console.log('🗑️ Nav: Handling playlist deletion for ID:', deletedPlaylistId);
        
        // Use centralized delete function from PlaylistManager
        await deletePlaylist(deletedPlaylistId, 'Playlist');
        
        handleCloseContextMenu();
    };

    
    const handleOpenEditModal = (playlist) => {
        setEditModal({
            visible: true,
            playlist: playlist
        });
    };

    const handleCloseEditModal = () => {
        setEditModal({
            visible: false,
            playlist: null
        });
    };    const handlePlaylistUpdated = (updatedPlaylist) => {
        console.log('=== Nav handlePlaylistUpdated ===');
        console.log('updatedPlaylist:', updatedPlaylist);
        
        // Trigger refresh through PlaylistManager
        refreshPlaylists(true);
        
        handleCloseEditModal();
    };      useEffect(() => {
        const handleClickOutside = () => {
            if (contextMenu.visible) {
                handleCloseContextMenu();
            }
            if (libraryContextMenu.visible) {
                handleCloseLibraryContextMenu();
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [contextMenu.visible, libraryContextMenu.visible]);

    
    useEffect(() => {
        if (setPlaylistUpdateCallback) {
            setPlaylistUpdateCallback({
                onCreate: handlePlaylistCreated,
                onUpdate: handlePlaylistContentUpdated
            });
        }
        
        if (setLibraryRefreshCallback) {
            setLibraryRefreshCallback({
                refreshAlbums: () => refreshSavedAlbums(true),
                refreshArtistPlaylists: () => refreshSavedArtistPlaylists(true),
                refreshSavedPlaylists: () => fetchSavedPlaylistsProfile(true),
                refreshAll: () => {
                    refreshSavedAlbums(true);
                    refreshSavedArtistPlaylists(true);
                    fetchSavedPlaylistsProfile(true);
                }
            });
        }
        
        return () => {
            if (setPlaylistUpdateCallback) {
                setPlaylistUpdateCallback(null);
            }
            if (setLibraryRefreshCallback) {
                setLibraryRefreshCallback(null);
            }
            // Clear any pending refresh timeout
            if (refreshTimeoutRef.current) {
                clearTimeout(refreshTimeoutRef.current);
            }
        };
    }, [setPlaylistUpdateCallback, setLibraryRefreshCallback, refreshSavedAlbums, refreshSavedArtistPlaylists, fetchSavedPlaylistsProfile]);
      // Real-time playlist content update is now handled by PlaylistContext
    // This component will automatically re-render when PlaylistContext state changes
    // No additional event listeners needed here

    return (
        <nav className={cx('nav--root')}>
            <header>
                <div className={cx('spotify-logo--nav')}>
                    <span>
                        <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="80" cy="80" r="56" stroke="var(--spotify-primary-color)" fill='none' strokeWidth="10"/>
                            <circle cx="80" cy="80" r="20" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                            <circle cx="80" cy="80" r="9" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                            <path d="M138 80 
                                    A58 58 0 0 0 117 118
                                    L110 111
                                    M110 111 
                                    L94 95
                                    M110 111
                                    L110 117
                                    " stroke="var(--spotify-primary-color)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                            <circle cx="110" cy="111" r="4" fill="none" stroke="var(--spotify-primary-color)" strokeWidth="5"/>
                        </svg>
                    </span>
                    <span>Yfitops</span>
                </div>
            </header>
            <content>
                <Link to="/">
                    <div className={cx('home--nav', 'nav-hover')}>
                        <div className={cx('home-icon')}>
                            <span>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1.5"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                                    />
                                </svg>
                            </span>
                        </div>
                        <span>Home</span>
                    </div>
                </Link>
                {isLogin && (
                    <div className={cx('playlist--nav-wrapper')}>
                        <div
                            className={cx('playlist--nav', 'nav-hover')}                              onClick={() => {
                                setShowPlaylist(!showPlaylist);
                                setShowPodcastList(false);
                                setShowAlbumList(false);
                                setShowArtistPlaylistList(false);
                                setShowSavedPlaylistsProfile(false);
                            }}
                        >
                            <div className={cx('playlist-icon')}>
                                <svg
                                    data-encore-id="icon"
                                    role="img"
                                    aria-hidden="true"
                                    data-testid="playlist"
                                    viewBox="0 0 24 24"
                                    fill='var(--spotify-primary-color)'
                                >
                                    <path d="M6 3h15v15.167a3.5 3.5 0 1 1-3.5-3.5H19V5H8v13.167a3.5 3.5 0 1 1-3.5-3.5H6V3zm0 13.667H4.5a1.5 1.5 0 1 0 1.5 1.5v-1.5zm13 0h-1.5a1.5 1.5 0 1 0 1.5 1.5v-1.5z"></path>
                                </svg>
                            </div>
                            <span>Playlist</span>
                            <button className={cx('btn-acheron-dow')}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>

                        {showPlaylist && (
                            <div className={cx('playlist-list-box')}>
                                <CreatePlaylistButton onSuccess={handlePlaylistCreated} />                                  
                                <div className={cx('playlist-list-container')}>
                                    {loading ? (
                                        <div className={cx('playlist-loading')}>
                                            <div className={cx('loading-spinner')}>
                                                <div className={cx('spinner')}></div>
                                            </div>
                                            <span>Loading playlists...</span>
                                        </div>                                    
                                        ) : trackPlaylists.length > 0 ? (trackPlaylists.map((playlist) => (
                                            <div 
                                                className={cx('playlist-item')} 
                                                key={playlist.playlist_id}
                                                onContextMenu={(e) => handleContextMenu(e, playlist)}
                                            >
                                                <Link to={`/playlist/track/${playlist.playlist_id}`}>
                                                    <div className={cx('playlist-item-wrapper')}>
                                                        <div className={cx('playlist-item-image')}>
                                                            <img src={playlist.playlist_image_url} alt="" />
                                                            <div className={cx('queue--over')}>
                                                                <button>
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className={cx('playlist-item-info')}>
                                                            <div className={cx('playlist-item-name')}>
                                                                <span>{playlist.title}</span>
                                                            </div>                                                              
                                                            <div className={cx('playlist-item-desc')}>
                                                                <span>Playlist • {playlist.content ? playlist.content.length : 0} songs</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </div>
                                        ))
                                    ) : (
                                        <div className={cx('no-playlists')}>No playlists found</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {!isLogin && (
                    <div className={cx('create-playlist--nav')}>
                        <h2>Create your playlist</h2>
                        <p>It's easy, we'll have you</p>
                        <button
                            className={cx('btn-browse-nav', 'btn-create-playlist')}
                            onClick={() => {
                                setShowNoticePlaylist(true);
                                setShowNoticePodcast(false);
                            }}
                        >
                            <span>Create playlist</span>
                        </button>
                    </div>
                )}
                {showNoticePlaylist && (
                    <div className={cx('notice-unlogin')}>
                        <div className={cx('notice-unlogin-wrapper')}>
                            <h3>Create a playlist</h3>
                            <p>Log in to create and share playlist</p>
                            <div className={cx('btn-notice-unlogin')}>
                                <button
                                    onClick={() => {
                                        setShowNoticePlaylist(false);
                                    }}
                                >
                                    <span>Not now</span>
                                </button>
                                <button>
                                    <Link to="/login">
                                        <span>Log in</span>
                                    </Link>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {isLogin && (
                    <div className={cx('podcast--nav-wrapper')}>
                        <div
                            className={cx('podcast--nav', 'nav-hover')}                              onClick={() => {
                                setShowPodcastList(!showPodcastList);
                                setShowPlaylist(false);
                                setShowAlbumList(false);
                                setShowArtistPlaylistList(false);
                                setShowSavedPlaylistsProfile(false);
                            }}
                        >
                            <div className={cx('podcast-icon')}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="var(--spotify-primary-color)"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1.5"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"
                                    />
                                </svg>
                            </div>
                            <span>Podcast</span>
                            <button className={cx('btn-acheron-dow')}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>
                        {showPodcastList && (
                            <div className={cx('playlist-list-box', 'playlist-podcast-box')}>
                                <CreatePlaylistButton 
                                    onSuccess={handlePlaylistCreated} 
                                    defaultContentType="podcast"
                                    customClass="podcast-playlist-button"
                                />                                <div className={cx('playlist-list-container')}>
                                    {loading ? (
                                        <div className={cx('playlist-loading')}>
                                            <div className={cx('loading-spinner')}>
                                                <div className={cx('spinner')}></div>
                                            </div>
                                            <span>Loading podcasts...</span>
                                        </div>
                                    ) : podcastPlaylists.length > 0 ? (                                        
                                        podcastPlaylists.map((podcast) => (                                            
                                        <div 
                                            className={cx('playlist-item')} 
                                            key={podcast.playlist_id}
                                            onContextMenu={(e) => handleContextMenu(e, podcast)}
                                        >
                                                <Link to={`/playlist/podcast/${podcast.playlist_id}`}>
                                                    <div className={cx('playlist-item-wrapper')}>
                                                        <div className={cx('playlist-item-image')}>
                                                            <img src={podcast.playlist_image_url} alt="" />
                                                            <div className={cx('queue--over')}>
                                                                <button>
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className={cx('playlist-item-info')}>
                                                            <div className={cx('playlist-item-name')}>
                                                                <span>{podcast.title}</span>
                                                            </div>                                                            
                                                            <div className={cx('playlist-item-desc')}>
                                                                <span>Episodes • {podcast.content ? podcast.content.length : 0} podcasts</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </div>
                                        ))
                                    ) : (
                                        <div className={cx('no-playlists')}>No podcast playlists found</div>
                                    )}
                                </div>
                            </div>
                        )}                    </div>                
                )}
                {isLogin && (
                    <div className={cx('album--nav-wrapper')}>
                        <div
                            className={cx('album--nav', 'nav-hover')}                              onClick={() => {
                                setShowAlbumList(!showAlbumList);
                                setShowPlaylist(false);
                                setShowPodcastList(false);
                                setShowArtistPlaylistList(false);
                                setShowSavedPlaylistsProfile(false);
                            }}
                        >                            <div className={cx('album-icon')}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="var(--spotify-primary-color)"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1"
                                    stroke="var(--spotify-primary-color)"
                                >
                                    <rect x="3" y="3" width="18" height="18" rx="2" fill="none" strokeWidth="1.5"/>
                                    <circle cx="12" cy="12" r="7" fill="none" strokeWidth="1.5"/>
                                    <circle cx="12" cy="12" r="3" fill="var(--spotify-primary-color)"/>
                                    <circle cx="12" cy="12" r="1" fill="white"/>
                                </svg>
                            </div>
                            <span>Album Library</span>
                            <button className={cx('btn-acheron-dow')}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>
                        {showAlbumList && (
                            <div className={cx('playlist-list-box', 'album-list-box')}>
                                <div className={cx('playlist-list-container')}>
                                    {albumsLoading ? (
                                        <div className={cx('playlist-loading')}>
                                            <div className={cx('loading-spinner')}>
                                                <div className={cx('spinner')}></div>
                                            </div>
                                            <span>Loading albums...</span>
                                        </div>                                    ) : savedAlbums.length > 0 ? (
                                        savedAlbums.map((album) => (                                            
                                        <div 
                                                className={cx('playlist-item')} 
                                                key={album.id}
                                                onContextMenu={(e) => handleLibraryContextMenu(e, album, 'album')}
                                            >
                                                <Link to={`/artist/album/${album.id}`}>
                                                    <div className={cx('playlist-item-wrapper')}>
                                                        <div className={cx('playlist-item-image')}>
                                                            <img src={album.album_image_url || album.image_url} alt={album.title} />
                                                            <div className={cx('queue--over')}>
                                                                <button>
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className={cx('playlist-item-info')}>
                                                            <div className={cx('playlist-item-name')}>
                                                                <span>{album.title}</span>
                                                            </div>
                                                            <div className={cx('playlist-item-desc')}>
                                                                <span>{album.artist_name || 'Unknown Artist'}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </div>
                                        ))
                                    ) : (
                                        <div className={cx('no-playlists')}>No saved albums found</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>                
                )}
                {isLogin && (
                    <div className={cx('playlist--nav-wrapper', 'artist-playlist--nav-wrapper')}>
                        <div
                            className={cx('playlist--nav', 'nav-hover')}                            onClick={() => {
                                setShowArtistPlaylistList(!showArtistPlaylistList);
                                setShowPlaylist(false);
                                setShowPodcastList(false);
                                setShowAlbumList(false);
                                setShowSavedPlaylistsProfile(false);
                            }}
                        >
                            <div className={cx('playlist-icon', 'artist-playlist-icon')}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="var(--spotify-primary-color)"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1"
                                >
                                    <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1H6C4.9 1 4 1.9 4 3V21C4 22.1 4.9 23 6 23H18C19.1 23 20 22.1 20 21V11L21 9ZM18 21H6V3H14V9H18V21ZM8 15V17H16V15H8ZM8 11V13H13V11H8Z" strokeWidth="0.5"/>
                                    <circle cx="12" cy="12" r="2" fill="var(--spotify-primary-color)" opacity="0.7"/>
                                    <rect x="8" y="16" width="8" height="1" rx="0.5" fill="var(--spotify-primary-color)" opacity="0.8"/>
                                    <rect x="8" y="18" width="6" height="1" rx="0.5" fill="var(--spotify-primary-color)" opacity="0.6"/>
                                </svg>
                            </div>
                            <span>Playlist Artist Library</span>
                            <button className={cx('btn-acheron-dow')}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>

                        {showArtistPlaylistList && (
                            <div className={cx('playlist-list-box', 'artist-playlist-list-box')}>
                                <div className={cx('playlist-list-container')}>
                                    {artistPlaylistsLoading ? (
                                        <div className={cx('playlist-loading')}>
                                            <div className={cx('loading-spinner')}>
                                                <div className={cx('spinner')}></div>
                                            </div>
                                            <span>Loading artist playlists...</span>
                                        </div>                                    ) : savedArtistPlaylists.length > 0 ? (
                                        savedArtistPlaylists.map((playlist) => (
                                            <div 
                                                className={cx('playlist-item')} 
                                                key={playlist.id}
                                                onContextMenu={(e) => handleLibraryContextMenu(e, playlist, 'artistPlaylist')}
                                            >
                                                <Link to={`/artist/playlist/${playlist.id}`}>
                                                    <div className={cx('playlist-item-wrapper')}>
                                                        <div className={cx('playlist-item-image')}>
                                                            <img src={playlist.image_url} alt={playlist.title} />
                                                            <div className={cx('queue--over')}>
                                                                <button>
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className={cx('playlist-item-info')}>
                                                            <div className={cx('playlist-item-name')}>
                                                                <span>{playlist.title}</span>
                                                            </div>
                                                            <div className={cx('playlist-item-desc')}>
                                                                <span>{playlist.artist_name}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </div>
                                        ))                                    ) : (
                                        <div className={cx('no-playlists')}>No saved artist playlists found</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>                
                )}
                {isLogin && (
                    <div className={cx('playlist--nav-wrapper', 'saved-playlists-profile--nav-wrapper')}>
                        <div
                            className={cx('playlist--nav', 'nav-hover')}
                            onClick={() => {
                                setShowSavedPlaylistsProfile(!showSavedPlaylistsProfile);
                                setShowPlaylist(false);
                                setShowPodcastList(false);
                                setShowAlbumList(false);
                                setShowArtistPlaylistList(false);
                                // Fetch saved playlists when opening dropdown
                                if (!showSavedPlaylistsProfile) {
                                    fetchSavedPlaylistsProfile();
                                }
                            }}
                        >
                            <div className={cx('playlist-icon', 'saved-playlists-profile-icon')}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="var(--spotify-primary-color)"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1"
                                >
                                    <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z" strokeWidth="0.5"/>
                                    <circle cx="17" cy="7" r="1.5" fill="var(--spotify-primary-color)" opacity="0.8"/>
                                    <circle cx="17" cy="11" r="1.5" fill="var(--spotify-primary-color)" opacity="0.6"/>
                                    <circle cx="17" cy="15" r="1.5" fill="var(--spotify-primary-color)" opacity="0.4"/>
                                    <path d="M6 8L8 6L6 4" stroke="var(--spotify-primary-color)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            <span>Playlist Public Library</span>
                            <button className={cx('btn-acheron-dow')}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>

                        {showSavedPlaylistsProfile && (
                            <div className={cx('playlist-list-box', 'saved-playlists-profile-list-box')}>
                                <div className={cx('playlist-list-container')}>
                                    {savedPlaylistsProfileLoading ? (
                                        <div className={cx('playlist-loading')}>
                                            <div className={cx('loading-spinner')}>
                                                <div className={cx('spinner')}></div>
                                            </div>
                                            <span>Loading saved playlists...</span>
                                        </div>                                    ) : savedPlaylistsProfile.length > 0 ? (
                                        savedPlaylistsProfile.map((playlist) => (
                                            <div 
                                                className={cx('playlist-item')} 
                                                key={playlist.playlist_id}
                                                onContextMenu={(e) => handleLibraryContextMenu(e, playlist, 'publicPlaylist')}
                                            >
                                                <Link to={`/playlist/${playlist.content_type}/${playlist.playlist_id}`}>
                                                    <div className={cx('playlist-item-wrapper')}>
                                                        <div className={cx('playlist-item-image')}>
                                                            <img src={playlist.playlist_image_url || playlist.image_url} alt={playlist.title} />
                                                            <div className={cx('queue--over')}>
                                                                <button>
                                                                    <span>
                                                                        <svg
                                                                            data-encore-id="icon"
                                                                            role="img"
                                                                            aria-hidden="true"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                                                                        </svg>
                                                                    </span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className={cx('playlist-item-info')}>
                                                            <div className={cx('playlist-item-name')}>
                                                                <span>{playlist.title}</span>
                                                            </div>
                                                            <div className={cx('playlist-item-desc')}>
                                                                <span>
                                                                    {playlist.content_type === 'track' ? 'Playlist' : 'Podcast'} • {playlist.artist_name || playlist.creator_name}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </div>
                                        ))
                                    ) : (
                                        <div className={cx('no-playlists')}>No saved public playlists found</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>                
                )}
                {isLogin && (
                    <div className={cx('browse-podcast--nav')}>
                        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                            <span style={{fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--spotify-primary-color)'}}>
                                Browse
                            </span>
                            <Link to={`/browse`}>
                                <button
                                className={cx('btn-browse-nav', 'btn-browse-podcast')}
                                onClick={() => {
                                    setShowNoticePodcast(true);
                                    setShowNoticePlaylist(false);
                                }}
                            >
                                <span>See All</span>
                            </button>   
                            </Link> 
                        </div>                        
                        <div className={cx('browse-category-wrapper')}>
                            <ul className={cx('browse-list')}>
                                {genresLoading ? (
                                    
                                    Array.from({ length: 6 }).map((_, index) => (
                                        <li key={index} className={cx('browse-item', 'loading')}>
                                            <div className={cx('browse-item-content')}>
                                                <h4>Loading...</h4>
                                                <div className={cx('browse-item-image')}>
                                                    <div className={cx('loading-placeholder')}></div>
                                                </div>
                                            </div>
                                        </li>
                                    ))                                
                                ) : genres.length > 0 ? (
                                    
                                    genres.map((genre) => (
                                        <li key={genre.genre_id} className={cx('browse-item')}>
                                            <Link to={`/browse/tracks/${genre.genre_id}`}>
                                                <h4>{genre.name}</h4>
                                                <div className={cx('browse-item-image')}>
                                                    <img
                                                        src={genre.genre_image_url || 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb'}
                                                        alt={genre.name}
                                                        onError={(e) => {
                                                            e.target.src = 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb';
                                                        }}
                                                    />
                                                </div>
                                            </Link>
                                        </li>
                                    ))
                                ) : (
                                    
                                    Array.from({ length: 6 }).map((_, index) => (
                                        <li key={index} className={cx('browse-item')}>
                                            <h4>Music</h4>
                                            <div className={cx('browse-item-image')}>
                                                <img
                                                    src="https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb"
                                                    alt="Music"
                                                />
                                            </div>
                                        </li>
                                    ))
                                )}
                            </ul>
                        </div>          
                    </div>                
                )}
            </content>
              {/* Context Menu */}
            {contextMenu.visible && contextMenu.playlist && (
                <PlaylistContextMenu
                    playlist={contextMenu.playlist}
                    position={{ x: contextMenu.x, y: contextMenu.y }}
                    onClose={handleCloseContextMenu}
                    onPlaylistDeleted={handlePlaylistDeleted}
                    onEditPlaylist={handleOpenEditModal}
                />
            )}

            {/* Edit Playlist Modal */}
            {editModal.visible && editModal.playlist && (
                <EditPlaylistModal
                    isOpen={editModal.visible}
                    onClose={handleCloseEditModal}
                    playlist={editModal.playlist}
                    onPlaylistUpdated={handlePlaylistUpdated}
                />
            )}            {/* Library Context Menu */}
            {libraryContextMenu.visible && libraryContextMenu.item && (
                <LibraryContextMenu
                    visible={libraryContextMenu.visible}
                    x={libraryContextMenu.x}
                    y={libraryContextMenu.y}
                    item={libraryContextMenu.item}
                    itemType={libraryContextMenu.itemType}
                    onClose={handleCloseLibraryContextMenu}
                />
            )}
        </nav>
    );
}

export default Nav;
