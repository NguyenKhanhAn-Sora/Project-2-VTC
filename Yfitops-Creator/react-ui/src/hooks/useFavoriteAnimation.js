import { useState, useCallback } from 'react';

/**
 * Custom hook for managing favorite button animations
 * @param {Function} toggleFavoriteFunction - The original toggle favorite function
 * @param {boolean} isFavorited - Current favorite status
 * @param {boolean} isLoading - Loading state
 * @returns {Object} Animation state and enhanced toggle function
 */
export const useFavoriteAnimation = (toggleFavoriteFunction, isFavorited, isLoading) => {
    const [animationState, setAnimationState] = useState(''); 

    const handleToggleWithAnimation = useCallback(async () => {
        if (isLoading || !toggleFavoriteFunction) return;

        try {
            
            const isCurrentlyFavorited = isFavorited;
            setAnimationState(isCurrentlyFavorited ? 'removing' : 'adding');

            
            const result = await toggleFavoriteFunction();

            
            setTimeout(() => {
                setAnimationState('success');
                
                
                setTimeout(() => {
                    setAnimationState('');
                }, 600);
            }, isCurrentlyFavorited ? 700 : 1000); 

            return result;
        } catch (error) {
            
            setAnimationState('error');
            setTimeout(() => {
                setAnimationState('');
            }, 500);
            throw error;
        }
    }, [isFavorited, isLoading, toggleFavoriteFunction]);

    
    const getAnimationClasses = useCallback((baseClass = 'btn-favorite') => {
        return {
            [baseClass]: true,
            'favorited': isFavorited,
            'loading': isLoading,
            'adding': animationState === 'adding',
            'removing': animationState === 'removing',
            'success': animationState === 'success',
            'error': animationState === 'error'
        };
    }, [isFavorited, isLoading, animationState]);

    return {
        animationState,
        handleToggleWithAnimation,
        getAnimationClasses
    };
};

export default useFavoriteAnimation;
