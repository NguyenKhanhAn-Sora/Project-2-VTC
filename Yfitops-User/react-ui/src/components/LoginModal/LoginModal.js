import React from 'react';
import { Link } from 'react-router-dom';
import styles from './LoginModal.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

function LoginModal({ isOpen, onClose, trackType = 'track' }) {
    if (!isOpen) return null;

    return (
        <div className={cx('login-modal-overlay')} onClick={onClose}>
            <div className={cx('login-modal')} onClick={(e) => e.stopPropagation()}>
                <button className={cx('close-button')} onClick={onClose}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M18 6L6 18M6 6l12 12"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </button>
                <div className={cx('modal-content')}>
                    <div className={cx('modal-icon')}>
                        {trackType === 'podcast' ? (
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
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6zm-2 16c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" fill="currentColor"/>
                            </svg>
                        )}
                    </div>
                    <h2 className={cx('modal-title')}>
                        Enjoy your {trackType === 'podcast' ? 'podcast' : 'music'}
                    </h2>
                    <p className={cx('modal-description')}>
                        Log in to listen to {trackType === 'podcast' ? 'podcasts' : 'tracks'} on Spotify Lite
                    </p>
                    <div className={cx('modal-actions')}>
                        <button className={cx('not-now-button')} onClick={onClose}>
                            Not now
                        </button>
                        <Link to="/login" className={cx('login-button')} onClick={onClose}>
                            Log in
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LoginModal;
