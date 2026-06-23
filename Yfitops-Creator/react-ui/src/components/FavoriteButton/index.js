import React from 'react';
import classNames from 'classnames/bind';
import { useFavoriteAnimation } from '../../hooks/useFavoriteAnimation';

const FavoriteButton = ({ 
    toggleFavorite, 
    isFavorited, 
    isLoading, 
    className = '', 
    styles = {},
    title = '',
    size = 16,
    children,
    ...props 
}) => {
    const cx = classNames.bind(styles);
    
    const { animationState, handleToggleWithAnimation, getAnimationClasses } = useFavoriteAnimation(
        toggleFavorite,
        isFavorited,
        isLoading
    );

    
    const defaultHeartIcons = (
        <span>
            {isFavorited ? (
                
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path></svg>
            ) : (
                
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"></path></svg>
            )}
        </span>
    );

    return (
        <button 
            className={cx(getAnimationClasses('btn-favorite'), className)}
            onClick={handleToggleWithAnimation}
            disabled={isLoading}
            title={title}
            {...props}
        >
            {children || defaultHeartIcons}
        </button>
    );
};

export default FavoriteButton;
