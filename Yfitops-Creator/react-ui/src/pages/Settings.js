import React, { useState, useEffect } from 'react';
import './Settings.css';
import { FaCrown, FaUser, FaLock, FaCheck } from 'react-icons/fa';

const Settings = () => {
    const [userInfo, setUserInfo] = useState({
        display_name: '',
        email: '',
        account_type: 'free',
        profile_image_url: ''
    });

    useEffect(() => {
        // Lấy thông tin user từ localStorage hoặc API
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            const userData = JSON.parse(storedUser);
            setUserInfo(userData);
        }
    }, []);

    const handleEditProfile = () => {
        // Placeholder cho chức năng edit profile
        console.log('Edit Profile clicked');
    };

    const handleChangePassword = () => {
        // Placeholder cho chức năng change password
        console.log('Change Password clicked');
    };

    return (
        <div className="settings-container">
            <div className="settings-header">
                <h1>Settings</h1>
                <p>Manage your account preferences and settings</p>
            </div>

            {/* Current Plan Section */}
            <div className="settings-section">
                <div className="plan-card">
                    <div className="plan-header">
                        <div className="plan-icon">
                            {userInfo.account_type === 'premium' ? (
                                <FaCrown className="crown-icon" />
                            ) : (
                                <FaUser className="user-icon" />
                            )}
                        </div>
                        <div className="plan-info">
                            <h2>Current Plan</h2>
                            <div className="plan-type">
                                <span className={`plan-badge ${userInfo.account_type}`}>
                                    {userInfo.account_type === 'premium' ? 'Premium' : 'Free'}
                                </span>
                                {userInfo.account_type === 'premium' && (
                                    <FaCheck className="check-icon" />
                                )}
                            </div>
                        </div>
                    </div>
                    
                    <div className="plan-features">
                        {userInfo.account_type === 'premium' ? (
                            <div className="features-list">
                                <div className="feature-item">
                                    <FaCheck className="feature-check" />
                                    <span>Ad-free music listening</span>
                                </div>
                                <div className="feature-item">
                                    <FaCheck className="feature-check" />
                                    <span>Unlimited downloads</span>
                                </div>
                                <div className="feature-item">
                                    <FaCheck className="feature-check" />
                                    <span>High quality audio</span>
                                </div>
                                <div className="feature-item">
                                    <FaCheck className="feature-check" />
                                    <span>Offline listening</span>
                                </div>
                            </div>
                        ) : (
                            <div className="features-list">
                                <div className="feature-item free">
                                    <span>Limited features</span>
                                </div>
                                <div className="feature-item free">
                                    <span>Ads between songs</span>
                                </div>
                                <div className="upgrade-prompt">
                                    <p>Upgrade to Premium for the full experience!</p>
                                    <button className="upgrade-btn">Upgrade Now</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Account Management Section */}
            <div className="settings-section">
                <h3>Account Management</h3>
                <div className="account-actions">
                    <div className="action-card" onClick={handleEditProfile}>
                        <div className="action-icon">
                            <FaUser />
                        </div>
                        <div className="action-content">
                            <h4>Edit Profile</h4>
                            <p>Update your personal information, display name, and profile picture</p>
                        </div>
                        <div className="action-arrow">→</div>
                    </div>

                    <div className="action-card" onClick={handleChangePassword}>
                        <div className="action-icon">
                            <FaLock />
                        </div>
                        <div className="action-content">
                            <h4>Change Password</h4>
                            <p>Update your password to keep your account secure</p>
                        </div>
                        <div className="action-arrow">→</div>
                    </div>
                </div>
            </div>

            {/* User Info Display */}
            <div className="settings-section">
                <h3>Account Information</h3>
                <div className="user-info-card">
                    <div className="user-avatar">
                        {userInfo.profile_image_url ? (
                            <img src={userInfo.profile_image_url} alt="Profile" />
                        ) : (
                            <div className="avatar-placeholder">
                                <FaUser />
                            </div>
                        )}
                    </div>
                    <div className="user-details">
                        <div className="detail-row">
                            <span className="detail-label">Display Name:</span>
                            <span className="detail-value">{userInfo.display_name || 'Not set'}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Email:</span>
                            <span className="detail-value">{userInfo.email}</span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Account Type:</span>
                            <span className={`detail-value ${userInfo.account_type}`}>
                                {userInfo.account_type}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
