import React, { useState, useEffect } from 'react';
import styles from './TrackReports.module.scss';
import classNames from 'classnames/bind';
import trackReportService from '../../services/trackReportService';
import TrackPodcastManagement from './TrackPodcastManagement';

const cx = classNames.bind(styles);

const TrackReports = () => {
  const [activeTab, setActiveTab] = useState('reports'); // 'reports', 'banned', 'restoration', 'content-management'
  const [reports, setReports] = useState([]);
  const [bannedTracks, setBannedTracks] = useState([]);
  const [restorationHistory, setRestorationHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [showDismissModal, setShowDismissModal] = useState(false);
  const [selectedViolation, setSelectedViolation] = useState(null);
  
  // Filter states
  const [filters, setFilters] = useState({
    status: 'all',
    reason: 'all',
    search: ''
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Form states for ban modal
  const [banForm, setBanForm] = useState({
    violation_type: '',
    action_type: '',
    violation_details: '',
    action_reason: '',
    ban_duration_days: ''
  });

  // Form states for restore modal
  const [restoreForm, setRestoreForm] = useState({
    restoration_reason: '',
    restoration_notes: ''
  });

  const [dismissReason, setDismissReason] = useState('');

  // useEffect để gọi API khi tab hoặc pagination thay đổi
  useEffect(() => {
    if (activeTab === 'reports') {
      fetchReports();
    } else if (activeTab === 'banned') {
      fetchBannedTracks();
    } else if (activeTab === 'restoration') {
      fetchRestorationHistory();
    }
  }, [activeTab, currentPage, filters]);

  // API calls using service
  const fetchReports = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        ...filters
      };
      
      const response = await trackReportService.getReports(params);
      
      if (response.success) {
        setReports(response.data.data || []);
        setTotalPages(response.data.last_page || 1);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      alert('Lỗi khi tải danh sách báo cáo: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchBannedTracks = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        search: filters.search
      };
      
      const response = await trackReportService.getBannedTracks(params);
      
      if (response.success) {
        setBannedTracks(response.data.data || []);
        setTotalPages(response.data.last_page || 1);
      }
    } catch (error) {
      console.error('Error fetching banned tracks:', error);
      alert('Lỗi khi tải danh sách track bị ban: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchRestorationHistory = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        search: filters.search
      };
      
      const response = await trackReportService.getRestorationHistory(params);
      
      if (response.success) {
        setRestorationHistory(response.data.data || []);
        setTotalPages(response.data.last_page || 1);
      }
    } catch (error) {
      console.error('Error fetching restoration history:', error);
      alert('Lỗi khi tải lịch sử khôi phục: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchReportDetail = async (reportId) => {
    try {
      const response = await trackReportService.getReportDetail(reportId);
      
      if (response.success) {
        setSelectedReport(response.data);
        setShowDetailModal(true);
      }
    } catch (error) {
      console.error('Error fetching report detail:', error);
      alert('Lỗi khi tải chi tiết báo cáo: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleBanTrack = async () => {
    try {
      const payload = {
        report_id: selectedReport.report_id,
        ...banForm
      };

      const response = await trackReportService.banTrack(payload);

      if (response.success) {
        alert('Đã cấm track thành công!');
        setShowBanModal(false);
        setShowDetailModal(false);
        setBanForm({
          violation_type: '',
          action_type: '',
          violation_details: '',
          action_reason: '',
          ban_duration_days: ''
        });
        fetchReports();
      }
    } catch (error) {
      console.error('Error banning track:', error);
      alert('Lỗi khi cấm track: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleRestoreTrack = async () => {
    try {
      const payload = {
        violation_id: selectedViolation.violation_id,
        ...restoreForm
      };

      const response = await trackReportService.restoreTrack(payload);

      if (response.success) {
        // Hiển thị toast notification thay vì alert
        const toast = document.createElement('div');
        toast.className = 'toast-notification success';
        toast.innerHTML = `
          <div class="toast-content">
            <span class="toast-icon">✅</span>
            <span class="toast-message">Đã khôi phục track thành công! Nghệ sĩ sẽ nhận được thông báo.</span>
          </div>
        `;
        toast.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: #d4edda;
          color: #155724;
          padding: 12px 16px;
          border-radius: 8px;
          border: 1px solid #c3e6cb;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          z-index: 1000;
          max-width: 400px;
          font-family: inherit;
          animation: slideIn 0.3s ease-out;
        `;
        
        // Thêm CSS animation nếu chưa có
        if (!document.querySelector('#toast-animations')) {
          const style = document.createElement('style');
          style.id = 'toast-animations';
          style.textContent = `
            @keyframes slideIn {
              0% {
                transform: translateX(100%);
                opacity: 0;
              }
              100% {
                transform: translateX(0);
                opacity: 1;
              }
            }
            @keyframes slideOut {
              0% {
                transform: translateX(0);
                opacity: 1;
              }
              100% {
                transform: translateX(100%);
                opacity: 0;
              }
            }
          `;
          document.head.appendChild(style);
        }
        
        document.body.appendChild(toast);
        
        // Tự động xóa sau 5 giây
        setTimeout(() => {
          if (toast.parentNode) {
            toast.remove();
          }
        }, 5000);

        setShowRestoreModal(false);
        setRestoreForm({
          restoration_reason: '',
          restoration_notes: ''
        });
        fetchBannedTracks();
      }
    } catch (error) {
      console.error('Error restoring track:', error);
      alert('Lỗi khi khôi phục track: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDismissReport = async () => {
    if (!dismissReason) return;

    try {
      const response = await trackReportService.dismissReport(selectedReport.report_id, dismissReason);

      if (response.success) {
        alert('Đã từ chối báo cáo thành công!');
        setShowDismissModal(false);
        setDismissReason('');
        fetchReports();
      }
    } catch (error) {
      console.error('Error dismissing report:', error);
      alert('Lỗi khi từ chối báo cáo: ' + (error.response?.data?.message || error.message));
    }
  };

  // Effects
  useEffect(() => {
    console.log('TrackReports component mounted', { activeTab, currentPage, filters });
  }, []);

  useEffect(() => {
    console.log('Tab or pagination changed', { activeTab, currentPage, filters });
    
    if (activeTab === 'reports') {
      fetchReports();
    } else if (activeTab === 'banned') {
      fetchBannedTracks();
    } else if (activeTab === 'restoration') {
      fetchRestorationHistory();
    }
  }, [activeTab, currentPage, filters]);

  // Helper functions
  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { text: 'Chờ xử lý', class: 'pending' },
      investigating: { text: 'Đang xử lý', class: 'investigating' },
      resolved_valid: { text: 'Đã xử lý - Hợp lệ', class: 'resolved-valid' },
      resolved_invalid: { text: 'Đã xử lý - Không hợp lệ', class: 'resolved-invalid' },
      dismissed: { text: 'Đã từ chối', class: 'dismissed' }
    };
    
    const statusInfo = statusMap[status] || { text: status, class: 'default' };
    return <span className={cx('status-badge', statusInfo.class)}>{statusInfo.text}</span>;
  };

  const getReasonText = (reason) => {
    const reasonMap = {
      copyright: 'Vi phạm bản quyền',
      inappropriate_content: 'Nội dung không phù hợp',
      spam: 'Spam',
      hate_speech: 'Ngôn từ thù địch',
      violence: 'Bạo lực',
      other: 'Khác'
    };
    return reasonMap[reason] || reason;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('vi-VN');
  };

  // Render functions
  const renderReportsTab = () => (
    <div className={cx('tab-content')}>
      {/* Filters */}
      <div className={cx('filters')}>
        <select 
          value={filters.status} 
          onChange={(e) => setFilters({...filters, status: e.target.value})}
          className={cx('filter-select')}
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="pending">Chờ xử lý</option>
          <option value="investigating">Đang xử lý</option>
          <option value="resolved_valid">Đã xử lý - Hợp lệ</option>
          <option value="resolved_invalid">Đã xử lý - Không hợp lệ</option>
          <option value="dismissed">Đã từ chối</option>
        </select>

        <select 
          value={filters.reason} 
          onChange={(e) => setFilters({...filters, reason: e.target.value})}
          className={cx('filter-select')}
        >
          <option value="all">Tất cả lý do</option>
          <option value="copyright">Vi phạm bản quyền</option>
          <option value="inappropriate_content">Nội dung không phù hợp</option>
          <option value="spam">Spam</option>
          <option value="hate_speech">Ngôn từ thù địch</option>
          <option value="violence">Bạo lực</option>
          <option value="other">Khác</option>
        </select>

        <input
          type="text"
          placeholder="Tìm kiếm..."
          value={filters.search}
          onChange={(e) => setFilters({...filters, search: e.target.value})}
          className={cx('search-input')}
        />
      </div>

      {/* Reports table */}
      {reports.length > 0 ? (
        <div className={cx('table-container')}>
          <table className={cx('reports-table')}>
            <thead>
              <tr>
                <th>Bài hát</th>
                <th>Người báo cáo</th>
                <th>Lý do</th>
                <th>Trạng thái</th>
                <th>Ngày báo cáo</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.report_id}>
                  <td>
                    <div className={cx('track-info')}>
                      <strong>{report.track?.title || 'N/A'}</strong>
                    </div>
                  </td>
                  <td>{report.user?.display_name || 'N/A'}</td>
                  <td>{getReasonText(report.reason)}</td>
                  <td>{getStatusBadge(report.status)}</td>
                  <td>{formatDate(report.report_date)}</td>
                  <td>
                    <div className={cx('action-buttons')}>
                      <button 
                        className={cx('btn', 'btn-info')}
                        onClick={() => fetchReportDetail(report.report_id)}
                      >
                        Xem chi tiết
                      </button>
                      {report.status === 'pending' && (
                        <>
                          <button 
                            className={cx('btn', 'btn-danger')}
                            onClick={() => {
                              setSelectedReport(report);
                              setShowBanModal(true);
                            }}
                          >
                            Ban
                          </button>
                          <button 
                            className={cx('btn', 'btn-secondary')}
                            onClick={() => {
                              setSelectedReport(report);
                              setShowDismissModal(true);
                            }}
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={cx('empty-state')}>
          <div className={cx('empty-icon')}>📝</div>
          <div className={cx('empty-message')}>Không có báo cáo vi phạm nào</div>
          <div className={cx('empty-description')}>
            Chưa có báo cáo vi phạm nào được gửi hoặc không tìm thấy kết quả phù hợp với bộ lọc hiện tại.
          </div>
        </div>
      )}
    </div>
  );

  const renderBannedTab = () => (
    <div className={cx('tab-content')}>
      {/* Search */}
      <div className={cx('filters')}>
        <input
          type="text"
          placeholder="Tìm kiếm track bị ban..."
          value={filters.search}
          onChange={(e) => setFilters({...filters, search: e.target.value})}
          className={cx('search-input')}
        />
      </div>

      {/* Banned tracks table */}
      {bannedTracks.length > 0 ? (
        <div className={cx('table-container')}>
          <table className={cx('reports-table')}>
            <thead>
              <tr>
                <th>Bài hát</th>
                <th>Loại vi phạm</th>
                <th>Hành động</th>
                <th>Ngày vi phạm</th>
                <th>Admin xử lý</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {bannedTracks.map((violation) => (
                <tr key={violation.violation_id}>
                  <td>
                    <div className={cx('track-info')}>
                      <strong>{violation.track?.title || 'N/A'}</strong>
                    </div>
                  </td>
                  <td>{getReasonText(violation.violation_type)}</td>
                  <td>
                    <span className={cx('action-type', violation.action_type)}>
                      {violation.action_type === 'temporary_ban' ? 'Cấm tạm thời' :
                       violation.action_type === 'permanent_ban' ? 'Cấm vĩnh viễn' :
                       violation.action_type === 'content_removal' ? 'Xóa nội dung' : violation.action_type}
                    </span>
                  </td>
                  <td>{formatDate(violation.violation_date)}</td>
                  <td>{violation.admin?.display_name || 'N/A'}</td>
                  <td>
                    <button 
                      className={cx('btn', 'btn-success')}
                      onClick={() => {
                        setSelectedViolation(violation);
                        setShowRestoreModal(true);
                      }}
                    >
                      Khôi phục
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={cx('empty-state')}>
          <div className={cx('empty-icon')}>🚫</div>
          <div className={cx('empty-message')}>Không có track nào bị ban</div>
          <div className={cx('empty-description')}>
            Chưa có track nào bị ban hoặc không tìm thấy kết quả phù hợp với từ khóa tìm kiếm.
          </div>
        </div>
      )}
    </div>
  );

  const renderRestorationTab = () => (
    <div className={cx('tab-content')}>
      {/* Search */}
      <div className={cx('filters')}>
        <input
          type="text"
          placeholder="Tìm kiếm lịch sử khôi phục..."
          value={filters.search}
          onChange={(e) => setFilters({...filters, search: e.target.value})}
          className={cx('search-input')}
        />
      </div>

      {/* Restoration history table */}
      {restorationHistory.length > 0 ? (
        <div className={cx('table-container')}>
          <table className={cx('reports-table')}>
            <thead>
              <tr>
                <th>Bài hát</th>
                <th>Lý do khôi phục</th>
                <th>Ngày khôi phục</th>
                <th>Admin khôi phục</th>
                <th>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {restorationHistory.map((restoration) => (
                <tr key={restoration.restoration_id}>
                  <td>
                    <div className={cx('track-info')}>
                      <strong>{restoration.track?.title || 'N/A'}</strong>
                    </div>
                  </td>
                  <td>{restoration.restoration_reason}</td>
                  <td>{formatDate(restoration.restored_at)}</td>
                  <td>{restoration.admin?.display_name || 'N/A'}</td>
                  <td>{restoration.restoration_notes || 'Không có'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={cx('empty-state')}>
          <div className={cx('empty-icon')}>🔄</div>
          <div className={cx('empty-message')}>Không có lịch sử khôi phục</div>
          <div className={cx('empty-description')}>
            Chưa có track nào được khôi phục hoặc không tìm thấy kết quả phù hợp với từ khóa tìm kiếm.
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className={cx('track-reports-container')}>
      <div className={cx('header')}>
        <h1>Quản lí báo cáo vi phạm</h1>
      </div>

      {/* Tabs */}
      <div className={cx('tabs')}>
        <button 
          className={cx('tab', { active: activeTab === 'reports' })}
          onClick={() => {
            console.log('Switching to reports tab');
            setActiveTab('reports');
            setCurrentPage(1);
          }}
        >
          Báo cáo vi phạm
        </button>
        <button 
          className={cx('tab', { active: activeTab === 'banned' })}
          onClick={() => {
            console.log('Switching to banned tab');
            setActiveTab('banned');
            setCurrentPage(1);
          }}
        >
          Lịch sử ban
        </button>
        <button 
          className={cx('tab', { active: activeTab === 'restoration' })}
          onClick={() => {
            console.log('Switching to restoration tab');
            setActiveTab('restoration');
            setCurrentPage(1);
          }}
        >
          Lịch sử khôi phục
        </button>
        <button 
          className={cx('tab', { active: activeTab === 'content-management' })}
          onClick={() => {
            console.log('Switching to content management tab');
            setActiveTab('content-management');
            setCurrentPage(1);
          }}
        >
          Track & Podcast Management
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className={cx('loading')}>
          <div>Đang tải dữ liệu...</div>
        </div>
      ) : (
        <div>
          {activeTab === 'reports' && renderReportsTab()}
          {activeTab === 'banned' && renderBannedTab()}
          {activeTab === 'restoration' && renderRestorationTab()}
          {activeTab === 'content-management' && <TrackPodcastManagement />}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={cx('pagination-container')}>
          <div className={cx('pagination-info')}>
            Trang {currentPage} / {totalPages}
          </div>
          <div className={cx('pagination')}>
            {currentPage > 1 && (
              <button 
                onClick={() => setCurrentPage(currentPage - 1)}
                className={cx('pagination-btn')}
              >
                ‹ Trước
              </button>
            )}
            
            {/* Hiển thị các số trang */}
            {(() => {
              const pages = [];
              const startPage = Math.max(1, currentPage - 2);
              const endPage = Math.min(totalPages, currentPage + 2);

              // First page
              if (startPage > 1) {
                pages.push(
                  <button
                    key={1}
                    onClick={() => setCurrentPage(1)}
                    className={cx('pagination-btn')}
                  >
                    1
                  </button>
                );
                if (startPage > 2) {
                  pages.push(<span key="dots1" className={cx('pagination-dots')}>...</span>);
                }
              }

              // Page numbers
              for (let i = startPage; i <= endPage; i++) {
                pages.push(
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i)}
                    className={cx('pagination-btn', { active: currentPage === i })}
                  >
                    {i}
                  </button>
                );
              }

              // Last page
              if (endPage < totalPages) {
                if (endPage < totalPages - 1) {
                  pages.push(<span key="dots2" className={cx('pagination-dots')}>...</span>);
                }
                pages.push(
                  <button
                    key={totalPages}
                    onClick={() => setCurrentPage(totalPages)}
                    className={cx('pagination-btn')}
                  >
                    {totalPages}
                  </button>
                );
              }

              return pages;
            })()}
            
            {currentPage < totalPages && (
              <button 
                onClick={() => setCurrentPage(currentPage + 1)}
                className={cx('pagination-btn')}
              >
                Tiếp ›
              </button>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedReport && (
        <div className={cx('modal-overlay')} onClick={() => setShowDetailModal(false)}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Chi tiết báo cáo</h2>
              <button className={cx('close-btn')} onClick={() => setShowDetailModal(false)}>×</button>
            </div>
            <div className={cx('modal-content')}>
              <div className={cx('detail-section')}>
                <h3>Thông tin bài hát</h3>
                <p><strong>Tên bài hát:</strong> {selectedReport.track?.title}</p>
                <p><strong>Nghệ sĩ:</strong> {selectedReport.track?.artists?.map(a => a.name).join(', ') || 'N/A'}</p>
              </div>
              
              <div className={cx('detail-section')}>
                <h3>Thông tin báo cáo</h3>
                <p><strong>Người báo cáo:</strong> {selectedReport.user?.display_name}</p>
                <p><strong>Lý do:</strong> {getReasonText(selectedReport.reason)}</p>
                <p><strong>Chi tiết:</strong> {selectedReport.additional_details || 'Không có'}</p>
                <p><strong>Ngày báo cáo:</strong> {formatDate(selectedReport.report_date)}</p>
                <p><strong>Trạng thái:</strong> {getStatusBadge(selectedReport.status)}</p>
              </div>

              {selectedReport.status !== 'pending' && (
                <div className={cx('detail-section')}>
                  <h3>Thông tin xử lý</h3>
                  <p><strong>Ngày xử lý:</strong> {selectedReport.resolved_at ? formatDate(selectedReport.resolved_at) : 'N/A'}</p>
                  <p><strong>Admin xử lý:</strong> {selectedReport.admin?.display_name || 'N/A'}</p>
                  <p><strong>Ghi chú xử lý:</strong> {selectedReport.resolution_note || 'Không có'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ban Modal */}
      {showBanModal && (
        <div className={cx('modal-overlay')} onClick={() => setShowBanModal(false)}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Cấm bài hát</h2>
              <button className={cx('close-btn')} onClick={() => setShowBanModal(false)}>×</button>
            </div>
            <div className={cx('modal-content')}>
              <form onSubmit={(e) => { e.preventDefault(); handleBanTrack(); }}>
                <div className={cx('form-group')}>
                  <label>Loại vi phạm:</label>
                  <select 
                    value={banForm.violation_type}
                    onChange={(e) => setBanForm({...banForm, violation_type: e.target.value})}
                    required
                  >
                    <option value="">Chọn loại vi phạm</option>
                    <option value="copyright">Vi phạm bản quyền</option>
                    <option value="inappropriate_content">Nội dung không phù hợp</option>
                    <option value="spam">Spam</option>
                    <option value="hate_speech">Ngôn từ thù địch</option>
                    <option value="violence">Bạo lực</option>
                    <option value="other">Khác</option>
                  </select>
                </div>

                <div className={cx('form-group')}>
                  <label>Hành động:</label>
                  <select 
                    value={banForm.action_type}
                    onChange={(e) => setBanForm({...banForm, action_type: e.target.value})}
                    required
                  >
                    <option value="">Chọn hành động</option>
                    <option value="warning">Cảnh báo</option>
                    <option value="temporary_ban">Cấm tạm thời</option>
                    <option value="permanent_ban">Cấm vĩnh viễn</option>
                    <option value="content_removal">Xóa nội dung</option>
                  </select>
                </div>

                {banForm.action_type === 'temporary_ban' && (
                  <div className={cx('form-group')}>
                    <label>Số ngày cấm:</label>
                    <input 
                      type="number"
                      min="1"
                      value={banForm.ban_duration_days}
                      onChange={(e) => setBanForm({...banForm, ban_duration_days: e.target.value})}
                      required
                    />
                  </div>
                )}

                <div className={cx('form-group')}>
                  <label>Chi tiết vi phạm:</label>
                  <textarea 
                    value={banForm.violation_details}
                    onChange={(e) => setBanForm({...banForm, violation_details: e.target.value})}
                    rows="3"
                    required
                  />
                </div>

                <div className={cx('form-group')}>
                  <label>Lý do hành động:</label>
                  <textarea 
                    value={banForm.action_reason}
                    onChange={(e) => setBanForm({...banForm, action_reason: e.target.value})}
                    rows="3"
                    required
                  />
                </div>

                <div className={cx('form-actions')}>
                  <button type="button" onClick={() => setShowBanModal(false)}>Hủy</button>
                  <button type="submit" className={cx('btn-danger')}>Cấm bài hát</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Restore Modal */}
      {showRestoreModal && (
        <div className={cx('modal-overlay')} onClick={() => setShowRestoreModal(false)}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Khôi phục bài hát</h2>
              <button className={cx('close-btn')} onClick={() => setShowRestoreModal(false)}>×</button>
            </div>
            <div className={cx('modal-content')}>
              <form onSubmit={(e) => { e.preventDefault(); handleRestoreTrack(); }}>
                <div className={cx('form-group')}>
                  <label>Lý do khôi phục:</label>
                  <textarea 
                    value={restoreForm.restoration_reason}
                    onChange={(e) => setRestoreForm({...restoreForm, restoration_reason: e.target.value})}
                    rows="3"
                    required
                  />
                </div>

                <div className={cx('form-group')}>
                  <label>Ghi chú (tùy chọn):</label>
                  <textarea 
                    value={restoreForm.restoration_notes}
                    onChange={(e) => setRestoreForm({...restoreForm, restoration_notes: e.target.value})}
                    rows="2"
                  />
                </div>

                <div className={cx('form-actions')}>
                  <button type="button" onClick={() => setShowRestoreModal(false)}>Hủy</button>
                  <button type="submit" className={cx('btn-success')}>Khôi phục</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Dismiss Modal */}
      {showDismissModal && (
        <div className={cx('modal-overlay')} onClick={() => setShowDismissModal(false)}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Từ chối báo cáo</h2>
              <button className={cx('close-btn')} onClick={() => setShowDismissModal(false)}>×</button>
            </div>
            <div className={cx('modal-body')}>
              <form onSubmit={(e) => { e.preventDefault(); handleDismissReport(); }}>
                <div className={cx('form-group')}>
                  <label>Lý do từ chối:</label>
                  <textarea
                    value={dismissReason}
                    onChange={(e) => setDismissReason(e.target.value)}
                    placeholder="Nhập lý do từ chối báo cáo..."
                    required
                    rows={4}
                    className={cx('form-textarea')}
                  />
                </div>
                <div className={cx('modal-footer')}>
                  <button type="button" className={cx('btn', 'btn-secondary')} onClick={() => setShowDismissModal(false)}>
                    Hủy
                  </button>
                  <button type="submit" className={cx('btn', 'btn-primary')}>
                    Xác nhận
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackReports;