import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { getPlaylistDetails, removeFromPlaylist, getTrackById, getPodcastById, removeFromFavorites } from '../../services/api';
import Context from '../../store/Context';
import { useAudio } from '../../store/AudioContext';
import { useLoginPrompt } from '../../store/LoginContext';
import { usePlaylistManager } from '../../store/PlaylistContext';
import { useSavePlaylistSync } from '../../hooks/useSavePlaylistSync';
import { createPortal } from 'react-dom';
import styles from './PlaylistDetail.module.scss';
import classNames from 'classnames/bind';
import LoadingAnimation from '../../components/LoadingAnimation';
import PlaylistContextMenu from '../../components/PlaylistContextMenu';
import TrackContextMenu from '../../components/TrackContextMenu';
import EditPlaylistModal from '../../components/EditPlaylistModal';
import { handleShare } from '../../utils/shareUtils';

function PlaylistDetail() {
  const cx = classNames.bind(styles);
  const { playlistId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determine playlist type from URL path
  const isTrackPlaylist = location.pathname.includes('/playlist/track/');
  const isPodcastPlaylist = location.pathname.includes('/playlist/podcast/');
  const playlistType = isTrackPlaylist ? 'playlist-track' : isPodcastPlaylist ? 'playlist-podcast' : 'playlist';
  const { deletePlaylist } = usePlaylistManager();
  const [playlist, setPlaylist] = useState(null);  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [detailedContent, setDetailedContent] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const { isLogin } = useContext(Context);
    
  const { play, currentTrack, isPlaying, addToQueue, addMultipleToQueue } = useAudio();
  const { promptLogin } = useLoginPrompt();  
  const [showFilterList, setShowFilterList] = useState(false);  const [viewMode, setViewMode] = useState('compact'); 
  const [hoveredTrack, setHoveredTrack] = useState(null);   const currentUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
  const currentUserId = currentUser?.user_id;
  
  // Enhanced ownership check with debugging
  const isOwner = isLogin && playlist?.user_id && currentUserId && 
                  (String(playlist.user_id) === String(currentUserId));
  
  
  const isDefaultPlaylist = playlist && (
    playlist.favorite === true ||
    ['liked song', 'your episodes'].includes(playlist.title?.toLowerCase())
  );
  


      
  const shouldUseSaveHook = playlist && isLogin && !isOwner && !isDefaultPlaylist;
  
  const { isSaved, isLoading: isSaveLoading, toggleSave } = useSavePlaylistSync(shouldUseSaveHook ? playlistId : null, 'public');
  
  const [playlistContextMenu, setPlaylistContextMenu] = useState({
    visible: false,
    position: { x: 0, y: 0 }
  });

  
  const [trackContextMenu, setTrackContextMenu] = useState({
    visible: false,
    position: { x: 0, y: 0 },
    track: null
  });
  
  const filterList = ['List', 'Compact'];

  
  const contentType = location.pathname.includes('/playlist/track/') ? 'track' : 'podcast';
  
  const isCurrentTrack = (track) => {
    if (!currentTrack || !track) return false;
    return currentTrack.track_id === track.track_id;
  };

  
  const isCurrentPodcast = (podcast) => {
    if (!currentTrack || !podcast) return false;
    return currentTrack.podcast_id === podcast.podcast_id;
  };
    const handlePlayTrack = (item, index) => {
    if (!isLogin) {
      promptLogin();
      return;
    }

    const details = item.details;
    if (!details) {
      console.error('No track details available');
      return;
    }    
    const formattedTrack = {
      track_id: details.track_id,
      title: details.title,
      artist_name: details.artist_name,
      audio_url: details.audio_url,
      trackimage_url: details.trackimage_url,
      duration: details.duration,
      content_type: 'track',
      album_title: details.album_title,
      isrc: details.isrc,
      created_at: details.created_at
    };

    // Simply play the individual track
    play(formattedTrack, 'track');
  };

    const handlePlayPodcast = (item, index) => {
    if (!isLogin) {
      promptLogin();
      return;
    }    const details = item.details;
    if (!details) {
      console.error('No podcast details available');
      return;
    }

    
    const formattedPodcast = {
      podcast_id: details.podcast_id,
      title: details.title || 'Unknown Podcast',
      creator_name: details.creator_name || details.publisher_name || 'Unknown Creator',
      publisher_name: details.publisher_name || details.creator_name || 'Unknown Publisher',
      audio_url: details.audio_url,
      podcast_image: details.podcast_image_url || details.podcast_image || null,
      podcast_image_url: details.podcast_image_url || details.podcast_image || null,
      duration: details.duration,
      content_type: 'podcast',
      type: 'podcast',
      description: details.description || '',
      created_at: details.created_at
    };

    // Simply play the individual podcast
    play(formattedPodcast, 'podcast');
  };

  
  const handlePlayAll = async () => {
    if (!isLogin) {
      promptLogin();
      return;
    }

    if (playlist.content_type !== 'track') {
      return; 
    }

    const validTracks = detailedContent
      .filter(item => item.details && item.details.audio_url)
      .map(item => {
        const details = item.details;
        return {
          track_id: details.track_id,
          title: details.title,
          artist_name: details.artist_name,
          audio_url: details.audio_url,
          trackimage_url: details.trackimage_url,
          duration: details.duration,
          content_type: 'track',
          album_title: details.album_title,
          isrc: details.isrc,
          track_number: details.track_number,
          created_at: details.created_at
        };
      });    if (validTracks.length > 0) {
      try {
        
        const result = await addMultipleToQueue(validTracks, 'playlist', playlist.playlist_id, playlist.title);
        
      } catch (error) {
        console.error('Error adding tracks to queue:', error);
      }
    }
  };

  
  const handlePlayAllPodcasts = async () => {
    if (!isLogin) {
      promptLogin();
      return;
    }

    if (playlist.content_type !== 'podcast') {
      return; 
    }    const validPodcasts = detailedContent
      .filter(item => item.details && item.details.audio_url)
      .map(item => {
        const details = item.details;
        return {
          podcast_id: details.podcast_id,
          title: details.title || 'Unknown Podcast',
          creator_name: details.creator_name || details.publisher_name || 'Unknown Creator',
          publisher_name: details.publisher_name || details.creator_name || 'Unknown Publisher',
          audio_url: details.audio_url,
          podcast_image: details.podcast_image_url || details.podcast_image || null,
          podcast_image_url: details.podcast_image_url || details.podcast_image || null,
          duration: details.duration,
          content_type: 'podcast',
          type: 'podcast',
          description: details.description || '',
          created_at: details.created_at
        };
      });    if (validPodcasts.length > 0) {
      try {
        
        const result = await addMultipleToQueue(validPodcasts, 'playlist', playlist.playlist_id, playlist.title);
        
      } catch (error) {
        console.error('Error adding podcasts to queue:', error);
      }
    }
  };

  
  const handleViewModeChange = (mode) => {
    setViewMode(mode.toLowerCase());
    setShowFilterList(false);
  };  
  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return '--:--';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  
  const fetchContentDetails = async (contentItems, contentType) => {
    if (!contentItems || contentItems.length === 0) {
      setDetailedContent([]);
      return;
    }

    try {
      const detailPromises = contentItems.map(async (item) => {
        try {
          let response;
          if (contentType === 'track') {
            response = await getTrackById(item.content_id);
          } else {
            response = await getPodcastById(item.content_id);
          }
          
          if (response && response.status === 'success') {
            return {
              ...item,
              details: response.data
            };
          } else {
            console.warn(`Failed to fetch details for ${contentType} ${item.content_id}`);
            return {
              ...item,
              details: null
            };
          }
        } catch (error) {
          console.error(`Error fetching ${contentType} details for ${item.content_id}:`, error);
          return {
            ...item,
            details: null
          };
        }
      });

      const resolvedDetails = await Promise.all(detailPromises);
      setDetailedContent(resolvedDetails);
    } catch (error) {
      console.error('Error fetching content details:', error);
      setDetailedContent(contentItems.map(item => ({ ...item, details: null })));
    }
  };
  useEffect(() => {
    const fetchPlaylistDetails = async () => {
      try {
        setLoading(true);
        const response = await getPlaylistDetails(playlistId);
        if (response.success) {
          setPlaylist(response.playlist);
          
          await fetchContentDetails(response.playlist.content, response.playlist.content_type);
        } else {
          setError('Failed to fetch playlist details');
        }
      } catch (err) {
        console.error('Error fetching playlist details:', err);
        setError('An error occurred while fetching the playlist');
      } finally {
        setLoading(false);
      }
    };

    if (playlistId) {
      fetchPlaylistDetails();
    }
  }, [playlistId]);

  
  const refreshPlaylist = async () => {
    try {
      const response = await getPlaylistDetails(playlistId);
      if (response.success) {
        setPlaylist(response.playlist);
        await fetchContentDetails(response.playlist.content, response.playlist.content_type);
      }
    } catch (err) {
      console.error('Error refreshing playlist:', err);
    }
  };  
  useEffect(() => {
    const handlePlaylistUpdate = (event) => {
      const { detail } = event;
      
      
      if (detail && detail.playlistType === 'favorites' && playlist) {
        
        const isAffectedPlaylist = (
          (playlist.title === 'Liked Song' && detail.contentType === 'track') ||
          (playlist.title === 'Your Episodes' && detail.contentType === 'podcast')
        ) && playlist.favorite;
        
        if (isAffectedPlaylist) {
          refreshPlaylist();
        }
      } else {
        
        if (detail && detail.playlistId === playlistId) {
          refreshPlaylist();
        }
      }
    };

    
    window.addEventListener('playlistUpdated', handlePlaylistUpdate);
    
    
    let intervalId;
    if (playlist?.content_type === 'podcast') {
      intervalId = setInterval(() => {
        refreshPlaylist();
      }, 30000); 
    }    return () => {
      window.removeEventListener('playlistUpdated', handlePlaylistUpdate);
      if (intervalId) {
        clearInterval(intervalId);
      }    };
  }, [playlistId, playlist?.content_type, playlist?.title, playlist?.favorite]);
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (playlistContextMenu.visible) {
        closePlaylistContextMenu();
      }
      if (trackContextMenu.visible) {
        closeTrackContextMenu();
      }
    };

    if (playlistContextMenu.visible || trackContextMenu.visible) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [playlistContextMenu.visible, trackContextMenu.visible]);  const handleRemoveItem = async (contentId) => {
    console.log('handleRemoveItem called:', {
      contentId,
      isLogin,
      isOwner,
      isDefaultPlaylist,
      playlistTitle: playlist?.title
    });
      // Enhanced ownership check - allow remove if owner OR if it's a default playlist that user can modify
    const canRemove = isLogin && (isOwner || isDefaultPlaylist);
    
    if (!canRemove) {
      console.log('Remove operation blocked:', {
        reason: !isLogin ? 'Not logged in' : 
                !isOwner && !isDefaultPlaylist ? 'Not owner and not default playlist' :
                !isOwner ? 'Not owner' : 'Unknown'
      });
      return;
    }
    
    try {
      let response;
      
        if (isDefaultPlaylist) {
        // Use removeFromFavorites with appropriate content type
        const contentType = playlist.title.toLowerCase().includes('liked song') ? 'track' : 'podcast';
        response = await removeFromFavorites(contentId, contentType);
      } else {
        
        response = await removeFromPlaylist(playlistId, contentId);
      }
      
      if (response && response.success) {
        
        const updatedContent = playlist.content.filter(item => item.content_id !== contentId);
        setPlaylist(prev => ({
          ...prev,
          content: updatedContent
        }));
          setDetailedContent(prev => prev.filter(item => item.content_id !== contentId));
          // Dispatch custom event to notify other components
        const action = isDefaultPlaylist ? 'unfavorite' : 'remove';
        window.dispatchEvent(new CustomEvent('playlistUpdated', { 
          detail: { 
            playlistId, 
            action, 
            contentId, 
            contentType: playlist.content_type,
            // Enhanced data for default playlists
            ...(isDefaultPlaylist && {
              playlistType: 'favorites',
              playlistTitle: playlist.title,
              isDefaultPlaylist: true,
              targetPlaylistTitle: playlist.title
            })
          } 
        }));
          // For default playlists, also dispatch favoriteStatusChanged event
        // to update favorite buttons in other components (like aside)
        if (isDefaultPlaylist) {
          console.log('🔄 PlaylistDetail: Dispatching favoriteStatusChanged for remove from default playlist:', {
            contentId: String(contentId),
            contentType: playlist.content_type,
            playlistTitle: playlist.title
          });
          
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('favoriteStatusChanged', {
              detail: {
                contentId: String(contentId),
                contentType: playlist.content_type,
                isFavorited: false, // Item was removed from favorites
                action: 'remove',
                source: 'playlist-remove-button'
              }
            }));
          }, 50);
        }
      } else {
        const errorMessage = isDefaultPlaylist 
          ? 'Failed to remove from favorites' 
          : 'Failed to remove item from playlist';
        setError(errorMessage);
      }
    } catch (err) {
      console.error('Error removing item:', err);
      const errorMessage = isDefaultPlaylist 
        ? 'An error occurred while removing from favorites' 
        : 'An error occurred while removing the item';
      setError(errorMessage);
    }
  };
    const handleDeletePlaylist = async () => {
    if (!isLogin || !isOwner || isDefaultPlaylist) return;
    
    try {
      const response = await deletePlaylist(playlistId);
      if (response.success) {
        
        navigate('/');
      } else {
        setError('Failed to delete playlist');
      }
    } catch (err) {
      console.error('Error deleting playlist:', err);
      setError('An error occurred while deleting the playlist');
    }
  };

  
  const handleSaveToLibrary = async () => {
    if (!isLogin) {
      promptLogin();
      return;
    }
    
    try {
      await toggleSave();
    } catch (err) {
      console.error('Error saving playlist:', err);
    }
  };

  
  const handlePlaylistContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const rect = e.currentTarget.getBoundingClientRect();
    setPlaylistContextMenu({
      visible: true,
      position: { x: rect.left, y: rect.bottom + 5 }
    });
  };
  
  const closePlaylistContextMenu = () => {
    setPlaylistContextMenu({
      visible: false,
      position: { x: 0, y: 0 }
    });
  };
  
  const handleTrackContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    
    const details = item.details;
    
    
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = 280; 
    const menuHeight = 400; 
    
    
    let x = e.clientX;
    let y = e.clientY;
    
    
    if (x + menuWidth > viewportWidth) {
      x = viewportWidth - menuWidth - 10;
    }
    
    
    if (y + menuHeight > viewportHeight) {
      y = viewportHeight - menuHeight - 10;
    }
    
    
    x = Math.max(10, x);
    y = Math.max(10, y);
    
    setTrackContextMenu({
      visible: true,
      position: { x, y },
      track: details
    });
  };

  
  const handleTrackRightClick = (e, item) => {
    
    const target = e.target;
    const isInteractive = target.tagName === 'A' || 
                          target.tagName === 'BUTTON' || 
                          target.closest('a') || 
                          target.closest('button');
    
    if (isInteractive) {
      return; 
    }
    
    e.preventDefault();
    e.stopPropagation();
    
    const details = item.details;
    
    
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = 280; 
    const menuHeight = 400; 
    
    let x = e.clientX;
    let y = e.clientY;
    
    
    if (x + menuWidth > viewportWidth) {
      x = viewportWidth - menuWidth - 10;
    }
    
    
    if (y + menuHeight > viewportHeight) {
      y = viewportHeight - menuHeight - 10;
    }
    
    
    x = Math.max(10, x);
    y = Math.max(10, y);
    
    setTrackContextMenu({
      visible: true,
      position: { x, y },
      track: details
    });
  };

  
  const closeTrackContextMenu = () => {
    setTrackContextMenu({
      visible: false,
      position: { x: 0, y: 0 },
      track: null
    });
  };
  
  const handleEditPlaylist = (playlistData) => {
    console.log('Edit playlist:', playlistData);
    setShowEditModal(true);
  };
  
  const handlePlaylistUpdated = (updatedPlaylist) => {
    console.log('Playlist updated:', updatedPlaylist);
    
    setPlaylist(prev => ({ ...prev, ...updatedPlaylist }));
    setShowEditModal(false);
    
    
    refreshPlaylist();
  };
  const handlePlaylistDeleted = async (deletedPlaylistId) => {
    if (deletedPlaylistId === playlistId) {
      console.log('🗑️ PlaylistDetail: Playlist deleted, navigating to home...');
      
      
      navigate('/');
    }
  };  // Debug logging for ownership
  useEffect(() => {
    if (playlist) {
      console.log('🔍 PlaylistDetail Ownership Debug:', {
        currentUserId,
        playlistUserId: playlist?.user_id,
        isLogin,
        isOwner,
        playlistTitle: playlist?.title,
        isDefaultPlaylist
      });
    }
  }, [playlist, currentUserId, isLogin, isOwner]);

  if (loading) {
    return (
      <div className={cx('loading-container')}>
        <LoadingAnimation text="Loading playlist..." />
      </div>
    );
  }

  if (error) {
    return <div className={cx('error')}>{error}</div>;
  }

  if (!playlist) {
    return <div className={cx('not-found')}>Playlist not found</div>;
  }

  return (    <div className={cx('playlist-detail')}>
      <div className={cx('playlist-header')}>        
        <div className={cx('playlist-image')}>
          <img 
            src={playlist.playlist_image_url} 
            alt={playlist.title}
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/230x230/333333/ffffff?text=No+Image';
            }}
          />
        </div>
        <div className={cx('playlist-info')}>
          <div className={cx('playlist-type')}>
            {playlist.content_type === 'track' ? 'Track Playlist' : 'Podcast Playlist'}
          </div>          <h1 className={cx('playlist-title')}>{playlist.title}</h1>
          {playlist.description && <p className={cx('playlist-description')}>{playlist.description}</p>}
                
          <div className={cx('playlist-meta')}>
            {playlist.user && (
            <div className={cx('playlist-creator')}>
              By{' '}
              <Link 
                to={`/user/profile/${playlist.user.user_id}`}
                className={cx('creator-name')}
              >
                {playlist.user.display_name || playlist.user.name}
              </Link>
            </div>
            )}
            {playlist.content && (
              <span className={cx('playlist-tracks')}>
                {playlist.content.length} {playlist.content_type === 'track' ? 'songs' : 'episodes'}
              </span>
            )}
          </div>
          
        </div>
      </div>      
      <div className={cx('playlist-content')}>          
        {/* Playlist Controls - Only for track playlists */}
        {playlist.content_type === 'track' && (
          <div className={cx('playlist-controls')}>
            <div className={cx('main-controls')}>
              <button 
                className={cx('play-button')}
                onClick={handlePlayAll}
                disabled={!detailedContent || detailedContent.length === 0}
              >
                <svg
                  data-encore-id="icon"
                  role="img"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                >
                  <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>                </svg>              </button>

              {/* Save to Library Button - only for non-owners and non-default playlists */}
              {shouldUseSaveHook && isLogin && (
                <button
                  className={cx('save-button', { 'saved': isSaved })}
                  onClick={handleSaveToLibrary}
                  disabled={isSaveLoading}
                  title={isSaved ? 'Remove from Your Library' : 'Save to Your Library'}
                >
                  {isSaveLoading ? (
                    <svg className={cx('loading-spinner')} viewBox="0 0 16 16" width="16" height="16" strokeWidth="2">
                      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="37.7" strokeDashoffset="18.85">
                        <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                      </circle>
                    </svg>
                  ) : isSaved ? (
                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                      <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                      <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2z"/>
                    </svg>
                  )}                </button>
              )}

              {/* More options button for owner, Share button for others - hide for default playlists */}
              {!isDefaultPlaylist && (
                isOwner ? (
                  <button
                    className={cx('more-options-button')}
                    onClick={handlePlaylistContextMenu}
                    title="More options"
                  >
                    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                      <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                    </svg>
                  </button>                ) : (
                  <button
                    className={cx('share-button')}
                    title="Share playlist"
                    onClick={() => handleShare(playlistType, playlistId)}
                  >
                    <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                      <path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path>
                      <path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path>
                    </svg>
                  </button>
                )
              )}
            </div>
            <div className={cx('view-controls')}>
              <button
                className={cx('view-toggle', { active: viewMode === 'list' })}
                onClick={() => setViewMode('list')}
              >
                <svg
                  data-encore-id="icon"
                  role="img"
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                >
                  <path d="M15.5 13.5H.5V12h15v1.5zm0-4.75H.5v-1.5h15v1.5zm0-4.75H.5V2.5h15V4z"></path>
                </svg>
                <span className={cx('view-text')}>List</span>
              </button>
              <button
                className={cx('view-toggle', { active: viewMode === 'compact' })}
                onClick={() => setViewMode('compact')}
              >
                <svg
                  data-encore-id="icon"
                  role="img"
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                >
                  <path d="M15 14.5H5V13h10v1.5zm0-5.75H5v-1.5h10v1.5zM15 3H5V1.5h10V3zM3 3H1V1.5h2V3zm0 11.5H1V13h2v1.5zm0-5.75H1v-1.5h2v1.5z"></path>
                </svg>
                <span className={cx('view-text')}>Compact</span>
              </button>
            </div>
          </div>
        )}

        {/* Filter Controls - Kept for backward compatibility */}
        {playlist.content_type === 'track' && false && (
          <div className={cx('content-controls')}>
            <div className={cx('filter-wrapper')}>
              <button
                className={cx('filter-button')}
                onClick={() => setShowFilterList(!showFilterList)}
              >
                <span>
                  {viewMode === 'compact' ? 'Compact' : 'List'}
                </span>
                <span className={cx('filter-icon')}>
                  <svg
                    data-encore-id="icon"
                    role="img"
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                  >
                    <path d="M15 14.5H5V13h10v1.5zm0-5.75H5v-1.5h10v1.5zm0-4.75H.5V2.5h15V4zM3 3H1V1.5h2V3zm0 11.5H1V13h2v1.5zm0-5.75H1v-1.5h2v1.5z"></path>
                  </svg>
                </span>
              </button>
              {showFilterList && (
                <div className={cx('filter-dropdown')}>
                  <div className={cx('filter-dropdown-wrapper')}>
                    <div className={cx('filter-header')}>
                      <span>View as</span>
                    </div>
                    {filterList.map((filterItem, index) => (
                      <button
                        key={index}
                        className={cx('filter-option', {
                          'active': viewMode === filterItem.toLowerCase()
                        })}
                        onClick={() => handleViewModeChange(filterItem)}
                      >
                        <span className={cx('filter-icon')}>
                          {viewMode !== filterItem.toLowerCase() ? (
                            <svg
                              data-encore-id="icon"
                              role="img"
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                            >
                              <path d="M15.5 13.5H.5V12h15v1.5zm0-4.75H.5v-1.5h15v1.5zm0-4.75H.5V2.5h15V4z"></path>
                            </svg>
                          ) : (
                            <svg
                              data-encore-id="icon"
                              role="img"
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                            >
                              <path d="M15 14.5H5V13h10v1.5zm0-5.75H5v-1.5h10v1.5zM15 3H5V1.5h10V3zM3 3H1V1.5h2V3zm0 11.5H1V13h2v1.5zm0-5.75H1v-1.5h2v1.5z"></path>
                            </svg>
                          )}
                        </span>
                        <span>{filterItem}</span>
                        {viewMode === filterItem.toLowerCase() && (
                          <span className={cx('check-icon')}>
                            <svg
                              data-encore-id="icon"
                              role="img"
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                            >
                              <path d="M15.53 2.47a.75.75 0 0 1 0 1.06L4.907 14.153.47 9.716a.75.75 0 0 1 1.06-1.06l3.377 3.376L14.47 2.47a.75.75 0 0 1 1.06 0z"></path>
                            </svg>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}{/* Content Display - Podcast Layout */}
        {playlist.content_type === 'podcast' ? (
          <div className={cx('podcast-layout')}>
            <div 
              className={cx('content--background')}
              style={{
                backgroundImage: `url(${playlist.playlist_image_url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(30px)'
              }}
            ></div>            <div className={cx('podcast-playlist-content--control')}>
              <div className={cx('podcast-playlist-content--control-wrapper')}>
                <div className={cx('control--wrapper')}>
                  <button 
                    className={cx('btn-play-playlist')}
                    onClick={handlePlayAllPodcasts}
                    disabled={!detailedContent || detailedContent.length === 0}
                  >
                    <span>
                      <svg
                        data-encore-id="icon"
                        role="img"
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                      >
                        <path d="m7.05 3.606 13.49 7.788a.7.7 0 0 1 0 1.212L7.05 20.394A.7.7 0 0 1 6 19.788V4.212a.7.7 0 0 1 1.05-.606z"></path>
                      </svg>
                    </span>
                  </button>                  {/* Save to Library Button - only for non-owners and non-default playlists */}
                  {shouldUseSaveHook && isLogin && (
                    <button
                      className={cx('save-button', { 'saved': isSaved })}
                      onClick={handleSaveToLibrary}
                      disabled={isSaveLoading}
                      title={isSaved ? 'Remove from Your Library' : 'Save to Your Library'}
                    >
                      {isSaveLoading ? (
                        <svg className={cx('loading-spinner')} viewBox="0 0 16 16" width="16" height="16">
                          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="37.7" strokeDashoffset="18.85">
                            <animateTransform attributeName="transform" type="rotate" values="0 8 8;360 8 8" dur="1s" repeatCount="indefinite"/>
                          </circle>
                        </svg>
                      ) : isSaved ? (
                        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                          <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
                        </svg>
                      ) : (
                        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                          <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2z"/>
                        </svg>
                      )}
                    </button>                  )}                  
                  {/* More options button for owner, Share button for others - hide for default playlists */}
                  {!isDefaultPlaylist && (
                    isOwner ? (
                      <button
                        className={cx('more-options-button')}
                        onClick={handlePlaylistContextMenu}
                        title="More options"
                      >
                        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                          <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                        </svg>
                      </button>                    ) : (
                      <button
                        className={cx('share-button')}
                        title="Share playlist"
                        onClick={() => handleShare(playlistType, playlistId)}
                      >
                        <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                          <path d="M1 5.75A.75.75 0 0 1 1.75 5H4v1.5H2.5v8h11v-8H12V5h2.25a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-.75.75H1.75a.75.75 0 0 1-.75-.75v-9.5z"></path>
                          <path d="M8 9.576a.75.75 0 0 0 .75-.75V2.903l1.454 1.454a.75.75 0 0 0 1.06-1.06L8 .03 4.735 3.296a.75.75 0 0 0 1.06 1.061L7.25 2.903v5.923c0 .414.336.75.75.75z"></path>
                        </svg>
                      </button>
                    )
                  )}
                  
                </div>
              </div>
            </div>
            <div className={cx('podcast-list')}>
              <div className={cx('playlist-list-wrapper')}>
                {detailedContent && detailedContent.length > 0 ? (
                  detailedContent.map((item, index) => {
                    const details = item.details;
                    return (
                      <div className={cx('podcast-list-item', {
                        'is-playing': isCurrentPodcast(details) && isPlaying
                      })} key={item.id} onContextMenu={(e) => handleTrackRightClick(e, item)}>
                        <div className={cx('podcast-list-item-wrapper')}>
                          <div className={cx('podcast-image')}>
                            <div className={cx('podcast-image-wrapper')}>
                              <img 
                                src={details?.podcast_image_url || 'https://via.placeholder.com/120x120/333333/ffffff?text=No+Image'} 
                                alt={details?.title || 'Podcast'} 
                                onError={(e) => {
                                  e.target.src = 'https://via.placeholder.com/120x120/333333/ffffff?text=No+Image';
                                }}
                              />
                            </div>
                          </div>
                          <div className={cx('podcast-info')}>
                            <div className={cx('podcast-info-wrapper')}>                              <div className={cx('podcast-title')}>
                                <h2 className={cx('text-overflow-2-lines')}>
                                  {details ? (
                                    <Link to={`/podcast/${details.podcast_id}`} className={cx('podcast-title-link')}>
                                      {details.title}
                                    </Link>
                                  ) : `Unknown Episode`}
                                </h2>
                              </div>                              <div className={cx('podcast-artist')}>
                                {details ? (
                                  <Link to={`/creator/profile/${details.creator_id || ''}`} className={cx('podcast-artist-link')}>
                                    <span>{details.publisher_name || 'Unknown Publisher'}</span>
                                  </Link>
                                ) : 'Unknown Publisher'}
                              </div>
                              <div className={cx('podcast-desc')}>
                                <span className={cx('text-overflow-2-lines')}>
                                  {details?.description || 'No description available'}
                                </span>
                              </div>                              
                              <div className={cx('podcast-time')}>
                                <span className={cx('podcast-date-add')}>
                                  {item.added_at ? new Date(item.added_at).toLocaleDateString() : 'Unknown date'}
                                </span>
                                <span className={cx('podcast-duration')}>
                                  {details ? formatDuration(details.duration) : '--:--'}
                                </span>
                                {details && details.explicit == true && (
                                  <span className={cx('explicit-badge')}>E</span>
                                )}
                              </div>
                            </div>                            <div className={cx('podcast-control')}>
                              {(() => {
                                const canRemove = playlist && isLogin && (isOwner || isDefaultPlaylist) && currentUserId;
                                console.log('🎯 Podcast Remove Button Logic:', {
                                  podcastId: item.content_id,
                                  isOwner,
                                  isDefaultPlaylist,
                                  canRemove,
                                  currentUserId,
                                  playlistUserId: playlist?.user_id,
                                  isLogin
                                });
                                return canRemove;
                              })() && (
                                <button 
                                  className={cx('btn-remove-episode')}
                                  onClick={() => handleRemoveItem(item.content_id)}
                                  title={isDefaultPlaylist ? "Remove from favorites" : "Remove from playlist"}
                                >
                                  <span>
                                    <svg
                                      data-encore-id="icon"
                                      role="img"
                                      aria-hidden="true"
                                      viewBox="0 0 16 16"
                                    >
                                      <path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"></path>
                                    </svg>
                                  </span>
                                </button>
                              )}
                              <button className={cx('btn-more-option')} onClick={(e) => handleTrackContextMenu(e, item)}>
                                <span>
                                  <svg
                                    data-encore-id="icon"
                                    role="img"
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                  >
                                    <path d="M4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm15 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm-7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"></path>
                                  </svg>
                                </span>
                              </button>                              <button className={cx('btn-play-music', {
                                'playing': isCurrentPodcast(details) && isPlaying
                              })} onClick={() => handlePlayPodcast(item, index)}>
                                {isCurrentPodcast(details) && isPlaying ? (
                                  <span className={cx('btn-will-pause')}>
                                    <svg
                                      data-encore-id="icon"
                                      role="img"
                                      aria-hidden="true"
                                      viewBox="0 0 16 16"
                                    >
                                      <path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                                    </svg>
                                  </span>
                                ) : (
                                  <span className={cx('btn-will-play')}>
                                    <svg
                                      data-encore-id="icon"
                                      role="img"
                                      aria-hidden="true"
                                      viewBox="0 0 16 16"
                                    >
                                      <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"></path>
                                    </svg>
                                  </span>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className={cx('no-episodes')}>
                    <p>No episodes in this playlist</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : viewMode === 'compact' ? 
        (          
        <table className={cx('content-table')}>
            <thead>
              <tr>
                <th>#</th>
                <th>Title</th>                
                {playlist.content_type === 'track' && <th>Artist</th>}
                <th>Added Date</th>
                <th
                  style={{
                    textAlign: 'center'
                  }}
                >Duration</th>                {(() => {
                  const canShowActionsColumn = playlist && isLogin;
                  return canShowActionsColumn ? (
                    <th
                      style={{
                        textAlign: 'center'
                      }}
                    >Actions</th>
                  ) : null;
                })()}
              </tr>
            </thead>
            <tbody>
              {detailedContent && detailedContent.length > 0 ? (
                detailedContent.map((item, index) => {
                  const details = item.details;                  
                  return (                    
                  <tr key={item.id} className={cx('content-item', {
                        'is-playing': isCurrentTrack(details) && isPlaying
                      })}
                      onMouseEnter={() => setHoveredTrack(index)}
                      onMouseLeave={() => setHoveredTrack(null)}
                      onContextMenu={(e) => handleTrackRightClick(e, item)}
                    ><td className={cx('table-index-cell')}>
                        <div className={cx('table-track-index')}>
                          <span className={cx('table-track-number', {
                            'is-hidden': (isCurrentTrack(details) && isPlaying) || hoveredTrack === index
                          })}>{index + 1}</span>
                          <button 
                            className={cx('table-play-button', {
                              'is-playing': isCurrentTrack(details) && isPlaying,
                              'is-visible': (isCurrentTrack(details) && isPlaying) || hoveredTrack === index
                            })}
                            onClick={() => handlePlayTrack(item, index)}
                            disabled={!details || !details.audio_url}
                          >
                            {isCurrentTrack(details) && isPlaying ? (
                              <svg
                                data-encore-id="icon"
                                role="img"
                                aria-hidden="true"
                                viewBox="0 0 16 16"
                              >
                                <path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                              </svg>
                            ) : (
                              <svg
                                data-encore-id="icon"
                                role="img"
                                aria-hidden="true"
                                viewBox="0 0 16 16"
                              >
                                <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"></path>
                              </svg>
                            )}
                          </button>
                        </div>                      
                        </td>
                        <td className={cx('item-title')}>
                        {details ? (
                          <Link to={`/song/${details.track_id}`} className={cx('track-title-link')}>
                            {details.title}
                          </Link>
                        ) : `Unknown ${playlist.content_type}`}
                      </td>                      {playlist.content_type === 'track' && (
                        <td className={cx('item-artist')}>
                          {details ? (
                            details.artist_name ? (
                              details.artists && details.artists.length > 0 ? (
                                details.artists.map((artistObj, artistIndex) => (
                                  <span key={artistIndex}>
                                    <Link to={`/artist/profile/${artistObj.artist_id}`} className={cx('track-artist-link')}>
                                      {artistObj.name}
                                    </Link>
                                    {artistIndex < details.artists.length - 1 && ', '}
                                  </span>
                                ))
                              ) : (
                                details.artist_name.split(',').map((artist, artistIndex) => (
                                  <span key={artistIndex}>
                                    <Link to={`/artist/profile/${details.artist_id || ''}`} className={cx('track-artist-link')}>
                                      {artist.trim()}
                                    </Link>
                                    {artistIndex < details.artist_name.split(',').length - 1 && ', '}
                                  </span>
                                ))
                              )
                            ) : (
                              <Link to={`/artist/profile/${details.artist_id || ''}`} className={cx('track-artist-link')}>
                                Unknown Artist
                              </Link>
                            )
                          ) : 'Unknown Artist'}
                        </td>
                      )}
                      <td>{item.added_at ? new Date(item.added_at).toLocaleDateString() : 'Unknown'}

                      </td>                      
                      <td
                        style={{
                          textAlign: 'center',
                          
                        }}
                      >{details ? formatDuration(details.duration) : '--:--'}</td>
                        {(() => {
                        const canShowActionsColumn = playlist && isLogin;
                        const canRemove = playlist && isLogin && (isOwner || isDefaultPlaylist);
                        return canShowActionsColumn ? (
                          <td>
                            <div className={cx('table-track-actions')}>
                              {canRemove && (
                                <button 
                                  className={cx('remove-btn')}
                                  onClick={() => handleRemoveItem(item.content_id)}
                                  title="Remove from playlist"
                                >
                                  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                    <path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/>
                                  </svg>
                                </button>
                              )}
                              <button 
                                className={cx('more-options-btn')}
                                title="More options"
                                onClick={(e) => handleTrackContextMenu(e, item)}
                              >
                                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                  <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                                </svg>
                              </button>                          
                            </div>
                          </td>
                        ) : null;
                      })()}
                    </tr>
                  );
                })
              ) : (                
              <tr>
                  <td 
                    colSpan={isOwner && !isDefaultPlaylist ? 5 : 5} 
                    className={cx('no-items')}
                    style={{
                      width: '100%',
                    }}
                  >
                    No {playlist.content_type === 'track' ? 'tracks' : 'episodes'} in this playlist
                  </td>
                </tr>
              )}
            </tbody>
          </table>        ) : (
          /* Track List View - Modern Design */
          <div className={cx('track-list', viewMode)}>
            {/* Track List Header */}            <div className={cx('track-list-header')}>
              <div className={cx('header-index')}>#</div>
              <div className={cx('header-title')}>Title</div>
              <div className={cx('header-date-added')}>Date added</div>
              <div className={cx('header-duration')}>
                <svg
                  data-encore-id="icon"
                  role="img"
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                >
                  <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                  <path d="M8 3.25a.75.75 0 0 1 .75.75v3.25H11a.75.75 0 0 1 0 1.5H7.25V4A.75.75 0 0 1 8 3.25z"></path>
                </svg>
              </div>              {(() => {
                const canShowActionsColumn = playlist && isLogin;
                return canShowActionsColumn ? <div className={cx('header-actions')}>Actions</div> : null;
              })()}
            </div>{/* Track List Content */}            
            <div className={cx('track-list-content')}>
              {detailedContent && detailedContent.length > 0 
              ? 
              (
                detailedContent.map((item, index) => {
                  const details = item.details;
                  
                    return (<div 
                      key={item.id} 
                      className={cx('track-item', {
                        'is-playing': isCurrentTrack(details) && isPlaying
                      })}
                      onMouseEnter={() => setHoveredTrack(index)}
                      onMouseLeave={() => setHoveredTrack(null)}
                      onContextMenu={(e) => handleTrackRightClick(e, item)}
                    ><div className={cx('track-index')}>
                        <span className={cx('track-number', {
                          'is-hidden': (isCurrentTrack(details) && isPlaying) || hoveredTrack === index
                        })}>{index + 1}</span>
                        <button 
                          className={cx('track-play-button', {
                            'is-playing': isCurrentTrack(details) && isPlaying,
                            'is-visible': (isCurrentTrack(details) && isPlaying) || hoveredTrack === index
                          })}
                          onClick={() => handlePlayTrack(item, index)}
                          disabled={!details || !details.audio_url}
                        >
                          {isCurrentTrack(details) && isPlaying ? (
                            <svg
                              data-encore-id="icon"
                              role="img"
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                            >
                              <path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"></path>
                            </svg>
                          ) : (
                            <svg
                              data-encore-id="icon"
                              role="img"
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                            >
                              <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"></path>
                            </svg>
                          )}
                        </button>
                      </div>
                      
                      <div className={cx('track-content')}>
                        <div className={cx('track-image')}>
                          <img 
                            src={details?.trackimage_url || 'https://via.placeholder.com/40x40/333333/ffffff?text=No+Image'} 
                            alt={details?.title || 'Track'} 
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/40x40/333333/ffffff?text=No+Image';
                            }}
                          />
                        </div>                        
                        <div className={cx('track-info')}>
                          <div className={cx('track-title')}>
                            {details ? (
                              <Link to={`/song/${details.track_id}`} className={cx('track-title-link')}>
                                {details.title}
                              </Link>
                            ) : 'Unknown Track'}
                          </div>                          
                          <div className={cx('track-artist')}>
                            {details ? (
                              details.artist_name ? (
                                details.artists && details.artists.length > 0 ? (
                                  details.artists.map((artistObj, artistIndex) => (
                                    <span key={artistIndex}>
                                      <Link to={`/artist/profile/${artistObj.artist_id}`} className={cx('track-artist-link')}>
                                        {artistObj.name}
                                      </Link>
                                      {artistIndex < details.artists.length - 1 && ', '}
                                    </span>
                                  ))
                                ) : (
                                  details.artist_name.split(',').map((artist, artistIndex) => (
                                    <span key={artistIndex}>
                                      <Link to={`/artist/profile/${details.artist_id || ''}`} className={cx('track-artist-link')}>
                                        {artist.trim()}
                                      </Link>
                                      {artistIndex < details.artist_name.split(',').length - 1 && ', '}
                                    </span>
                                  ))
                                )
                              ) : (
                                <Link to={`/artist/profile/${details.artist_id || ''}`} className={cx('track-artist-link')}>
                                  Unknown Artist
                                </Link>
                              )
                            ) : 'Unknown Artist'}
                          </div>
                        </div></div>
                      
                      <div className={cx('track-date-added')}>
                        <span>{item.added_at ? new Date(item.added_at).toLocaleDateString() : 'Unknown'}</span>
                      </div>
                        <div className={cx('track-duration')}>
                        <span>{details ? formatDuration(details.duration) : '--:--'}</span>
                      </div>                      {/* Track Actions */}
                      {playlist && isLogin && (
                        <div className={cx('track-actions')}>
                          {/* Remove button - only for owners or default playlists */}
                          {(() => {
                            const canRemove = playlist && isLogin && (isOwner || isDefaultPlaylist) && currentUserId;
                            console.log('🎯 Track Remove Button Logic:', {
                              trackId: item.content_id,
                              isOwner,
                              isDefaultPlaylist,
                              canRemove,
                              currentUserId,
                              playlistUserId: playlist?.user_id,
                              isLogin,
                              hasPlaylistData: !!playlist,
                              finalCondition: canRemove
                            });
                            return canRemove;
                          })() && (
                            <button
                              className={cx('remove-btn')}
                              onClick={() => handleRemoveItem(item.content_id)}
                              title={isDefaultPlaylist ? "Remove from favorites" : "Remove from playlist"}
                            >
                              <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                                <path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/>
                              </svg>
                            </button>
                          )}
                          {/* More options button - always show for logged in users */}
                          <button 
                            className={cx('more-options-btn')}
                            title="More options"
                            onClick={(e) => handleTrackContextMenu(e, item)}
                          >
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
                              <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                            </svg>                          </button>
                        </div>
                      )}
                      </div>
                  );
                })
              ) : (
                <div className={cx('no-tracks')}>
                  <p>No tracks in this playlist</p>
                </div>
              )}</div>
          </div>          )}
      </div>      {/* Playlist Context Menu */}
      {playlistContextMenu.visible && playlist && createPortal(
        <PlaylistContextMenu
          playlist={playlist}
          position={playlistContextMenu.position}
          onClose={closePlaylistContextMenu}
          onEditPlaylist={handleEditPlaylist}
          onPlaylistDeleted={handlePlaylistDeleted}
          hideViewPlaylist={true}
        />,
        document.body
      )}      {/* Track Context Menu */}
      {trackContextMenu.visible && trackContextMenu.track && createPortal(
        <TrackContextMenu
          track={trackContextMenu.track}
          position={trackContextMenu.position}
          onClose={closeTrackContextMenu}
          sourceType={null}
          sourceId={null}
          sourceTitle={null}
          allTracks={null}
          hideViewQueue={false}
          hidePlaylistQueue={true}
          hideIndividualQueue={false}
        />,
        document.body
      )}

      {/* Edit Playlist Modal */}
      {showEditModal && playlist && createPortal(
        <EditPlaylistModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          playlist={playlist}
          onPlaylistUpdated={handlePlaylistUpdated}
        />,
        document.body
      )}
    </div>
  );
}

export default PlaylistDetail;
