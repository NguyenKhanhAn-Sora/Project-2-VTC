import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getUserProfile, getUserFollowers } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';
import styles from './FollowList.module.scss';

const FollowList = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [userProfile, setUserProfile] = useState(null);
    const [followers, setFollowers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();
    }, [userId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            
            // Fetch user profile
            const profileResponse = await getUserProfile(userId);
            if (profileResponse.status === 'success') {
                setUserProfile(profileResponse.data);
            }

            // Fetch followers list
            const followersResponse = await getUserFollowers(userId);
            if (followersResponse.status === 'success') {
                setFollowers(followersResponse.data);
            }
        } catch (err) {
            setError('Failed to load followers list');
            console.error('Error fetching followers:', err);
        } finally {
            setLoading(false);
        }
    };

    const generateAvatar = (displayName) => {
        if (!displayName) return '?';
        const words = displayName.trim().split(' ').filter(word => word.length > 0);
        if (words.length === 0) return '?';
        const lastWord = words[words.length - 1];
        return lastWord.charAt(0).toUpperCase();
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };    if (loading) {
        return (
            <div className={styles.followList}>
                <LoadingAnimation text="Loading followers..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.error}>
                <h2>Error</h2>
                <p>{error}</p>
                <button onClick={() => navigate(-1)} className={styles.backButton}>
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className={styles.followList}>
            {/* Header */}
            <div className={styles.header}>
                <button onClick={() => navigate(-1)} className={styles.backButton}>
                    <i className="fas fa-arrow-left"></i>
                    Back
                </button>
                <div className={styles.headerInfo}>
                    <h1 className={styles.title}>Followers</h1>
                    {userProfile && (
                        <p className={styles.subtitle}>
                            People who follow <strong>{userProfile.display_name}</strong>
                        </p>
                    )}
                    <p className={styles.count}>{followers.length} followers</p>
                </div>
            </div>

            {/* Followers List */}
            <div className={styles.content}>
                {followers.length === 0 ? (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>
                            <i className="fas fa-users"></i>
                        </div>
                        <h3>No followers yet</h3>
                        <p>This user doesn't have any followers at the moment.</p>
                    </div>
                ) : (
                    <div className={styles.followersGrid}>
                        {followers.map((follower) => (
                            <Link 
                                to={`/user/profile/${follower.user_id}`} 
                                key={follower.user_id}
                                className={styles.followerCard}
                            >
                                <div className={styles.avatar}>
                                    {follower.profile_image_url ? (
                                        <img 
                                            src={follower.profile_image_url} 
                                            alt={follower.display_name}
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                e.target.nextSibling.style.display = 'flex';
                                            }}
                                        />
                                    ) : null}
                                    <div 
                                        className={styles.defaultAvatar}
                                        style={{
                                            display: follower.profile_image_url ? 'none' : 'flex'
                                        }}
                                    >
                                        {generateAvatar(follower.display_name)}
                                    </div>
                                </div>
                                <div className={styles.userInfo}>
                                    <h3 className={styles.displayName}>
                                        {follower.display_name || 'Unknown User'}
                                    </h3>
                                    <p className={styles.followedDate}>
                                        Followed {formatDate(follower.followed_at)}
                                    </p>
                                </div>
                                <div className={styles.profileIndicator}>
                                    <i className="fas fa-chevron-right"></i>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FollowList;
