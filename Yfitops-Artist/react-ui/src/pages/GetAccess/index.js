import React, { useState } from 'react';
import styles from './GetAccess.module.scss';
import classNames from 'classnames/bind';
import { Link, useNavigate } from 'react-router-dom';
import ClaimArtistProfile from '../ClaimArtist';

const cx = classNames.bind(styles);

// URL trực tiếp cho hình ảnh
const spotifyLogoUrl = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Spotify_logo_without_text.svg/1024px-Spotify_logo_without_text.svg.png';
const artistIconUrl = 'https://mrkt.spotifycdn.com/artists-spotify-com/_next/static/images/artist-f639614fd322accf0dd0fc36e74851e0.png';

function GetAccessPage() {
  const [showClaimProfile, setShowClaimProfile] = useState(false);
  const [userRole, setUserRole] = useState('');
  
  const handleRoleSelect = (role) => {
    setUserRole(role);
    setShowClaimProfile(true);
  };
  
  if (showClaimProfile) {
    return <ClaimArtistProfile role={userRole} />;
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
        <div className={cx('loginSection')}>
          <span className={cx('loginText')}>Already part of a team?</span>
          <Link to="/login" className={cx('loginButton')}>Login</Link>
        </div>
      </div>
      
      <div className={cx('content')}>
        <h1 className={cx('title')}>Get access to Spotify for Artists</h1>
        <p className={cx('subtitle')}>Join thousands of artists who've already claimed their profile.</p>
        
        <div className={cx('roleOptions')}>
          <button 
            className={cx('roleButton', 'artistOnly')}
            onClick={() => handleRoleSelect('artist')}
          >
            <img src={artistIconUrl} alt="Artist" className={cx('roleIcon')} />
            <span className={cx('roleText')}>I'm an Artist</span>
            <p className={cx('roleDescription')}>Get insights into your music, connect with fans, and grow your career</p>
          </button>
        </div>
        
        <div className={cx('additionalLinks')}>
          <a href="#" className={cx('link')}>If your team already exists, ask an admin for access.</a>
          <a href="#" className={cx('link')}>Need help getting started?</a>
        </div>
      </div>
    </div>
  );
}

export default GetAccessPage; 