import { useState, useEffect, useCallback } from 'react';
import { checkFollowingCreator, followUnfollowCreator } from '../services/api';

/**
 * Custom hook for managing creator follow functionality
 * @param {string} creatorId - The ID of the creator
 * @returns {Object} Follow state and toggle function
 */
export const useCreatorFollow = (creatorId) => {
    const [isFollowing, setIsFollowing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    
    useEffect(() => {
        const checkFollowStatus = async () => {
            if (!creatorId) {
                setIsInitialLoading(false);
                return;
            }

            try {
                setIsInitialLoading(true);
                const response = await checkFollowingCreator(creatorId);
                if (response.status === 'success') {
                    setIsFollowing(response.isFollowing);
                }
            } catch (error) {
                console.error('Error checking creator follow status:', error);
                setIsFollowing(false);
            } finally {
                setIsInitialLoading(false);
            }
        };

        checkFollowStatus();
    }, [creatorId]);

    
    const toggleFollow = useCallback(async () => {
        if (!creatorId || isLoading) return;

        try {
            setIsLoading(true);
            const response = await followUnfollowCreator(creatorId, !isFollowing);

            if (response.status === 'success') {
                setIsFollowing(!isFollowing);
                
                
                window.dispatchEvent(new CustomEvent('creatorFollowChanged', {
                    detail: {
                        creatorId,
                        isFollowing: !isFollowing
                    }
                }));
            } else {
                throw new Error(response.message || 'Failed to toggle follow status');
            }
        } catch (error) {
            console.error('Error toggling creator follow status:', error);
            
        } finally {
            setIsLoading(false);
        }
    }, [creatorId, isFollowing, isLoading]);

    return {
        isFollowing,
        isLoading,
        isInitialLoading,
        toggleFollow
    };
};
