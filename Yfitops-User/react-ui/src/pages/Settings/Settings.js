import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import styles from './Settings.module.scss';
import PayPalCheckout from '../../components/PayPalCheckout/PayPalCheckout';
import PaymentSuccessNotification from '../../components/PaymentSuccessNotification/PaymentSuccessNotification';
import PaymentService from '../../services/paymentService';

const Settings = () => {
    const { userId } = useParams();
    const location = useLocation();
    const [userInfo, setUserInfo] = useState({
        display_name: '',
        email: '',
        account_type: 'free',
        profile_image_url: '',
        created_at: ''
    });
    const [showPayPal, setShowPayPal] = useState(false);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [showSuccessNotification, setShowSuccessNotification] = useState(false);
    
    useEffect(() => {
        // Debug: Kiểm tra tất cả các key trong localStorage
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
        }
        
        // Thử các key có thể có - đặt 'user' lên đầu vì đó là key đúng
        const possibleKeys = ['user'];
        let userData = null;
        let usedKey = null;
        
        for (const key of possibleKeys) {
            const data = localStorage.getItem(key);
            if (data) {
                userData = data;
                usedKey = key;
                break;
            }
        }
        
        if (userData) {
            try {
                const parsedData = JSON.parse(userData);
                
                // Đảm bảo set đúng dữ liệu
                const newUserInfo = {
                    display_name: parsedData.display_name || '',
                    email: parsedData.email || '',
                    account_type: parsedData.account_type || 'free',
                    profile_image_url: parsedData.profile_image_url || '',
                    created_at: parsedData.created_at || '',
                    user_id: parsedData.user_id || '',
                    country: parsedData.country || '',
                    gender: parsedData.gender || ''
                };
                
                setUserInfo(newUserInfo);
                
                // Verify state was set (this will show in next render)
                setTimeout(() => {
                }, 100);
                
            } catch (error) {
                console.error('❌ Error parsing userData from localStorage:', error);
            }
        } else {
            console.log('❌ No userData found in localStorage');
        }
    }, []);

    // Auto-show PayPal modal if navigated from "Upgrade to Premium" link
    useEffect(() => {
        if (location.state?.showPayPalModal && userInfo.account_type?.toLowerCase() !== 'premium') {
            const timer = setTimeout(() => {
                setShowPayPal(true);
            }, 1000); // Show PayPal modal after 1 second

            return () => clearTimeout(timer);
        }
    }, [location.state, userInfo.account_type]);

    const formatDate = (dateString) => {
        console.log('formatDate called with:', dateString);
        
        if (!dateString) {
            console.log('No date string provided');
            return 'Unknown';
        }
        
        try {
            const date = new Date(dateString);
            console.log('Date object created:', date);
            
            // Kiểm tra xem date có hợp lệ không
            if (isNaN(date.getTime())) {
                console.log('Invalid date:', dateString);
                return 'Unknown';
            }
            
            // Format theo kiểu đẹp hơn
            const options = {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            };
            
            const formattedDate = date.toLocaleDateString('en-US', options);
            console.log('Formatted date:', formattedDate);
            return formattedDate;
        } catch (error) {
            console.error('Error formatting date:', error);
            return 'Unknown';
        }
    };

    // Hàm để tìm ngày tạo tài khoản từ nhiều trường có thể có
    const getMemberSinceDate = (userInfo) => {
        // Thử tất cả các trường ngày có thể có
        const possibleDateFields = [
            userInfo.created_at,
            userInfo.createdAt,
            userInfo.joinedAt,
            userInfo.registration_date,
            userInfo.date_created,
            userInfo.member_since,
            userInfo.joined_date
        ];

        // Tìm trường đầu tiên có dữ liệu hợp lệ
        for (const dateField of possibleDateFields) {
            if (dateField && dateField !== 'Unknown') {
                const formattedDate = formatDate(dateField);
                if (formattedDate !== 'Unknown') {
                    return formattedDate;
                }
            }
        }

        // Nếu không tìm thấy ngày nào, trả về fallback
        return 'Recently';
    };

    // Xử lý khi click nút Upgrade to Premium
    const handleUpgradeClick = () => {
        setShowPayPal(true);
    };    // Xử lý khi thanh toán PayPal thành công
    const handlePaymentSuccess = async (paymentData) => {
        try {
            setPaymentLoading(true);
            console.log('Payment successful:', paymentData);

            // Gọi API backend để xử lý thanh toán
            const response = await PaymentService.processPayPalPayment(paymentData);

            if (response.status === 'success') {
                // Cập nhật user info trong state
                setUserInfo(prev => ({
                    ...prev,
                    account_type: 'premium'
                }));

                // Cập nhật localStorage
                const userData = localStorage.getItem('user');
                if (userData) {
                    const parsedData = JSON.parse(userData);
                    parsedData.account_type = 'premium';
                    localStorage.setItem('user', JSON.stringify(parsedData));
                }

                setPaymentSuccess(true);
                setShowPayPal(false);

                // Hiển thị thông báo countdown thay vì timeout đơn giản
                setShowSuccessNotification(true);
            }
        } catch (error) {            console.error('Error processing payment:', error);
            alert('Payment processing failed. Please try again.');
        } finally {
            setPaymentLoading(false);
        }
    };

    // Xử lý khi có lỗi thanh toán
    const handlePaymentError = (error) => {
        console.error('Payment error:', error);
        setShowPayPal(false);
        alert('Payment failed. Please try again.');
    };

    // Xử lý khi cancel thanh toán
    const handlePaymentCancel = () => {
        console.log('Payment cancelled');
        setShowPayPal(false);
    };

    const CrownIcon = () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 16L3 4L7.5 8L12 4L16.5 8L21 4L19 16H5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M5 16H19V20H5V16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const UserIcon = () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const LockIcon = () => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="12" cy="16" r="1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const EditIcon = () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M18.5 2.50023C18.8978 2.1024 19.4374 1.87891 20 1.87891C20.5626 1.87891 21.1022 2.1024 21.5 2.50023C21.8978 2.89805 22.1213 3.43762 22.1213 4.00023C22.1213 4.56284 21.8978 5.1024 21.5 5.50023L12 15.0002L8 16.0002L9 12.0002L18.5 2.50023Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const ShieldIcon = () => (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    return (
        <div className={styles.settingsContainer}>
            <div className={styles.settingsHeader}>
                <h1>Settings</h1>
                <p>Manage your account settings and preferences</p>
            </div>

            <div className={styles.settingsContent}>
                {/* Current Plan Section */}
                <div className={styles.planSection}>
                    <div className={styles.planHeader}>
                        <div className={styles.planIcon}>
                            <CrownIcon />
                        </div>
                        <div className={styles.planInfo}>
                            <h2>Current Plan</h2>
                            <p>Manage your subscription</p>
                        </div>
                    </div>
                    
                    <div className={styles.planCard}>
                        <div className={styles.planDetails}>
                            <div className={styles.planType}>
                                <span className={`${styles.planBadge} ${userInfo.account_type === 'premium' ? styles.premium : styles.free}`}>
                                    {userInfo.account_type === 'premium' ? 'Premium' : 'Free'}
                                </span>
                                <h3>{userInfo.account_type === 'premium' ? 'Yfitops Premium' : 'Yfitops Free'}</h3>
                            </div>
                            <div className={styles.planFeatures}>
                                {userInfo.account_type === 'premium' ? (
                                    <ul>
                                        <li>Offline downloads</li>
                                        <li>High quality audio</li>
                                    </ul>
                                ) : (
                                    <ul>
                                        <li>Medium quality audio</li>
                                        <li>Online streaming only</li>
                                    </ul>
                                )}
                            </div>
                            {userInfo.account_type === 'free' && (
                                <div className={styles.upgradeSection}>
                                    <button 
                                        className={styles.upgradeBtn}
                                        onClick={handleUpgradeClick}
                                        disabled={paymentLoading}
                                    >
                                        {paymentLoading ? 'Processing...' : 'Upgrade to Premium'}
                                    </button>
                                </div>
                            )}
                            {userInfo.account_type === 'premium' && (
                                <div className={styles.premiumActive}>
                                    <div className={styles.premiumBadge}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                        Active Premium Subscription
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className={styles.planVisual}>
                            <div className={`${styles.planIllustration} ${userInfo.account_type === 'premium' ? styles.premiumIllustration : styles.freeIllustration}`}>
                                <CrownIcon />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Account Settings */}
                <div className={styles.settingsGrid}>
                    {/* Edit Profile Section */}
                    <div className={styles.settingCard}>
                        <div className={styles.cardHeader}>
                            <div className={styles.cardIcon}>
                                <UserIcon />
                            </div>
                            <div className={styles.cardInfo}>
                                <h3>Edit Profile</h3>
                                <p>Update your personal information</p>
                            </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                            <div className={styles.profilePreview}>
                                <div className={styles.avatarSection}>
                                    {userInfo.profile_image_url ? (
                                        <img src={userInfo.profile_image_url} alt="Profile" className={styles.avatar} />
                                    ) : (
                                        <div className={styles.avatarPlaceholder}>
                                            <UserIcon />
                                        </div>
                                    )}
                                </div>
                                <div className={styles.userDetails}>
                                    <h4>{userInfo.display_name || 'User Name'}</h4>
                                    <p>{userInfo.email || 'No email provided'}</p>
                                    <span className={styles.memberSince}>
                                        Member since {getMemberSinceDate(userInfo)}
                                    </span>
                                </div>
                            </div>
                            
                            <Link to={`/settings/editprofile/${userInfo.user_id || userId}`} className={styles.actionBtn}>
                                <EditIcon />
                                Edit Profile
                            </Link>
                        </div>
                    </div>

                    {/* Change Password Section */}
                    <div className={styles.settingCard}>
                        <div className={styles.cardHeader}>
                            <div className={styles.cardIcon}>
                                <LockIcon />
                            </div>
                            <div className={styles.cardInfo}>
                                <h3>Change Password</h3>
                                <p>Update your account security</p>
                            </div>
                        </div>
                        
                        <div className={styles.cardContent}>
                            <div className={styles.securityInfo}>
                                <div className={styles.securityIcon}>
                                    <ShieldIcon />
                                </div>
                                <div className={styles.securityText}>
                                    <h4>Keep your account secure</h4>
                                    <p>Regular password updates help protect your account from unauthorized access.</p>
                                </div>
                            </div>
                            
                            <Link to={`/settings/password/${userInfo.user_id || userId}`} className={styles.actionBtn}>
                                <LockIcon />
                                Change Password
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* PayPal Checkout Modal */}
            <PayPalCheckout
                isVisible={showPayPal}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                onCancel={handlePaymentCancel}
                onClose={() => setShowPayPal(false)}            
            />

            {/* Payment Success Notification with Countdown */}
            <PaymentSuccessNotification
                isVisible={showSuccessNotification}
                onComplete={() => setShowSuccessNotification(false)}
            />

            {/* Legacy Payment Success Notification - Remove if not needed */}
            {paymentSuccess && (
                <div className={styles.successNotification}>
                    <div className={styles.successContent}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span>Welcome to Premium! Your account has been upgraded successfully.</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Settings;
