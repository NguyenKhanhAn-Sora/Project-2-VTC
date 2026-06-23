import React from 'react';
import { useLoginPrompt } from '../../store/LoginContext';
import LoginModal from '../LoginModal';

function GlobalLoginModal() {
    const { showLoginModal, modalType, closeLoginModal } = useLoginPrompt();
    
    return (
        <LoginModal 
            isOpen={showLoginModal} 
            onClose={closeLoginModal} 
            trackType={modalType} 
        />
    );
}

export default GlobalLoginModal;
