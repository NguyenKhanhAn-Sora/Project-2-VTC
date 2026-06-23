import React from 'react';
import classNames from 'classnames/bind';
import styles from './InlineNotification.module.scss';

const cx = classNames.bind(styles);

function InlineNotification({ message, type = 'warning', visible = false }) {
    if (!visible) return null;

    return (
        <div className={cx('inline-notification', `notification--${type}`)}>
            <div className={cx('notification-content')}>
                <div className={cx('notification-icon')}>
                    {type === 'warning' && (
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                    )}
                    {type === 'info' && (
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                        </svg>
                    )}
                    {type === 'empty' && (
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 9 15.5 9 14 9.67 14 10.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 9 8.5 9 7 9.67 7 10.5 7.67 12 8.5 12zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
                        </svg>
                    )}
                </div>
                <div className={cx('notification-text')}>
                    <h3 className={cx('notification-title')}>
                        {type === 'empty' && 'Không tìm thấy tracks'}
                        {type === 'warning' && 'Thông báo'}
                        {type === 'info' && 'Thông tin'}
                    </h3>
                    <p className={cx('notification-message')}>{message}</p>
                </div>
            </div>
        </div>
    );
}

export default InlineNotification;
