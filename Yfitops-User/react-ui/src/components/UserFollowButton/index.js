import React from 'react';
import { useUserFollow } from '../../hooks/useUserFollow';
import { useLoginPrompt } from '../../store/LoginContext';
import classNames from 'classnames/bind';
import styles from './UserFollowButton.module.scss';

/**
 * Reusable User Follow Button Component
 * @param {Object} props - Component props
 * @param {string} props.userId - The user ID to follow/unfollow
 * @param {string} props.className - Additional CSS class
 * @param {Object} props.customStyles - Additional CSS modules styles object
 * @param {boolean} props.showText - Whether to show text (default: true)
 * @param {string} props.size - Button size: 'small', 'medium', 'large' (default: 'medium')
 * @returns {JSX.Element} Follow button component
 */
const UserFollowButton = ({ 
    userId, 
    className = '', 
    customStyles = {}, 
    showText = true, 
    size = 'medium' 
}) => {
    const { promptLogin, isLogin } = useLoginPrompt();
    const { isFollowing, isLoading, toggleFollow } = useUserFollow(userId);
    
    if (!userId) return null;

    const cx = classNames.bind({ ...styles, ...customStyles });
    
    const handleClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (!isLogin) {
            promptLogin();
            return;
        }
        
        toggleFollow();
    };

    const buttonClasses = cx(
        'userFollowButton',
        `size-${size}`,
        {
            'following': isFollowing,
            'notFollowing': !isFollowing,
            'loading': isLoading
        },
        className
    );

    return (
        <button
            className={buttonClasses}
            onClick={handleClick}
            disabled={isLoading}
            title={isFollowing ? "Unfollow user" : "Follow user"}
        >
            {isLoading ? (
                showText ? (
                    <span>Loading...</span>
                ) : (
                    <div className={cx('spinner')}></div>
                )
            ) : (
                <>
                    <i className={`fas ${isFollowing ? 'fa-user-check' : 'fa-user-plus'}`}></i>
                    {showText && (
                        <span>{isFollowing ? 'Following' : 'Follow'}</span>
                    )}
                </>
            )}
        </button>
    );
};

export default UserFollowButton;
