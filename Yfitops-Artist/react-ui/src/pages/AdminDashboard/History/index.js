import React, { useState, useEffect } from 'react';
import styles from '../AdminDashboard.module.scss';
import classNames from 'classnames/bind';
import { API_URL, callAdminAPI } from '../../../services/axiosConfig';
import axios from 'axios';
import WithAdminAuth from '../../../components/WithAdminAuth';

const cx = classNames.bind(styles);

function History() {
  const [activeTab, setActiveTab] = useState('artists'); // 'artists' hoặc 'tracks'
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [historyData, setHistoryData] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1
  });
  
  // Kiểm tra user role
  const checkUserRole = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Bạn cần đăng nhập để truy cập trang này.');
        return false;
      }

      const response = await axios.get(`${API_URL}/api/admin/check-role`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });

      console.log('User role check:', response.data);
      setUserRole(response.data);
      
      if (!response.data.is_admin) {
        setError('Bạn không có quyền truy cập trang này. Vui lòng đăng xuất và đăng nhập lại nếu bạn vừa được cấp quyền admin.');
        return false;
      }
      
      return true;
    } catch (err) {
      console.error('Lỗi khi kiểm tra user role:', err);
      if (err.response?.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else {
        setError('Không thể xác thực quyền truy cập. Vui lòng thử lại sau.');
      }
      return false;
    }
  };
  
  // Hàm lấy dữ liệu lịch sử xét duyệt nghệ sĩ từ API
  const fetchArtistApprovalHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Kiểm tra quyền trước khi gọi API
      const hasPermission = await checkUserRole();
      if (!hasPermission) {
        setLoading(false);
        return;
      }
      
      // Tạo tham số query
      const params = {
        page: pagination.currentPage,
        perPage: pagination.perPage,
        status: statusFilter !== 'all' ? statusFilter : '',
        dateFrom: dateFrom || '',
        dateTo: dateTo || '',
        search: ''
      };
      
      console.log('Calling Artist History API with params:', params);
      
      // Sử dụng hàm helper callAdminAPI
      const response = await callAdminAPI('approval-history', 'GET', null, params);
      
      console.log('Artist History API response:', response);
      
      // Cập nhật state với dữ liệu từ API
      setHistoryData(response.data);
      setPagination({
        currentPage: response.current_page,
        perPage: response.per_page,
        total: response.total,
        lastPage: response.last_page
      });
      
      setLoading(false);
    } catch (err) {
      console.error('Lỗi khi lấy dữ liệu lịch sử xét duyệt nghệ sĩ:', err.response || err);
      
      if (err.response?.status === 403) {
        setError('Bạn không có quyền truy cập. Vui lòng đăng xuất và đăng nhập lại nếu bạn vừa được cấp quyền admin.');
      } else if (err.response?.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else {
        setError('Không thể tải dữ liệu lịch sử xét duyệt nghệ sĩ. Vui lòng thử lại sau.');
      }
      setLoading(false);
    }
  };

  // Hàm lấy dữ liệu lịch sử xét duyệt track từ API
  const fetchTrackApprovalHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Kiểm tra quyền trước khi gọi API
      const hasPermission = await checkUserRole();
      if (!hasPermission) {
        setLoading(false);
        return;
      }
      
      // Tạo tham số query
      const params = {
        page: pagination.currentPage,
        perPage: pagination.perPage,
        status: statusFilter !== 'all' ? statusFilter : '',
        dateFrom: dateFrom || '',
        dateTo: dateTo || '',
        search: ''
      };
      
      console.log('Calling Track History API with params:', params);
      
      // Sử dụng hàm helper callAdminAPI
      const response = await callAdminAPI('track-approval-history', 'GET', null, params);
      
      console.log('Track History API response:', response);
      
      // Cập nhật state với dữ liệu từ API
      setHistoryData(response.data);
      setPagination({
        currentPage: response.current_page,
        perPage: response.per_page,
        total: response.total,
        lastPage: response.last_page
      });
      
      setLoading(false);
    } catch (err) {
      console.error('Lỗi khi lấy dữ liệu lịch sử xét duyệt track:', err.response || err);
      
      if (err.response?.status === 403) {
        setError('Bạn không có quyền truy cập. Vui lòng đăng xuất và đăng nhập lại nếu bạn vừa được cấp quyền admin.');
      } else if (err.response?.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else {
        setError('Không thể tải dữ liệu lịch sử xét duyệt track. Vui lòng thử lại sau.');
      }
      setLoading(false);
    }
  };
  
  // Hàm lấy dữ liệu dựa trên tab hiện tại
  const fetchApprovalHistory = () => {
    if (activeTab === 'artists') {
      fetchArtistApprovalHistory();
    } else {
      fetchTrackApprovalHistory();
    }
  };
  
  // Gọi API khi component được tải hoặc các bộ lọc thay đổi
  useEffect(() => {
    fetchApprovalHistory();
  }, [pagination.currentPage, statusFilter, dateFrom, dateTo, activeTab]);
  
  // Xử lý thay đổi tab
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    // Reset pagination và filters khi đổi tab
    setPagination(prev => ({ ...prev, currentPage: 1 }));
    setHistoryData([]);
    setError(null);
  };
  
  // Xử lý thay đổi ngày từ
  const handleFromDateChange = (e) => {
    setDateFrom(e.target.value);
    // Reset trang về 1 khi thay đổi bộ lọc
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };
  
  // Xử lý thay đổi ngày đến
  const handleToDateChange = (e) => {
    setDateTo(e.target.value);
    // Reset trang về 1 khi thay đổi bộ lọc
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };
  
  // Xử lý thay đổi trạng thái lọc
  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    // Reset trang về 1 khi thay đổi bộ lọc
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };
  
  // Xử lý thay đổi trang
  const handlePageChange = (page) => {
    if (page >= 1 && page <= pagination.lastPage) {
      setPagination(prev => ({ ...prev, currentPage: page }));
    }
  };
  
  // Xử lý refresh dữ liệu
  const handleRefresh = () => {
    fetchApprovalHistory();
  };

  // Hàm logout và redirect
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  // Render table header dựa trên tab hiện tại
  const renderTableHeader = () => {
    if (activeTab === 'artists') {
      return (
        <tr>
          <th>Người đăng ký</th>
          <th>Email</th>
          <th>Nghệ danh</th>
          <th>Thể loại</th>
          <th>Ngày đăng ký</th>
          <th>Ngày xét duyệt</th>
          <th>Trạng thái</th>
          <th>Người xét duyệt</th>
        </tr>
      );
    } else {
      return (
        <tr>
          <th>Tên bài hát</th>
          <th>Nghệ sĩ</th>
          <th>Người upload</th>
          <th>Thời lượng</th>
          <th>Ngày gửi</th>
          <th>Ngày xét duyệt</th>
          <th>Trạng thái</th>
          <th>Người xét duyệt</th>
        </tr>
      );
    }
  };

  // Render table rows dựa trên tab hiện tại
  const renderTableRows = () => {
    if (activeTab === 'artists') {
      return historyData.map(item => (
        <tr key={item.application_id}>
          <td>{item.user_name || item.full_name}</td>
          <td>{item.email}</td>
          <td>{item.stage_name || '-'}</td>
          <td>{item.genre}</td>
          <td>{item.created_at}</td>
          <td>{item.reviewed_at}</td>
          <td>
            <span className={cx('status-badge', item.status)}>
              {item.status_text}
            </span>
          </td>
          <td>{item.reviewer_name}</td>
        </tr>
      ));
    } else {
      return historyData.map(item => (
        <tr key={item.submission_id}>
          <td>
            <div className={cx('track-info')}>
              <span className={cx('track-title')}>{item.title}</span>
              {item.explicit && (
                <span className={cx('explicit-badge')}>E</span>
              )}
            </div>
          </td>
          <td>{item.artist_name}</td>
          <td>
            <div className={cx('submitter-info')}>
              <span className={cx('submitter-name')}>{item.submitter_name}</span>
              <span className={cx('submitter-email')}>{item.submitter_email}</span>
            </div>
          </td>
          <td>{Math.floor(item.duration / 60)}:{String(item.duration % 60).padStart(2, '0')}</td>
          <td>{item.submitted_at}</td>
          <td>{item.reviewed_at}</td>
          <td>
            <span className={cx('status-badge', item.status)}>
              {item.status_text}
            </span>
          </td>
          <td>{item.reviewer_name}</td>
        </tr>
      ));
    }
  };

  // Render page numbers cho pagination
  const renderPageNumbers = () => {
    const pages = [];
    const { currentPage, lastPage } = pagination;
    const maxPagesToShow = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(lastPage, startPage + maxPagesToShow - 1);
    
    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    // Nút Previous
    pages.push(
      <button 
        key="prev" 
        className={cx('page-nav')}
        onClick={() => handlePageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        ‹
      </button>
    );
    
    // Hiển thị trang đầu nếu cần
    if (startPage > 1) {
      pages.push(
        <button 
          key={1}
          className={cx('page-btn', { active: currentPage === 1 })}
          onClick={() => handlePageChange(1)}
        >
          1
        </button>
      );
      if (startPage > 2) {
        pages.push(<span key="dots1" className={cx('page-dots')}>...</span>);
      }
    }
    
    // Hiển thị các trang giữa
    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button 
          key={i}
          className={cx('page-btn', { active: currentPage === i })}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      );
    }
    
    // Hiển thị trang cuối nếu cần
    if (endPage < lastPage) {
      if (endPage < lastPage - 1) {
        pages.push(<span key="dots2" className={cx('page-dots')}>...</span>);
      }
      pages.push(
        <button 
          key={lastPage}
          className={cx('page-btn', { active: currentPage === lastPage })}
          onClick={() => handlePageChange(lastPage)}
        >
          {lastPage}
        </button>
      );
    }
    
    // Nút Next
    pages.push(
      <button 
        key="next" 
        className={cx('page-nav')}
        onClick={() => handlePageChange(currentPage + 1)}
        disabled={currentPage === lastPage}
      >
        ›
      </button>
    );
    
    return pages;
  };

  return (
    <div className={cx('history-management')}>
      {/* Header */}
      <div className={cx('management-header')}>
        <h2>Lịch sử xét duyệt</h2>
        <button onClick={handleRefresh} className={cx('refresh-btn')}>
          <i className="fas fa-sync-alt"></i>
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className={cx('approval-tabs')}>
        <button 
          className={cx('tab', { active: activeTab === 'artists' })}
          onClick={() => handleTabChange('artists')}
        >
          <i className="fas fa-user-tie"></i>
          Đăng ký nghệ sĩ
        </button>
        <button 
          className={cx('tab', { active: activeTab === 'tracks' })}
          onClick={() => handleTabChange('tracks')}
        >
          <i className="fas fa-music"></i>
          Duyệt bài hát
        </button>
      </div>

      {/* Bộ lọc */}
      <div className={cx('filter-bar')}>
        <div className={cx('date-range')}>
          <label>Từ ngày:</label>
          <input 
            type="date" 
            className={cx('date-input')} 
            value={dateFrom}
            onChange={handleFromDateChange}
          />
          
          <label>Đến ngày:</label>
          <input 
            type="date" 
            className={cx('date-input')} 
            value={dateTo}
            onChange={handleToDateChange}
          />
        </div>
        
        <div className={cx('status-filter')}>
          <label>Trạng thái:</label>
          <select 
            className={cx('filter-select')} 
            value={statusFilter}
            onChange={handleStatusFilterChange}
          >
            <option value="all">Tất cả</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>
      </div>
      
      {/* Hiển thị loading */}
      {loading && (
        <div className={cx('loading-container')}>
          <div className={cx('loading-spinner')}></div>
          <div>Đang tải dữ liệu...</div>
        </div>
      )}
      
      {/* Hiển thị lỗi nếu có */}
      {error && (
        <div className={cx('error-message')}>
          <i className="fas fa-exclamation-circle"></i>
          <span>{error}</span>
          <div className={cx('error-actions')}>
            <button onClick={handleRefresh} className={cx('retry-btn')}>Thử lại</button>
            {(error.includes('quyền truy cập') || error.includes('đăng nhập lại')) && (
              <button onClick={handleLogout} className={cx('logout-btn')}>Đăng xuất</button>
            )}
          </div>
        </div>
      )}

      {/* Hiển thị thông tin user role để debug */}

      
      {/* Bảng lịch sử xét duyệt */}
      {!loading && (
        <div className={cx('history-table-container')}>
          {historyData && historyData.length > 0 ? (
            <table className={cx('history-table')}>
              <thead>
                {renderTableHeader()}
              </thead>
              <tbody>
                {renderTableRows()}
              </tbody>
            </table>
          ) : (
            <div className={cx('no-results')}>
              <i className="fas fa-history fa-3x"></i>
              <p>Không tìm thấy dữ liệu lịch sử phù hợp với điều kiện tìm kiếm</p>
            </div>
          )}
          
          {/* Hiển thị thông tin phân trang */}
          {historyData && historyData.length > 0 && (
            <div className={cx('pagination-info')}>
              <p>
                Hiển thị {pagination.from} - {pagination.to} của {pagination.total} kết quả
              </p>
              
              {/* Phân trang */}
              {pagination.lastPage > 1 && (
                <div className={cx('pagination-container')}>
                  <div className={cx('page-numbers')}>
                    {renderPageNumbers()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default WithAdminAuth(History); 