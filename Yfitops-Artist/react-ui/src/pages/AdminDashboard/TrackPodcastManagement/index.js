import React, { useState, useEffect } from 'react';
import styles from './TrackPodcastManagement.module.scss';
import classNames from 'classnames/bind';
import trackPodcastService from '../../../services/trackPodcastService';

const cx = classNames.bind(styles);

const TrackPodcastManagement = () => {
  // Basic states
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Filter states
  const [contentType, setContentType] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Modal states
  const [selectedContent, setSelectedContent] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  
  // Ban form
  const [banReason, setBanReason] = useState('');

  // Fetch data function
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        page: currentPage,
        per_page: 8,
        content_type: contentType,
        status: status,
        search: search
      };
      
      const response = await trackPodcastService.getContent(params);
      
      if (response && response.success) {
        const data = response.data?.data || [];
        const totalPages = response.data?.last_page || 1;
        
        setContent(data);
        setTotalPages(totalPages);
      } else {
        setContent([]);
        setError('Không thể tải dữ liệu');
      }
    } catch (err) {
      console.error('Error fetching content:', err);
      setContent([]);
      setError('Lỗi khi tải dữ liệu: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Load data when page changes
  useEffect(() => {
    fetchData();
  }, [currentPage]);

  // Handle filter changes immediately (không debounce)
  useEffect(() => {
    setCurrentPage(1); // Reset về trang 1
  }, [contentType, status]);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1); // Reset về trang 1 khi search
    }, search ? 500 : 0);

    return () => clearTimeout(timeoutId);
  }, [search]);

  // Load data on mount
  useEffect(() => {
    fetchData();
  }, []);

  // Handle filter changes
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  // Event handlers
  const handleContentTypeChange = (e) => {
    setContentType(e.target.value);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleViewDetail = (item) => {
    setSelectedContent(item);
    setShowDetailModal(true);
  };

  const handleShowBanModal = (item) => {
    setSelectedContent(item);
    setShowBanModal(true);
    setBanReason('');
  };

  const handleCloseModals = () => {
    setShowDetailModal(false);
    setShowBanModal(false);
    setSelectedContent(null);
    setBanReason('');
  };

  const handleBanContent = async () => {
    if (!banReason.trim()) {
      alert('Vui lòng nhập lý do ban');
      return;
    }

    try {
      let response;
      
      if (selectedContent.type === 'track') {
        response = await trackPodcastService.banTrack({
          track_id: selectedContent.id,
          reason: banReason,
          violation_type: 'other',
          action_type: 'permanent_ban',
          violation_details: banReason,
          action_reason: banReason
        });
      } else {
        response = await trackPodcastService.banPodcast({
          podcast_id: selectedContent.id,
          reason: banReason
        });
      }

      if (response && response.success) {
        alert(`${selectedContent.type === 'track' ? 'Track' : 'Podcast'} đã được ban thành công!`);
        handleCloseModals();
        fetchData();
      } else {
        alert('Có lỗi xảy ra khi ban nội dung');
      }
    } catch (error) {
      console.error('Error banning content:', error);
      alert('Lỗi khi ban nội dung: ' + (error.response?.data?.message || error.message));
    }
  };

  // Helper functions
  const getStatusBadge = (itemStatus) => {
    if (itemStatus === 'active') {
      return <span className={cx('status-badge', 'active')}>Hoạt động</span>;
    } else if (itemStatus === 'banned') {
      return <span className={cx('status-badge', 'banned')}>Đã ban</span>;
    } else {
      return <span className={cx('status-badge', 'default')}>{itemStatus}</span>;
    }
  };

  const getTypeBadge = (itemType) => {
    if (itemType === 'track') {
      return <span className={cx('type-badge', 'track')}>Track</span>;
    } else if (itemType === 'podcast') {
      return <span className={cx('type-badge', 'podcast')}>Podcast</span>;
    } else {
      return <span className={cx('type-badge', 'default')}>{itemType}</span>;
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN');
  };

  return (
    <div className={cx('track-podcast-management-container')}>
      <div className={cx('header')}>
        <h1>Track & Podcast Management</h1>
        <p>Quản lý và kiểm duyệt nội dung từ nghệ sĩ và creator</p>
      </div>

      {/* Filters */}
      <div className={cx('filters')}>
        <select 
          value={contentType} 
          onChange={handleContentTypeChange}
          className={cx('filter-select')}
        >
          <option value="all">Tất cả loại</option>
          <option value="track">Track</option>
          <option value="podcast">Podcast</option>
        </select>

        <select 
          value={status} 
          onChange={handleStatusChange}
          className={cx('filter-select')}
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="banned">Đã ban</option>
        </select>

        <input
          type="text"
          placeholder="Tìm kiếm..."
          value={search}
          onChange={handleSearchChange}
          className={cx('search-input')}
        />
      </div>

      {/* Error message */}
      {error && (
        <div className={cx('error-message')}>
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className={cx('loading')}>
          <div>Đang tải dữ liệu...</div>
        </div>
      ) : (
        <div className={cx('content-section')}>
          {content.length > 0 ? (
            <div className={cx('table-container')}>
              <table className={cx('content-table')}>
                <thead>
                  <tr>
                    <th>Ảnh</th>
                    <th>Track/Podcast</th>
                    <th>Nghệ sĩ/Creator</th>
                    <th>Loại</th>
                    <th>Trạng thái</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {content.map((item, index) => (
                    <tr key={`${item.type}-${item.id}-${index}`}>
                      <td>
                        <img 
                          src={item.image_url || '/default-cover.jpg'} 
                          alt={item.title}
                          className={cx('content-image')}
                          onError={(e) => { e.target.src = '/default-cover.jpg'; }}
                        />
                      </td>
                      <td>
                        <div className={cx('content-info')}>
                          <strong>{item.title}</strong>
                          {item.explicit && <span className={cx('explicit-badge')}>E</span>}
                        </div>
                      </td>
                      <td>
                        <div className={cx('owner-info')}>
                          <strong>{item.owner?.name || 'N/A'}</strong>
                          <small>{item.owner?.type === 'artist' ? 'Nghệ sĩ' : 'Creator'}</small>
                        </div>
                      </td>
                      <td>{getTypeBadge(item.type)}</td>
                      <td>{getStatusBadge(item.status)}</td>
                      <td>
                        <div className={cx('action-buttons')}>
                          <button 
                            className={cx('btn', 'btn-info')}
                            onClick={() => handleViewDetail(item)}
                          >
                            Xem chi tiết
                          </button>
                          <button 
                            className={cx('btn', 'btn-danger')}
                            onClick={() => handleShowBanModal(item)}
                          >
                            Ban
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={cx('empty-state')}>
              <div className={cx('empty-icon')}>🎵</div>
              <div className={cx('empty-message')}>Không có nội dung nào</div>
              <div className={cx('empty-description')}>
                Chưa có track hoặc podcast nào hoặc không tìm thấy kết quả phù hợp với bộ lọc hiện tại.
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination - chỉ hiện khi có hơn 8 items */}
      {totalPages > 1 && (
        <div className={cx('pagination-container')}>
          <div className={cx('pagination-info')}>
            Trang {currentPage} / {totalPages}
          </div>
          <div className={cx('pagination')}>
            {currentPage > 1 && (
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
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
                    onClick={() => handlePageChange(1)}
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
                    onClick={() => handlePageChange(i)}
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
                    onClick={() => handlePageChange(totalPages)}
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
                onClick={() => handlePageChange(currentPage + 1)}
                className={cx('pagination-btn')}
              >
                Tiếp ›
              </button>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedContent && (
        <div className={cx('modal-overlay')} onClick={handleCloseModals}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Chi tiết {selectedContent.type === 'track' ? 'Track' : 'Podcast'}</h2>
              <button className={cx('close-btn')} onClick={handleCloseModals}>×</button>
            </div>
            <div className={cx('modal-content')}>
              <div className={cx('detail-content')}>
                <div className={cx('detail-image')}>
                  <img 
                    src={selectedContent.image_url || '/default-cover.jpg'} 
                    alt={selectedContent.title}
                    onError={(e) => { e.target.src = '/default-cover.jpg'; }}
                  />
                </div>
                <div className={cx('detail-info')}>
                  <h3>{selectedContent.title}</h3>
                  <p><strong>Loại:</strong> {selectedContent.type === 'track' ? 'Track' : 'Podcast'}</p>
                  <p><strong>Chủ sở hữu:</strong> {selectedContent.owner?.name || 'N/A'} ({selectedContent.owner?.type === 'artist' ? 'Nghệ sĩ' : 'Creator'})</p>
                  <p><strong>Thời lượng:</strong> {formatDuration(selectedContent.duration)}</p>
                  <p><strong>Trạng thái:</strong> {getStatusBadge(selectedContent.status)}</p>
                  <p><strong>Ngày tạo:</strong> {formatDate(selectedContent.created_at)}</p>
                  {selectedContent.explicit && <p><strong>Nội dung:</strong> <span className={cx('explicit-badge')}>Explicit</span></p>}
                  {selectedContent.description && (
                    <div>
                      <strong>Mô tả:</strong>
                      <p className={cx('description')}>{selectedContent.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ban Modal */}
      {showBanModal && selectedContent && (
        <div className={cx('modal-overlay')} onClick={handleCloseModals}>
          <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Ban {selectedContent.type === 'track' ? 'Track' : 'Podcast'}</h2>
              <button className={cx('close-btn')} onClick={handleCloseModals}>×</button>
            </div>
            <div className={cx('modal-content')}>
              <div className={cx('content-preview')}>
                <strong>{selectedContent.title}</strong>
                <p>Chủ sở hữu: {selectedContent.owner?.name || 'N/A'}</p>
              </div>

              <div className={cx('form-group')}>
                <label>Lý do ban</label>
                <textarea
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Nhập lý do ban nội dung này..."
                  rows="4"
                />
              </div>

              <div className={cx('form-actions')}>
                <button type="button" onClick={handleCloseModals}>
                  Hủy
                </button>
                <button 
                  className={cx('btn-danger')} 
                  onClick={handleBanContent}
                  disabled={!banReason.trim()}
                >
                  Ban
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackPodcastManagement; 