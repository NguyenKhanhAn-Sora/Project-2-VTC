import React from 'react';
import classNames from 'classnames/bind';
import styles from './Notification.module.scss';

const cx = classNames.bind(styles);

function Notification({ message, type = 'info', visible = false, onClose }) {
    if (!visible) return null;

    return (
        <div className={cx('notification', `notification--${type}`)}>
            <div className={cx('notification-content')}>
                <div className={cx('notification-icon')}>
                    {type === 'info' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                        </svg>
                    )}
                    {type === 'warning' && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                        </svg>
                    )}
                </div>
                <span className={cx('notification-message')}>{message}</span>
                {onClose && (
                    <button className={cx('notification-close')} onClick={onClose}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
}

export default Notification;
