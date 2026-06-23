import React, { createContext, useContext, useState } from 'react';
import ReportCooldownNotification from '../components/ReportCooldownNotification';

const ReportCooldownContext = createContext();

export const useReportCooldown = () => {
    const context = useContext(ReportCooldownContext);
    if (!context) {
        throw new Error('useReportCooldown must be used within ReportCooldownProvider');
    }
    return context;
};

export const ReportCooldownProvider = ({ children }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [cooldownData, setCooldownData] = useState(null);

    const showCooldownNotification = (data) => {
        setCooldownData(data);
        setIsVisible(true);
    };

    const hideCooldownNotification = () => {
        setIsVisible(false);
        setCooldownData(null);
    };

    return (
        <ReportCooldownContext.Provider value={{
            showCooldownNotification,
            hideCooldownNotification,
            isVisible,
            cooldownData
        }}>
            {children}
            {isVisible && cooldownData && (
                <ReportCooldownNotification
                    isVisible={isVisible}
                    onClose={hideCooldownNotification}
                    remainingSeconds={cooldownData.remainingSeconds}
                    remainingMinutes={cooldownData.remainingMinutes}
                />
            )}
        </ReportCooldownContext.Provider>
    );
};
