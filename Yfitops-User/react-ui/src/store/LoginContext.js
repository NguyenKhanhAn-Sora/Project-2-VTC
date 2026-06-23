import { createContext, useContext, useState } from 'react';
import Context from './Context';

const LoginContext = createContext();

export function LoginProvider({ children }) {
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [modalType, setModalType] = useState('track');
    const { isLogin } = useContext(Context);    const promptLogin = (e, type = 'track') => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (!isLogin) {
            setModalType(type);
            setShowLoginModal(true);
            return true;
        }
        return false;
    };

    const closeLoginModal = () => {
        setShowLoginModal(false);
    };

    return (
        <LoginContext.Provider value={{ 
            showLoginModal, 
            modalType, 
            promptLogin, 
            closeLoginModal, 
            isLogin 
        }}>
            {children}
        </LoginContext.Provider>
    );
}

export function useLoginPrompt() {
    const context = useContext(LoginContext);
    if (!context) {
        throw new Error('useLoginPrompt must be used within a LoginProvider');
    }
    return context;
}
