import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitArtistApplication, getMyArtistApplications } from '../../services/artistsService';
import { useAuth } from '../../context/AuthContext';
import styles from './ClaimArtist.module.scss';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMusic, faCheck, faSpinner, faTimes, faExclamationCircle, faCheckCircle } from '@fortawesome/free-solid-svg-icons';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

function ClaimArtist() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    stageName: '',
    genre: '',
    email: '',
    phone: '',
    social: '',
    musicLink: '',
    agreeTerms: false
  });
  const [musicFile, setMusicFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [existingApplications, setExistingApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/claim-artist' } });
      return;
    }

    // Cập nhật email từ user hiện tại
    if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: user.display_name || '',
        email: user.email || ''
      }));
    }

    // Kiểm tra xem người dùng đã có đơn đăng ký nào trước đó không
    const checkExistingApplications = async () => {
      try {
        const applications = await getMyArtistApplications();
        setExistingApplications(applications || []);
        setLoadingApplications(false);
      } catch (error) {
        console.error('Lỗi khi lấy đơn đăng ký:', error);
        setLoadingApplications(false);
      }
    };

    checkExistingApplications();
  }, [isAuthenticated, user, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB
        setError('File âm nhạc không được vượt quá 10MB');
        return;
      }
      setMusicFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    if (!formData.agreeTerms) {
      setError('Bạn cần đồng ý với các điều khoản để tiếp tục');
      return;
    }

    try {
      setLoading(true);
      
      // Tạo object submit data với file
      const submitData = {
        ...formData,
        musicFile: musicFile
      };

      const response = await submitArtistApplication(submitData);
      
      setSuccess(response.message || 'Gửi đơn đăng ký thành công! Chúng tôi sẽ xem xét và phản hồi sớm.');
      setLoading(false);
      
      // Cập nhật danh sách đơn đăng ký
      setExistingApplications(prev => [response.application, ...prev]);
      
      // Reset form
      setFormData({
        fullName: '',
        stageName: '',
        genre: '',
        email: '',
        phone: '',
        social: '',
        musicLink: '',
        agreeTerms: false
      });
      setMusicFile(null);
      
      // Cuộn lên đầu trang
      window.scrollTo(0, 0);
      
    } catch (error) {
      setLoading(false);
      const errorMessage = error.message || 'Đã xảy ra lỗi khi gửi đơn đăng ký';
      setError(errorMessage);
      console.error('Lỗi khi gửi đơn đăng ký:', error);
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Đang chờ duyệt';
      case 'approved':
        return 'Đã duyệt';
      case 'rejected':
        return 'Đã từ chối';
      default:
        return 'Không xác định';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <FontAwesomeIcon icon={faSpinner} className={cx('spin')} />;
      case 'approved':
        return <FontAwesomeIcon icon={faCheckCircle} className={cx('approved')} />;
      case 'rejected':
        return <FontAwesomeIcon icon={faExclamationCircle} className={cx('rejected')} />;
      default:
        return null;
    }
  };

  // Kiểm tra xem có đơn đăng ký đang chờ duyệt không
  const hasPendingApplication = existingApplications.some(app => app.status === 'pending');

  return (
    <div className={cx('container')}>
      <div className={cx('header')}>
        <h1 className={cx('title')}>Đăng ký trở thành nghệ sĩ</h1>
        <p className={cx('subtitle')}>
          Đăng ký để chia sẻ âm nhạc của bạn với hàng triệu người dùng trên Spotify
        </p>
      </div>

      {loadingApplications ? (
        <div className={cx('loading')}>
          <FontAwesomeIcon icon={faSpinner} className={cx('spin')} />
          <p>Đang tải...</p>
        </div>
      ) : (
        <>
          {existingApplications.length > 0 && (
            <div className={cx('applicationsList')}>
              <h2 className={cx('applicationsTitle')}>Đơn đăng ký của bạn</h2>
              
              {existingApplications.map((app) => (
                <div 
                  key={app.application_id} 
                  className={cx('applicationCard', {
                    pending: app.status === 'pending',
                    approved: app.status === 'approved',
                    rejected: app.status === 'rejected'
                  })}
                >
                  <div className={cx('applicationHeader')}>
                    <div className={cx('applicationStatus')}>
                      {getStatusIcon(app.status)}
                      <span>{getStatusLabel(app.status)}</span>
                    </div>
                    <div className={cx('applicationDate')}>
                      Ngày đăng ký: {new Date(app.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  
                  <div className={cx('applicationBody')}>
                    <div className={cx('applicationDetail')}>
                      <span className={cx('label')}>Họ tên:</span>
                      <span>{app.full_name}</span>
                    </div>
                    <div className={cx('applicationDetail')}>
                      <span className={cx('label')}>Nghệ danh:</span>
                      <span>{app.stage_name || '—'}</span>
                    </div>
                    <div className={cx('applicationDetail')}>
                      <span className={cx('label')}>Thể loại:</span>
                      <span>{app.genre}</span>
                    </div>
                    
                    {app.status === 'approved' && (
                      <div className={cx('approvedMessage')}>
                        <FontAwesomeIcon icon={faCheck} />
                        <span>Đơn đăng ký của bạn đã được duyệt. Bạn giờ đây là nghệ sĩ trên Spotify!</span>
                      </div>
                    )}
                    
                    {app.status === 'rejected' && app.admin_notes && (
                      <div className={cx('rejectionReason')}>
                        <FontAwesomeIcon icon={faTimes} />
                        <span>Lý do từ chối: {app.admin_notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {hasPendingApplication ? (
            <div className={cx('pendingNotice')}>
              <FontAwesomeIcon icon={faSpinner} className={cx('spin')} />
              <h2>Bạn đã có đơn đăng ký đang chờ duyệt</h2>
              <p>Vui lòng đợi cho đến khi đơn của bạn được xem xét. Chúng tôi sẽ thông báo cho bạn khi có kết quả.</p>
            </div>
          ) : (
            <div className={cx('formContainer')}>
              {error && (
                <div className={cx('errorAlert')}>
                  <FontAwesomeIcon icon={faExclamationCircle} />
                  <span>{error}</span>
                </div>
              )}
              
              {success && (
                <div className={cx('successAlert')}>
                  <FontAwesomeIcon icon={faCheckCircle} />
                  <span>{success}</span>
                </div>
              )}
              
              <form onSubmit={handleSubmit} className={cx('form')}>
                <div className={cx('formGroup')}>
                  <label htmlFor="fullName">Họ tên đầy đủ *</label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    placeholder="Nhập họ tên đầy đủ của bạn"
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="stageName">Nghệ danh (nếu có)</label>
                  <input
                    type="text"
                    id="stageName"
                    name="stageName"
                    value={formData.stageName}
                    onChange={handleChange}
                    placeholder="Nhập nghệ danh của bạn"
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="genre">Thể loại nhạc *</label>
                  <input
                    type="text"
                    id="genre"
                    name="genre"
                    value={formData.genre}
                    onChange={handleChange}
                    required
                    placeholder="Ví dụ: Pop, Rock, R&B, Hip Hop..."
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="email">Email *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Nhập địa chỉ email của bạn"
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="phone">Số điện thoại *</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    placeholder="Nhập số điện thoại của bạn"
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="social">Liên kết mạng xã hội</label>
                  <textarea
                    id="social"
                    name="social"
                    value={formData.social}
                    onChange={handleChange}
                    placeholder="Instagram, Facebook, YouTube, TikTok..."
                    rows="3"
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="musicLink">Liên kết âm nhạc hiện tại</label>
                  <input
                    type="url"
                    id="musicLink"
                    name="musicLink"
                    value={formData.musicLink}
                    onChange={handleChange}
                    placeholder="SoundCloud, YouTube, Spotify..."
                  />
                </div>
                
                <div className={cx('formGroup')}>
                  <label htmlFor="musicFile">Upload bài hát demo (tùy chọn)</label>
                  <input
                    type="file"
                    id="musicFile"
                    accept="audio/*"
                    onChange={handleFileChange}
                  />
                  {musicFile && (
                    <p className={cx('fileInfo')}>
                      Đã chọn: {musicFile.name} ({(musicFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>
                
                <div className={cx('formGroup', 'checkboxGroup')}>
                  <label className={cx('checkboxLabel')}>
                    <input
                      type="checkbox"
                      name="agreeTerms"
                      checked={formData.agreeTerms}
                      onChange={handleChange}
                      required
                    />
                    <span className={cx('checkmark')}></span>
                    Tôi đồng ý với các điều khoản và điều kiện của Spotify for Artists
                  </label>
                </div>
                
                <button 
                  type="submit" 
                  className={cx('submitButton')}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className={cx('spin')} />
                      Đang gửi...
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faMusic} />
                      Gửi đơn đăng ký
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ClaimArtist; 