import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getUserProfile, getUserFollowing } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';
import styles from './FollowingList.module.scss';

const FollowingList = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [userProfile, setUserProfile] = useState(null);
    const [following, setFollowing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('all');
    const [isTabChanging, setIsTabChanging] = useState(false);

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

            // Fetch following list
            const followingResponse = await getUserFollowing(userId);
            if (followingResponse.status === 'success') {
                setFollowing(followingResponse.data);
            }
        } catch (err) {
            setError('Failed to load following list');
            console.error('Error fetching following:', err);
        } finally {
            setLoading(false);
        }
    };

    const generateAvatar = (name) => {
        if (!name) return '?';
        const words = name.trim().split(' ').filter(word => word.length > 0);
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
    };

    const getProfilePath = (item) => {
        switch (item.type) {
            case 'artist':
                return `/artist/profile/${item.id}`;
            case 'creator':
                return `/creator/profile/${item.id}`;
            case 'user':
            default:
                return `/user/profile/${item.id}`;
        }
    };

    const getDisplayName = (item) => {
        return item.name || item.display_name || 'Unknown';
    };

    const getImageUrl = (item) => {
        return item.image_url || item.profile_image_url || item.creator_avata_url;
    };    const getTypeLabel = (type) => {
        switch (type) {
            case 'artist':
                return 'Artist';
            case 'creator':
                return 'Creator';
            case 'user':
            default:
                return 'Profile';
        }
    };

    // Filter following list by type
    const getFilteredFollowing = () => {
        if (activeTab === 'all') return following;
        return following.filter(item => item.type === activeTab);
    };

    // Get counts for each type
    const getCounts = () => {
        const artists = following.filter(item => item.type === 'artist').length;
        const creators = following.filter(item => item.type === 'creator').length;
        const users = following.filter(item => item.type === 'user').length;
        return { artists, creators, users, total: following.length };
    };

    const counts = getCounts();
    const filteredFollowing = getFilteredFollowing();

    // Enhanced tab change handler with smooth transition
    const handleTabChange = (newTab) => {
        if (newTab === activeTab) return;
        
        setIsTabChanging(true);
        
        // Small delay for smooth transition effect
        setTimeout(() => {
            setActiveTab(newTab);
            setTimeout(() => {
                setIsTabChanging(false);
            }, 100);
        }, 150);
    };    if (loading) {
        return (
            <div className={styles.followingList}>
                <LoadingAnimation text="Loading following list..." />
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
        <div className={styles.followingList}>
            {/* Header */}
            <div className={styles.header}>
                <button onClick={() => navigate(-1)} className={styles.backButton}>
                    <i className="fas fa-arrow-left"></i>
                    Back
                </button>
                <div className={styles.headerInfo}>
                    <h1 className={styles.title}>Following</h1>
                    {userProfile && (
                        <p className={styles.subtitle}>
                            People and artists that <strong>{userProfile.display_name}</strong> follows
                        </p>
                    )}                    
                    <p className={styles.count}>{counts.total} following</p>
                </div>
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
                <button 
                    className={`${styles.tabButton} ${activeTab === 'all' ? styles.active : ''}`}
                    onClick={() => handleTabChange('all')}
                >
                    All ({counts.total})
                </button>
                <button 
                    className={`${styles.tabButton} ${activeTab === 'artist' ? styles.active : ''}`}
                    onClick={() => handleTabChange('artist')}
                >
                    Artists ({counts.artists})
                </button>
                <button 
                    className={`${styles.tabButton} ${activeTab === 'creator' ? styles.active : ''}`}
                    onClick={() => handleTabChange('creator')}
                >
                    Creators ({counts.creators})
                </button>                <button 
                    className={`${styles.tabButton} ${activeTab === 'user' ? styles.active : ''}`}
                    onClick={() => handleTabChange('user')}
                >
                    Profiles ({counts.users})
                </button>
            </div>            {/* Following List */}
            <div className={styles.content}>
                {filteredFollowing.length === 0 ? (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>
                            <i className="fas fa-heart"></i>
                        </div>
                        <h3>
                            {activeTab === 'all' 
                                ? 'Not following anyone yet'
                                : `No ${activeTab}s followed yet`
                            }
                        </h3>
                        <p>
                            {activeTab === 'all' 
                                ? "This user hasn't followed any artists, creators, or other users yet."
                                : `This user hasn't followed any ${activeTab}s yet.`
                            }
                        </p>
                    </div>
                ) : (
                    <div className={styles.followingGrid}>
                        {filteredFollowing.map((item) => (
                            <Link 
                                to={getProfilePath(item)} 
                                key={`${item.type}-${item.id}`}
                                className={styles.followingCard}
                            >
                                <div className={styles.avatar}>
                                    {getImageUrl(item) ? (
                                        <img 
                                            src={getImageUrl(item)} 
                                            alt={getDisplayName(item)}
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                e.target.nextSibling.style.display = 'flex';
                                            }}
                                        />
                                    ) : null}
                                    <div 
                                        className={styles.defaultAvatar}
                                        style={{
                                            display: getImageUrl(item) ? 'none' : 'flex'
                                        }}
                                    >
                                        {generateAvatar(getDisplayName(item))}
                                    </div>
                                </div>
                                <div className={styles.itemInfo}>
                                    <h3 className={styles.displayName}>
                                        {getDisplayName(item)}
                                    </h3>
                                    <p className={styles.typeLabel}>
                                        {getTypeLabel(item.type)}
                                    </p>
                                    <p className={styles.followedDate}>
                                        Followed {formatDate(item.followed_at)}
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

export default FollowingList;
