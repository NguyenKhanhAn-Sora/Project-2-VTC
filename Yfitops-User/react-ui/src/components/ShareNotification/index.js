import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './ShareNotification.module.scss';

const cx = classNames.bind(styles);

const ShareNotification = ({ message, isVisible, onClose, duration = 3000 }) => {
    const [show, setShow] = useState(false);

    useEffect(() => {
        if (isVisible) {
            setShow(true);
            const timer = setTimeout(() => {
                setShow(false);
                setTimeout(onClose, 300); // Wait for animation to complete
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [isVisible, duration, onClose]);

    if (!isVisible && !show) return null;

    return createPortal(
        <div className={cx('notification-container', { 'show': show })}>
            <div className={cx('notification')}>
                <div className={cx('icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M13.5 3a2.5 2.5 0 1 1-3.369 2.332L5.868 7.548a2.5 2.5 0 1 1 0 1.904l4.263 2.216a2.5 2.5 0 1 1-.632 1.216L5.236 10.668a2.5 2.5 0 1 1 0-4.336L9.5 4.116A2.5 2.5 0 0 1 13.5 3z"></path>
                    </svg>
                </div>
                <span className={cx('message')}>{message}</span>
                <div className={cx('check-icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
                    </svg>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ShareNotification;
