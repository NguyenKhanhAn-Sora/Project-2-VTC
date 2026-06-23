import React, { useState, useEffect, useRef } from 'react';
import DefaultLayout from '../../components/Layout/DefaultLayout';
import styles from './ArtistDashboard.module.scss';
import classNames from 'classnames/bind';
import MusicContent from '../Music';
import AudiencePage from '../AudiencePage';
import ArtistProfile from '../ArtistProfile';
import axios from 'axios';
import { API_URL } from '../../services/axiosConfig';
import { isAuthenticated, getCurrentUser, logout } from '../../services/authService';
import { 
  getCurrentArtistInfo, 
  getArtistTracks, 
  getArtistAlbums, 
  getArtistPlaylists, 
  getArtistAnalytics,
  getRealTimeListeners,
  updateArtistProfile
} from '../../services/artistsService';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';

const cx = classNames.bind(styles);

// URL hình ảnh cho các nút và avatar
const buttonImages = {
  button2: "https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/Homeartistdashboardimage/1.png",
  button3: "https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/Homeartistdashboardimage/2.png",
  button4: "https://www.cnet.com/a/img/resize/1512843a9f87607a99e5b892c0efa97379976402/hub/2019/03/27/a6cbed35-67dc-49b1-b50f-60ffdd42520f/spotify.jpg?auto=webp&fit=crop&height=675&width=1200",
  peopleIcon: "https://cdn-icons-png.flaticon.com/512/1942/1942911.png",
  avatar: "https://tse4.mm.bing.net/th?id=OIP.9_MptOLxjJEGSGukPt9FWQHaHa&pid=Api&P=0&h=220",
  menuIcon: "https://icon-library.com/images/3-dot-icon/3-dot-icon-0.jpg"
};

function ArtistDashboardHome({ artistInfo, topTracks, analytics, onTabChange }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [realTimeListeners, setRealTimeListeners] = useState(0);
  const [realTimeLoading, setRealTimeLoading] = useState(true);
  
  // Cập nhật thời gian mỗi giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Lấy real-time listeners khi component mount và cập nhật mỗi 3 giây
  useEffect(() => {
    const fetchRealTimeListeners = async () => {
      try {
        console.log('Fetching real-time listeners...');
        const response = await getRealTimeListeners();
        
        if (response.success) {
          const listenersCount = response.data.real_time_listeners || 0;
          setRealTimeListeners(listenersCount);
          console.log('🎧 Real-time listeners updated:', listenersCount);
          
          // Debug info
          if (response.data.debug_info) {
            console.log('🔍 Debug info:', response.data.debug_info);
          }
        } else {
          console.warn('Failed to fetch real-time listeners:', response.message);
          // Fallback: sử dụng số từ analytics nếu có
          if (analytics?.streams && realTimeListeners === 0) {
            setRealTimeListeners(Math.ceil(analytics.streams / 100));
          }
        }
      } catch (error) {
        console.error('Error in real-time listeners flow:', error);
        // Fallback: sử dụng số từ analytics hoặc giữ nguyên giá trị hiện tại
        if (analytics?.streams && realTimeListeners === 0) {
          setRealTimeListeners(Math.ceil(analytics.streams / 100));
        }
      } finally {
        setRealTimeLoading(false);
      }
    };

    // Lấy dữ liệu ngay khi mount
    fetchRealTimeListeners();

    // Cập nhật mỗi 3 giây để có tính real-time cao hơn
    const interval = setInterval(fetchRealTimeListeners, 3000);

    return () => clearInterval(interval);
  }, [analytics]);
  
  return (
    <div className={cx('dashboard-home')}>
      <div className={cx('dashboard-columns')}>
        <div className={cx('dashboard-left')}>
          {/* Welcome */}
          <div className={cx('welcome-section')}>
            <div className={cx('welcome-top')}>
              <h2 className={cx('welcome-title')}>Hi {artistInfo?.name || 'Artist'}</h2>
              <p className={cx('welcome-subtitle')}>Welcome to your Artist Dashboard</p>
            </div>
            <div className={cx('welcome-bottom')}>
              <div className={cx('welcome-cards')}>
                <div className={cx('welcome-card')}>
                  <div className={cx('card-number')}>
                    {realTimeLoading ? (
                      <span className={cx('loading-dots')}>...</span>
                    ) : (
                      <span className={cx('listeners-count')}>
                        {realTimeListeners}
                      </span>
                    )}
                  </div>
                  <div className={cx('card-text')}>
                    people listening now
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Rows */}
          <div className={cx('dashboard-rows')}>
            <div className={cx('dashboard-row')}>
              <div className={cx('row-left')}>
                <h3 className={cx('row-title')}>Create a custom Canvas with a pro design</h3>
                <p className={cx('row-subtitle')}>Your art has the power to move.</p>
                <button className={cx('row-button')}>EXPLORE SOUNDBETTER</button>
              </div>
              <div className={cx('row-right')}>
                <div className={cx('row-image')} style={{ backgroundImage: `url(${buttonImages.button2})` }}></div>
              </div>
            </div>
            
            <div className={cx('dashboard-row')}>
              <div className={cx('row-left')}>
                <h3 className={cx('row-title')}>Create personalized Promo Cards</h3>
                <p className={cx('row-subtitle')}>Promote your artist profile, tracks, or albums with customized assets on social media.</p>
                <button className={cx('row-button')}>GET STARTED</button>
              </div>
              <div className={cx('row-right')}>
                <div className={cx('row-image')} style={{ backgroundImage: `url(${buttonImages.button3})` }}></div>
              </div>
            </div>
            
            <div className={cx('dashboard-row')}>
              <div className={cx('row-left')}>
                <h3 className={cx('row-title')}>Your Artists Pick is about to expire</h3>
                <p className={cx('row-subtitle')}>Keep it up to date and click "pick" on what to feature on your profile.</p>
                <button className={cx('row-button')}>SET ARTIST PICK</button>
              </div>
              <div className={cx('row-right')}>
                <div className={cx('row-image')} style={{ backgroundImage: `url(${buttonImages.button4})` }}></div>
              </div>
            </div>
          </div>
        </div>
        
        <div className={cx('dashboard-right')}>
          {/* Last 7 days */}
          <div className={cx('right-last-7-days')}>
            <div className={cx('last-7-days-title')}>Last 7 days</div>
            <div className={cx('last-7-days-date')}>
              {analytics?.period_info || 
                `${currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${new Date(currentTime.getTime() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
              }
            </div>
            <div className={cx('last-7-days-separator')}></div>
            <div className={cx('last-7-days-stats')}>
              <div className={cx('stat-item')}>
                <div className={cx('stat-label')}>Listeners</div>
                <div className={cx('stat-value')}>
                  {analytics?.listeners || '0'}
                  <div className={cx('stat-arrow', 'up')}></div>
                </div>
              </div>
              <div className={cx('stat-item')}>
                <div className={cx('stat-label')}>Streams</div>
                <div className={cx('stat-value')}>
                  {analytics?.streams || '0'}
                  <div className={cx('stat-arrow', 'up')}></div>
                </div>
              </div>
              <div className={cx('stat-item')}>
                <div className={cx('stat-label')}>Followers</div>
                <div className={cx('stat-value')}>
                  {analytics?.followers || '0'}
                  <div className={cx('stat-arrow', 'up')}></div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Your top song */}
          <div className={cx('right-top-song')}>
            <div className={cx('top-song-header')}>
              <div className={cx('top-song-title')}>Your top song</div>
              <div className={cx('streams-label')}>STREAMS</div>
            </div>
            <div className={cx('top-song-separator')}></div>
            <div className={cx('top-song-list')}>
              {analytics?.top_tracks && analytics.top_tracks.length > 0 ? (
                analytics.top_tracks.slice(0, 3).map((track, index) => (
                  <div key={track.id || index} className={cx('song-item')}>
                    <div 
                      className={cx('song-picture')}
                      style={{ backgroundImage: `url(${track.image_url || '/img/default-track.png'})` }}
                    ></div>
                    <div className={cx('song-info')}>
                      <div className={cx('song-name')}>{track.title}</div>
                    </div>
                    <div className={cx('song-streams')}>
                      {track.streams || '0'}
                    </div>
                  </div>
                ))
              ) : (
                <div className={cx('no-songs')}>No songs available</div>
              )}
            </div>
            <button className={cx('see-songs-btn')} onClick={() => onTabChange && onTabChange('music')}>
              SEE SONGS
              <div className={cx('arrow-right-svg')}>
                <svg width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9.5 4L8.09 5.41L12.67 10H4V12H12.67L8.09 16.59L9.5 18L16.5 11L9.5 4Z" stroke="#B3B3B3" strokeWidth="1.5"/>
                </svg>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ArtistDashboard() {
  const [activeMenuItem, setActiveMenuItem] = useState('home');
  const [artistInfo, setArtistInfo] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  
  // State cho dropdown menu
  const [showDropdown, setShowDropdown] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const dropdownRef = useRef(null);
  const avatarRef = useRef(null);
  
  // State cho settings
  const [showEditProfile, setShowEditProfile] = useState(false);

  // Handle URL parameters để set active tab
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && ['home', 'music', 'audience', 'profile'].includes(tabFromUrl)) {
      setActiveMenuItem(tabFromUrl);
    }
  }, [searchParams]);

  // Lấy thông tin user khi component mount
  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
  }, []);

  // Xử lý click bên ngoài để đóng dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          avatarRef.current && !avatarRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Xử lý toggle dropdown
  const handleAvatarClick = () => {
    setShowDropdown(!showDropdown);
  };

  // Xử lý logout
  const handleLogout = async () => {
    try {
      await logout();
      // logout function sẽ tự động chuyển hướng về trang login
    } catch (error) {
      console.error('Lỗi khi đăng xuất:', error);
      // Nếu có lỗi, vẫn xóa tất cả dữ liệu và chuyển hướng
      localStorage.clear(); // Xóa toàn bộ localStorage
      sessionStorage.clear(); // Xóa toàn bộ sessionStorage
      
      // Xóa cookies nếu có
      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
      
      window.location.href = '/login';
    }
  };

  // Xử lý settings
  const handleSettings = () => {
    setShowDropdown(false);
    setShowEditProfile(true);
  };

  // Xử lý chọn edit profile
  // Đóng modal
  const closeAllModals = () => {
    setShowEditProfile(false);
  };

  // Removed customization logic

  useEffect(() => {
    // Kiểm tra xác thực trước khi tiếp tục
    if (!isAuthenticated()) {
                  navigate('/login', { state: { from: '/artists.Yfitops/dashboard/home' } });
      return;
    }

    // Fetch thông tin nghệ sĩ
    const fetchArtistData = async () => {
      try {
        setLoading(true);
        
        // Không lấy artist_id từ localStorage, để tránh xem dữ liệu của nghệ sĩ khác
        // Bỏ đoạn code này để đảm bảo xem dữ liệu của chính tài khoản đang đăng nhập
        // const artistId = localStorage.getItem('current_artist_id');
        
        // Lấy thông tin nghệ sĩ của tài khoản đang đăng nhập
        const artistResponse = await axios.get(`${API_URL}/api/user/artist-info`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (artistResponse.data && (artistResponse.data.success || artistResponse.data.status === 'success' || artistResponse.data.status === 'info')) {
          const artistData = artistResponse.data.artist || artistResponse.data;
          
          // Lấy thông tin user để có gender và date_of_birth
          const userResponse = await getCurrentUser();
          if (userResponse) {
            artistData.gender = userResponse.gender;
            artistData.date_of_birth = userResponse.date_of_birth;
          }
          
          setArtistInfo(artistData);
          
          // Lấy danh sách tracks của nghệ sĩ đang đăng nhập
          const tracksResponse = await axios.get(`${API_URL}/api/artist/tracks`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (tracksResponse.data && tracksResponse.data.status === 'success') {
            setTracks(tracksResponse.data.tracks || []);
          }
          
          // Lấy danh sách albums của nghệ sĩ đang đăng nhập
          const albumsResponse = await axios.get(`${API_URL}/api/artist/albums`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (albumsResponse.data && albumsResponse.data.status === 'success') {
            setAlbums(albumsResponse.data.albums || []);
          } else if (albumsResponse.data && albumsResponse.data.success) {
            setAlbums(albumsResponse.data.data || []);
          }
          
          // Lấy danh sách playlists của nghệ sĩ đang đăng nhập
          const playlistsResponse = await axios.get(`${API_URL}/api/artist/playlists`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (playlistsResponse.data && playlistsResponse.data.status === 'success') {
            setPlaylists(playlistsResponse.data.playlists || []);
          } else if (playlistsResponse.data && playlistsResponse.data.success) {
            setPlaylists(playlistsResponse.data.data || []);
          }
          
          // Lấy dữ liệu analytics
          try {
            console.log('Fetching analytics data...');
            const analyticsData = await getArtistAnalytics();
            console.log('Analytics response:', analyticsData);
            if (analyticsData && analyticsData.success) {
              console.log('Analytics data set:', analyticsData.data);
              setAnalytics(analyticsData.data);
            } else {
              console.log('Analytics response invalid format:', analyticsData);
              // Set default analytics để tránh undefined
              setAnalytics({
                streams: 0,
                listeners: 0,
                followers: 0,
                top_tracks: [],
                period_info: 'No data available'
              });
            }
          } catch (analyticsError) {
            console.error('Error fetching analytics:', analyticsError);
            console.error('Analytics error details:', analyticsError.response?.data);
            console.error('Analytics error status:', analyticsError.response?.status);
            console.error('Analytics error message:', analyticsError.message);
            // Set default analytics khi có lỗi
            setAnalytics({
              streams: 0,
              listeners: 0,
              followers: 0,
              top_tracks: [],
              period_info: 'Error loading data'
            });
          }
        } else {
          setError('Không tìm thấy thông tin nghệ sĩ');
        }
      } catch (err) {
        console.error('Error fetching artist data:', err);
        setError(err.response?.data?.message || 'Không thể tải thông tin nghệ sĩ');
      } finally {
        setLoading(false);
      }
    };
    
    fetchArtistData();
  }, [navigate]);

  const handleMenuItemClick = (menuItem) => {
    setActiveMenuItem(menuItem);
    // Cập nhật URL với tab parameter mà không reload trang
                const newUrl = `/artists.Yfitops/dashboard/home?tab=${menuItem}`;
    window.history.pushState(null, '', newUrl);
  };

  return (
    <div className={cx('artist-dashboard-page')}>
      {/* Header Navigation */}
      <header className={cx('header-navigation-wrapper')}>
        {/* User profile section */}
        <div className={cx('header-nav-profile')}>
          <div className={cx('side-menu-icon')}></div>
          <div className={cx('artist-profile')} ref={avatarRef} onClick={handleAvatarClick}>
            <div 
              className={cx('avatar')}
              style={{ backgroundImage: `url(${artistInfo?.profile_image_url || buttonImages.avatar})` }}
            ></div>
            <div className={cx('artist-name')}>{artistInfo?.name || 'Artist'}</div>
            <div className={cx('dropdown-arrow', { active: showDropdown })}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          
          {/* Dropdown Menu */}
          {showDropdown && (
            <div className={cx('dropdown-menu')} ref={dropdownRef}>
              <div className={cx('dropdown-header')}>
                <div className={cx('dropdown-avatar')}>
                  <div className={cx('avatar-circle')}>
                    {(artistInfo?.name || currentUser?.display_name || 'A').charAt(0).toUpperCase()}
                  </div>
                </div>
                <div className={cx('dropdown-user-info')}>
                  <div className={cx('dropdown-user-name')}>
                    {artistInfo?.name || currentUser?.display_name || 'Artist'}
                  </div>
                  <div className={cx('dropdown-user-email')}>
                    {currentUser?.email || 'artist@example.com'}
                  </div>
                </div>
              </div>
              
              <div className={cx('dropdown-divider')}></div>
              
              <div className={cx('dropdown-options')}>
                <div className={cx('dropdown-option')} onClick={handleSettings}>
                  <div className={cx('option-icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 10a2 2 0 100-4 2 2 0 000 4z" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M14 8a6 6 0 11-12 0 6 6 0 0112 0z" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M8 1v2M8 13v2M15 8h-2M3 8H1M13.657 2.343l-1.414 1.414M4.757 10.757l-1.414 1.414M13.657 13.657l-1.414-1.414M4.757 5.243L3.343 3.829" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <span>Settings</span>
                </div>
                
                <div className={cx('dropdown-option')} onClick={handleLogout}>
                  <div className={cx('option-icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M11 2h3a1 1 0 011 1v10a1 1 0 01-1 1h-3M8 12l4-4-4-4M12 8H2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <span>Log out</span>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Artist Dashboard Menu */}
        <div className={cx('artist-dashboard-menu')}>
          <span 
            className={cx('header-menu-item', { active: activeMenuItem === 'home' })}
            onClick={() => handleMenuItemClick('home')}
            data-menu="home"
          >
            Home
          </span>
          <span 
            className={cx('header-menu-item', { active: activeMenuItem === 'music' })}
            onClick={() => handleMenuItemClick('music')}
            data-menu="music"
          >
            Music
          </span>
          <span 
            className={cx('header-menu-item', { active: activeMenuItem === 'audience' })}
            onClick={() => handleMenuItemClick('audience')}
            data-menu="audience"
          >
            Audience
          </span>
          <span 
            className={cx('header-menu-item', { active: activeMenuItem === 'profile' })}
            onClick={() => handleMenuItemClick('profile')}
            data-menu="profile"
          >
            Profile
          </span>
        </div>
      </header>

      {/* Artist Dashboard Content */}
      <div className={cx('artist-dashboard-content')}>
        {loading ? (
          <div className={cx('loading')}>Loading artist data...</div>
        ) : error ? (
          <div className={cx('error')}>
            <p>{error}</p>
            <button onClick={() => navigate('/access-artist')}>Go to Access Artist</button>
          </div>
        ) : (
          <>
            {activeMenuItem === 'home' && <ArtistDashboardHome artistInfo={artistInfo} topTracks={tracks} analytics={analytics} onTabChange={handleMenuItemClick} />}
            {activeMenuItem === 'music' && <MusicContent inArtistDashboard={true} artistTracks={tracks} artistAlbums={albums} artistPlaylists={playlists} />}
            {activeMenuItem === 'audience' && <AudiencePage />}
            {activeMenuItem === 'profile' && <ArtistProfile artistInfo={artistInfo} />}
          </>
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditProfile && (
        <EditProfileModal 
          artistInfo={artistInfo} 
          onClose={closeAllModals}
          onUpdate={(updatedInfo) => {
            setArtistInfo(updatedInfo);
            closeAllModals();
          }}
        />
      )}
    </div>
  );
}

// Edit Profile Modal Component
function EditProfileModal({ artistInfo, onClose, onUpdate }) {
  const cx = classNames.bind(styles);
  const [formData, setFormData] = useState({
    name: artistInfo?.name || '',
    gender: artistInfo?.gender || '',
    birth_date: artistInfo?.birth_date || artistInfo?.date_of_birth || '',
    bio: artistInfo?.bio || ''
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      console.log('Updating artist info:', formData);
      
      // Call API to update artist profile
      const response = await updateArtistProfile(formData);
      
      if (response.success) {
        // Update local state with returned data
        onUpdate(response.data);
        alert('Cập nhật thông tin thành công!');
      } else {
        throw new Error(response.message || 'Cập nhật thất bại');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert(error.message || 'Có lỗi xảy ra khi cập nhật thông tin!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cx('modal-overlay')} onClick={onClose}>
      <div className={cx('edit-profile-modal')} onClick={(e) => e.stopPropagation()}>
        <div className={cx('modal-header')}>
          <h2>Chỉnh sửa thông tin cá nhân</h2>
          <button className={cx('close-btn')} onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <form className={cx('edit-profile-form')} onSubmit={handleSubmit}>
          <div className={cx('form-group')}>
            <label htmlFor="name">Nghệ danh</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Nhập nghệ danh của bạn"
              required
            />
          </div>
          
          <div className={cx('form-group')}>
            <label htmlFor="bio">Tiểu sử</label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleInputChange}
              placeholder="Viết tiểu sử về bản thân và sự nghiệp âm nhạc của bạn..."
              rows={4}
              maxLength={1000}
            />
            <div className={cx('char-count')}>
              {formData.bio.length}/1000 ký tự
            </div>
          </div>
          
          <div className={cx('form-group')}>
            <label htmlFor="gender">Giới tính</label>
            <select
              id="gender"
              name="gender"
              value={formData.gender}
              onChange={handleInputChange}
              required
            >
              <option value="">Chọn giới tính</option>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
              <option value="something else">Khác</option>
            </select>
          </div>
          
          <div className={cx('form-group')}>
            <label htmlFor="birth_date">Ngày sinh</label>
            <input
              type="date"
              id="birth_date"
              name="birth_date"
              value={formData.birth_date}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div className={cx('form-actions')}>
            <button type="button" className={cx('cancel-btn')} onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className={cx('save-btn')} disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ArtistDashboard;