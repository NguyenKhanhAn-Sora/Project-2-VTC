import { useState, useEffect, useRef } from 'react';
import styles from './UploadTrack.module.scss';
import classNames from 'classnames/bind';
import { uploadTrack } from '../../services/trackService';
import axiosInstance from '../../services/axiosConfig';
import { getCurrentUser } from '../../services/authService';
import { getCurrentArtistInfo } from '../../services/authService';
import { useNavigate } from 'react-router-dom';

const cx = classNames.bind(styles);

// Các thể loại âm nhạc - Cập nhật với đầy đủ các thể loại
const musicGenres = [
  'Pop', 'Rock', 'Hip Hop', 'R&B', 'Country', 'Electronic', 'Jazz', 'Classical',
  'Folk', 'Blues', 'Reggae', 'Metal', 'Punk', 'Indie', 'K-Pop', 'V-Pop', 'Ballad'
];

function UploadTrack() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    isrc: '',
    explicit: false,
    file: null,
    trackimage: null,
    duration: 0,
    genres: [], // Thay đổi từ genre string thành genres array
  });
  const [featuredArtists, setFeaturedArtists] = useState([]);
  const [artistList, setArtistList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [artistInfo, setArtistInfo] = useState(null);
  const [isAutoIsrc, setIsAutoIsrc] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [genreOptions, setGenreOptions] = useState([]);
  const [acceptPolicy, setAcceptPolicy] = useState(false);
  const [isProfileComplete, setIsProfileComplete] = useState(true);
  
  // Danh sách thể loại mặc định
  const defaultGenres = [
    { genre_id: '1', name: 'Pop' },
    { genre_id: '2', name: 'Rock' },
    { genre_id: '3', name: 'Hip Hop' },
    { genre_id: '4', name: 'R&B' },
    { genre_id: '5', name: 'Country' },
    { genre_id: '6', name: 'Electronic' },
    { genre_id: '7', name: 'Jazz' },
    { genre_id: '8', name: 'Classical' },
    { genre_id: '9', name: 'Folk' },
    { genre_id: '10', name: 'Blues' },
    { genre_id: '11', name: 'Reggae' },
    { genre_id: '12', name: 'Metal' },
    { genre_id: '13', name: 'Punk' },
    { genre_id: '14', name: 'Indie' },
    { genre_id: '15', name: 'K-Pop' },
    { genre_id: '16', name: 'V-Pop' },
    { genre_id: '17', name: 'Ballad' }
  ];

  // Lấy thông tin người dùng đang đăng nhập và thông tin nghệ sĩ khi component mount
  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
    
    // Kiểm tra quyền nghệ sĩ
    if (user && (!user.role || user.role !== 'artist')) {
      setError('Bạn cần có quyền nghệ sĩ để tải lên bài hát.');
    }
    
    const fetchArtistInfo = async () => {
      try {
        const response = await getCurrentArtistInfo();
        if (response.success) {
          setArtistInfo(response.artist);
          
          // Kiểm tra ảnh profile
          const hasProfileImage = response.artist.profile_image_url && 
            !response.artist.profile_image_url.includes('default') &&
            !response.artist.profile_image_url.includes('placeholder');
            
          const hasHeaderImage = response.artist.header_image_url && 
            !response.artist.header_image_url.includes('default') &&
            !response.artist.header_image_url.includes('placeholder');
            
          setIsProfileComplete(hasProfileImage && hasHeaderImage);
        }
      } catch (error) {
        console.error('Lỗi khi lấy thông tin nghệ sĩ:', error);
      }
    };

    if (user) {
      fetchArtistInfo();
    }
  }, []);

  // Fetch genres data when component mounts
  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const response = await axiosInstance.get('/genres');
        console.log('Genres API response:', response.data);
        
        // Kiểm tra nếu có dữ liệu genres trong response
        if (response.data.genres && Array.isArray(response.data.genres) && response.data.genres.length > 0) {
          setGenreOptions(response.data.genres);
          console.log('Đã tải thành công', response.data.genres.length, 'thể loại');
        } else if (response.data.status === 'success' && response.data.genres && response.data.genres.length > 0) {
          setGenreOptions(response.data.genres);
          console.log('Đã tải thành công', response.data.genres.length, 'thể loại (qua status)');
        } else {
          console.error('API trả về danh sách rỗng, sử dụng danh sách mặc định');
          setGenreOptions(defaultGenres);
          
          // Thử gọi API test-genres
          try {
            const testResponse = await axiosInstance.get('/test-genres');
            console.log('Test Genres API response:', testResponse.data);
            if (testResponse.data.genres && Array.isArray(testResponse.data.genres) && testResponse.data.genres.length > 0) {
              setGenreOptions(testResponse.data.genres);
              console.log('Đã tải thành công từ test API:', testResponse.data.genres.length, 'thể loại');
            }
          } catch (testError) {
            console.error('Lỗi khi gọi test API:', testError);
          }
        }
      } catch (error) {
        console.error('Không thể lấy danh sách thể loại từ API, sử dụng danh sách mặc định:', error);
        setGenreOptions(defaultGenres);
      }
    };

    fetchGenres();
  }, []);

  // Tải danh sách tất cả nghệ sĩ
  useEffect(() => {
    const fetchArtists = async () => {
      try {
        const response = await axiosInstance.get('/artists');
        if (response.data.status === 'success') {
          setArtistList(response.data.artists);
        }
      } catch (error) {
        console.error('Không thể lấy danh sách nghệ sĩ:', error);
      }
    };

    fetchArtists();
  }, []);

  // Tự động tạo mã ISRC
  const generateISRC = () => {
    // VN-XXX-YY-NNNNN
    // VN: mã quốc gia Việt Nam
            // XXX: mã công ty phát hành (ví dụ: YFT cho Yfitops Lite)
    // YY: 2 số cuối của năm hiện tại
    // NNNNN: số thứ tự ngẫu nhiên 5 chữ số
    const currentYear = new Date().getFullYear().toString().slice(-2);
    const randomDigits = Math.floor(10000 + Math.random() * 90000).toString();
    return `VN-SPT-${currentYear}-${randomDigits}`;
  };

  // Tạo mã ISRC khi có thông tin nghệ sĩ và tiêu đề
  useEffect(() => {
    if (isAutoIsrc && form.title && currentUser) {
      setForm(prev => ({ ...prev, isrc: generateISRC() }));
    }
  }, [form.title, currentUser, isAutoIsrc]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (name === 'acceptPolicy') {
      setAcceptPolicy(checked);
    } else if (type === 'checkbox') {
      setForm({ ...form, [name]: checked });
    } else if (type === 'file') {
      if (name === 'file') {
        const file = files[0];
        if (file) {
          // Reset error message when user selects new file
          setError('');
          setForm({ ...form, file });
          
          // Tự động tính thời lượng của file âm thanh
          const audio = new Audio();
          audio.src = URL.createObjectURL(file);
          audio.onloadedmetadata = () => {
            setForm(prev => ({
              ...prev,
              duration: Math.round(audio.duration)
            }));
          };
          audio.onerror = () => {
            setError('Không thể đọc thông tin file. Vui lòng thử lại với file khác.');
            setForm(prev => ({ ...prev, duration: 0 }));
          };
        }
      } else if (name === 'trackimage') {
        const imageFile = files[0];
        if (imageFile) {
          // Kiểm tra định dạng ảnh
          const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
          if (allowedTypes.includes(imageFile.type)) {
            setForm({ ...form, trackimage: imageFile });
          } else {
            setError('Định dạng ảnh không được hỗ trợ. Vui lòng dùng JPEG, PNG, GIF hoặc WEBP.');
          }
        }
      }
    } else if (name === 'genres') {
      // Xử lý multiple select cho genres
      const selectedOptions = Array.from(e.target.selectedOptions);
      const selectedGenres = selectedOptions.map(option => option.value);
      setForm({ ...form, genres: selectedGenres });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  // Thêm hàm xóa ảnh
  const handleRemoveImage = () => {
    setForm({ ...form, trackimage: null });
    // Reset file input
    const imageInput = document.querySelector('input[name="trackimage"]');
    if (imageInput) imageInput.value = '';
  };

  // Thêm nghệ sĩ tham gia
  const handleAddFeaturedArtist = () => {
    // Kiểm tra xem user hiện tại có quyền nghệ sĩ không
    if (!currentUser?.role || currentUser.role !== 'artist') {
      setError('Bạn cần có quyền nghệ sĩ để thêm nghệ sĩ tham gia.');
      return;
    }
    setError(''); // Xóa thông báo lỗi nếu có
    setFeaturedArtists([...featuredArtists, { artist_id: '', role: 'featured' }]);
  };

  // Xóa nghệ sĩ tham gia
  const handleRemoveFeaturedArtist = (index) => {
    const updatedArtists = [...featuredArtists];
    updatedArtists.splice(index, 1);
    setFeaturedArtists(updatedArtists);
  };

  // Cập nhật thông tin nghệ sĩ tham gia
  const handleFeaturedArtistChange = (index, field, value) => {
    const updatedArtists = [...featuredArtists];
    updatedArtists[index][field] = value;
    setFeaturedArtists(updatedArtists);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!acceptPolicy) {
      setError('Bạn cần đồng ý với điều khoản để tiếp tục.');
      return;
    }

    // Kiểm tra profile trước khi upload
    if (!isProfileComplete) {
      setError(<>
        Bạn cần cập nhật ảnh đại diện và ảnh bìa trong trang{' '}
        <span 
          className={cx('profile-link')} 
          onClick={() => navigate('/artists.Yfitops/dashboard/home?tab=profile')}
        >
          profile
        </span>{' '}
        trước khi tải lên bài hát.
      </>);
      return;
    }

    setLoading(true);
    setUploadProgress(0);
    
    // Validate cơ bản
    if (!form.title) {
      setError('Vui lòng nhập tiêu đề bài hát.');
      setLoading(false);
      return;
    }
    
    if (!form.file) {
      setError('Vui lòng chọn file nhạc.');
      setLoading(false);
      return;
    }
    
    // Kiểm tra xem đã có thông tin nghệ sĩ chưa
    if (!currentUser?.role || currentUser.role !== 'artist') {
      setError('Bạn cần có quyền nghệ sĩ để tải lên bài hát.');
      setLoading(false);
      return;
    }

    try {
      // Log thông tin form trước khi gửi
      console.log('Form data before upload:', {
        ...form,
        file: form.file ? form.file.name : null,
        trackimage: form.trackimage ? form.trackimage.name : null
      });
      
      // Debug genres data
      console.log('Genres debug info:', {
        form_genres: form.genres,
        genres_type: typeof form.genres,
        genres_length: form.genres ? form.genres.length : 0,
        genres_array: Array.isArray(form.genres),
        genreOptions_count: genreOptions.length,
        available_genres: genreOptions.slice(0, 3) // Show first 3 for debug
      });
      
      const onUploadProgress = (progressEvent) => {
        const percentCompleted = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
        setUploadProgress(percentCompleted);
      };

      // Gửi form và featuredArtists
      const uploadResult = await uploadTrack(form, featuredArtists, onUploadProgress);
      setSuccess('Tải lên thành công!');
      
      // Upload thành công, không cần cập nhật context
      
      setForm({
        title: '',
        isrc: '',
        explicit: false,
        file: null,
        trackimage: null,
        duration: 0,
        genres: [],
      });
      setFeaturedArtists([]);
      // Reset file input
      document.querySelector('input[type="file"][name="file"]').value = '';
      const imageInput = document.querySelector('input[type="file"][name="trackimage"]');
      if (imageInput) imageInput.value = '';
      setUploadProgress(0);
      
      // Tự động chuyển về trang Artist Dashboard với tab Music sau 2 giây
      setTimeout(() => {
                        navigate('/artists.Yfitops/dashboard/home?tab=music');
      }, 2000);
    } catch (err) {
      console.error("Lỗi upload:", err);
      
      // Kiểm tra lỗi liên quan đến role
      if (err.message && err.message.includes('quyền nghệ sĩ')) {
        setError('Tài khoản của bạn chưa được cấp quyền nghệ sĩ. Vui lòng liên hệ quản trị viên.');
      } 
      // Kiểm tra lỗi liên quan đến thông tin nghệ sĩ
      else if (err.message && err.message.includes('artist_id')) {
        setError('Không tìm thấy thông tin nghệ sĩ liên kết với tài khoản của bạn.');
      }
      // Hiển thị thông báo lỗi chi tiết từ server nếu có
      else if (err.response && err.response.data && err.response.data.message) {
        const errorMsg = err.response.data.message;
        
        // Xử lý lỗi quyền truy cập file cụ thể
        if (errorMsg.includes('Permission denied') || errorMsg.includes('Failed to open stream')) {
          setError('Lỗi quyền truy cập: Hệ thống không thể lưu file. Vui lòng liên hệ quản trị viên.');
        } else {
          setError(`Lỗi: ${errorMsg}`);
        }
      } else {
        setError(err.message || 'Lỗi khi tải lên. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cx('upload-track-container')}>
      <h2>Đăng nhạc mới</h2>
      
      {/* Hiển thị thông báo khi không có quyền nghệ sĩ */}
      {(!currentUser?.role || currentUser.role !== 'artist') && (
        <div className={cx('permission-alert')}>
          <div className={cx('alert-icon')}>⚠️</div>
          <div className={cx('alert-content')}>
            <h3>Bạn chưa có quyền nghệ sĩ</h3>
            <p>Để tải lên và quản lý bài hát, bạn cần được cấp quyền nghệ sĩ. Vui lòng liên hệ quản trị viên hoặc gửi đơn đăng ký trở thành nghệ sĩ.</p>
          </div>
        </div>
      )}
      
      {/* Hiển thị thông tin nghệ sĩ đang đăng nhập */}
      <div className={cx('artist-info')}>
        <h3>Đăng tải với tư cách:</h3>
        <div className={cx('artist-card')}>
          <div className={cx('artist-image')}>
            {artistInfo?.profile_image_url ? (
              <img src={artistInfo.profile_image_url} alt={artistInfo.name} />
            ) : (
              <div className={cx('placeholder-image')}>
                {currentUser?.name?.charAt(0) || currentUser?.username?.charAt(0) || '?'}
              </div>
            )}
          </div>
          <div className={cx('artist-details')}>
            <div className={cx('artist-name')}>
              {artistInfo?.name || currentUser?.name || currentUser?.username || 'Nghệ sĩ'}
            </div>
            {artistInfo?.verified && <div className={cx('verified-badge')}>✓ Đã xác minh</div>}
          </div>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className={cx('upload-form')}>
        {/* Thêm subtitle cho form */}
        <p className={cx('subtitle')}>Upload your music and share it with the world</p>
        
        <div className={cx('form-group', 'title-group')}>
          <label className={cx('title-label')}>
            Tiêu đề bài hát
            <span className={cx('required-asterisk')}>*</span>
          </label>
          <input 
            type="text"
            name="title" 
            value={form.title} 
            onChange={handleChange}
            placeholder="Nhập tên bài hát của bạn..."
          />
        </div>
        
        <div className={cx('form-group')}>
          <div className={cx('isrc-container')}>
            <label>Mã ISRC</label>
          </div>
          <input 
            name="isrc" 
            value={form.isrc} 
            onChange={handleChange} 
            placeholder="VN-XXX-YY-NNNNN"
            pattern="[A-Z]{2}-[A-Z0-9]{3}-[0-9]{2}-[0-9]{5}"
            title="Định dạng ISRC: CC-XXX-YY-NNNNN (VN-XXX-YY-NNNNN)"
            disabled={isAutoIsrc}
          />
          <div className={cx('auto-generate-note')}>Mã ISRC sẽ được tự động tạo</div>
        </div>
        <div className={cx('form-group')}>
          <label>
            <input type="checkbox" name="explicit" checked={form.explicit} onChange={handleChange} /> Explicit
          </label>
        </div>
        <div className={cx('form-group')}>
          <label>File nhạc *</label>
          <input 
            name="file" 
            type="file" 
            accept="audio/*" 
            onChange={handleChange}
          />
          <div className={cx('file-formats')}>
            Hỗ trợ các định dạng: MP3, WAV, AAC, OGG, FLAC, ...
          </div>
          {form.duration > 0 && (
            <div className={cx('duration-info')}>
              Thời lượng: {Math.floor(form.duration / 60)}:{String(form.duration % 60).padStart(2, '0')}
            </div>
          )}
        </div>
        
        <div className={cx('form-group')}>
          <label>Hình ảnh track</label>
          <input 
            type="file" 
            name="trackimage"
            onChange={handleChange} 
            accept="image/jpeg,image/png,image/gif,image/webp" 
          />
          <div className={cx('file-info')}>
            Hỗ trợ: JPEG, PNG, GIF, WEBP
          </div>
          
          {form.trackimage && (
            <div className={cx('image-preview')}>
              <img 
                src={URL.createObjectURL(form.trackimage)} 
                alt="Track preview" 
                className={cx('track-image-preview')} 
              />
              <button 
                type="button" 
                onClick={handleRemoveImage} 
                className={cx('remove-image')}
              >
                Xóa ảnh
              </button>
            </div>
          )}
        </div>
        
        <div className={cx('form-group', 'genre-group')}>
          <label className={cx('genre-label')}>
            Thể loại nhạc
            <span className={cx('required-asterisk')}>*</span>
          </label>
          <select 
            name="genres" 
            value={form.genres} 
            onChange={handleChange}
            className={cx('genres-select')}
            required
            multiple
          >
            {genreOptions.length > 0 ? 
              genreOptions.map((genre) => (
                <option key={genre.genre_id} value={genre.name}>{genre.name}</option>
              ))
              :
              musicGenres.map((genre, index) => (
                <option key={index} value={genre}>{genre}</option>
              ))
            }
          </select>
          <div className={cx('genres-info')}>
            Giữ Ctrl (hoặc Cmd trên Mac) và click để chọn nhiều thể loại nhạc
            {genreOptions.length > 0 && (
              <span style={{color: '#8B5CF6', marginLeft: '8px'}}>
                ({genreOptions.length} thể loại có sẵn)
              </span>
            )}
          </div>
          
          {form.genres.length > 0 && (
            <div className={cx('selected-genres')}>
              <strong>Đã chọn: </strong>
              {form.genres.map((genre, index) => (
                <span key={index} className={cx('genre-tag')}>
                  {genre}
                </span>
              ))}
            </div>
          )}
        </div>
        
        <div className={cx('form-group')}>
          <label>Nghệ sĩ tham gia (Featured Artists)</label>
          <div className={cx('featured-artists-container')}>
            {featuredArtists.map((artist, index) => (
              <div key={index} className={cx('featured-artist-item')}>
                <div className={cx('featured-artist-select')}>
                  <select
                    value={artist.artist_id}
                    onChange={(e) => handleFeaturedArtistChange(index, 'artist_id', e.target.value)}
                  >
                    <option value="">-- Chọn nghệ sĩ --</option>
                    {artistList.map(a => (
                      <option key={a.artist_id} value={a.artist_id}>
                        {a.name} {a.verified ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                  
                  <select
                    value={artist.role}
                    onChange={(e) => handleFeaturedArtistChange(index, 'role', e.target.value)}
                  >
                    <option value="featured">Featured</option>
                    <option value="producer">Producer</option>
                    <option value="writer">Writer</option>
                  </select>
                </div>
                
                <button 
                  type="button" 
                  onClick={() => handleRemoveFeaturedArtist(index)}
                  className={cx('remove-artist-btn')}
                >
                  Xóa
                </button>
              </div>
            ))}
            
            <button 
              type="button" 
              onClick={handleAddFeaturedArtist}
              className={cx('add-artist-btn')}
            >
              Thêm nghệ sĩ tham gia
            </button>
          </div>
        </div>
        
        {/* Policy Checkbox */}
        <div className={cx('policy-checkbox')}>
          <input
            type="checkbox"
            id="acceptPolicy"
            name="acceptPolicy"
            checked={acceptPolicy}
            onChange={handleChange}
          />
          <label htmlFor="acceptPolicy">
            Tôi đồng ý với các điều khoản và điều kiện của Yfitops
          </label>
        </div>
        
        {error && <div className={cx('error')}>{error}</div>}
        {success && <div className={cx('success')}>{success}</div>}
        
        {loading && uploadProgress >= 0 && (
          <div className={cx('progress-container')}>
            <div className={cx('progress-bar')} style={{ width: `${Math.min(uploadProgress, 100)}%` }}></div>
            <div className={cx('progress-text')}>Đang tải lên... {Math.min(uploadProgress, 100)}%</div>
          </div>
        )}
        
        <button
          type="submit"
          className={cx('submit-button')}
          disabled={loading}
        >
          {loading ? 'Đang tải lên...' : 'Tải lên'}
        </button>
      </form>
    </div>
  );
}

export default UploadTrack; 