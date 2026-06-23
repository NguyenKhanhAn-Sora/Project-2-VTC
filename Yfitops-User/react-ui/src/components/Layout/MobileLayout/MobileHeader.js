import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './MobileHeader.module.scss';

const cx = classNames.bind(styles);

function MobileHeader({ title, showBackButton = true, actions = [] }) {
    const navigate = useNavigate();
    const location = useLocation();

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/');
        }
    };

    // Auto-generate title based on current route if not provided
    const getPageTitle = () => {
        if (title) return title;
        
        const path = location.pathname;
        if (path === '/') return 'Home';
        if (path === '/musicpage') return 'Music';
        if (path === '/podcastpage') return 'Podcasts';
        if (path === '/search') return 'Search';
        if (path === '/library') return 'Your Library';
        if (path === '/premium') return 'Premium';
        if (path.includes('/playlist/')) return 'Playlist';
        if (path.includes('/album/')) return 'Album';
        if (path.includes('/artist/')) return 'Artist';
        if (path.includes('/profile/')) return 'Profile';
        if (path.includes('/podcast/')) return 'Podcast';
        
        // Default fallback
        return 'Spotify';
    };

    return (
        <header className={cx('mobile-header')}>
            <div className={cx('header-content')}>
                {/* Left side - Back button or logo */}
                <div className={cx('header-left')}>
                    {showBackButton && location.pathname !== '/' && location.pathname !== '/podcasts' ? (
                        <button className={cx('back-button')} onClick={handleBack}>
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                            </svg>
                        </button>
                    ) : (
                        <div className={cx('logo')}>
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
                        </div>
                    )}
                </div>

                {/* Center - Title or Navigation */}
                <div className={cx('header-center')}>
                    {(location.pathname === '/' || location.pathname === '/podcasts') ? (
                        <div className={cx('home-navigation')}>
                            <button 
                                className={cx('nav-tab', { 
                                    active: location.pathname === '/musicpage' && !location.search.includes('type=podcast')
                                })}
                                onClick={() => navigate('/musicpage')}
                            >
                                Music
                            </button>
                            <button 
                                className={cx('nav-tab', { 
                                    active: location.pathname === '/podcastpage' || location.search.includes('type=podcast')
                                })}
                                onClick={() => navigate('/podcastpage')}
                            >
                                Podcast
                            </button>
                        </div>
                    ) : (
                        <h1 className={cx('page-title')}>{getPageTitle()}</h1>
                    )}
                </div>

                {/* Right side - Action buttons */}
                <div className={cx('header-right')}>
                    {actions.map((action, index) => (
                        <button
                            key={index}
                            className={cx('action-button')}
                            onClick={action.onClick}
                            title={action.title}
                        >
                            {action.icon}
                        </button>
                    ))}
                </div>
            </div>
        </header>
    );
}

export default MobileHeader;
