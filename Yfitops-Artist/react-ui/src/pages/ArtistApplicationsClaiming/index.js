import React, { useEffect, useState } from 'react';
import styles from './ArtistApplicationsClaiming.module.scss';
import classNames from 'classnames/bind';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner, faCheckCircle, faTimesCircle, faExclamationCircle, faChevronLeft, faSync } from '@fortawesome/free-solid-svg-icons';
import { getUserArtistApplications } from '../../services/artistsService';
import { isAuthenticated } from '../../services/authService';

const cx = classNames.bind(styles);

function ArtistApplicationsClaiming() {
  const navigate = useNavigate();
  const location = useLocation();
  const [application, setApplication] = useState(location.state?.application || null);
  const [justSubmitted, setJustSubmitted] = useState(location.state?.justSubmitted || false);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    // Kiểm tra người dùng đã đăng nhập chưa
    if (!isAuthenticated()) {
      navigate('/login', { state: { from: '/artist_applications_claiming' } });
      return;
    }

    // Lấy thông tin đơn đăng ký
    fetchApplications();

    // Thiết lập interval để tự động cập nhật trạng thái mỗi 30 giây
    const refreshInterval = setInterval(() => {
      refreshApplications();
    }, 30000);

    // Cleanup interval khi component unmount
    return () => clearInterval(refreshInterval);
  }, [navigate]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await getUserArtistApplications();
      
      if (response && response.applications && response.applications.length > 0) {
        setApplications(response.applications);
        
        // Nếu không có application từ state, dùng application mới nhất
        if (!application && response.applications.length > 0) {
          setApplication(response.applications[0]);
        } else if (application) {
          // Cập nhật thông tin application nếu đã có
          const updatedApp = response.applications.find(app => 
            app.application_id === application.application_id
          );
          if (updatedApp) {
            setApplication(updatedApp);
          }
        }
      } else {
        // Không có đơn đăng ký, quay về trang AccessArtist
        navigate('/access-artist');
      }
      
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Error fetching applications:', err);
      setError('Không thể tải thông tin đơn đăng ký. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const refreshApplications = async () => {
    try {
      setRefreshing(true);
      const response = await getUserArtistApplications();
      
      if (response && response.applications && response.applications.length > 0) {
        setApplications(response.applications);
        
        // Cập nhật application hiện tại nếu có
        if (application) {
          const updatedApp = response.applications.find(app => 
            app.application_id === application.application_id
          );
          if (updatedApp) {
            // Chỉ cập nhật nếu có sự thay đổi về trạng thái
            if (updatedApp.status !== application.status) {
              console.log('Trạng thái đơn đăng ký đã thay đổi:', updatedApp.status);
              setApplication(updatedApp);
            }
          }
        }
      }
      
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Error refreshing applications:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleBackToClaimPage = () => {
    // Sử dụng window.location.href thay vì navigate để đảm bảo trang được tải lại
    window.location.href = '/access-artist';
  };

  const handleManualRefresh = () => {
    refreshApplications();
  };

  // Render icon trạng thái
  const renderStatusIcon = (status) => {
    switch(status) {
      case 'pending':
        return <FontAwesomeIcon icon={faExclamationCircle} className={cx('status-icon', 'pending')} />;
      case 'approved':
        return <FontAwesomeIcon icon={faCheckCircle} className={cx('status-icon', 'approved')} />;
      case 'rejected':
        return <FontAwesomeIcon icon={faTimesCircle} className={cx('status-icon', 'rejected')} />;
      default:
        return null;
    }
  };

  // Render thông báo trạng thái
  const renderStatusMessage = (status, adminNotes) => {
    switch(status) {
      case 'pending':
        return (
          <div className={cx('status-message', 'pending')}>
            <h3>Đơn đăng ký của bạn đang được xem xét</h3>
            <p>Chúng tôi đang xem xét thông tin bạn đã cung cấp. Quá trình này có thể mất vài ngày.</p>
            <p>Chúng tôi sẽ thông báo cho bạn qua email khi có kết quả.</p>
          </div>
        );
      case 'approved':
        return (
          <div className={cx('status-message', 'approved')}>
            <h3>Đơn đăng ký của bạn đã được phê duyệt!</h3>
            <p>Chúc mừng! Bạn đã được cấp quyền truy cập vào tài khoản Spotify for Artists.</p>
            <p>Bạn có thể đăng nhập và bắt đầu quản lý hồ sơ nghệ sĩ của mình.</p>
            {application.artist_profile_url && (
              <div className={cx('profile-url')}>
                <p>URL hồ sơ nghệ sĩ của bạn là:</p>
                <div className={cx('url-box')}>
                  <span className={cx('url-text')}>{application.artist_profile_url}</span>
                  <button
                    className={cx('copy-url-button')}
                    onClick={() => {
                      navigator.clipboard.writeText(application.artist_profile_url);
                      alert('Yfitops: Đã sao chép URL vào clipboard!');
                    }}
                  >
                    Sao chép
                  </button>
                </div>
                <p className={cx('url-info')}>
                  <strong>Hướng dẫn sử dụng:</strong> Truy cập vào trang <Link to="/access-artist">Access Artist</Link>, 
                  nhập URL này vào ô tìm kiếm và nhấn nút "Verify" để truy cập vào trang quản lý nghệ sĩ của bạn.
                </p>
              </div>
            )}
          </div>
        );
      case 'rejected':
        return (
          <div className={cx('status-message', 'rejected')}>
            <h3>Đơn đăng ký của bạn đã bị từ chối</h3>
            <p>Rất tiếc, đơn đăng ký của bạn đã không được phê duyệt.</p>
            {adminNotes && (
              <div className={cx('admin-notes')}>
                <p><strong>Lý do từ chối:</strong></p>
                <p>{adminNotes}</p>
              </div>
            )}
            <p>Bạn có thể gửi đơn đăng ký mới với thông tin chính xác hơn.</p>
          </div>
        );
      default:
        return null;
    }
  };

  if (loading) {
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
          <div className={cx('loading')}>
            <FontAwesomeIcon icon={faSpinner} spin className={cx('spinner')} />
            <p>Đang tải thông tin đơn đăng ký...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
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
          <div className={cx('error-container')}>
            <p className={cx('error-message')}>{error}</p>
            <button className={cx('back-button')} onClick={handleBackToClaimPage}>
              <FontAwesomeIcon icon={faChevronLeft} className={cx('back-icon')} />
              Quay lại trang xác nhận
            </button>
          </div>
        </div>
      </div>
    );
  }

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
        {justSubmitted && (
          <div className={cx('success-message')}>
            <h2>Đơn đăng ký đã được gửi thành công!</h2>
            <p>Chúng tôi sẽ xem xét thông tin của bạn và phản hồi qua email.</p>
          </div>
        )}

        <div className={cx('application-container')}>
          <h1 className={cx('page-title')}>Thông tin đơn đăng ký nghệ sĩ</h1>

          {application && (
            <div className={cx('application-details')}>
              <div className={cx('application-header')}>
                <div className={cx('artist-name')}>
                  <h2>{application.stage_name || application.full_name}</h2>
                  <span className={cx('application-date')}>
                    Ngày đăng ký: {new Date(application.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className={cx('application-status', application.status)}>
                  {renderStatusIcon(application.status)}
                  <span>
                    {application.status === 'pending' ? 'Đang chờ xét duyệt' :
                     application.status === 'approved' ? 'Đã được chấp nhận' : 'Đã bị từ chối'}
                  </span>
                </div>
              </div>

              <div className={cx('refresh-container')}>
                <button 
                  className={cx('refresh-button')} 
                  onClick={handleManualRefresh}
                  disabled={refreshing}
                >
                  <FontAwesomeIcon icon={faSync} spin={refreshing} />
                  {refreshing ? 'Đang cập nhật...' : 'Cập nhật trạng thái'}
                </button>
                <span className={cx('last-refresh')}>
                  Cập nhật lần cuối: {lastRefresh.toLocaleTimeString()}
                </span>
              </div>

              <div className={cx('status-container')}>
                {renderStatusMessage(application.status, application.admin_notes)}
              </div>

              <div className={cx('application-info')}>
                <h3>Thông tin đơn đăng ký</h3>
                
                <div className={cx('info-grid')}>
                  <div className={cx('info-item')}>
                    <label>Họ và tên:</label>
                    <span>{application.full_name}</span>
                  </div>
                  
                  {application.stage_name && (
                    <div className={cx('info-item')}>
                      <label>Tên nghệ danh:</label>
                      <span>{application.stage_name}</span>
                    </div>
                  )}
                  
                  <div className={cx('info-item')}>
                    <label>Thể loại:</label>
                    <span>{application.genre}</span>
                  </div>
                  
                  <div className={cx('info-item')}>
                    <label>Email:</label>
                    <span>{application.email}</span>
                  </div>
                  
                  <div className={cx('info-item')}>
                    <label>Số điện thoại:</label>
                    <span>{application.phone}</span>
                  </div>
                  
                  {application.social_media && (
                    <div className={cx('info-item', 'full-width')}>
                      <label>Mạng xã hội:</label>
                      <span>{application.social_media}</span>
                    </div>
                  )}
                </div>

                {application.demoaudio_url && (
                  <div className={cx('demo-audio')}>
                    <h3>File nhạc demo</h3>
                    <audio controls src={application.demoaudio_url} className={cx('audio-player')} />
                    <a 
                      href={application.demoaudio_url} 
                      download 
                      className={cx('download-link')}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Tải xuống
                    </a>
                  </div>
                )}
              </div>

              <div className={cx('actions')}>
                <button 
                  className={cx('back-button')} 
                  onClick={handleBackToClaimPage}
                >
                  <FontAwesomeIcon icon={faChevronLeft} className={cx('back-icon')} />
                  Quay lại trang xác nhận
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ArtistApplicationsClaiming; 