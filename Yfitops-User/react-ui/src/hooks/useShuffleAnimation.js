import { useState, useCallback, useRef } from 'react';

export const useShuffleAnimation = () => {
    const [animatingTracks, setAnimatingTracks] = useState(new Map());
    const [isShuffling, setIsShuffling] = useState(false);
    const animationTimeouts = useRef(new Map());

    // Start shuffle animation sequence
    const startShuffleAnimation = useCallback((oldQueue, newQueue) => {
        if (!Array.isArray(oldQueue) || !Array.isArray(newQueue)) {
            return;
        }

        setIsShuffling(true);
        
        // Create tracking map for animations
        const animations = new Map();
        
        // Track positions of each track
        const oldPositions = new Map();
        const newPositions = new Map();
        
        oldQueue.forEach((track, index) => {
            const trackId = getTrackId(track);
            if (trackId) {
                oldPositions.set(trackId, index);
            }
        });
        
        newQueue.forEach((track, index) => {
            const trackId = getTrackId(track);
            if (trackId) {
                newPositions.set(trackId, index);
            }
        });

        // Determine animation type for each track
        oldQueue.forEach((track, oldIndex) => {
            const trackId = getTrackId(track);
            if (!trackId) return;

            const newIndex = newPositions.get(trackId);
            
            if (newIndex !== undefined) {
                // Track exists in both queues - determine movement
                if (newIndex < oldIndex) {
                    animations.set(trackId, 'shuffle-move-up');
                } else if (newIndex > oldIndex) {
                    animations.set(trackId, 'shuffle-move-down');
                } else {
                    // No position change - subtle animation
                    animations.set(trackId, 'shuffle-fade-in');
                }
            } else {
                // Track removed from queue
                animations.set(trackId, 'shuffle-fade-out');
            }
        });

        // Tracks that are new to the queue
        newQueue.forEach((track) => {
            const trackId = getTrackId(track);
            if (trackId && !oldPositions.has(trackId)) {
                animations.set(trackId, 'shuffle-fade-in');
            }
        });

        setAnimatingTracks(animations);

        // Clear animations after completion
        const timeoutId = setTimeout(() => {
            setAnimatingTracks(new Map());
            setIsShuffling(false);
        }, 800); // Match the longest animation duration

        animationTimeouts.current.set('shuffle', timeoutId);

    }, []);

    // Get animation class for a track
    const getTrackAnimationClass = useCallback((track) => {
        const trackId = getTrackId(track);
        if (!trackId) return '';
        
        const animationClass = animatingTracks.get(trackId);
        return animationClass || '';
    }, [animatingTracks]);

    // Clear all animations
    const clearAnimations = useCallback(() => {
        // Clear all timeouts
        animationTimeouts.current.forEach((timeoutId) => {
            clearTimeout(timeoutId);
        });
        animationTimeouts.current.clear();
        
        setAnimatingTracks(new Map());
        setIsShuffling(false);
    }, []);

    // Get unique track identifier
    const getTrackId = (track) => {
        if (!track) return null;
        return track.track_id || track.podcast_id || track.id;
    };

    return {
        startShuffleAnimation,
        getTrackAnimationClass,
        clearAnimations,
        isShuffling,
        animatingTracks: animatingTracks.size > 0
    };
};
