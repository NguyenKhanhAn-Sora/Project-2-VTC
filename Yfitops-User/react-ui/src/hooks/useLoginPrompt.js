import { useState, useContext } from 'react';
import Context from '../store/Context';

export default function useLoginPrompt() {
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

    return { showLoginModal, modalType, promptLogin, closeLoginModal, isLogin };
}
