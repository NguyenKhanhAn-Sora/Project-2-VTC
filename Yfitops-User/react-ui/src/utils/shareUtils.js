// Utility functions for sharing functionality
export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        } catch (fallbackErr) {
            document.body.removeChild(textArea);
            return false;
        }
    }
};

// Generate share links for different content types
export const generateShareLink = (type, id, additionalData = {}) => {
    const baseUrl = 'https://yfitops.online';
    
    switch (type) {
        case 'track':
        case 'song':
            return `${baseUrl}/song/${id}`;
        
        case 'album':
        case 'artist-album':
            return `${baseUrl}/artist/album/${id}`;
        
        case 'playlist':
            return `${baseUrl}/playlist/${id}`;
        
        case 'playlist-track':
            return `${baseUrl}/playlist/track/${id}`;
        
        case 'playlist-podcast':
            return `${baseUrl}/playlist/podcast/${id}`;
        
        case 'artist-playlist':
            return `${baseUrl}/artist/playlist/${id}`;
        
        case 'podcast':
            return `${baseUrl}/podcast/${id}`;
        
        case 'artist':
        case 'artist-profile':
            return `${baseUrl}/artist/profile/${id}`;
        
        case 'creator':
        case 'creator-profile':
            return `${baseUrl}/creator/profile/${id}`;
        
        case 'user':
        case 'user-profile':
            return `${baseUrl}/user/profile/${id}`;
        
        default:
            return `${baseUrl}`;
    }
};

// Main share function that handles the copy action
export const handleShare = async (type, id, additionalData = {}, successCallback = null, errorCallback = null) => {
    try {
        const shareLink = generateShareLink(type, id, additionalData);
        const success = await copyToClipboard(shareLink);
        
        if (success) {
            if (successCallback) {
                successCallback(shareLink);
            } else {
                // Dispatch custom event for notification
                window.dispatchEvent(new CustomEvent('shareSuccess', { 
                    detail: { 
                        message: 'Link copied to clipboard!',
                        link: shareLink 
                    } 
                }));
            }
        } else {
            throw new Error('Failed to copy to clipboard');
        }
    } catch (error) {
        console.error('Error sharing:', error);
        if (errorCallback) {
            errorCallback(error);
        } else {
            // Dispatch custom event for error notification
            window.dispatchEvent(new CustomEvent('shareError', { 
                detail: { 
                    message: 'Failed to copy link. Please try again.',
                    error: error.message 
                } 
            }));
        }
    }
};
