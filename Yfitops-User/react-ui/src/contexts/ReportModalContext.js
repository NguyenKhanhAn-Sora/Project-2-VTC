import React, { createContext, useContext, useState } from 'react';
import ReportTrackModal from '../components/ReportTrackModal';

const ReportModalContext = createContext();

export const useReportModal = () => {
    const context = useContext(ReportModalContext);
    if (!context) {
        throw new Error('useReportModal must be used within ReportModalProvider');
    }
    return context;
};

export const ReportModalProvider = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [track, setTrack] = useState(null);
    const [onSuccessCallback, setOnSuccessCallback] = useState(null);

    const openReportModal = (trackData, onSuccess = null) => {
        setTrack(trackData);
        setOnSuccessCallback(() => onSuccess);
        setIsOpen(true);
    };

    const closeReportModal = () => {
        setIsOpen(false);
        setTrack(null);
        setOnSuccessCallback(null);
    };

    const handleSuccess = () => {
        if (onSuccessCallback) {
            onSuccessCallback();
        }
        closeReportModal();
    };

    return (
        <ReportModalContext.Provider value={{
            openReportModal,
            closeReportModal,
            isOpen,
            track
        }}>
            {children}
            {isOpen && track && (
                <ReportTrackModal
                    track={track}
                    onClose={closeReportModal}
                    onSuccess={handleSuccess}
                />
            )}
        </ReportModalContext.Provider>
    );
};
