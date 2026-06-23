import { useState, useEffect, useCallback } from 'react';
import { checkFollowingArtist, followUnfollowArtist } from '../services/api';

/**
 * Custom hook for managing artist follow functionality
 * @param {string} artistId - The ID of the artist
 * @returns {Object} Follow state and toggle function
 */
export const useFollow = (artistId) => {
    const [isFollowing, setIsFollowing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    
    useEffect(() => {
        const checkFollowStatus = async () => {
            if (!artistId) {
                setIsInitialLoading(false);
                return;
            }

            try {
                setIsInitialLoading(true);
                const response = await checkFollowingArtist(artistId);
                if (response.status === 'success') {
                    setIsFollowing(response.isFollowing);
                }
            } catch (error) {
                console.error('Error checking follow status:', error);
                setIsFollowing(false);
            } finally {
                setIsInitialLoading(false);
            }
        };

        checkFollowStatus();
    }, [artistId]);

    
    const toggleFollow = useCallback(async () => {
        if (!artistId || isLoading) return;

        try {
            setIsLoading(true);
            const response = await followUnfollowArtist(artistId, !isFollowing);

            if (response.status === 'success') {
                setIsFollowing(!isFollowing);
                
                
                window.dispatchEvent(new CustomEvent('artistFollowChanged', {
                    detail: {
                        artistId,
                        isFollowing: !isFollowing
                    }
                }));
            } else {
                throw new Error(response.message || 'Failed to toggle follow status');
            }
        } catch (error) {
            console.error('Error toggling follow status:', error);
            
        } finally {
            setIsLoading(false);
        }
    }, [artistId, isFollowing, isLoading]);

    return {
        isFollowing,
        isLoading,
        isInitialLoading,
        toggleFollow
    };
};
