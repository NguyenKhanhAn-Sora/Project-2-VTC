import React, { createContext, useContext, useState } from 'react';
import CreatePlaylistButton from '../components/CreatePlaylistButton';

const CreatePlaylistModalContext = createContext();

export const useCreatePlaylistModal = () => {
    const context = useContext(CreatePlaylistModalContext);
    if (!context) {
        throw new Error('useCreatePlaylistModal must be used within CreatePlaylistModalProvider');
    }
    return context;
};

export const CreatePlaylistModalProvider = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [defaultContentType, setDefaultContentType] = useState('track');
    const [onSuccessCallback, setOnSuccessCallback] = useState(null);
    const [onCancelCallback, setOnCancelCallback] = useState(null);

    const openCreatePlaylistModal = (contentType = 'track', onSuccess = null, onCancel = null) => {
        setDefaultContentType(contentType);
        setOnSuccessCallback(() => onSuccess);
        setOnCancelCallback(() => onCancel);
        setIsOpen(true);
    };

    const closeCreatePlaylistModal = () => {
        setIsOpen(false);
        setDefaultContentType('track');
        setOnSuccessCallback(null);
        setOnCancelCallback(null);
    };

    const handleSuccess = (newPlaylist) => {
        if (onSuccessCallback) {
            onSuccessCallback(newPlaylist);
        }
        closeCreatePlaylistModal();
    };

    const handleCancel = () => {
        if (onCancelCallback) {
            onCancelCallback();
        }
        closeCreatePlaylistModal();
    };

    return (
        <CreatePlaylistModalContext.Provider value={{
            openCreatePlaylistModal,
            closeCreatePlaylistModal,
            isOpen,
            defaultContentType
        }}>
            {children}
            {isOpen && (
                <div className="context-menu-create">
                    <CreatePlaylistButton
                        autoOpen={true}
                        onSuccess={handleSuccess}
                        onCancel={handleCancel}
                        defaultContentType={defaultContentType}
                        customClass="from-context-menu"
                    />
                </div>
            )}
        </CreatePlaylistModalContext.Provider>
    );
};
