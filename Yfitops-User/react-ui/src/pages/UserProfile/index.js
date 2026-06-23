import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import classNames from 'classnames/bind';
import { getUserProfile, getUserPublicPlaylists, getUserTopTracks, updateUserProfile, getUserStats, followUnfollowUserProfile, checkFollowingUserProfile } from '../../services/api';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import Context from '../../store/Context';
import PlayButton from '../../components/PlayButton';
import FavoriteButton from '../../components/FavoriteButton';
import EditProfileModal from '../../components/EditProfileModal';
import TrackContextMenu from '../../components/TrackContextMenu';
import TrackItem from './components/TrackItem';
import { createPortal } from 'react-dom';
import { useFavorite } from '../../hooks/useFavorite';
import { useUserFollow } from '../../hooks/useUserFollow';
import { handleShare } from '../../utils/shareUtils';
import styles from './UserProfile.module.scss';

const UserProfile = () => {
    const { play, currentTrack, isPlaying, togglePlay } = useAudio();
    const { promptLogin, isLogin } = useLoginPrompt();
    const { currentUser, updateUser } = useContext(Context);
    const { userId } = useParams();
    const cx = classNames.bind(styles);

    // Check if this is own profile helper function (moved up for hook usage)
    const isOwnProfile = () => {
        // Check if user is logged in
        if (!isLogin) return false;
        
        // If currentUser is available, use it
        if (currentUser) {
            return currentUser.user_id.toString() === userId;
        }
        
        // Fallback: check localStorage for current user info
        try {
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const user = JSON.parse(storedUser);
                return user.user_id.toString() === userId;
            }
        } catch (error) {
            console.error('Error parsing stored user:', error);
        }
        
        return false;
    };

    // Use the new user follow hook for other user's profiles
    const { 
        isFollowing: hookIsFollowing, 
        isLoading: hookIsLoading, 
        toggleFollow: hookToggleFollow 
    } = useUserFollow(!isOwnProfile() ? userId : null);

    const [userProfile, setUserProfile] = useState(null);
    const [publicPlaylists, setPublicPlaylists] = useState({ tracks: [], podcasts: [] });
    const [topTracks, setTopTracks] = useState([]);
    const [userStats, setUserStats] = useState({ public_playlists_count: 0, followers_count: 0, following_count: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [viewMode, setViewMode] = useState('list'); // Always use list mode
    
    // Context menu state for top tracks
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        position: { x: 0, y: 0 },
        track: null,
    });
    const [contextMenuTrackId, setContextMenuTrackId] = useState(null);    // Listen for user follow events from other components to update followers count
    useEffect(() => {
        const handleUserFollowChanged = (event) => {
            const { userId: eventUserId, isFollowing: eventIsFollowing } = event.detail;
            
            // Update followers count if someone follows/unfollows this user
            if (eventUserId === userId) {
                setUserStats(prev => ({
                    ...prev,
                    followers_count: eventIsFollowing ? prev.followers_count + 1 : prev.followers_count - 1
                }));
            }
        };

        window.addEventListener('userFollowChanged', handleUserFollowChanged);
        return () => window.removeEventListener('userFollowChanged', handleUserFollowChanged);
    }, [userId]);    // Listen for any follow events to update following count for own profile
    useEffect(() => {
        if (!isOwnProfile()) return;

        let debounceTimeout;

        const handleAnyFollowChanged = async () => {
            // Debounce to prevent excessive API calls
            if (debounceTimeout) {
                clearTimeout(debounceTimeout);
            }
            
            debounceTimeout = setTimeout(async () => {
                // Refresh user stats when any follow action happens on own profile
                try {
                    const statsResponse = await getUserStats(userId);
                    if (statsResponse.status === 'success') {
                        setUserStats(statsResponse.data);
                    }
                } catch (error) {
                    console.error('Error refreshing user stats:', error);
                }
            }, 500); // Wait 500ms after last follow event
        };

        // Listen for all types of follow events
        window.addEventListener('artistFollowChanged', handleAnyFollowChanged);
        window.addEventListener('creatorFollowChanged', handleAnyFollowChanged);
        window.addEventListener('userFollowChanged', handleAnyFollowChanged);

        return () => {
            if (debounceTimeout) {
                clearTimeout(debounceTimeout);
            }
            window.removeEventListener('artistFollowChanged', handleAnyFollowChanged);
            window.removeEventListener('creatorFollowChanged', handleAnyFollowChanged);
            window.removeEventListener('userFollowChanged', handleAnyFollowChanged);
        };
    }, [userId, isOwnProfile]);

    useEffect(() => {
        fetchUserData();
    }, [userId, currentUser]);    
    const fetchUserData = async () => {
        try {
            setLoading(true);
            
            // Fetch user profile data
            const profileResponse = await getUserProfile(userId);
            if (profileResponse.status === 'success') {
                setUserProfile(profileResponse.data);
            }

            // Fetch public playlists
            const playlistsResponse = await getUserPublicPlaylists(userId);
            if (playlistsResponse.status === 'success') {
                setPublicPlaylists(playlistsResponse.data);
            }

            // Fetch user statistics
            const statsResponse = await getUserStats(userId);
            if (statsResponse.status === 'success') {
                setUserStats(statsResponse.data);
            }

            // Check if this is own profile to fetch top tracks
            let isOwnProfileCheck = false;
            if (isLogin) {
                if (currentUser) {
                    isOwnProfileCheck = currentUser.user_id.toString() === userId;
                } else {
                    // Fallback: check localStorage for current user info
                    try {
                        const storedUser = localStorage.getItem('user');
                        if (storedUser) {
                            const user = JSON.parse(storedUser);
                            isOwnProfileCheck = user.user_id.toString() === userId;
                        }
                    } catch (error) {
                        console.error('Error parsing stored user:', error);
                    }
                }
            }            // Fetch top tracks if viewing own profile and user is logged in
            if (isOwnProfileCheck) {
                console.log('Fetching top tracks for user:', userId);
                const topTracksResponse = await getUserTopTracks(userId);
                console.log('Top tracks response:', topTracksResponse);
                if (topTracksResponse.status === 'success') {
                    setTopTracks(topTracksResponse.data);
                } else {
                    console.error('Failed to fetch top tracks:', topTracksResponse.message);
                }
            }

            // Note: Follow status is now handled by useUserFollow hook

        } catch (err) {
            setError('Failed to load user profile');
            console.error('Error fetching user profile:', err);
        } finally {
            setLoading(false);
        }
    };const generateAvatar = (displayName) => {
        if (!displayName) return '?';
        // Get first letter of the last word
        const words = displayName.trim().split(' ').filter(word => word.length > 0);
        if (words.length === 0) return '?';
        const lastWord = words[words.length - 1];
        return lastWord.charAt(0).toUpperCase();
    };    // Format duration from seconds to MM:SS
    const formatDuration = (seconds) => {
        if (!seconds) return '00:00';
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Handle track play functionality
    const handleTrackPlay = (track, index) => {
        const trackData = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name,
            duration: track.duration,
            audio_url: track.audio_url,
            trackimage_url: track.trackimage_url || track.album_image_url
        };
        
        if (currentTrack?.track_id === track.track_id) {
            togglePlay();
        } else {
            play(trackData);
        }
    };    const truncateText = (text, maxLength = 100) => {
        if (!text) return '';
        return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
    };

    const handleSaveProfile = async (profileData) => {
        try {
            const response = await updateUserProfile(userId, profileData);
            
            if (response.status === 'success') {
                // Update local user profile state
                setUserProfile(response.data);
                
                // Update global user state if this is current user
                if (currentUser && currentUser.user_id.toString() === userId) {
                    const updatedUser = { ...currentUser, ...response.data };
                    updateUser(updatedUser);
                }
                
                // Show success message or toast notification could be added here
            } else {
                throw new Error(response.message || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Error saving profile:', error);
            throw error; // Re-throw to let modal handle the error
        }    };

    // Handle context menu for top tracks
    const handleTrackContextMenu = (e, track) => {
        e.preventDefault();
        e.stopPropagation();

        // Format track data for context menu
        const formattedTrack = {
            track_id: track.track_id,
            title: track.title,
            artist_name: track.artist_name,
            artist_id: track.artist_id,
            trackimage_url: track.trackimage_url || track.album_image_url,
            duration: track.duration,
            audio_url: track.audio_url,
            content_type: 'track',
            type: 'track'
        };

        setContextMenu({
            visible: true,
            position: { x: e.clientX, y: e.clientY },
            track: formattedTrack,
        });
        
        // Set which track has context menu open
        setContextMenuTrackId(track.track_id);
    };

    const closeContextMenu = () => {
        setContextMenu({
            visible: false,
            position: { x: 0, y: 0 },
            track: null,
        });
        
        // Clear the context menu track ID
        setContextMenuTrackId(null);
    };

    // Close context menu on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (contextMenu.visible) {
                closeContextMenu();
            }
        };

        if (contextMenu.visible) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }    }, [contextMenu.visible]);


    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner}></div>
                <p>Loading profile...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.error}>
                <h2>Error</h2>
                <p>{error}</p>
            </div>
        );
    }

    if (!userProfile) {
        return (
            <div className={styles.error}>
                <h2>User Not Found</h2>
                <p>The requested user profile could not be found.</p>
            </div>
        );
    }

    return (
        <div className={styles.userProfile}>            
        {/* Header Section */}
            <div className={styles.header}>
                <div className={styles.headerContent}>                      
                    <div className={styles.avatar}>
                        {userProfile.profile_image_url ? (
                            <img src={userProfile.profile_image_url} alt={userProfile.display_name} />
                        ) : (
                            <div className={styles.defaultAvatar}>
                                {generateAvatar(userProfile.display_name)}
                            </div>
                        )}
                    </div>                    
                    <div className={styles.userInfo}>
                        <span className={styles.label}>Profile</span>
                        <h1 className={styles.displayName}>{userProfile.display_name}</h1>                        
                        <div className={styles.userStats}>
                            <span className={styles.statItem}>
                                {userStats.public_playlists_count} Public Playlists
                            </span>
                            <span className={styles.statDivider}>•</span>                            
                            <Link 
                                to={`/followers/list/${userId}`} 
                                className={`${styles.statItem} ${styles.clickableStatItem}`}
                            >
                                {userStats.followers_count} Followers
                            </Link>
                            <span className={styles.statDivider}>•</span>
                            <Link 
                                to={`/following/list/${userId}`} 
                                className={`${styles.statItem} ${styles.clickableStatItem}`}
                            >
                                {userStats.following_count} Following
                            </Link>
                        </div>
                    </div>
                    {isOwnProfile() && (
                        <div className={styles.profileActions}>
                            <button 
                                className={styles.editButton}
                                onClick={() => setIsEditModalOpen(true)}
                                title="Edit profile"
                            >
                                <i className="fas fa-edit"></i>
                                Edit Profile
                            </button>
                        </div>
                    )}
                </div>
            </div>            {/* Body Section */}
            <div className={styles.body}>                  {/* Follow and Share Buttons - Only for other users' profiles */}
                {!isOwnProfile() && isLogin && (
                    <div className={styles.actionButtons}>
                        <button 
                            className={`${styles.followButton} ${hookIsFollowing ? styles.following : styles.notFollowing}`}
                            onClick={() => {
                                if (!isLogin) {
                                    promptLogin();
                                    return;
                                }
                                hookToggleFollow();
                            }}
                            disabled={hookIsLoading}
                            title={hookIsFollowing ? "Unfollow" : "Follow"}
                        >
                            {hookIsLoading ? (
                                <span className={styles.loadingSpinner}></span>
                            ) : (
                                <>
                                    <i className={`fas ${hookIsFollowing ? 'fa-user-check' : 'fa-user-plus'}`}></i>
                                    {hookIsFollowing ? 'Following' : 'Follow'}
                                </>
                            )}
                        </button>                          <button 
                            className={styles.shareButton}
                            title="Share profile"
                            onClick={() => handleShare('user-profile', userProfile.user_id)}
                        >
                            <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16"><path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path><path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path></svg>
                        </button>
                    </div>
                )}

                {/* Public Playlists Section */}
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Public Playlists</h2>
                    
                    {/* Track Playlists */}
                    <div className={styles.subsection} style={{marginBottom: '2rem'}}>
                        <h3 className={styles.subsectionTitle}>Tracks</h3>                        
                        <div className={styles.playlistGrid}>
                            {publicPlaylists.tracks && publicPlaylists.tracks.length > 0 ? (
                                publicPlaylists.tracks.map((playlist) => (
                                    <Link 
                                        key={playlist.playlist_id} 
                                        to={`/playlist/track/${playlist.playlist_id}`}
                                        className={styles.playlistCard}
                                    >
                                        <div className={styles.playlistImage}>
                                            {playlist.image_url ? (
                                                <img src={playlist.image_url} alt={playlist.title} />
                                            ) : (
                                                <div className={styles.defaultImage}>
                                                    <i className="fas fa-music"></i>
                                                </div>                                            )}
                                        </div>
                                        <div className={styles.playlistInfo}>
                                            <h4 className={styles.playlistTitle}>{playlist.title}</h4>
                                            <p className={styles.playlistCreator}>
                                                By {userProfile.display_name}
                                            </p>
                                            <p className={styles.playlistDescription}>
                                                {truncateText(playlist.description)}
                                            </p>
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <p className={styles.emptyMessage}>No public track playlists</p>
                            )}
                        </div>
                    </div>

                    {/* Podcast Playlists */}
                    <div className={styles.subsection}>
                        <h3 className={styles.subsectionTitle}>Podcasts</h3>                        
                        <div className={styles.playlistGrid}>
                            {publicPlaylists.podcasts && publicPlaylists.podcasts.length > 0 ? (
                                publicPlaylists.podcasts.map((playlist) => (
                                    <Link 
                                        key={playlist.playlist_id} 
                                        to={`/playlist/podcast/${playlist.playlist_id}`}
                                        className={styles.playlistCard}
                                    >
                                        <div className={styles.playlistImage}>
                                            {playlist.image_url ? (
                                                <img src={playlist.image_url} alt={playlist.title} />
                                            ) : (
                                                <div className={styles.defaultImage}>
                                                    <i className="fas fa-podcast"></i>
                                                </div>                                            
                                            )}
                                        </div>
                                        <div className={styles.playlistInfo}>
                                            <h4 className={styles.playlistTitle}>{playlist.title}</h4>
                                            <p className={styles.playlistCreator}>
                                                By {userProfile.display_name}
                                            </p>
                                            <p className={styles.playlistDescription}>
                                                {truncateText(playlist.description)}
                                            </p>
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <p className={styles.emptyMessage}>No public podcast playlists</p>
                            )}
                        </div>
                    </div>
                </section>                    
                {/* Top Tracks Section - Only for own profile */}

                {isOwnProfile() && (
                    <section className={styles.section}>
                        <h2 className={styles.sectionTitle}>Top Tracks This Month</h2>
                        
                        {topTracks && topTracks.length > 0 ? (
                            <div className={styles.tracksContainer}>                                {/* Track List Header */}
                                <div className={styles.trackListHeader}>
                                    <div className={styles.trackHeaderIndex}>#</div>
                                    <div className={styles.trackHeaderTitle}>Title</div>
                                    <div className={styles.trackHeaderDuration}>
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                            <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"/>
                                            <path d="M7.5 3.5v4.25l3.5 2.08-.75 1.25L6.5 8.75V3.5h1z"/>
                                        </svg>
                                    </div>
                                    <div className={styles.trackHeaderActions}></div>
                                </div>

                                {/* Track List */}
                                <div className={styles.trackList}>
                                    {topTracks.map((track, index) => (
                                        <TrackItem
                                            key={track.track_id}
                                            track={track}
                                            index={index}
                                            currentTrack={currentTrack}
                                            isPlaying={isPlaying}
                                            onTrackPlay={handleTrackPlay}
                                            onContextMenu={handleTrackContextMenu}
                                            formatDuration={formatDuration}
                                            hasContextMenuOpen={contextMenuTrackId === track.track_id}
                                            styles={styles}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className={styles.emptyState}>
                                <div className={styles.emptyStateIcon}>
                                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
                                    </svg>
                                </div>
                                <h3 className={styles.emptyStateTitle}>No tracks played this month</h3>
                                <p className={styles.emptyStateDescription}>
                                    Start listening to music to see your top tracks here.
                                </p>
                            </div>
                        )}
                    </section>
                )}
            </div>

            {/* Edit Profile Modal */}
            <EditProfileModal
                user={userProfile}
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleSaveProfile}
            />

            {/* Context Menu for Top Tracks */}
            {contextMenu.visible && (
                <TrackContextMenu
                    track={contextMenu.track}
                    position={contextMenu.position}
                    onClose={closeContextMenu}
                />
            )}
        </div>
    );
};

export default UserProfile;
