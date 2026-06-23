import React, { useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './MobileBottomNav.module.scss';
import Context from '../../../store/Context';
import MobileLibraryNav from './MobileLibraryNav';

const cx = classNames.bind(styles);

function MobileBottomNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const { isLogin } = useContext(Context);
    const [showLibraryNav, setShowLibraryNav] = useState(false);

    const navItems = [
        {
            path: '/',
            label: 'Home',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9.45 20H4.55c-.9 0-1.55-.65-1.55-1.55V9.5l6-4.5c.9-.67 2.1-.67 3 0l6 4.5v8.95c0 .9-.65 1.55-1.55 1.55H14.5v-6c0-.55-.45-1-1-1h-3c-.55 0-1 .45-1 1v6z"/>
                </svg>
            ),
            iconOutline: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 9.5l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2v-11z"/>
                    <polyline points="9,22 9,12 15,12 15,22"/>
                </svg>
            )
        },
        {
            path: '/search',
            label: 'Search',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                </svg>
            ),
            iconOutline: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="m21 21-4.35-4.35"/>
                </svg>
            )
        },
        {
            path: '/library',
            label: 'Library',
            isLibrary: true,
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/>
                </svg>
            ),
            iconOutline: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 3h18v18H3zM9 9h6v6H9z"/>
                </svg>
            )
        }
    ];

    // Add premium tab if not logged in
    if (!isLogin) {
        navItems.push({
            path: '/premium',
            label: 'Premium',
            icon: (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
            ),
            iconOutline: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26 12,2"/>
                </svg>
            )
        });
    }

    const isActive = (item) => {
        if (item.isLibrary) {
            return showLibraryNav;
        }
        if (item.path === '/') {
            return location.pathname === '/';
        }
        return location.pathname.startsWith(item.path);
    };

    const handleNavClick = (item) => {
        if (item.isLibrary) {
            setShowLibraryNav(true);
        } else {
            navigate(item.path);
        }
    };

    return (
        <>
            <nav className={cx('mobile-bottom-nav')}>
                <div className={cx('nav-container')}>
                    {navItems.map((item) => (
                        <button
                            key={item.path}
                            className={cx('nav-item', { active: isActive(item) })}
                            onClick={() => handleNavClick(item)}
                        >
                            <div className={cx('nav-icon')}>
                                {isActive(item) ? item.icon : item.iconOutline}
                            </div>
                            <span className={cx('nav-label')}>{item.label}</span>
                        </button>
                    ))}
                </div>
            </nav>
            
            <MobileLibraryNav 
                isOpen={showLibraryNav} 
                onClose={() => setShowLibraryNav(false)} 
            />
        </>
    );
}

export default MobileBottomNav;
