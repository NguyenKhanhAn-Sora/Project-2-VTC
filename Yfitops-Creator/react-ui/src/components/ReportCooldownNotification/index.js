import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './ReportCooldownNotification.module.scss';

const cx = classNames.bind(styles);

const ReportCooldownNotification = ({ 
    isVisible, 
    onClose, 
    remainingSeconds, 
    remainingMinutes 
}) => {
    console.log('ReportCooldownNotification props:', {
        isVisible,
        remainingSeconds,
        remainingMinutes
    });    const [timeLeft, setTimeLeft] = useState(() => Math.floor(remainingSeconds || 0));
    const [isClosing, setIsClosing] = useState(false);

    useEffect(() => {
        console.log('ReportCooldownNotification useEffect triggered:', {
            isVisible,
            remainingSeconds: Math.floor(remainingSeconds || 0)
        });
        if (isVisible && remainingSeconds) {
            const seconds = Math.floor(remainingSeconds);
            setTimeLeft(seconds);
            
            const timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        handleClose();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            return () => clearInterval(timer);
        }
    }, [isVisible, remainingSeconds]);

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
            setIsClosing(false);
        }, 300);
    };    const formatTime = (seconds) => {
        // Ensure we have a valid number and round it
        const totalSeconds = Math.max(0, Math.floor(seconds || 0));
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const calculateProgress = () => {
        const totalTime = 5 * 60; // 5 minutes in seconds
        return ((totalTime - timeLeft) / totalTime) * 100;
    };

    if (!isVisible) return null;

    const ClockIcon = () => (
        <svg className={cx('clockIcon')} fill="currentColor" viewBox="0 0 24 24">
            <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M16.2,16.2L11,13V7H12.5V12.2L17,14.9L16.2,16.2Z" />
        </svg>
    );

    const modalContent = (
        <div className={cx('reportCooldownOverlay', { closing: isClosing })}>
            <div className={cx('reportCooldownModal')}>
                <div className={cx('iconContainer')}>
                    <ClockIcon />
                </div>
                
                <h3 className={cx('title')}>Report Cooldown Active</h3>
                
                <p className={cx('message')}>
                    To prevent spam and maintain a quality experience, you can only submit one report every 5 minutes.
                </p>

                <div className={cx('countdown')}>
                    <div className={cx('countdownText')}>Time remaining:</div>
                    <div className={cx('timeRemaining')}>
                        {formatTime(timeLeft)}
                    </div>
                    <div className={cx('progressBar')}>
                        <div 
                            className={cx('progressFill')}
                            style={{ width: `${calculateProgress()}%` }}
                        />
                    </div>
                </div>

                <button 
                    className={cx('closeButton')} 
                    onClick={handleClose}
                >
                    Understood
                </button>

                <p className={cx('hint')}>
                    You'll be able to submit another report automatically when the timer expires.
                </p>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default ReportCooldownNotification;
