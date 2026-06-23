import React from 'react';
import classNames from 'classnames/bind';

const SimpleFavoriteButton = ({ 
    toggleFavorite, 
    isFavorited, 
    isLoading, 
    className = '', 
    styles = {},
    title = '',
    size = 18,
    ...props 
}) => {
    const cx = classNames.bind(styles);

    const handleClick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (isLoading || !toggleFavorite) return;
        
        try {
            await toggleFavorite();
        } catch (error) {
            console.error('Error toggling favorite:', error);
        }
    };    return (
        <svg 
            className={cx('simple-favorite-svg', className, {
                'favorited': isFavorited
                // Removed 'loading' class to prevent any animation triggers
            })}
            onClick={handleClick}
            title={title}
            xmlns="http://www.w3.org/2000/svg" 
            fill={isFavorited ? "currentColor" : "none"}
            viewBox="0 0 24 24" 
            strokeWidth="1.5" 
            stroke="currentColor" 
            width={size} 
            height={size}
            style={{ 
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.7 : 1
            }}
            {...props}
        >
            <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" 
            />
        </svg>
    );
};

export default SimpleFavoriteButton;
