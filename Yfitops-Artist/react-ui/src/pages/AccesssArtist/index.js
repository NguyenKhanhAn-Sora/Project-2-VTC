import React, { useState, useEffect } from 'react';
import styles from './AccesssArtist.module.scss';
import classNames from 'classnames/bind';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faUpload, faSpinner, faUser, faCheck, faTimes } from '@fortawesome/free-solid-svg-icons';
import { submitArtistApplication, verifyArtistProfileUrl, getUserArtistApplications, uploadDemoAudio, canCreateNewApplication, checkNameAvailability, checkEmailAvailability } from '../../services/artistsService';
import { isAuthenticated } from '../../services/authService';
import { API_URL } from '../../services/axiosConfig';

const cx = classNames.bind(styles);

// URL hình ảnh
const spotifyLogoUrl = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Spotify_logo_without_text.svg/1024px-Spotify_logo_without_text.svg.png';

// Các thể loại âm nhạc - sẽ được load từ API
const defaultMusicGenres = [
  'Pop', 'Rock', 'Hip Hop', 'R&B', 'Country', 'Electronic', 'Jazz', 'Classical',
  'Folk', 'Blues', 'Reggae', 'Metal', 'Punk', 'Indie', 'K-Pop', 'V-Pop', 'Ballad', 'Other'
];

function AccesssArtist() {
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState('');
  const [showArtistForm, setShowArtistForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userApplications, setUserApplications] = useState([]);
  const [verifyingUrl, setVerifyingUrl] = useState(false);
  const [canCreateNew, setCanCreateNew] = useState(false);
  const [musicGenres, setMusicGenres] = useState(defaultMusicGenres);
  const [loadingGenres, setLoadingGenres] = useState(false);

  // Form state
  const [artistForm, setArtistForm] = useState({
    fullName: '',
    stageName: '',
    genre: '',
    email: '',
    phone: '',
    social: '',
    agreeTerms: false
  });

  // Name validation states
  const [nameValidation, setNameValidation] = useState({
    fullName: { status: '', message: '', checking: false },
    stageName: { status: '', message: '', checking: false }
  });

  // Email validation state
  const [emailValidation, setEmailValidation] = useState({
    status: '', message: '', checking: false
  });

  // Selected file
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [demoaudioUrl, setDemoaudioUrl] = useState('');

  // Debounce timer for name checking
  const [debounceTimer, setDebounceTimer] = useState(null);

  useEffect(() => {
    // Kiểm tra người dùng đã đăng nhập chưa
    if (!isAuthenticated()) {
      navigate('/login', { state: { from: '/access-artist' } });
      return;
    }

    // Lấy danh sách đơn đăng ký của người dùng
    fetchUserApplications();
    
    // Lấy danh sách genres từ API
    fetchGenres();
  }, [navigate]);

  const fetchUserApplications = async () => {
    try {
      setLoading(true);
      const response = await getUserArtistApplications();
      setUserApplications(response.applications || []);

      // Nếu đã có đơn đăng ký, kiểm tra xem có đang quay lại từ trang artist_applications_claiming không
      if (response.applications && response.applications.length > 0) {
        // Lấy trạng thái của đơn mới nhất
        const latestApplication = response.applications[0];
        const referrer = document.referrer;
        
        // Kiểm tra xem có thể tạo đơn mới hay không
        const canCreate = canCreateNewApplication(response.applications);
        setCanCreateNew(canCreate);
        
        // Nếu không phải đang quay lại từ trang artist_applications_claiming, chuyển hướng đến trang đó
        if (!referrer.includes('artist_applications_claiming')) {
          navigate('/artist_applications_claiming', { 
            state: { 
              application: latestApplication 
            } 
          });
          return;
        }
        
        // Nếu đơn đã được phê duyệt hoặc từ chối và đang quay lại từ trang application, hiển thị thông báo
        if (latestApplication.status === 'approved') {
          // Không hiển thị thông báo nữa - người dùng đã biết từ trang application claiming
        } else if (latestApplication.status === 'rejected') {
          setError('Đơn đăng ký của bạn đã bị từ chối. Bạn có thể gửi đơn đăng ký mới với thông tin chính xác hơn.');
          setCanCreateNew(true);
          
        } else {
          setError('Bạn đã có một đơn đăng ký đang chờ xét duyệt. Vui lòng đợi đến khi đơn được xử lý.');
          setCanCreateNew(false);
        }
      }
    } catch (err) {
      console.error('Error fetching applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGenres = async () => {
    try {
      setLoadingGenres(true);
      const response = await fetch(`${API_URL}/api/genres`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success' && data.genres && data.genres.length > 0) {
        // Chuyển đổi từ object thành array tên genres
        const genreNames = data.genres.map(genre => genre.name);
        setMusicGenres(genreNames);
        console.log('Loaded genres from API:', genreNames);
      } else {
        console.log('No genres found from API, using default genres');
        setMusicGenres(defaultMusicGenres);
      }
    } catch (err) {
      console.error('Error fetching genres:', err);
      console.log('Using default genres due to error');
      setMusicGenres(defaultMusicGenres);
    } finally {
      setLoadingGenres(false);
    }
  };

  // Function to check name availability
  const checkName = async (name, type) => {
    if (!name.trim()) {
      setNameValidation(prev => ({
        ...prev,
        [type === 'full_name' ? 'fullName' : 'stageName']: { status: '', message: '', checking: false }
      }));
      return;
    }

    const fieldName = type === 'full_name' ? 'fullName' : 'stageName';
    
    setNameValidation(prev => ({
      ...prev,
      [fieldName]: { ...prev[fieldName], checking: true }
    }));

    try {
      const result = await checkNameAvailability(name, type);
      
      // Xác định status dựa trên kết quả
      let status = 'error';
      if (result.available) {
        status = result.is_own_name ? 'own' : 'success';
      }
      
      setNameValidation(prev => ({
        ...prev,
        [fieldName]: {
          status: status,
          message: result.message,
          checking: false,
          isOwnName: result.is_own_name || false
        }
      }));
    } catch (error) {
      setNameValidation(prev => ({
        ...prev,
        [fieldName]: {
          status: 'error',
          message: 'Không thể kiểm tra tên, vui lòng thử lại',
          checking: false,
          isOwnName: false
        }
      }));
    }
  };

  // Function to check email availability
  const checkEmail = async (email) => {
    if (!email.trim()) {
      setEmailValidation({ status: '', message: '', checking: false });
      return;
    }

    setEmailValidation(prev => ({ ...prev, checking: true }));

    try {
      const result = await checkEmailAvailability(email);
      
      // Xác định status dựa trên kết quả
      let status = 'error';
      if (result.available) {
        status = result.is_own_email ? 'own' : 'success';
      }
      
      setEmailValidation({
        status: status,
        message: result.message,
        checking: false,
        isOwnEmail: result.is_own_email || false
      });
    } catch (error) {
      setEmailValidation({
        status: 'error',
        message: 'Không thể kiểm tra email, vui lòng thử lại',
        checking: false,
        isOwnEmail: false
      });
    }
  };

  // Debounced name check
  const debouncedNameCheck = (name, type) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      checkName(name, type);
    }, 500);

    setDebounceTimer(timer);
  };

  // Debounced email check
  const debouncedEmailCheck = (email) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      checkEmail(email);
    }, 500);

    setDebounceTimer(timer);
  };

  const handleSearchChange = (e) => {
    setSearchValue(e.target.value);
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchValue.trim()) {
      setError('Vui lòng nhập URL nghệ sĩ để kiểm tra');
      return;
    }

    try {
      setVerifyingUrl(true);
      setError('');

      // Xử lý URL để đảm bảo định dạng đúng
      let formattedUrl = searchValue.trim();
      
      // Loại bỏ phần https:// hoặc http:// nếu có
      formattedUrl = formattedUrl.replace(/^https?:\/\//, '');
      
      console.log('Đang xác thực URL:', formattedUrl);
      const response = await verifyArtistProfileUrl(formattedUrl);
      console.log('Kết quả xác thực:', response);

      if (response.verified) {
        // Lưu thông tin nghệ sĩ vào localStorage để sử dụng ở trang dashboard
        if (response.artist_id) {
          localStorage.setItem('current_artist_id', response.artist_id);
          console.log('Đã lưu artist_id:', response.artist_id);
        }
        
        if (response.name) {
          localStorage.setItem('current_artist_name', response.name);
        }
        
        if (response.profile_image_url) {
          localStorage.setItem('current_artist_image', response.profile_image_url);
        }
        
        // Chuyển hướng đến trang dashboard
        console.log('Chuyển hướng đến trang dashboard');
        navigate(`/artists.Yfitops/dashboard/home`);
      } else {
        setError(response.message || 'URL không hợp lệ hoặc không thuộc về tài khoản của bạn');
      }
    } catch (err) {
      console.error('Lỗi khi xác thực URL:', err);
      let errorMessage = 'Không thể xác thực URL nghệ sĩ';
      
      if (err.response) {
        console.error('Response status:', err.response.status);
        console.error('Response data:', err.response.data);
        
        if (err.response.data && err.response.data.message) {
          errorMessage = err.response.data.message;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setVerifyingUrl(false);
    }
  };

  const handleGoBack = () => {
    if (showArtistForm) {
      setShowArtistForm(false);
    } else {
      navigate(-1);
    }
  };

  const handleShowForm = (e) => {
    e.preventDefault();
    setShowArtistForm(true);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setArtistForm({
      ...artistForm,
      [name]: type === 'checkbox' ? checked : value
    });

    // Trigger validation for different fields
    if (name === 'fullName') {
      debouncedNameCheck(value, 'full_name');
    } else if (name === 'stageName') {
      debouncedNameCheck(value, 'stage_name');
    } else if (name === 'email') {
      debouncedEmailCheck(value);
    }

    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  // Manual name check when user clicks the icon
  const handleManualNameCheck = (fieldName) => {
    const value = artistForm[fieldName];
    const type = fieldName === 'fullName' ? 'full_name' : 'stage_name';
    
    if (value.trim()) {
      checkName(value, type);
    }
  };

  // Manual email check when user clicks the icon
  const handleManualEmailCheck = () => {
    const value = artistForm.email;
    
    if (value.trim()) {
      checkEmail(value);
    }
  };

  const handleFileChange = (e) => {
    setUploadError('');
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      
      // Kiểm tra định dạng file
      const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'];
      if (!validTypes.includes(file.type)) {
        setUploadError('Định dạng file không hỗ trợ. Vui lòng sử dụng MP3, WAV hoặc OGG.');
        return;
      }
      
      // Kiểm tra kích thước file (tối đa 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('File quá lớn. Kích thước tối đa là 10MB.');
        return;
      }
      
      setSelectedFile(file);
      setUploadProgress(0);
      setDemoaudioUrl(''); // Reset URL khi chọn file mới
    }
  };

  // Upload file trực tiếp khi chọn
  const handleFileUpload = async () => {
    if (!selectedFile) {
      setUploadError('Vui lòng chọn file âm nhạc');
      return false;
    }

    try {
      setUploading(true);
      setUploadError('');
      setUploadProgress(0);
      
      console.log('Bắt đầu upload file:', selectedFile.name, selectedFile.size);
      
      // Upload file và theo dõi tiến trình
      const result = await uploadDemoAudio(selectedFile, (progress) => {
        console.log('Upload progress:', progress);
        setUploadProgress(progress);
      });
      
      if (result && result.demoaudio_url) {
        console.log('File uploaded successfully, S3 URL:', result.demoaudio_url);
        setDemoaudioUrl(result.demoaudio_url);
        console.log('Demo audio URL set:', result.demoaudio_url);
        return true;
      } else {
        console.error('Upload response missing demoaudio_url:', result);
        setUploadError('Không thể tải file lên. Vui lòng thử lại.');
        return false;
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError(err.message || 'Lỗi khi tải file lên');
      return false;
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    // Chỉ kiểm tra các trường bắt buộc cơ bản
    const hasRequiredFields = artistForm.fullName && artistForm.email && artistForm.phone && artistForm.genre;
    
    if (!hasRequiredFields) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    // Kiểm tra validation của tên - cho phép submit nếu là tên của chính mình
    if (nameValidation.fullName.status === 'error') {
      setError('Full Name/Artist Name đã được sử dụng, vui lòng chọn tên khác');
      return;
    }

    if (artistForm.stageName && nameValidation.stageName.status === 'error') {
      setError('Stage Name đã được sử dụng, vui lòng chọn tên khác');
      return;
    }

    // Kiểm tra validation của email
    if (emailValidation.status === 'error') {
      setError('Email đã được sử dụng, vui lòng chọn email khác');
      return;
    }

    // Kiểm tra form
    if (!artistForm.agreeTerms) {
      setError('Vui lòng đồng ý với điều khoản và điều kiện');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Luôn upload file nếu có trước, bất kể đã có demoaudioUrl hay chưa
      if (selectedFile) {
        setUploading(true);
        console.log('Đang tải lên file demo trước khi gửi form...');
        const uploadSuccess = await handleFileUpload();
        if (!uploadSuccess) {
          setLoading(false);
          return;
        }
        console.log('File đã được tải lên thành công, URL:', demoaudioUrl);
      }

      // Tạo object dữ liệu để gửi
      const postData = {
        fullName: artistForm.fullName,
        stageName: artistForm.stageName,
        genre: artistForm.genre,
        email: artistForm.email,
        phone: artistForm.phone,
        social: artistForm.social,
      };
      
      // Thêm URL của file đã upload
      if (demoaudioUrl) {
        console.log('Thêm demoaudioUrl vào dữ liệu gửi:', demoaudioUrl);
        postData.demoaudioUrl = demoaudioUrl;
      }

      console.log('Dữ liệu trước khi gửi:', postData);

      // Gọi API đăng ký nghệ sĩ
      const response = await submitArtistApplication(postData);
      console.log('Phản hồi từ server:', response);

      // Reset form
      setArtistForm({
        fullName: '',
        stageName: '',
        genre: '',
        email: '',
        phone: '',
        social: '',
        agreeTerms: false
      });
      setSelectedFile(null);
      setUploadProgress(0);
      setDemoaudioUrl('');

      // Sau khi gửi thành công, chuyển hướng đến trang hiển thị kết quả
      navigate('/artist_applications_claiming', { state: { application: response.application, justSubmitted: true } });

    } catch (err) {
      console.error('Form submission error:', err);
      setError(err.message || 'Có lỗi khi gửi đơn đăng ký');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className={cx('container')}>
      <div className={cx('header')}>
        <div className={cx('logoContainer')}>
          <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className={cx('logo')}>
            <circle cx="80" cy="80" r="56" stroke="#a78bfa" fill='none' strokeWidth="10"/>
            <circle cx="80" cy="80" r="20" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
            <circle cx="80" cy="80" r="9" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
            <path d="M138 80 
                  A58 58 0 0 0 117 118
                  L110 111
                  M110 111 
                  L94 95
                  M110 111
                  L110 117
                  " stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="110" cy="111" r="4" fill="none" stroke="#a78bfa" strokeWidth="5"/>
          </svg>
          <span className={cx('logoText')}>forArtists</span>
        </div>
      </div>

      <div className={cx('content')}>
        {error && (
          <div className={cx('simpleErrorMessage')}>
            {error}
          </div>
        )}
        {success && <div className={cx('successMessage')}>{success}</div>}

        {loading && !uploading && (
          <div className={cx('loadingIndicator')}>
            <FontAwesomeIcon icon={faSpinner} spin />
            <span>Đang xử lý...</span>
          </div>
        )}

        {!showArtistForm ? (
          <>
            <h1 className={cx('title')}>What profile are you claiming?</h1>

            <p className={cx('subtitle')}>
              Only claim 1 profile at a time and wait until you get access before claiming another.
            </p>

            <div className={cx('searchSection')}>
              <label htmlFor="artistSearch" className={cx('searchLabel')}>
                Search artists or paste a Spotify artist URI
              </label>

              <div className={cx('searchContainer')}>
                <form onSubmit={handleSearch}>
                  <div className={cx('searchInputWrapper')}>
                    <FontAwesomeIcon icon={faSearch} className={cx('searchIcon')} />
                    <input
                      type="text"
                      id="artistSearch"
                      className={cx('searchInput')}
                                                              placeholder="Ví dụ: yfitops.online/artist/profile/..."
                      value={searchValue}
                      onChange={handleSearchChange}
                    />
                    <button
                      type="submit"
                      className={cx('searchButton')}
                      disabled={verifyingUrl || !searchValue.trim()}
                    >
                      {verifyingUrl ? <FontAwesomeIcon icon={faSpinner} spin /> : 'Verify'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className={cx('additionalLinks')}>
              <Link to="#" className={cx('link')} onClick={handleShowForm}>Music not yet live on yfitops?</Link>
            </div>

            <button className={cx('goBackButton')} onClick={handleGoBack}>
              Go back
            </button>
          </>
        ) : (
          <>
            <h1 className={cx('formTitle')}>Register as an Artist</h1>

            <form className={cx('artistForm')} onSubmit={handleFormSubmit}>
              {/* Thông tin nghệ sĩ */}
              <div className={cx('formSection')}>
                <h2 className={cx('sectionTitle')}>Artist Information</h2>

                <div className={cx('formGroup')}>
                  <label htmlFor="fullName">Full Name / Artist Name *</label>
                  <div className={cx('inputWrapper', {
                    'success': nameValidation.fullName.status === 'success',
                    'own': nameValidation.fullName.status === 'own',
                    'error': nameValidation.fullName.status === 'error',
                    'checking': nameValidation.fullName.checking
                  })}>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      value={artistForm.fullName}
                      onChange={handleInputChange}
                      required
                      className={cx('formInput')}
                    />
                    <button
                      type="button"
                      className={cx('checkButton')}
                      onClick={() => handleManualNameCheck('fullName')}
                      disabled={!artistForm.fullName.trim() || nameValidation.fullName.checking}
                      title="Kiểm tra tên có sẵn"
                    >
                      {nameValidation.fullName.checking ? (
                        <FontAwesomeIcon icon={faSpinner} spin />
                      ) : nameValidation.fullName.status === 'success' ? (
                        <FontAwesomeIcon icon={faCheck} />
                      ) : nameValidation.fullName.status === 'own' ? (
                        <FontAwesomeIcon icon={faUser} style={{ color: '#3b82f6' }} />
                      ) : nameValidation.fullName.status === 'error' ? (
                        <FontAwesomeIcon icon={faTimes} />
                      ) : (
                        <FontAwesomeIcon icon={faUser} />
                      )}
                    </button>
                  </div>
                  {nameValidation.fullName.message && (
                    <div className={cx('validationMessage', nameValidation.fullName.status)}>
                      {nameValidation.fullName.message}
                    </div>
                  )}
                </div>

                <div className={cx('formGroup')}>
                  <label htmlFor="stageName">Stage Name (if applicable)</label>
                  <div className={cx('inputWrapper', {
                    'success': nameValidation.stageName.status === 'success',
                    'own': nameValidation.stageName.status === 'own',
                    'error': nameValidation.stageName.status === 'error',
                    'checking': nameValidation.stageName.checking
                  })}>
                    <input
                      type="text"
                      id="stageName"
                      name="stageName"
                      value={artistForm.stageName}
                      onChange={handleInputChange}
                      className={cx('formInput')}
                    />
                    <button
                      type="button"
                      className={cx('checkButton')}
                      onClick={() => handleManualNameCheck('stageName')}
                      disabled={!artistForm.stageName.trim() || nameValidation.stageName.checking}
                      title="Kiểm tra tên có sẵn"
                    >
                      {nameValidation.stageName.checking ? (
                        <FontAwesomeIcon icon={faSpinner} spin />
                      ) : nameValidation.stageName.status === 'success' ? (
                        <FontAwesomeIcon icon={faCheck} />
                      ) : nameValidation.stageName.status === 'own' ? (
                        <FontAwesomeIcon icon={faUser} style={{ color: '#3b82f6' }} />
                      ) : nameValidation.stageName.status === 'error' ? (
                        <FontAwesomeIcon icon={faTimes} />
                      ) : (
                        <FontAwesomeIcon icon={faUser} />
                      )}
                    </button>
                  </div>
                  {nameValidation.stageName.message && (
                    <div className={cx('validationMessage', nameValidation.stageName.status)}>
                      {nameValidation.stageName.message}
                    </div>
                  )}
                </div>

                <div className={cx('formGroup')}>
                  <label htmlFor="genre">Music Genre *</label>
                  <select
                    id="genre"
                    name="genre"
                    value={artistForm.genre}
                    onChange={handleInputChange}
                    required
                    className={cx('formSelect')}
                    disabled={loadingGenres}
                  >
                    <option value="">
                      {loadingGenres ? 'Đang tải thể loại...' : 'Select a genre'}
                    </option>
                    {musicGenres.map((genre, index) => (
                      <option key={index} value={genre}>{genre}</option>
                    ))}
                  </select>
                  {loadingGenres && (
                    <div className={cx('validationMessage', 'info')}>
                      <FontAwesomeIcon icon={faSpinner} spin /> Đang tải danh sách thể loại từ cơ sở dữ liệu...
                    </div>
                  )}
                </div>
              </div>

              {/* Thông tin liên hệ */}
              <div className={cx('formSection')}>
                <h2 className={cx('sectionTitle')}>Contact Information</h2>

                <div className={cx('formGroup')}>
                  <label htmlFor="email">Email *</label>
                  <div className={cx('inputWrapper', {
                    'success': emailValidation.status === 'success',
                    'own': emailValidation.status === 'own',
                    'error': emailValidation.status === 'error',
                    'checking': emailValidation.checking
                  })}>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={artistForm.email}
                      onChange={handleInputChange}
                      required
                      className={cx('formInput')}
                    />
                    <button
                      type="button"
                      className={cx('checkButton')}
                      onClick={handleManualEmailCheck}
                      disabled={!artistForm.email.trim() || emailValidation.checking}
                      title="Kiểm tra email có sẵn"
                    >
                      {emailValidation.checking ? (
                        <FontAwesomeIcon icon={faSpinner} spin />
                      ) : emailValidation.status === 'success' ? (
                        <FontAwesomeIcon icon={faCheck} />
                      ) : emailValidation.status === 'own' ? (
                        <FontAwesomeIcon icon={faUser} style={{ color: '#3b82f6' }} />
                      ) : emailValidation.status === 'error' ? (
                        <FontAwesomeIcon icon={faTimes} />
                      ) : (
                        <FontAwesomeIcon icon={faUser} />
                      )}
                    </button>
                  </div>
                  {emailValidation.message && (
                    <div className={cx('validationMessage', emailValidation.status)}>
                      {emailValidation.message}
                    </div>
                  )}
                </div>

                <div className={cx('formGroup')}>
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={artistForm.phone}
                    onChange={handleInputChange}
                    required
                    className={cx('formInput')}
                  />
                </div>

                <div className={cx('formGroup')}>
                  <label htmlFor="social">Social Media Links</label>
                  <textarea
                    id="social"
                    name="social"
                    value={artistForm.social}
                    onChange={handleInputChange}
                    placeholder="Instagram, Facebook, YouTube, etc."
                    className={cx('formTextarea')}
                  />
                </div>
              </div>

              {/* Nội dung âm nhạc */}
              <div className={cx('formSection')}>
                <h2 className={cx('sectionTitle')}>Music Content</h2>

                <div className={cx('formGroup')}>
                  <label>Upload Song / Demo</label>
                  <div className={cx('fileUploadContainer')}>
                    <input
                      type="file"
                      id="musicFile"
                      accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg"
                      onChange={handleFileChange}
                      className={cx('fileInput')}
                    />
                    <label htmlFor="musicFile" className={cx('fileUploadButton')}>
                      <FontAwesomeIcon icon={faUpload} className={cx('uploadIcon')} />
                      {selectedFile ? selectedFile.name : 'Choose a file'}
                    </label>
                    
                    {uploadError && (
                      <div className={cx('uploadError')}>{uploadError}</div>
                    )}
                    
                    {selectedFile && !demoaudioUrl && (
                      <button 
                        type="button" 
                        className={cx('uploadButton')}
                        onClick={handleFileUpload}
                        disabled={uploading}
                      >
                        {uploading ? (
                          <span>Uploading... <FontAwesomeIcon icon={faSpinner} spin /></span>
                        ) : (
                          'Upload Now'
                        )}
                      </button>
                    )}
                    
                    {uploading && (
                      <div className={cx('uploadProgress')}>
                        <div className={cx('progressBar')} style={{ width: `${uploadProgress}%` }}></div>
                        <span className={cx('progressText')}>{uploadProgress}%</span>
                      </div>
                    )}
                    
                    {demoaudioUrl && (
                      <div className={cx('uploadSuccess')}>
                        <span className={cx('successText')}>Upload successful!</span>
                        <audio controls src={demoaudioUrl} className={cx('previewPlayer')} />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Điều khoản & xác nhận */}
              <div className={cx('formSection')}>
                <h2 className={cx('sectionTitle')}>Terms & Confirmation</h2>

                <div className={cx('checkboxGroup')}>
                  <input
                    type="checkbox"
                    id="agreeTerms"
                    name="agreeTerms"
                    checked={artistForm.agreeTerms}
                    onChange={handleInputChange}
                    required
                  />
                  <label htmlFor="agreeTerms">
                    I confirm that all information provided is accurate and I have the rights to distribute this music.
                  </label>
                </div>
              </div>

              <div className={cx('formButtons')}>
                <button type="button" className={cx('cancelButton')} onClick={handleGoBack}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={cx('submitButton')}
                  disabled={loading || uploading}
                >
                  {loading ? <FontAwesomeIcon icon={faSpinner} spin /> : 'Submit Application'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default AccesssArtist; 