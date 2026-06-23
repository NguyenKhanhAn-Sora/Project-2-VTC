import React, { useState, useEffect, useContext, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './NotificationBell.module.scss';
import notificationService from '../../services/notificationService';
import Context from '../../store/Context';

const cx = classNames.bind(styles);

const NotificationBell = () => {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const { isLogin } = useContext(Context);
    const location = useLocation();
    const panelRef = useRef(null);
    const bellRef = useRef(null);

    // Kiểm tra xem có phải trang nghệ sĩ không
    const isArtistPage = () => {
        const artistPaths = [
            '/artists.Yfitops/dashboard',
            '/upload-track',
            '/artist_applications_claiming'
        ];
        return artistPaths.some(path => location.pathname.startsWith(path));
    };

    const showNotificationBell = isArtistPage();

    // Xử lý click bên ngoài để đóng panel
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isOpen && 
                panelRef.current && 
                bellRef.current &&
                !panelRef.current.contains(event.target) && 
                !bellRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }
    }, [isOpen]);

    // Fetch notifications
    const fetchNotifications = async () => {
        if (!isLogin || !showNotificationBell) return;
        
        try {
            setLoading(true);
            console.log('🔔 Fetching notifications...');
            const response = await notificationService.getArtistNotifications();
            console.log('🔔 API Response:', response);
            if (response.success) {
                setNotifications(response.data);
                console.log('🔔 Notifications set:', response.data);
                // Tính toán số thông báo chưa đọc (tạm thời coi tất cả là chưa đọc)
                setUnreadCount(response.data.length);
            } else {
                console.log('🔔 API failed:', response);
            }
        } catch (error) {
            console.error('🔔 Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    // Đánh dấu thông báo đã đọc
    const markAsRead = async (notificationId, type) => {
        try {
            console.log('🔔 Marking notification as read:', notificationId, type);
            await notificationService.markNotificationAsRead(notificationId, type);
            // Cập nhật local state
            setNotifications(prev => 
                prev.map(notif => 
                    notif.id === notificationId ? { ...notif, read: true } : notif
                )
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
            console.log('🔔 Notification marked as read successfully');
        } catch (error) {
            console.error('🔔 Error marking notification as read:', error);
        }
    };

    // Fetch notifications khi component mount và mỗi 30 giây
    useEffect(() => {
        if (showNotificationBell) {
            fetchNotifications();
            
            const interval = setInterval(fetchNotifications, 30000); // 30 seconds
            
            return () => clearInterval(interval);
        }
    }, [isLogin, showNotificationBell]);

    // Format thời gian
    const formatTime = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 60) {
            return `${diffInMinutes} phút trước`;
        } else if (diffInMinutes < 1440) {
            return `${Math.floor(diffInMinutes / 60)} giờ trước`;
        } else {
            return `${Math.floor(diffInMinutes / 1440)} ngày trước`;
        }
    };

    // Dịch lý do báo cáo
    const translateReason = (reason) => {
        const reasons = {
            'copyright': 'Vi phạm bản quyền',
            'inappropriate_content': 'Nội dung không phù hợp',
            'spam': 'Spam',
            'hate_speech': 'Ngôn từ thù hận',
            'violence': 'Bạo lực',
            'other': 'Khác'
        };
        return reasons[reason] || reason;
    };

    // Debug logs
    console.log('🔔 NotificationBell Debug:', {
        isLogin,
        showNotificationBell,
        currentPath: location.pathname,
        notifications: notifications.length,
        unreadCount
    });

    // Không hiển thị nếu chưa đăng nhập hoặc không phải trang nghệ sĩ
    if (!isLogin || !showNotificationBell) {
        console.log('🔔 NotificationBell hidden:', { isLogin, showNotificationBell });
        return null;
    }

    return (
        <div className={cx('notification-bell')}>
            {/* Bell Button */}
            <button 
                className={cx('bell-button')}
                onClick={() => setIsOpen(!isOpen)}
                ref={bellRef}
            >
                <div className={cx('bell-icon')}>
                    🔔
                </div>
                {unreadCount > 0 && (
                    <span className={cx('badge')}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Panel */}
            {isOpen && (
                <div 
                    className={cx('notification-panel')}
                    onClick={(e) => e.stopPropagation()} // Ngăn đóng panel khi click trong panel
                    ref={panelRef}
                >
                    <div className={cx('panel-header')}>
                        <h3>Thông báo</h3>
                        <button 
                            className={cx('close-btn')}
                            onClick={() => setIsOpen(false)}
                        >
                            ×
                        </button>
                    </div>

                    <div 
                        className={cx('panel-content')}
                        onWheel={(e) => e.stopPropagation()} // Ngăn scroll conflict
                    >
                        {loading ? (
                            <div className={cx('loading')}>Đang tải...</div>
                        ) : notifications.length === 0 ? (
                            <div className={cx('empty-state')}>
                                <div className={cx('empty-icon')}>📢</div>
                                <p>Không có thông báo mới</p>
                            </div>
                        ) : (
                            <div className={cx('notification-list')}>
                                {notifications.map((notification) => (
                                    <div 
                                        key={notification.id}
                                        className={cx('notification-item', {
                                            'unread': !notification.read
                                        })}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            markAsRead(notification.id, notification.type);
                                        }}
                                    >
                                        <div className={cx('notification-content')}>
                                            <div className={cx('notification-title', notification.type)}>
                                                {notification.type === 'track_banned' && '🚫 '}
                                                {notification.type === 'track_reported' && '⚠️ '}
                                                {notification.type === 'track_restored' && '✅ '}
                                                {notification.title}
                                            </div>
                                            <div className={cx('notification-message')}>
                                                {notification.message}
                                            </div>
                                            <div className={cx('notification-details')}>
                                                <span className={cx('track-name')}>
                                                    🎵 {notification.track_title}
                                                </span>
                                                
                                                {/* Chi tiết cho track bị ban */}
                                                {notification.type === 'track_banned' && (
                                                    <>
                                                        <span className={cx('action-type', notification.action_type)}>
                                                            {notification.action_type === 'temporary_ban' && '⏰ Cấm tạm thời'}
                                                            {notification.action_type === 'permanent_ban' && '🚫 Cấm vĩnh viễn'}
                                                            {notification.action_type === 'content_removal' && '🗑️ Xóa nội dung'}
                                                            {notification.action_type === 'warning' && '⚠️ Cảnh báo'}
                                                        </span>
                                                        {notification.admin_name && (
                                                            <span className={cx('admin-name')}>
                                                                👤 Bởi: {notification.admin_name}
                                                            </span>
                                                        )}
                                                        {notification.ban_end_date && (
                                                            <span className={cx('ban-end-date')}>
                                                                ⏰ Đến: {new Date(notification.ban_end_date).toLocaleDateString('vi-VN')}
                                                            </span>
                                                        )}
                                                    </>
                                                )}

                                                {/* Chi tiết cho track bị báo cáo */}
                                                {notification.type === 'track_reported' && (
                                                    <>
                                                        <span className={cx('report-status', notification.status)}>
                                                            {notification.status === 'pending' && '⏳ Chờ xử lý'}
                                                            {notification.status === 'investigating' && '🔍 Đang xem xét'}
                                                        </span>
                                                        {notification.report_count && notification.report_count > 1 && (
                                                            <span className={cx('report-count')}>
                                                                📊 {notification.report_count} báo cáo
                                                            </span>
                                                        )}
                                                    </>
                                                )}

                                                {/* Chi tiết cho track đã được khôi phục */}
                                                {notification.type === 'track_restored' && (
                                                    <>
                                                        <span className={cx('restoration-status')}>
                                                            ✅ Đã khôi phục thành công
                                                        </span>
                                                        {notification.admin_name && (
                                                            <span className={cx('admin-name')}>
                                                                👤 Bởi: {notification.admin_name}
                                                            </span>
                                                        )}
                                                        {notification.restored_at && (
                                                            <span className={cx('restoration-date')}>
                                                                ⏰ Thời gian: {new Date(notification.restored_at).toLocaleDateString('vi-VN')}
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            <div className={cx('notification-time')}>
                                                {formatTime(notification.created_at)}
                                            </div>
                                        </div>
                                        {!notification.read && (
                                            <div className={cx('unread-dot')}></div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {notifications.length > 0 && (
                        <div className={cx('panel-footer')}>
                            <button 
                                className={cx('refresh-btn')}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    fetchNotifications();
                                }}
                                disabled={loading}
                            >
                                🔄 Làm mới
                            </button>
                        </div>
                    )}
                </div>
            )}


        </div>
    );
};

export default NotificationBell; 