import React, { useState, useEffect, useRef } from 'react';
import styles from './ArtistProfile.module.scss';
import { getCurrentArtistInfo } from '../../services/authService';
import { getArtistPlaylists, getArtistAlbums, getSongs } from '../../services/musicService';
import { uploadArtistAvatar, uploadArtistHeader, removeArtistHeader } from '../../services/imageService';
import { useNavigate } from 'react-router-dom';

const ArtistProfile = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [showMore, setShowMore] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [editBio, setEditBio] = useState('');
  const [isSavingBio, setIsSavingBio] = useState(false);
  const avatarInputRef = useRef(null);
  const headerInputRef = useRef(null);
  const trackRotateIntervalRef = useRef(null);
  
  const [artistData, setArtistData] = useState({
    name: '',
    verified: false,
    monthlyListeners: '0',
    bannerImage: '',
    avatarImage: '',
  });
  const [playlists, setPlaylists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [popularTracks, setPopularTracks] = useState([]);

  // Auto-rotate tracks in Track Release section
  useEffect(() => {
    if (popularTracks.length > 1) {
      trackRotateIntervalRef.current = setInterval(() => {
        setCurrentTrackIndex((prevIndex) => 
          (prevIndex + 1) % popularTracks.length
        );
      }, 5000); // Change every 5 seconds

      return () => {
        if (trackRotateIntervalRef.current) {
          clearInterval(trackRotateIntervalRef.current);
        }
      };
    }
  }, [popularTracks.length]);

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (trackRotateIntervalRef.current) {
        clearInterval(trackRotateIntervalRef.current);
      }
    };
  }, []);

  // Fetch artist data
  useEffect(() => {
    const fetchArtistData = async () => {
      try {
        setIsLoading(true);
        
        // Lấy thông tin nghệ sĩ
        const artistInfoResponse = await getCurrentArtistInfo();
        if (!artistInfoResponse.success) {
          setError(artistInfoResponse.message || 'Không thể lấy thông tin nghệ sĩ');
          return;
        }
        
        const artist = artistInfoResponse.artist;
        // Lưu artist_id vào localStorage để các component khác có thể sử dụng
        localStorage.setItem('current_artist_id', artist.artist_id);
        
        // Lấy danh sách bài hát - Sửa lại cách gọi API
        const songsResponse = await getSongs(artist.artist_id, 1, 10);
        
        // Lấy danh sách playlist
        const playlistsResponse = await getArtistPlaylists(1, 10, '', artist.artist_id);
        
        // Lấy danh sách album
        const albumsResponse = await getArtistAlbums(1, 10, '', artist.artist_id);
        
        // Cập nhật state
        setArtistData({
          name: artist.name,
          verified: artist.verified,
          monthlyListeners: '0', // Placeholder, có thể cập nhật sau
          bannerImage: artist.header_image_url || 'https://tse3.mm.bing.net/th?id=OIP.tZnLaJ6YUXmbGr2T_NGIrgHaEK&pid=Api&P=0&h=220', // Fallback image
          avatarImage: artist.profile_image_url || 'https://tse2.mm.bing.net/th?id=OIP.gpPHWvxPMzatIRxTI8AxrAHaHa&pid=Api&P=0&h=220', // Fallback image
          artistId: artist.artist_id,
          userId: artist.user_id,
          bio: artist.bio
        });
        
        // Format tracks for display
        if (songsResponse && songsResponse.data) {
          const formattedTracks = songsResponse.data.map((track, index) => ({
            id: track.track_id,
            title: track.title,
            streams: Math.floor(Math.random() * 10000) + ',000', // Placeholder streams
            image: track.trackimage_url || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220', // Fallback image
          }));
          setPopularTracks(formattedTracks);
        }
        
        // Set playlists
        if (playlistsResponse && playlistsResponse.success) {
          setPlaylists(playlistsResponse.data || []);
        }
        
        // Set albums
        if (albumsResponse && albumsResponse.success) {
          setAlbums(albumsResponse.data || []);
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching artist data:', err);
        setError('Có lỗi xảy ra khi tải dữ liệu. Vui lòng thử lại sau.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchArtistData();
  }, []);

  const toggleShowMore = () => {
    setShowMore(!showMore);
  };

  const toggleImageEditor = () => {
    setShowImageEditor(!showImageEditor);
    // Reset upload states when modal is opened/closed
    setUploadError(null);
    setUploadSuccess(null);
    // Initialize bio when opening modal
    if (!showImageEditor) {
      setEditBio(artistData.bio || '');
    }
  };

  // Xử lý upload avatar
  const handleAvatarInputChange = async (e) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    
    // Kiểm tra kích thước file (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Kích thước file avatar quá lớn. Tối đa 5MB.');
      return;
    }

    // Kiểm tra định dạng file
    const validFormats = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validFormats.includes(file.type)) {
      setUploadError('Định dạng file không hợp lệ. Chỉ chấp nhận JPEG, PNG, GIF, WEBP.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadError(null);
      setUploadSuccess(null);

      const response = await uploadArtistAvatar(file, artistData.artistId);
      
      if (response.status === 'success') {
        setUploadSuccess('Upload avatar thành công!');
        
        // Cập nhật avatar trong state
        setArtistData(prev => ({
          ...prev,
          avatarImage: response.url
        }));
      } else {
        setUploadError('Không thể upload avatar. Vui lòng thử lại sau.');
      }
    } catch (error) {
      setUploadError(error.message || 'Không thể upload avatar. Vui lòng thử lại sau.');
    } finally {
      setIsUploading(false);
    }
  };

  // Xử lý upload header
  const handleHeaderInputChange = async (e) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    
    // Kiểm tra kích thước file (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Kích thước file header quá lớn. Tối đa 10MB.');
      return;
    }

    // Kiểm tra định dạng file
    const validFormats = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validFormats.includes(file.type)) {
      setUploadError('Định dạng file không hợp lệ. Chỉ chấp nhận JPEG, PNG, GIF, WEBP.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadError(null);
      setUploadSuccess(null);

      const response = await uploadArtistHeader(file, artistData.artistId);
      
      if (response.status === 'success') {
        setUploadSuccess('Upload ảnh bìa thành công!');
        
        // Cập nhật header trong state
        setArtistData(prev => ({
          ...prev,
          bannerImage: response.url
        }));
      } else {
        setUploadError('Không thể upload ảnh bìa. Vui lòng thử lại sau.');
      }
    } catch (error) {
      setUploadError(error.message || 'Không thể upload ảnh bìa. Vui lòng thử lại sau.');
    } finally {
      setIsUploading(false);
    }
  };

  // Xử lý xóa header image
  const handleRemoveHeaderImage = async () => {
    try {
      setIsUploading(true);
      setUploadError(null);
      setUploadSuccess(null);

      const response = await removeArtistHeader(artistData.artistId);
      
      if (response.status === 'success') {
        setUploadSuccess('Xóa ảnh bìa thành công!');
        
        // Đặt lại header image trong state
        setArtistData(prev => ({
          ...prev,
          bannerImage: 'https://tse3.mm.bing.net/th?id=OIP.tZnLaJ6YUXmbGr2T_NGIrgHaEK&pid=Api&P=0&h=220'
        }));
      } else {
        setUploadError('Không thể xóa ảnh bìa. Vui lòng thử lại sau.');
      }
    } catch (error) {
      setUploadError(error.message || 'Không thể xóa ảnh bìa. Vui lòng thử lại sau.');
    } finally {
      setIsUploading(false);
    }
  };

  // Kích hoạt file input
  const triggerAvatarInput = () => {
    if (avatarInputRef.current) {
      avatarInputRef.current.click();
    }
  };

  const triggerHeaderInput = () => {
    if (headerInputRef.current) {
      headerInputRef.current.click();
    }
  };

  // Hàm lưu bio
  const handleSaveBio = async () => {
    try {
      setIsSavingBio(true);
      setUploadError(null);
      setUploadSuccess(null);

      // Import updateArtistBio từ artistsService
      const { updateArtistBio } = await import('../../services/artistsService');
      
      const response = await updateArtistBio(editBio);

      if (response.success) {
        setUploadSuccess('Cập nhật tiểu sử thành công!');
        
        // Cập nhật bio trong state
        setArtistData(prev => ({
          ...prev,
          bio: editBio
        }));
      } else {
        setUploadError('Không thể cập nhật tiểu sử. Vui lòng thử lại sau.');
      }
    } catch (error) {
      setUploadError(error.message || 'Không thể cập nhật tiểu sử. Vui lòng thử lại sau.');
    } finally {
      setIsSavingBio(false);
    }
  };

  const displayedTracks = showMore 
    ? popularTracks 
    : popularTracks.slice(0, 5);

  // Loading state
  if (isLoading) {
    return (
      <div className={styles.artistProfileWrapper}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Đang tải thông tin nghệ sĩ...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={styles.artistProfileWrapper}>
        <div className={styles.errorContainer}>
          <h2>Không thể tải thông tin nghệ sĩ</h2>
          <p>{error}</p>
          <button 
            className={styles.retryButton}
            onClick={() => window.location.reload()}
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }
  
  // Determine which content to show based on the active tab
  let latestRelease = null;
  if (albums && albums.length > 0) {
    const album = albums[0];
    latestRelease = {
      title: album.title,
      date: new Date(album.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase(),
      image: album.image_url || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220'
    };
  }
  
  // Format albums for display
  const singles = popularTracks.map(track => ({
    id: track.id,
    title: track.title,
    year: new Date().getFullYear().toString(), // Mặc định năm hiện tại nếu không có created_at
    image: track.image || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220'
  }));

  // Bọc component bằng div với class unique để tránh xung đột CSS
  return (
    <div className={styles.artistProfileWrapper}>
      <div className={styles.artistProfile}>
        {/* Banner */}
        <div 
          className={styles.banner}
          style={{ backgroundImage: `url(${artistData.bannerImage})` }}
        >
          <button 
            className={styles.editButton}
            onClick={toggleImageEditor}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25ZM20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63L18.37 3.29C17.98 2.9 17.35 2.9 16.96 3.29L15.13 5.12L18.88 8.87L20.71 7.04Z" fill="white"/>
            </svg>
          </button>
          
          <div className={styles.artistInfo}>
            <div className={styles.badge}>ARTIST</div>
            <h1 className={styles.artistName}>
              {artistData.name}
              {artistData.verified && (
                <span className={styles.verifiedBadge}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z" fill="#3E99ED"/>
                  </svg>
                </span>
              )}
            </h1>
            <div className={styles.monthlyListeners}>
              MONTHLY LISTENERS
              <span>{artistData.monthlyListeners}</span>
            </div>
            
          
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className={styles.tabsContainer}>
          <button 
            className={`${styles.tab} ${activeTab === 'overview' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            OVERVIEW
          </button>
        </div>

        {/* Main Content */}
        <div className={styles.content}>
          <div className={styles.topSection}>
            {/* Track Release */}
            <div className={styles.artistFundraisingPick}>
              <h2 className={styles.sectionTitle}>
                Track Release
                <span className={styles.infoIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 17H11V11H13V17ZM13 9H11V7H13V9Z" fill="#ffffff80"/>
                  </svg>
                </span>
              </h2>
              <div className={styles.fundraisingCard}>
                {popularTracks.length > 0 ? (
                  <>
                    <div className={styles.trackImageContainer}>
                      <img 
                        src={popularTracks[currentTrackIndex]?.image || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220'} 
                        alt={popularTracks[currentTrackIndex]?.title || 'Track'} 
                        className={styles.trackReleaseImage}
                      />
                      <div className={styles.trackIndicators}>
                        {popularTracks.length > 1 && popularTracks.map((_, index) => (
                          <div 
                            key={index}
                            className={`${styles.indicator} ${index === currentTrackIndex ? styles.active : ''}`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className={styles.fundraisingInfo}>
                      <p className={styles.fundraisingTitle}>{popularTracks[currentTrackIndex]?.title || 'No track available'}</p>
                      <p className={styles.trackArtistName}>{artistData.name}</p>
                      {popularTracks.length > 1 && (
                        <p className={styles.trackCount}>{currentTrackIndex + 1} of {popularTracks.length} tracks</p>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.placeholderImage}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM14.5 13L11 15.5V10.5L14.5 13Z" fill="#ffffff"/>
                      </svg>
                    </div>
                    <div className={styles.fundraisingInfo}>
                      <p className={styles.fundraisingTitle}>Upload your first track</p>
                      <p className={styles.trackArtistName}>Get started with music</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Latest Release */}
            {latestRelease && (
              <div className={styles.latestRelease}>
                <h2 className={styles.sectionTitle}>Latest Release</h2>
                <div className={styles.releaseCard}>
                  <img 
                    src={latestRelease.image} 
                    alt={latestRelease.title} 
                    className={styles.releaseImage}
                  />
                  <div className={styles.releaseInfo}>
                    <h3 className={styles.releaseTitle}>{latestRelease.title}</h3>
                    <p className={styles.releaseDate}>{latestRelease.date}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Hot Album */}
            <div className={styles.artistPick}>
              <h2 className={styles.sectionTitle}>Hot Album</h2>
              <div className={styles.pickCard}>
                {albums && albums.length > 0 ? (
                  <>
                    <img 
                      src={albums[0].image_url || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220'} 
                      alt={albums[0].title} 
                      className={styles.pickImage}
                    />
                    <div className={styles.pickInfo}>
                      <div className={styles.postedBy}>
                        Featured Album
                      </div>
                      <h3 className={styles.pickTitle}>{albums[0].title}</h3>
                      <p className={styles.pickType}>Album • {new Date(albums[0].created_at).getFullYear()}</p>
                      <div className={styles.pickExpires}>
                        🔥 TRENDING NOW
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.placeholderImage}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 14H5V12H10V14ZM19 12H14V14H19V12ZM19 10H14V8H19V10ZM10 8V10H5V8H10Z" fill="#ffffff"/>
                      </svg>
                    </div>
                    <div className={styles.pickInfo}>
                      <div className={styles.postedBy}>
                        Featured Album
                      </div>
                      <h3 className={styles.pickTitle}>No albums yet</h3>
                      <p className={styles.pickType}>Upload your first album</p>
                      <div className={styles.pickExpires}>
                        🎵 GET STARTED
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Top Tracks */}
          <div className={styles.popularSection}>
            <h2 className={styles.sectionTitle}>Top Tracks</h2>
            <p className={styles.sectionSubtitle}>Most popular songs by {artistData.name}</p>
            {popularTracks.length > 0 ? (
              <>
                <div className={styles.popularTracks}>
                  {displayedTracks.map((track, index) => (
                    <div key={track.id} className={styles.popularTrack}>
                      <div className={styles.trackNumber}>{index + 1}</div>
                      <div className={styles.trackImageContainer}>
                        <img 
                          src={track.image} 
                          alt={track.title} 
                          className={styles.trackImage}
                        />
                        <div className={styles.playButton}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M8 5V19L19 12L8 5Z" fill="white"/>
                          </svg>
                        </div>
                      </div>
                      <div className={styles.trackInfo}>
                        <div className={styles.trackTitle}>{track.title}</div>
                        <div className={styles.trackArtist}>{artistData.name}</div>
                      </div>
                      <div className={styles.trackAlbum}>
                        {latestRelease ? latestRelease.title : "Single"}
                      </div>
                      <div className={styles.trackDuration}>
                        {Math.floor(Math.random() * 2) + 2}:{String(Math.floor(Math.random() * 60)).padStart(2, '0')}
                      </div>
                      <div className={styles.trackStreams}>
                        <span className={styles.streamCount}>{track.streams}</span>
                        <div className={styles.trackActions}>
                          <button className={styles.likeButton}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z" fill="rgba(255,255,255,0.6)"/>
                            </svg>
                          </button>
                          <button className={styles.moreButton}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8ZM12 10C10.9 10 10 10.9 10 12C10 13.1 10.9 14 12 14C13.1 14 14 13.1 14 12C14 10.9 13.1 10 12 10ZM12 16C10.9 16 10 16.9 10 18C10 19.1 10.9 20 12 20C13.1 20 14 19.1 14 18C14 16.9 13.1 16 12 16Z" fill="rgba(255,255,255,0.6)"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {popularTracks.length > 5 && (
                  <button className={styles.showMoreButton} onClick={toggleShowMore}>
                    {showMore ? 'SHOW LESS' : `SHOW ${Math.min(popularTracks.length - 5, 5)} MORE`}
                  </button>
                )}
              </>
            ) : (
              <div className={styles.noContent}>
                <h3>No tracks yet</h3>
                <p>Upload your first track to get started and build your audience.</p>
                <button className={styles.uploadTrackButton} onClick={() => navigate('/artists.Yfitops/dashboard/home?tab=music')}>
                  Upload Your First Track
                </button>
              </div>
            )}
          </div>

          {/* Albums & EPs */}
          <div className={styles.singlesSection}>
            <h2 className={styles.sectionTitle}>Albums & EPs</h2>
            <p className={styles.sectionSubtitle}>Released by {artistData.name}</p>
            {albums && albums.length > 0 ? (
              <div className={styles.albumsGrid}>
                {albums.slice(0, 6).map(album => (
                  <div key={album.album_id} className={styles.albumCard}>
                    <div className={styles.albumImageContainer}>
                      <img 
                        src={album.image_url || 'https://tse1.mm.bing.net/th?id=OIP.YkuW07iAlg6DkPWRNQFr8QHaHa&pid=Api&P=0&h=220'} 
                        alt={album.title} 
                        className={styles.albumImage}
                      />
                      <div className={styles.albumPlayButton}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 5V19L19 12L8 5Z" fill="white"/>
                        </svg>
                      </div>
                    </div>
                    <h3 className={styles.albumTitle}>{album.title}</h3>
                    <p className={styles.albumType}>Album • {new Date(album.created_at).getFullYear()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.noContent}>
                <h3>No albums yet</h3>
                <p>Create your first album to showcase your music collection.</p>
                <button className={styles.uploadTrackButton} onClick={() => navigate('/artists.Yfitops/dashboard/home?tab=music')}>
                  Create Album
                </button>
              </div>
            )}
          </div>

          {/* Recent Singles */}
          {singles.length > 0 && (
            <div className={styles.singlesSection}>
              <h2 className={styles.sectionTitle}>Recent Singles</h2>
              <p className={styles.sectionSubtitle}>Latest single releases</p>
              <div className={styles.singlesGrid}>
                {singles.slice(0, 4).map(single => (
                  <div key={single.id} className={styles.singleCard}>
                    <div className={styles.singleImageContainer}>
                      <img 
                        src={single.image} 
                        alt={single.title} 
                        className={styles.singleImage}
                      />
                      <div className={styles.singlePlayButton}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 5V19L19 12L8 5Z" fill="white"/>
                        </svg>
                      </div>
                    </div>
                    <h3 className={styles.singleTitle}>{single.title}</h3>
                    <p className={styles.singleYear}>Single • {single.year}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Image Editor Modal */}
        {showImageEditor && (
          <div className={styles.imageEditorModal}>
            <div className={styles.modalContent}>
              <div className={styles.modalHeader}>
                <h2>Edit Profile</h2>
                <button 
                  className={styles.closeButton}
                  onClick={toggleImageEditor}
                >
                  CANCEL
                </button>
                <button 
                  className={styles.saveButton}
                  onClick={toggleImageEditor}
                >
                  DONE
                </button>
              </div>
              
              {/* Thông báo lỗi hoặc thành công */}
              {uploadError && (
                <div className={styles.uploadError}>
                  {uploadError}
                </div>
              )}
              {uploadSuccess && (
                <div className={styles.uploadSuccess}>
                  {uploadSuccess}
                </div>
              )}
              
              <div className={styles.imageEditor}>
                <div className={styles.headerImageEditor}>
                  <h3>Header image</h3>
                  <div 
                    className={styles.headerImagePreview}
                    style={{ backgroundImage: `url(${artistData.bannerImage})` }}
                  >
                    <input
                      type="file"
                      ref={headerInputRef}
                      onChange={handleHeaderInputChange}
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      style={{ display: 'none' }}
                    />
                    <div className={styles.headerImageControls}>
                      <button 
                        className={styles.updateImageButton}
                        onClick={triggerHeaderInput}
                        disabled={isUploading}
                      >
                        {isUploading ? 'UPLOADING...' : 'UPDATE'}
                    </button>
                      <button 
                        className={styles.removeImageButton}
                        onClick={handleRemoveHeaderImage}
                        disabled={isUploading}
                      >
                        {isUploading ? 'PROCESSING...' : 'REMOVE IMAGE'}
                    </button>
                    </div>
                  </div>
                </div>
                
                <div className={styles.avatarImageEditor}>
                  <h3>Avatar image</h3>
                  <div className={styles.avatarWrapper}>
                    <img 
                      src={artistData.avatarImage} 
                      alt="Avatar" 
                      className={styles.avatarPreview}
                    />
                    <input
                      type="file"
                      ref={avatarInputRef}
                      onChange={handleAvatarInputChange}
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      style={{ display: 'none' }}
                    />
                    <button 
                      className={styles.updateAvatarButton}
                      onClick={triggerAvatarInput}
                      disabled={isUploading}
                    >
                      {isUploading ? 'UPLOADING...' : 'UPDATE'}
                    </button>
                  </div>
                </div>
                
                {/* Bio Editor Section */}
                <div className={styles.bioEditor}>
                  <h3>Artist Bio</h3>
                  <div className={styles.bioInputWrapper}>
                    <textarea
                      className={styles.bioTextarea}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="Viết tiểu sử về bản thân và sự nghiệp âm nhạc của bạn..."
                      rows={4}
                      maxLength={1000}
                      disabled={isSavingBio}
                    />
                    <div className={styles.bioCharCount}>
                      {editBio.length}/1000 ký tự
                    </div>
                    <button 
                      className={styles.saveBioButton}
                      onClick={handleSaveBio}
                      disabled={isSavingBio || isUploading}
                    >
                      {isSavingBio ? 'ĐANG LƯU...' : 'LƯU TIỂU SỬ'}
                    </button>
                  </div>
                </div>
                
                <div className={styles.imageRequirements}>
                  <h3>Look great on Spotify</h3>
                  <ul>
                    <li>File format: jpeg, gif, or png.</li>
                    <li>Avatar images must be at least 750x750px.</li>
                    <li>Header images must be at least 2660x1140px.</li>
                    <li>Avoid text, logos, and busy backgrounds.</li>
                    <li>Get more tips from our FAQs.</li>
                  </ul>
                  <p className={styles.disclaimer}>
                    By uploading an image, you agree that you have all of the legal rights to do so
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArtistProfile; 