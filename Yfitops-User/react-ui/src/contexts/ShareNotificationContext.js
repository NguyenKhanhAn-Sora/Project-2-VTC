import React, { createContext, useContext, useState, useEffect } from 'react';
import ShareNotification from '../components/ShareNotification';

const ShareNotificationContext = createContext();

export const useShareNotification = () => {
    const context = useContext(ShareNotificationContext);
    if (!context) {
        throw new Error('useShareNotification must be used within a ShareNotificationProvider');
    }
    return context;
};

export const ShareNotificationProvider = ({ children }) => {
    const [notification, setNotification] = useState({
        isVisible: false,
        message: ''
    });

    const showShareNotification = (message = 'Link copied to clipboard!') => {
        setNotification({
            isVisible: true,
            message
        });
    };

    const hideShareNotification = () => {
        setNotification(prev => ({
            ...prev,
            isVisible: false
        }));
    };

    // Listen for share events
    useEffect(() => {
        const handleShareSuccess = (event) => {
            showShareNotification(event.detail.message);
        };

        const handleShareError = (event) => {
            showShareNotification(event.detail.message);
        };

        window.addEventListener('shareSuccess', handleShareSuccess);
        window.addEventListener('shareError', handleShareError);

        return () => {
            window.removeEventListener('shareSuccess', handleShareSuccess);
            window.removeEventListener('shareError', handleShareError);
        };
    }, []);

    return (
        <ShareNotificationContext.Provider value={{ showShareNotification, hideShareNotification }}>
            {children}
            <ShareNotification
                message={notification.message}
                isVisible={notification.isVisible}
                onClose={hideShareNotification}
            />
        </ShareNotificationContext.Provider>
    );
};

export default ShareNotificationContext;
