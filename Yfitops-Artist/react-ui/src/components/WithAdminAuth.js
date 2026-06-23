import React, { useState, useEffect } from 'react';
import { API_URL } from '../services/axiosConfig';
import axios from 'axios';
import styles from './WithAdminAuth.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

// Higher-Order Component để kiểm tra quyền admin
const WithAdminAuth = (WrappedComponent) => {
  return function AdminProtectedComponent(props) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [userInfo, setUserInfo] = useState(null);

    // Kiểm tra quyền admin
    const checkAdminAuth = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem('token');
        if (!token) {
          setError('Bạn cần đăng nhập để truy cập trang này.');
          setLoading(false);
          return false;
        }

        // Gọi API kiểm tra role
        const response = await axios.get(`${API_URL}/api/admin/check-role`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });

        console.log('Admin auth check:', response.data);
        
        setIsAuthenticated(response.data.authenticated);
        setIsAdmin(response.data.is_admin);
        setUserInfo(response.data.user);

        if (!response.data.authenticated) {
          setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
          setLoading(false);
          return false;
        }

        if (!response.data.is_admin) {
          setError('Bạn không có quyền truy cập trang admin. Vui lòng liên hệ quản trị viên nếu bạn cần quyền truy cập.');
          setLoading(false);
          return false;
        }

        setLoading(false);
        return true;

      } catch (err) {
        console.error('Lỗi khi kiểm tra quyền admin:', err);
        
        if (err.response?.status === 401) {
          setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
          // Xóa token cũ
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        } else if (err.response?.status === 403) {
          setError('Bạn không có quyền truy cập trang admin.');
        } else {
          setError('Không thể xác thực quyền truy cập. Vui lòng thử lại sau.');
        }
        
        setLoading(false);
        return false;
      }
    };

    // Chạy kiểm tra khi component mount
    useEffect(() => {
      checkAdminAuth();
    }, []);

    // Hàm đăng xuất
    const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    };

    // Hàm retry
    const handleRetry = () => {
      checkAdminAuth();
    };

    // Hiển thị loading
    if (loading) {
      return (
        <div className={cx('auth-check-container')}>
          <div className={cx('loading-spinner')}>
            <div className={cx('spinner')}></div>
            <p>Đang kiểm tra quyền truy cập...</p>
          </div>
        </div>
      );
    }

    // Hiển thị lỗi nếu không có quyền
    if (error || !isAuthenticated || !isAdmin) {
      return (
        <div className={cx('auth-check-container')}>
          <div className={cx('error-card')}>
            <div className={cx('error-icon')}>
              <i className="fas fa-shield-alt"></i>
            </div>
            <h2>Truy cập bị từ chối</h2>
            <p className={cx('error-message')}>{error}</p>
            
            {userInfo && (
              <div className={cx('user-info')}>
                <strong>Thông tin tài khoản hiện tại:</strong>
                <ul>
                  <li>Email: {userInfo.email}</li>
                  <li>Tên: {userInfo.display_name}</li>
                  <li>Vai trò: {userInfo.role}</li>
                </ul>
              </div>
            )}
            
            <div className={cx('error-actions')}>
              <button onClick={handleRetry} className={cx('retry-btn')}>
                <i className="fas fa-redo"></i>
                Thử lại
              </button>
              <button onClick={handleLogout} className={cx('logout-btn')}>
                <i className="fas fa-sign-out-alt"></i>
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Nếu có quyền admin, render component được wrap
    return <WrappedComponent {...props} />;
  };
};

export default WithAdminAuth; 