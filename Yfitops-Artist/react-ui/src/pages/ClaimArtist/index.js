import React, { useState, useEffect } from 'react';
import styles from './ClaimArtist.module.scss';
import classNames from 'classnames/bind';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../../services/axiosConfig';
import { isAuthenticated, getCurrentUser } from '../../services/authService';

const cx = classNames.bind(styles);

// URL hình ảnh
const spotifyLogoUrl = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Spotify_logo_without_text.svg/1024px-Spotify_logo_without_text.svg.png';

function ClaimArtistProfile({ role }) {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Kiểm tra trạng thái đăng nhập khi component được render
  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);
      try {
        // Kiểm tra xem user đã đăng nhập hay chưa
        if (isAuthenticated()) {
          // Lấy thông tin người dùng từ localstorage
          const currentUser = getCurrentUser();
          
          // Nếu có thông tin người dùng, sử dụng ngay
          if (currentUser) {
            setUser(currentUser);
            setIsLoggedIn(true);
          } else {
            // Nếu không có thông tin, gọi API để lấy
            try {
              const response = await axiosInstance.get('/user');
              if (response.data) {
                setUser(response.data);
                setIsLoggedIn(true);
                // Cập nhật lại thông tin user trong localStorage
                localStorage.setItem('user', JSON.stringify(response.data));
              }
            } catch (error) {
              console.error('Lỗi khi lấy thông tin user:', error);
              // Nếu có lỗi (token hết hạn, không hợp lệ), chuyển hướng đến trang login
              navigate('/login');
            }
          }
        } else {
          // Nếu chưa đăng nhập, chuyển hướng đến trang login
          navigate('/login');
        }
      } catch (error) {
        console.error('Lỗi khi kiểm tra đăng nhập:', error);
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, [navigate]);
  
  const handleContinue = () => {
    // Chuyển hướng đến trang AccesssArtist
    navigate('/access-artist');
  };
  
  const handleNext = () => {
    // Chuyển hướng đến trang AccesssArtist
    navigate('/access-artist');
  };
  
  const handleGoBack = () => {
    navigate(-1);
  };
  
  const handleChangeAccount = () => {
    // Xóa thông tin đăng nhập và chuyển hướng đến trang login
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Hiển thị loading khi đang kiểm tra đăng nhập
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
        <div className={cx('claimContent')}>
          <p>Đang tải...</p>
        </div>
      </div>
    );
  }

  // Trạng thái đã đăng nhập - hiển thị thông tin tài khoản
  if (isLoggedIn && user) {
    // Lấy chữ cái đầu tiên của tên người dùng hoặc email
    const firstLetter = user.display_name ? user.display_name.charAt(0).toUpperCase() : 
                       (user.email ? user.email.charAt(0).toUpperCase() : 'U');
    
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
        
        <div className={cx('claimContent')}>
          <h1 className={cx('claimTitle')}>Is this the right Spotify account?</h1>
          
          <p className={cx('claimDescription')}>
            You'll use this to log in to Spotify for Artists.
          </p>
          
          <div className={cx('accountCard')}>
            <div className={cx('userAvatar')}>{firstLetter}</div>
            <div className={cx('userEmail')}>{user.email}</div>
            <div className={cx('userName')}>{user.display_name || user.username || 'Spotify User'}</div>
            <a className={cx('changeAccountLink')} onClick={handleChangeAccount}>Change account</a>
          </div>
          
          <div className={cx('buttonContainer')}>
            <button className={cx('goBackButton')} onClick={handleGoBack}>
              Go back
            </button>
            <button className={cx('nextButton')} onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  // Trạng thái mặc định (mặc dù sẽ không hiển thị vì sẽ chuyển hướng đến login)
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
      
      <div className={cx('claimContent')}>
        <h1 className={cx('claimTitle')}>Claim an artist profile</h1>
        
        <p className={cx('claimDescription')}>
          If you already have music on Spotify, you can get access to stats, pitch tracks to 
          our editors, and more.
        </p>
        
        <button className={cx('continueButton')} onClick={handleContinue}>
          Continue
        </button>
        
        <div className={cx('claimLinks')}>
          <Link to="#" className={cx('claimLink')}>Music not yet live on Spotify?</Link>
          <Link to="#" className={cx('claimLink')}>Are you part of a label team?</Link>
        </div>
      </div>
    </div>
  );
}

export default ClaimArtistProfile; 