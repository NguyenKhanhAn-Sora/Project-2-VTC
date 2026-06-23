import { useState, useEffect, useCallback } from 'react';
import { checkFollowingUserProfile, followUnfollowUserProfile } from '../services/api';

/**
 * Custom hook for managing user profile follow functionality
 * @param {string} userId - The ID of the user profile
 * @returns {Object} Follow state and toggle function
 */
export const useUserFollow = (userId) => {
    const [isFollowing, setIsFollowing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    // Check initial follow status
    useEffect(() => {
        const checkFollowStatus = async () => {
            if (!userId) {
                setIsInitialLoading(false);
                return;
            }

            try {
                setIsInitialLoading(true);
                const response = await checkFollowingUserProfile(userId);
                if (response.status === 'success') {
                    setIsFollowing(response.isFollowing);
                }
            } catch (error) {
                console.error('Error checking user follow status:', error);
                setIsFollowing(false);
            } finally {
                setIsInitialLoading(false);
            }
        };

        checkFollowStatus();
    }, [userId]);

    // Listen for follow events from other components
    useEffect(() => {
        if (!userId) return;

        const handleUserFollowChanged = (event) => {
            const { userId: eventUserId, isFollowing: eventIsFollowing } = event.detail;
            if (eventUserId === userId) {
                setIsFollowing(eventIsFollowing);
            }
        };

        window.addEventListener('userFollowChanged', handleUserFollowChanged);
        return () => window.removeEventListener('userFollowChanged', handleUserFollowChanged);
    }, [userId]);

    // Toggle follow status
    const toggleFollow = useCallback(async () => {
        if (!userId || isLoading) return;

        try {
            setIsLoading(true);
            const response = await followUnfollowUserProfile(userId, !isFollowing);

            if (response.status === 'success') {
                const newFollowingStatus = !isFollowing;
                setIsFollowing(newFollowingStatus);
                
                // Dispatch event for real-time sync with other components
                window.dispatchEvent(new CustomEvent('userFollowChanged', {
                    detail: {
                        userId,
                        isFollowing: newFollowingStatus,
                        action: newFollowingStatus ? 'follow' : 'unfollow'
                    }
                }));
            } else {
                throw new Error(response.message || 'Failed to toggle follow status');
            }
        } catch (error) {
            console.error('Error toggling user follow status:', error);
            // Could show toast notification here
        } finally {
            setIsLoading(false);
        }
    }, [userId, isFollowing, isLoading]);

    return {
        isFollowing,
        isLoading,
        isInitialLoading,
        toggleFollow
    };
};
