import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import styles from './AdminDashboard.module.scss';
import classNames from 'classnames/bind';
import ArtistManagement from './ArtistManagement';
import ApprovalForms from './ApprovalForms';
import History from './History';
import ContentModeration from './ContentModeration';
import TrackReports from './TrackReports';
import axios from 'axios';
import ArtistApplications from './ArtistApplications';
import WithAdminAuth from '../../components/WithAdminAuth';
import { getCurrentUser, logout } from '../../services/authService';

const cx = classNames.bind(styles);

// URL hình ảnh cho avatar và biểu tượng
const dashboardImages = {
  adminAvatar: "https://efroai.net/images/default-profile.png",
  approveIcon: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
  pendingIcon: "https://cdn-icons-png.flaticon.com/512/1828/1828833.png",
  rejectIcon: "https://cdn-icons-png.flaticon.com/512/1828/1828843.png"
};

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [activeContent, setActiveContent] = useState('dashboard');
  
  // State để lưu dữ liệu từ API
  const [statistics, setStatistics] = useState([]);
  const [revenueChart, setRevenueChart] = useState([]);
  const [growth, setGrowth] = useState([]);
  const [ageDistribution, setAgeDistribution] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // State cho dropdown menu
  const [showDropdown, setShowDropdown] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const dropdownRef = useRef(null);
  const avatarRef = useRef(null);
  
  // State cho change password modal
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  useEffect(() => {
    // Đặt menu active dựa trên đường dẫn hiện tại
    const path = location.pathname;
    if (path.includes('/admin/dashboard')) {
      setActiveMenu('dashboard');
    } else if (path.includes('/admin/artist-applications')) {
      setActiveMenu('applications');
    } else if (path.includes('/admin/approval-history')) {
      setActiveMenu('history');
    } else if (path.includes('/admin/artist-management')) {
      setActiveMenu('artists');
    } else if (path.includes('/admin/content-moderation')) {
      setActiveMenu('moderation');
    } else if (path.includes('/admin/track-reports')) {
      setActiveMenu('reports');
    }
  }, [location]);

  // Lấy thông tin user khi component mount
  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
  }, []);

  // Xử lý click bên ngoài để đóng dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          avatarRef.current && !avatarRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Xử lý toggle dropdown
  const handleAvatarClick = () => {
    setShowDropdown(!showDropdown);
  };

  // Xử lý logout
  const handleLogout = async () => {
    try {
      await logout();
      // logout function sẽ tự động chuyển hướng về trang login
    } catch (error) {
      console.error('Lỗi khi đăng xuất:', error);
      // Nếu có lỗi, vẫn xóa tất cả dữ liệu và chuyển hướng
      localStorage.clear(); // Xóa toàn bộ localStorage
      sessionStorage.clear(); // Xóa toàn bộ sessionStorage
      
      // Xóa cookies nếu có
      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
      
      window.location.href = '/login';
    }
  };

  // Xử lý settings - mở modal đổi mật khẩu
  const handleSettings = () => {
    setShowDropdown(false);
    setShowChangePasswordModal(true);
  };

  const handleMenuClick = (menu) => {
    setActiveMenu(menu);
    switch (menu) {
      case 'dashboard':
        navigate('/admin/dashboard');
        break;
      case 'applications':
        navigate('/admin/artist-applications');
        break;
      case 'history':
        navigate('/admin/approval-history');
        break;
      case 'artists':
        navigate('/admin/artist-management');
        break;
      case 'moderation':
        navigate('/admin/content-moderation');
        break;
      case 'reports':
        navigate('/admin/track-reports');
        break;
      default:
        navigate('/admin/dashboard');
    }
  };

  // Hàm lấy dữ liệu từ API
  const fetchDashboardData = async () => {
    try {
      // Hiển thị loading
      setLoading(true);
      
      // Cấu hình headers với token authentication
      const config = {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      };
      
      // Gọi API để lấy dữ liệu thống kê
      const statsResponse = await axios.get('http://localhost:8000/api/admin/dashboard-stats', config);
      console.log('Stats response:', statsResponse.data);
      if (statsResponse.data.success || statsResponse.data.status === 'success') {
        setStatistics(statsResponse.data.data || statsResponse.data.stats || []);
      }
      
      // Gọi API để lấy dữ liệu biểu đồ doanh thu
      const revenueResponse = await axios.get('http://localhost:8000/api/admin/revenue-chart', config);
      console.log('Revenue response:', revenueResponse.data);
      if (revenueResponse.data.success || revenueResponse.data.status === 'success') {
        setRevenueChart(revenueResponse.data.data || revenueResponse.data.chart_data || []);
      }
      
      // Gọi API để lấy dữ liệu tăng trưởng
      const growthResponse = await axios.get('http://localhost:8000/api/admin/user-growth-chart', config);
      console.log('Growth response:', growthResponse.data);
      if (growthResponse.data.success || growthResponse.data.status === 'success') {
        setGrowth(growthResponse.data.data || growthResponse.data.chart_data || []);
      }
      
      // Gọi API để lấy dữ liệu phân bổ người dùng theo độ tuổi
      const ageResponse = await axios.get('http://localhost:8000/api/admin/user-age-distribution', config);
      console.log('Age distribution response:', ageResponse.data);
      if (ageResponse.data.success || ageResponse.data.status === 'success') {
        setAgeDistribution(ageResponse.data.data || ageResponse.data.distribution || []);
      }
      
      // Tắt loading
      setLoading(false);
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu dashboard:", error);
      console.error("Error response:", error.response?.data);
      setLoading(false);
    }
  };

  // Thêm hình ảnh cho avatar
  useEffect(() => {
    const avatarElement = document.querySelector(`.${cx('admin-icon')}`);
    if (avatarElement) {
      avatarElement.style.backgroundImage = `url("${dashboardImages.adminAvatar}")`;
    }
  }, []);
  
  // Lấy dữ liệu dashboard khi component mount
  useEffect(() => {
    fetchDashboardData();
    
    // Thiết lập interval để cập nhật dữ liệu mỗi 5 phút
    const intervalId = setInterval(() => {
      fetchDashboardData();
    }, 5 * 60 * 1000);
    
    // Dọn dẹp interval khi component unmount
    return () => clearInterval(intervalId);
  }, []);

  // Render icon cho activity
  const renderActivityIcon = (type) => {
    let iconUrl = "";
    let iconClass = "";
    
    switch(type) {
      case "approve":
        iconUrl = dashboardImages.approveIcon;
        iconClass = "approve";
        break;
      case "pending":
        iconUrl = dashboardImages.pendingIcon;
        iconClass = "pending";
        break;
      case "reject":
        iconUrl = dashboardImages.rejectIcon;
        iconClass = "reject";
        break;
      default:
        iconUrl = dashboardImages.pendingIcon;
        iconClass = "pending";
    }
    
    return (
      <div className={cx('activity-icon', iconClass)}>
        <img src={iconUrl} alt={type} width="20" height="20" />
      </div>
    );
  };

  // Render biểu đồ tăng trưởng dạng bar chart
  const renderGrowthChart = () => {
    if (!growth || growth.length === 0) {
      return (
        <div className={cx('no-data')}>
          <div>Không có dữ liệu tăng trưởng</div>
        </div>
      );
    }
    
    const maxValue = Math.max(...growth.map(item => Math.max(item.users, item.artists, item.creators || 0)));
    
    return (
      <div className={cx('bar-chart-container')}>
        <div className={cx('chart-legend')}>
          <div className={cx('legend-item')}>
            <span className={cx('legend-color')} style={{ backgroundColor: '#1DB954' }}></span>
            <span>Người dùng</span>
          </div>
          <div className={cx('legend-item')}>
            <span className={cx('legend-color')} style={{ backgroundColor: '#1E90FF' }}></span>
            <span>Nghệ sĩ</span>
          </div>
          <div className={cx('legend-item')}>
            <span className={cx('legend-color')} style={{ backgroundColor: '#FF6384' }}></span>
            <span>Creator</span>
          </div>
        </div>
        
        <div className={cx('bar-chart-grid')}>
          {growth.map((item, index) => (
            <div key={index} className={cx('bar-group')}>
              <div className={cx('bars-container')}>
                <div 
                  className={cx('bar', 'users-bar')}
                  style={{
                    height: `${maxValue > 0 ? (item.users / maxValue) * 180 : 0}px`,
                    backgroundColor: '#1DB954'
                  }}
                  title={`${item.users} người dùng mới`}
                >
                  <span className={cx('bar-value')}>{item.users}</span>
                </div>
                <div 
                  className={cx('bar', 'artists-bar')}
                  style={{
                    height: `${maxValue > 0 ? (item.artists / maxValue) * 180 : 0}px`,
                    backgroundColor: '#1E90FF'
                  }}
                  title={`${item.artists} nghệ sĩ mới`}
                >
                  <span className={cx('bar-value')}>{item.artists}</span>
                </div>
                <div 
                  className={cx('bar', 'creators-bar')}
                  style={{
                    height: `${maxValue > 0 ? ((item.creators || 0) / maxValue) * 180 : 0}px`,
                    backgroundColor: '#FF6384'
                  }}
                  title={`${item.creators || 0} creator mới`}
                >
                  <span className={cx('bar-value')}>{item.creators || 0}</span>
                </div>
              </div>
              <div className={cx('bar-label')}>{item.month}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render biểu đồ phân bổ người dùng theo độ tuổi
  const renderAgeDistributionChart = () => {
    if (!ageDistribution || ageDistribution.length === 0) {
      return (
        <div className={cx('no-data')}>
          <div>Không có dữ liệu phân bổ độ tuổi</div>
        </div>
      );
    }
    
    const total = ageDistribution.reduce((sum, item) => sum + item.percentage, 0);
    let currentAngle = 0;
    const radius = 75;
    const centerX = 90;
    const centerY = 90;
    
    // Tính toán path cho mỗi slice
    const createPieSlice = (startAngle, endAngle, color) => {
      const start = (startAngle * Math.PI) / 180;
      const end = (endAngle * Math.PI) / 180;
      
      const x1 = centerX + radius * Math.cos(start);
      const y1 = centerY + radius * Math.sin(start);
      const x2 = centerX + radius * Math.cos(end);
      const y2 = centerY + radius * Math.sin(end);
      
      const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
      
      return `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
    };
    
    return (
      <div className={cx('pie-chart-container')}>
        <div className={cx('pie-chart')}>
          <svg width="180" height="180" viewBox="0 0 180 180" className={cx('pie-svg')}>
            {/* Gradient definitions */}
            <defs>
              {ageDistribution.map((item, index) => (
                <linearGradient key={`gradient-${index}`} id={`gradient-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={item.color} stopOpacity="1" />
                  <stop offset="100%" stopColor={item.color} stopOpacity="0.8" />
                </linearGradient>
              ))}
            </defs>
            
            {/* Render pie slices */}
            {ageDistribution.map((item, index) => {
              const startAngle = currentAngle;
              const sliceAngle = (item.percentage / total) * 360;
              const endAngle = currentAngle + sliceAngle;
              currentAngle += sliceAngle;
              
              // Tính toán vị trí cho nhãn
              const labelAngle = startAngle + (sliceAngle / 2);
              const labelRadians = (labelAngle * Math.PI) / 180;
              const labelRadius = 52; // Đặt nhãn gần tâm hơn
              const labelX = centerX + labelRadius * Math.cos(labelRadians);
              const labelY = centerY + labelRadius * Math.sin(labelRadians);
              
              return (
                <g key={index}>
                  {/* Pie slice */}
                  <path
                    d={createPieSlice(startAngle, endAngle, item.color)}
                    fill={`url(#gradient-${index})`}
                    stroke="white"
                    strokeWidth="2"
                    className={cx('pie-slice-svg')}
                    onMouseEnter={(e) => {
                      e.target.style.filter = 'brightness(1.1)';
                      e.target.style.transform = 'scale(1.02)';
                      e.target.style.transformOrigin = `${centerX}px ${centerY}px`;
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.filter = '';
                      e.target.style.transform = '';
                    }}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      transformOrigin: `${centerX}px ${centerY}px`
                    }}
                    title={`${item.type}: ${item.percentage}% (${item.count} người)`}
                  />
                  
                  {/* Label - chỉ hiển thị nếu slice đủ lớn */}
                  {sliceAngle > 15 && (
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className={cx('pie-label-svg')}
                      fill="white"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="Spotify Mix, sans-serif"
                      style={{
                        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                        pointerEvents: 'none'
                      }}
                    >
                      {item.percentage}%
                    </text>
                  )}
                </g>
              );
            })}
            
            {/* Inner circle for donut effect */}
            <circle
              cx={centerX}
              cy={centerY}
              r="22"
              fill="white"
              stroke="#f0f0f0"
              strokeWidth="2"
            />
            
            {/* Center text */}
            <text
              x={centerX}
              y={centerY - 3}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#333"
              fontSize="11"
              fontWeight="700"
              fontFamily="Spotify Mix, sans-serif"
            >
              Độ tuổi
            </text>
            <text
              x={centerX}
              y={centerY + 8}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#666"
              fontSize="10"
              fontFamily="Spotify Mix, sans-serif"
            >
              {total}%
            </text>
          </svg>
        </div>
        
        <div className={cx('pie-legend')}>
          {ageDistribution.map((item, index) => (
            <div key={index} className={cx('legend-item')} 
                 onMouseEnter={() => {
                   const slices = document.querySelectorAll(`.${cx('pie-slice-svg')}`);
                   if (slices[index]) {
                     slices[index].style.filter = 'brightness(1.2)';
                     slices[index].style.transform = 'scale(1.05)';
                   }
                 }}
                 onMouseLeave={() => {
                   const slices = document.querySelectorAll(`.${cx('pie-slice-svg')}`);
                   if (slices[index]) {
                     slices[index].style.filter = '';
                     slices[index].style.transform = '';
                   }
                 }}
            >
              <span className={cx('legend-color')} style={{ backgroundColor: item.color }}></span>
              <span><strong>{item.type}</strong>: {item.percentage}% ({item.count})</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render biểu đồ doanh thu (combination chart)
  const renderRevenueChart = () => {
    if (!revenueChart || revenueChart.length === 0) {
      return (
        <div className={cx('no-data')}>
          <div>Không có dữ liệu doanh thu</div>
        </div>
      );
    }

    const maxRevenue = Math.max(...revenueChart.map(item => item.revenue));
    const maxSubscriptions = Math.max(...revenueChart.map(item => item.subscriptions));

    return (
      <div className={cx('combination-chart-container')}>
        <div className={cx('chart-legend')}>
          <div className={cx('legend-item')}>
            <span className={cx('legend-color')} style={{ backgroundColor: '#1DB954' }}></span>
            <span>Doanh thu ($)</span>
          </div>
          <div className={cx('legend-item')}>
            <span className={cx('legend-line')} style={{ backgroundColor: '#FF6384' }}></span>
            <span>Subscription mới</span>
          </div>
        </div>
        
        <div className={cx('combination-chart')}>
          <div className={cx('chart-y-axis')}>
            <div className={cx('y-axis-label')}>$</div>
            <div className={cx('y-axis-ticks')}>
              {[0, 25, 50, 75, 100].map(tick => (
                <div key={tick} className={cx('y-tick')}>{Math.round(maxRevenue * tick / 100)}</div>
              ))}
            </div>
          </div>
          
          <div className={cx('chart-area')}>
            {revenueChart.map((item, index) => (
              <div key={index} className={cx('chart-item')}>
                <div className={cx('bar-container')}>
                  <div 
                    className={cx('revenue-bar')}
                    style={{
                      height: `${maxRevenue > 0 ? (item.revenue / maxRevenue) * 200 : 0}px`,
                      backgroundColor: '#1DB954'
                    }}
                    title={`Doanh thu: $${item.revenue.toFixed(2)}`}
                  >
                    <span className={cx('bar-value')}>${item.revenue.toFixed(0)}</span>
                  </div>
                  <div 
                    className={cx('subscription-point')}
                    style={{
                      bottom: `${maxSubscriptions > 0 ? (item.subscriptions / maxSubscriptions) * 200 : 0}px`,
                      backgroundColor: '#FF6384'
                    }}
                    title={`Subscription mới: ${item.subscriptions}`}
                  >
                    <span className={cx('point-value')}>{item.subscriptions}</span>
                  </div>
                </div>
                
                <div className={cx('chart-x-label')}>{item.month}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Render nội dung phần Dashboard
  const renderDashboardContent = () => {
    if (loading) {
      return (
        <div className={cx('loading-container')}>
          <div className={cx('loading-spinner')}></div>
          <div>Đang tải dữ liệu...</div>
        </div>
      );
    }
    
    // Trường hợp có lỗi hoặc không có dữ liệu
    if ((!statistics || statistics.length === 0) && 
        (!revenueChart || revenueChart.length === 0) && 
        (!growth || growth.length === 0) && 
        (!ageDistribution || ageDistribution.length === 0)) {
      return (
        <div className={cx('error-container')}>
          <div className={cx('error-icon')}>⚠️</div>
          <div className={cx('error-message')}>Không thể tải dữ liệu dashboard. Vui lòng thử lại sau hoặc liên hệ quản trị viên.</div>
          <button className={cx('retry-button')} onClick={fetchDashboardData}>Thử lại</button>
        </div>
      );
    }
    
    return (
      <div className={cx('dashboard-content')} style={{ width: '100%' }}>
        <h1 style={{ fontFamily: 'Spotify Mix, sans-serif', fontSize: '24px', marginBottom: '20px' }}>
          Dashboard của Admin
        </h1>
        
        {/* Phần thống kê */}
        <div className={cx('dashboard-stats', { 
          'five-cards': statistics && statistics.length === 5,
          'six-cards': statistics && statistics.length === 6
        })}>
          {statistics && statistics.length > 0 ? (
            statistics.map((stat, index) => (
              <div className={cx('stats-card')} key={index}>
                <div className={cx('stats-title')}>{stat.title}</div>
                <div className={cx('stats-value')}>{stat.value}</div>
                <div className={cx('stats-change', { negative: !stat.isPositive })}>
                  <span>{stat.change}</span>
                  <span>{stat.isPositive ? '↑' : '↓'}</span>
                </div>
              </div>
            ))
          ) : (
            <div className={cx('no-data-card')}>
              <div>Không có dữ liệu thống kê</div>
            </div>
          )}
        </div>
        
        {/* Phần biểu đồ */}
        <div className={cx('dashboard-charts')}>
          <div className={cx('chart-container')}>
            <div className={cx('chart-title')}>Biểu đồ tăng trưởng người dùng</div>
            <div className={cx('chart-content')} style={{ height: '300px' }}>
              {renderGrowthChart()}
            </div>
          </div>
          
          <div className={cx('chart-container')}>
            <div className={cx('chart-title')}>Phân bổ người dùng theo độ tuổi</div>
            <div className={cx('chart-content')} style={{ height: '300px' }}>
              {renderAgeDistributionChart()}
            </div>
          </div>
        </div>
        
        {/* Phần biểu đồ doanh thu */}
        <div className={cx('revenue-section')}>
          <div className={cx('chart-container', 'revenue-chart')}>
            <div className={cx('chart-title')}>Biểu đồ doanh thu theo tháng</div>
            <div className={cx('chart-content')} style={{ height: '350px' }}>
              {renderRevenueChart()}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render nội dung chính dựa trên menu đang active
  const renderContent = () => {
    console.log('Current path:', location.pathname); // Debug log
    console.log('Active menu:', activeMenu); // Debug active menu
    
    // Nếu đang ở trang route nào đó, hiển thị nội dung đó
    // Lưu ý: phải check track-reports TRƯỚC content-moderation để tránh conflict
    if (location.pathname.includes('/admin/track-reports')) {
      console.log('Rendering TrackReports');
      return <TrackReports />;
    } else if (location.pathname.includes('/admin/artist-applications')) {
      console.log('Rendering ArtistApplications');
      return <ArtistApplications />;
    } else if (location.pathname.includes('/admin/approval-history')) {
      console.log('Rendering History');
      return <History />;
    } else if (location.pathname.includes('/admin/artist-management')) {
      console.log('Rendering ArtistManagement');
      return <ArtistManagement />;
    } else if (location.pathname.includes('/admin/content-moderation')) {
      console.log('Rendering ContentModeration');
      return <ContentModeration />;
    }
    
    // Mặc định hiển thị dashboard
    console.log('Rendering Dashboard - no specific route matched');
    return renderDashboardContent();
  };

  return (
    <div className={cx('admin-dashboard-container')}>
      {/* Header */}
      <header className={cx('admin-dashboard-header')}>
        {/* Left side - Menu */}
        <div className={cx('header-logo')}>
          <h1>Spotify Admin</h1>
        </div>
        
        <div className={cx('header-center-menu')}>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'dashboard' })}
            onClick={() => handleMenuClick('dashboard')}
          >
            Dashboard
          </div>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'applications' })}
            onClick={() => handleMenuClick('applications')}
          >
            Xét duyệt Form
          </div>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'moderation' })}
            onClick={() => handleMenuClick('moderation')}
          >
            Kiểm duyệt nội dung
          </div>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'reports' })}
            onClick={() => handleMenuClick('reports')}
          >
            Báo cáo vi phạm
          </div>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'history' })}
            onClick={() => handleMenuClick('history')}
          >
            Lịch sử xét duyệt
          </div>
          <div 
            className={cx('header-menu-item', { active: activeMenu === 'artists' })}
            onClick={() => handleMenuClick('artists')}
          >
            Nghệ sĩ & Creator
          </div>
        </div>
        
        {/* Right side - User info */}
        <div className={cx('header-right')}>
          <div className={cx('admin-profile')} ref={avatarRef} onClick={handleAvatarClick}>
            <div className={cx('admin-icon')} />
            <div className={cx('admin-name')}>
              {currentUser?.display_name || 'Admin'}
            </div>
            <div className={cx('dropdown-arrow', { active: showDropdown })}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          
          {/* Dropdown Menu */}
          {showDropdown && (
            <div className={cx('dropdown-menu')} ref={dropdownRef}>
              <div className={cx('dropdown-header')}>
                <div className={cx('dropdown-avatar')}>
                  <div className={cx('avatar-circle')}>
                    {currentUser?.display_name?.charAt(0)?.toUpperCase() || 'A'}
                  </div>
                </div>
                <div className={cx('dropdown-user-info')}>
                  <div className={cx('dropdown-user-name')}>
                    {currentUser?.display_name || 'Admin'}
                  </div>
                  <div className={cx('dropdown-user-email')}>
                    {currentUser?.email || 'admin@example.com'}
                  </div>
                </div>
              </div>
              
              <div className={cx('dropdown-divider')}></div>
              
              <div className={cx('dropdown-options')}>
                <div className={cx('dropdown-option')} onClick={handleSettings}>
                  <div className={cx('option-icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 10a2 2 0 100-4 2 2 0 000 4z" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M14 8a6 6 0 11-12 0 6 6 0 0112 0z" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M8 1v2M8 13v2M15 8h-2M3 8H1M13.657 2.343l-1.414 1.414M4.757 10.757l-1.414 1.414M13.657 13.657l-1.414-1.414M4.757 5.243L3.343 3.829" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <span>Settings</span>
                </div>
                
                <div className={cx('dropdown-option')} onClick={handleLogout}>
                  <div className={cx('option-icon')}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M11 2h3a1 1 0 011 1v10a1 1 0 01-1 1h-3M8 12l4-4-4-4M12 8H2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <span>Log out</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className={cx('admin-dashboard-content')}>
        <Routes>
          <Route path="/" element={renderContent()} />
          <Route path="/artist-applications" element={<ArtistApplications />} />
          <Route path="/content-moderation" element={<ContentModeration />} />
          <Route path="/track-reports" element={<TrackReports />} />
          <Route path="/approval-history" element={<History />} />
          <Route path="/artist-management" element={<ArtistManagement />} />
        </Routes>
      </div>

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <ChangePasswordModal 
          onClose={() => setShowChangePasswordModal(false)}
        />
      )}
    </div>
  );
}

// Change Password Modal Component
function ChangePasswordModal({ onClose }) {
  const cx = classNames.bind(styles);
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    
    try {
      console.log('Changing password...');
      
      // Validate passwords match
      if (formData.new_password !== formData.new_password_confirmation) {
        setErrors({ new_password_confirmation: 'Xác nhận mật khẩu không khớp' });
        setLoading(false);
        return;
      }
      
      // Call API to change password
      const response = await axios.post('http://localhost:8000/api/admin/change-password', {
        current_password: formData.current_password,
        new_password: formData.new_password,
        new_password_confirmation: formData.new_password_confirmation
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data.success) {
        alert('Đổi mật khẩu thành công!');
        onClose();
      } else {
        throw new Error(response.data.message || 'Đổi mật khẩu thất bại');
      }
    } catch (error) {
      console.error('Error changing password:', error);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      } else if (error.response?.data?.message) {
        setErrors({ general: error.response.data.message });
      } else {
        setErrors({ general: error.message || 'Có lỗi xảy ra khi đổi mật khẩu!' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cx('modal-overlay')} onClick={onClose}>
      <div className={cx('change-password-modal')} onClick={(e) => e.stopPropagation()}>
        <div className={cx('modal-header')}>
          <h2>Đổi mật khẩu</h2>
          <button className={cx('close-btn')} onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        
        {errors.general && (
          <div className={cx('error-message')}>
            {errors.general}
          </div>
        )}
        
        <form className={cx('change-password-form')} onSubmit={handleSubmit}>
          <div className={cx('form-group')}>
            <label htmlFor="current_password">Mật khẩu hiện tại</label>
            <input
              type="password"
              id="current_password"
              name="current_password"
              value={formData.current_password}
              onChange={handleInputChange}
              placeholder="Nhập mật khẩu hiện tại"
              required
            />
            {errors.current_password && (
              <span className={cx('field-error')}>{errors.current_password}</span>
            )}
          </div>
          
          <div className={cx('form-group')}>
            <label htmlFor="new_password">Mật khẩu mới</label>
            <input
              type="password"
              id="new_password"
              name="new_password"
              value={formData.new_password}
              onChange={handleInputChange}
              placeholder="Nhập mật khẩu mới (ít nhất 8 ký tự)"
              required
              minLength="8"
            />
            {errors.new_password && (
              <span className={cx('field-error')}>{errors.new_password}</span>
            )}
          </div>
          
          <div className={cx('form-group')}>
            <label htmlFor="new_password_confirmation">Xác nhận mật khẩu mới</label>
            <input
              type="password"
              id="new_password_confirmation"
              name="new_password_confirmation"
              value={formData.new_password_confirmation}
              onChange={handleInputChange}
              placeholder="Nhập lại mật khẩu mới"
              required
              minLength="8"
            />
            {errors.new_password_confirmation && (
              <span className={cx('field-error')}>{errors.new_password_confirmation}</span>
            )}
          </div>
          
          <div className={cx('form-actions')}>
            <button type="button" className={cx('cancel-btn')} onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className={cx('save-btn')} disabled={loading}>
              {loading ? 'Đang lưu...' : 'Đổi mật khẩu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default WithAdminAuth(AdminDashboard); 