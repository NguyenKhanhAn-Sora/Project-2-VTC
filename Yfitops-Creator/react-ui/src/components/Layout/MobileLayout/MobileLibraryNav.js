import React, { useState, useContext, useEffect } from 'react';
import classNames from 'classnames/bind';
import styles from './MobileLibraryNav.module.scss';
import { Link } from 'react-router-dom';
import Context from '../../../store/Context';
import { usePlaylistManager } from '../../../store/PlaylistContext';
import { useAlbumManager } from '../../../store/AlbumContext';
import { useArtistPlaylistManager } from '../../../store/ArtistPlaylistContext';
import { useSavedPlaylistsProfile } from '../../../store/SavedPlaylistsProfileContext';
import CreatePlaylistButton from '../../CreatePlaylistButton';

const cx = classNames.bind(styles);

function MobileLibraryNav({ isOpen, onClose }) {
    const { isLogin } = useContext(Context);
    const [activeSection, setActiveSection] = useState('playlists');
    
    const { 
        trackPlaylists, 
        podcastPlaylists, 
        loading,
        refreshPlaylists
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

    useEffect(() => {
        if (isOpen && isLogin) {
            refreshPlaylists();
            refreshSavedAlbums();
            refreshSavedArtistPlaylists();
            fetchSavedPlaylistsProfile();
        }
    }, [isOpen, isLogin]);

    if (!isOpen) return null;

    const sections = [
        { 
            id: 'playlists', 
            label: 'Playlists',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                </svg>
            )
        },
        { 
            id: 'albums', 
            label: 'Albums',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5s2.01-4.5 4.5-4.5 4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/>
                </svg>
            )
        },
        { 
            id: 'artists', 
            label: 'Artists',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
            )
        },
        { 
            id: 'podcasts', 
            label: 'Podcasts',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                </svg>
            )
        }
    ];

    if (!isLogin) {
        return (
            <div className={cx('mobile-library-nav', { open: isOpen })}>
                <div className={cx('nav-backdrop')} onClick={onClose} />
                <div className={cx('nav-content')}>
                    <div className={cx('nav-header')}>
                        <h2>Your Library</h2>
                        <button className={cx('close-button')} onClick={onClose}>
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                            </svg>
                        </button>
                    </div>
                    
                    <div className={cx('login-prompt')}>
                        <div className={cx('prompt-icon')}>
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                            </svg>
                        </div>
                        <h3>Create your first playlist</h3>
                        <p>It's easy, we'll help you</p>
                        <Link to="/login" className={cx('login-button')} onClick={onClose}>
                            Log in
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const renderContent = () => {
        switch (activeSection) {
            case 'playlists':
                return (
                    <div className={cx('content-section')}>
                        <div className={cx('section-header')}>
                            <CreatePlaylistButton mobile />
                        </div>
                        
                        {loading ? (
                            <div className={cx('loading')}>Loading playlists...</div>
                        ) : (
                            <>
                                {trackPlaylists.length > 0 && (
                                    <div className={cx('playlist-group')}>
                                        <h4>Music Playlists</h4>
                                        {trackPlaylists.map((playlist) => (
                                            <Link
                                                key={playlist.playlist_id}
                                                to={`/playlist/track/${playlist.playlist_id}`}
                                                className={cx('playlist-item')}
                                                onClick={onClose}
                                            >
                                                <div className={cx('playlist-image')}>
                                                    {playlist.image_url ? (
                                                        <img src={playlist.image_url} alt={playlist.title} />
                                                    ) : (
                                                        <div className={cx('default-image')}>
                                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                                                            </svg>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className={cx('playlist-info')}>
                                                    <h5>{playlist.title}</h5>
                                                    <p>{playlist.track_count || 0} songs</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                                
                                {podcastPlaylists.length > 0 && (
                                    <div className={cx('playlist-group')}>
                                        <h4>Podcast Playlists</h4>
                                        {podcastPlaylists.map((playlist) => (
                                            <Link
                                                key={playlist.playlist_id}
                                                to={`/playlist/podcast/${playlist.playlist_id}`}
                                                className={cx('playlist-item')}
                                                onClick={onClose}
                                            >
                                                <div className={cx('playlist-image')}>
                                                    {playlist.image_url ? (
                                                        <img src={playlist.image_url} alt={playlist.title} />
                                                    ) : (
                                                        <div className={cx('default-image')}>
                                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                                                            </svg>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className={cx('playlist-info')}>
                                                    <h5>{playlist.title}</h5>
                                                    <p>{playlist.track_count || 0} episodes</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                                
                                {savedPlaylistsProfile.length > 0 && (
                                    <div className={cx('playlist-group')}>
                                        <h4>Saved Playlists</h4>
                                        {savedPlaylistsProfile.map((playlist) => (
                                            <Link
                                                key={playlist.playlist_id}
                                                to={`/playlist/track/${playlist.playlist_id}`}
                                                className={cx('playlist-item')}
                                                onClick={onClose}
                                            >
                                                <div className={cx('playlist-image')}>
                                                    {playlist.image_url ? (
                                                        <img src={playlist.image_url} alt={playlist.title} />
                                                    ) : (
                                                        <div className={cx('default-image')}>
                                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                                                            </svg>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className={cx('playlist-info')}>
                                                    <h5>{playlist.title}</h5>
                                                    <p>By {playlist.creator_name}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                );
            
            case 'albums':
                return (
                    <div className={cx('content-section')}>
                        {albumsLoading ? (
                            <div className={cx('loading')}>Loading albums...</div>
                        ) : savedAlbums.length > 0 ? (
                            savedAlbums.map((album) => (
                                <Link
                                    key={album.album_id}
                                    to={`/album/${album.album_id}`}
                                    className={cx('playlist-item')}
                                    onClick={onClose}
                                >
                                    <div className={cx('playlist-image')}>
                                        <img src={album.image_url} alt={album.title} />
                                    </div>
                                    <div className={cx('playlist-info')}>
                                        <h5>{album.title}</h5>
                                        <p>By {album.artist_name}</p>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className={cx('empty-state')}>
                                <p>No saved albums</p>
                            </div>
                        )}
                    </div>
                );
            
            case 'artists':
                return (
                    <div className={cx('content-section')}>
                        {artistPlaylistsLoading ? (
                            <div className={cx('loading')}>Loading artist playlists...</div>
                        ) : savedArtistPlaylists.length > 0 ? (
                            savedArtistPlaylists.map((playlist) => (
                                <Link
                                    key={playlist.playlist_id}
                                    to={`/artist-playlist/${playlist.playlist_id}`}
                                    className={cx('playlist-item')}
                                    onClick={onClose}
                                >
                                    <div className={cx('playlist-image')}>
                                        {playlist.image_url ? (
                                            <img src={playlist.image_url} alt={playlist.title} />
                                        ) : (
                                            <div className={cx('default-image')}>
                                                <svg viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                                                </svg>
                                            </div>
                                        )}
                                    </div>
                                    <div className={cx('playlist-info')}>
                                        <h5>{playlist.title}</h5>
                                        <p>By {playlist.artist_name}</p>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className={cx('empty-state')}>
                                <p>No saved artist playlists</p>
                            </div>
                        )}
                    </div>
                );
            
            default:
                return <div className={cx('empty-state')}><p>Coming soon...</p></div>;
        }
    };

    return (
        <div className={cx('mobile-library-nav', { open: isOpen })}>
            <div className={cx('nav-backdrop')} onClick={onClose} />
            <div className={cx('nav-content')}>
                <div className={cx('nav-header')}>
                    <h2>Your Library</h2>
                    <button className={cx('close-button')} onClick={onClose}>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                    </button>
                </div>
                
                <div className={cx('section-tabs')}>
                    {sections.map((section) => (
                        <button
                            key={section.id}
                            className={cx('tab-button', { active: activeSection === section.id })}
                            onClick={() => setActiveSection(section.id)}
                        >
                            <div className={cx('tab-icon')}>
                                {section.icon}
                            </div>
                            <span>{section.label}</span>
                        </button>
                    ))}
                </div>
                
                <div className={cx('content-container')}>
                    {renderContent()}
                </div>
            </div>
        </div>
    );
}

export default MobileLibraryNav;
