import React, { useState, useEffect } from 'react';
import styles from './PaymentSuccessNotification.module.scss';

const PaymentSuccessNotification = ({ isVisible, onComplete }) => {
    const [countdown, setCountdown] = useState(3);

    useEffect(() => {
        if (!isVisible) {
            setCountdown(3);
            return;
        }

        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setTimeout(() => {
                        onComplete();
                        // Refresh trang để cập nhật dữ liệu mới
                        window.location.reload();
                    }, 100);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isVisible, onComplete]);

    if (!isVisible) return null;

    return (
        <div className={styles.overlay}>
            <div className={styles.notification}>                <div className={styles.iconContainer}>
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="10" fill="url(#purpleGradient)"/>
                        <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <defs>
                            <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#8b45db"/>
                                <stop offset="50%" stopColor="#b968db"/>
                                <stop offset="100%" stopColor="#c084fc"/>
                            </linearGradient>
                        </defs>
                    </svg>
                </div>
                
                <div className={styles.content}>
                    <h3>Payment Successful! 🎉</h3>
                    <p>Welcome to Yfitops Premium!</p>
                    <p>Your account has been upgraded successfully.</p>
                </div>

                <div className={styles.countdownContainer}>
                    <div className={styles.countdownCircle}>
                        <span className={styles.countdownNumber}>{countdown}</span>
                    </div>
                    <p className={styles.countdownText}>
                        Refreshing page in {countdown} second{countdown !== 1 ? 's' : ''}...
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PaymentSuccessNotification;
