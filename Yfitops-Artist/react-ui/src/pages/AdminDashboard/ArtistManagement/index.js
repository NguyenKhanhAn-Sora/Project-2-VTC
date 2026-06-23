import React, { useState, useEffect } from 'react';
import styles from '../AdminDashboard.module.scss';
import classNames from 'classnames/bind';
import axios from 'axios';
import { API_URL } from '../../../services/axiosConfig';

const cx = classNames.bind(styles);

function ArtistManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' hoặc 'list'
  const [artistsData, setArtistsData] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: 12, // Hiển thị nhiều artist hơn trong một trang
    total: 0,
    lastPage: 1
  });
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // State cho popup
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  
  // Hàm lấy dữ liệu nghệ sĩ từ API
  const fetchArtistsData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Tạo tham số query
      const params = {
        page: pagination.currentPage,
        perPage: pagination.perPage,
        search: searchTerm,
        sortBy: sortBy,
        sortOrder: sortOrder,
        filter: filterType
      };
      
      // Cấu hình headers với token authentication
      const config = {
        params,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      };
      
      // Gọi API
      const response = await axios.get(`${API_URL}/api/admin/artists`, config);
      
      console.log('API Response:', response.data); // Debug log
        
      // Cập nhật state với dữ liệu từ API
      if (response.data.success && response.data.data) {
        const paginationData = response.data.data;
        // paginationData là Laravel pagination object
        setArtistsData(Array.isArray(paginationData.data) ? paginationData.data : []);
        setPagination({
          currentPage: paginationData.current_page || 1,
          perPage: paginationData.per_page || 12,
          total: paginationData.total || 0,
          lastPage: paginationData.last_page || 1
        });
      } else {
        setArtistsData([]);
        setPagination({
          currentPage: 1,
          perPage: 12,
          total: 0,
          lastPage: 1
        });
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Lỗi khi lấy dữ liệu nghệ sĩ:', err);
      console.error('Error response:', err.response?.data);
      
      if (err.response?.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (err.response?.status === 403) {
        setError('Bạn không có quyền truy cập. Vui lòng liên hệ quản trị viên.');
      } else {
        setError('Không thể tải dữ liệu nghệ sĩ. Vui lòng thử lại sau.');
      }
      setArtistsData([]); // Đảm bảo artistsData luôn là array
      setLoading(false);
    }
  };

  // Format ngày tháng
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Gọi API khi component được tải hoặc các tham số thay đổi
  useEffect(() => {
    fetchArtistsData();
  }, [pagination.currentPage, searchTerm, sortBy, sortOrder, filterType]);
  
  // Hàm xử lý khi người dùng nhấn Enter trong ô tìm kiếm
  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      // Reset về trang 1 khi tìm kiếm
      setPagination({...pagination, currentPage: 1});
      fetchArtistsData();
    }
  };
  
  // Xử lý thay đổi tìm kiếm
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };
  
  // Xử lý thay đổi loại lọc
  const handleFilterChange = (e) => {
    setFilterType(e.target.value);
    // Reset về trang 1 khi thay đổi filter
    setPagination({...pagination, currentPage: 1});
  };
  
  // Xử lý chuyển chế độ xem
  const toggleViewMode = () => {
    setViewMode(viewMode === 'grid' ? 'list' : 'grid');
  };
  
  // Xử lý thay đổi trang
  const handlePageChange = (page) => {
    if (page >= 1 && page <= pagination.lastPage) {
      setPagination({...pagination, currentPage: page});
    }
  };
  
  // Xử lý thay đổi sắp xếp
  const handleSortChange = (field) => {
    if (sortBy === field) {
      // Nếu đang sắp xếp theo field này, đảo chiều sắp xếp
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // Nếu chuyển sang field mới, mặc định sắp xếp giảm dần
      setSortBy(field);
      setSortOrder('desc');
    }
  };
  
  // Xử lý thao tác với artist
  const handleView = async (id) => {
    try {
      setLoadingDetail(true);
      
      // Cấu hình headers với token authentication
      const config = {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      };
      
      const response = await axios.get(`${API_URL}/api/admin/artists/${id}`, config);
      setSelectedArtist(response.data.data);
      setShowDetailModal(true);
    } catch (err) {
      console.error('Lỗi khi lấy chi tiết artist:', err);
      console.error('Error response:', err.response?.data);
      
      if (err.response?.status === 401) {
        alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (err.response?.status === 403) {
        alert('Bạn không có quyền truy cập. Vui lòng liên hệ quản trị viên.');
      } else {
        alert('Không thể tải thông tin chi tiết. Vui lòng thử lại.');
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  // Đóng popup
  const handleCloseModal = () => {
    setShowDetailModal(false);
    setSelectedArtist(null);
  };
  
  // Render các nút phân trang
  const renderPagination = () => {
    const { currentPage, lastPage } = pagination;
    const pages = [];
    
    // Luôn hiển thị trang đầu tiên
    pages.push(
      <button 
        key="first" 
        className={cx('page-btn', { active: currentPage === 1 })}
        onClick={() => handlePageChange(1)}
        disabled={currentPage === 1}
      >
        1
      </button>
    );
    
    // Thêm dấu chấm lửng nếu cần
    if (currentPage > 3) {
      pages.push(<span key="dots1" className={cx('page-dots')}>...</span>);
    }
    
    // Thêm các trang ở giữa
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(lastPage - 1, currentPage + 1); i++) {
      if (i === 1 || i === lastPage) continue; // Bỏ qua trang đầu và trang cuối vì đã được thêm riêng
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
    
    // Thêm dấu chấm lửng nếu cần
    if (currentPage < lastPage - 2) {
      pages.push(<span key="dots2" className={cx('page-dots')}>...</span>);
    }
    
    // Luôn hiển thị trang cuối cùng nếu có nhiều hơn 1 trang
    if (lastPage > 1) {
      pages.push(
        <button 
          key="last" 
          className={cx('page-btn', { active: currentPage === lastPage })}
          onClick={() => handlePageChange(lastPage)}
          disabled={currentPage === lastPage}
        >
          {lastPage}
        </button>
      );
    }
    
    return (
      <div className={cx('pagination-container')}>
        <button 
          className={cx('page-nav')} 
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          &laquo; Trước
        </button>
        
        <div className={cx('page-numbers')}>
          {pages}
        </div>
        
        <button 
          className={cx('page-nav')} 
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === lastPage}
        >
          Sau &raquo;
        </button>
      </div>
    );
  };

  // Render chế độ xem lưới (grid)
  const renderGridView = () => {
    if (loading) {
      return (
        <div className={cx('loading-container')}>
          <div className={cx('loading-spinner')}></div>
          <div>Đang tải dữ liệu...</div>
        </div>
      );
    }
    
    if (error) {
      return (
        <div className={cx('error-message')}>
          <i className="fas fa-exclamation-circle"></i>
          <span>{error}</span>
        </div>
      );
    }
    
    if (!Array.isArray(artistsData) || artistsData.length === 0) {
      return (
        <div className={cx('no-results')}>
          <i className="fas fa-users fa-3x"></i>
          <p>Không tìm thấy nghệ sĩ nào phù hợp</p>
        </div>
      );
    }
    
    return (
      <>
        <div className={cx('artist-grid')}>
          {artistsData.map(artist => (
            <div key={artist.id} className={cx('artist-card')}>
              <div className={cx('artist-card-header')}>
                <div 
                  className={cx('artist-avatar-large')} 
                  style={{ 
                    backgroundImage: `url(${artist.avatar || 'https://i.scdn.co/image/ab6761610000e5eb474bd6c955e3670a9b26b39d'})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                ></div>
                <div className={cx('artist-type-badge-corner')}>
                  <span className={cx('artist-type-badge', artist.type)}>
                    {artist.display_type}
                  </span>
                </div>
              </div>
              
              <div className={cx('artist-card-body')}>
                <h3 className={cx('artist-card-name')} title={artist.name}>{artist.name}</h3>
                
                <div className={cx('artist-joined')}>
                  <span className={cx('joined-label')}>Ngày tạo: </span>
                  <span className={cx('joined-date')}>{formatDate(artist.created_at)}</span>
                </div>
              </div>
              
              <div className={cx('artist-card-actions')}>
                <button 
                  className={cx('card-btn', 'view-center')}
                  onClick={() => handleView(artist.id)}
                  disabled={loadingDetail}
                  title="Xem chi tiết"
                >
                  {loadingDetail ? 'Đang tải...' : 'Xem chi tiết'}
                </button>
              </div>
            </div>
          ))}
        </div>
        
        {/* Phân trang */}
        {artistsData.length > 0 && renderPagination()}
      </>
    );
  };
  
  // Render chế độ xem danh sách (list)
  const renderListView = () => {
    if (loading) {
      return (
        <div className={cx('loading-container')}>
          <div className={cx('loading-spinner')}></div>
          <div>Đang tải dữ liệu...</div>
        </div>
      );
    }
    
    if (error) {
      return (
        <div className={cx('error-message')}>
          <i className="fas fa-exclamation-circle"></i>
          <span>{error}</span>
        </div>
      );
    }
    
    if (!Array.isArray(artistsData) || artistsData.length === 0) {
      return (
        <div className={cx('no-results')}>
          <i className="fas fa-users fa-3x"></i>
          <p>Không tìm thấy nghệ sĩ nào phù hợp</p>
        </div>
      );
    }
    
    return (
      <>
        <table className={cx('artist-table')}>
          <thead>
            <tr>
              <th onClick={() => handleSortChange('name')} className={cx('sortable-header')}>
                Tên
                {sortBy === 'name' && <span className={cx('sort-icon')}>{sortOrder === 'asc' ? '↑' : '↓'}</span>}
              </th>
              <th onClick={() => handleSortChange('created_at')} className={cx('sortable-header')}>
                Ngày tạo
                {sortBy === 'created_at' && <span className={cx('sort-icon')}>{sortOrder === 'asc' ? '↑' : '↓'}</span>}
              </th>
              <th onClick={() => handleSortChange('role')} className={cx('sortable-header')}>
                Loại
                {sortBy === 'role' && <span className={cx('sort-icon')}>{sortOrder === 'asc' ? '↑' : '↓'}</span>}
              </th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {artistsData.map(artist => (
              <tr key={artist.id}>
                <td>
                  <div className={cx('artist-info')}>
                    <div 
                      className={cx('artist-avatar')} 
                      style={{ 
                        backgroundImage: `url(${artist.avatar || 'https://i.scdn.co/image/ab6761610000e5eb474bd6c955e3670a9b26b39d'})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    ></div>
                    <span className={cx('artist-name')}>{artist.name}</span>
                  </div>
                </td>
                <td>{formatDate(artist.created_at)}</td>
                <td>
                  <span className={cx('artist-type-badge', artist.type)}>
                    {artist.display_type}
                  </span>
                </td>
                <td>
                  <div className={cx('action-buttons-center')}>
                    <button 
                      className={cx('btn', 'view-center')}
                      onClick={() => handleView(artist.id)}
                      disabled={loadingDetail}
                    >
                      {loadingDetail ? 'Đang tải...' : 'Xem chi tiết'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Phân trang */}
        {Array.isArray(artistsData) && artistsData.length > 0 && renderPagination()}
      </>
    );
  };
  
  return (
    <div className={cx('artist-management')}>
      <h1 className={cx('section-title')}>Quản lý Artist & Creator</h1>
      
      <div className={cx('management-header')}>
        <div className={cx('search-box')}>
          <span className={cx('search-icon')}>🔍</span>
          <input 
            type="text" 
            className={cx('search-input')} 
            placeholder="Tìm kiếm theo tên..."
            value={searchTerm}
            onChange={handleSearchChange}
            onKeyDown={handleSearchSubmit}
          />
        </div>
        
        <div className={cx('filter-container')}>
          <span className={cx('filter-label')}>Lọc:</span>
          <select 
            className={cx('filter-select')} 
            value={filterType}
            onChange={handleFilterChange}
          >
            <option value="all">Tất cả</option>
            <option value="artist">Artist</option>
            <option value="creator">Creator</option>
          </select>
          
          <div className={cx('view-toggle')}>
            <span className={cx('view-label')}>Hiển thị:</span>
            <button 
              className={cx('view-btn', { active: viewMode === 'grid' })}
              onClick={() => setViewMode('grid')}
              title="Xem dạng lưới"
            >
              <i className="fas fa-th"></i>
              <span>Lưới</span>
            </button>
            <button 
              className={cx('view-btn', { active: viewMode === 'list' })}
              onClick={() => setViewMode('list')}
              title="Xem dạng danh sách"
            >
              <i className="fas fa-list"></i>
              <span>Danh sách</span>
            </button>
          </div>
        </div>
      </div>

      <div className={cx('stats-summary')}>
        <div className={cx('stat-item')}>
          <span className={cx('stat-number')}>{pagination.total || 0}</span>
          <span className={cx('stat-label')}>Tổng Artist & Creator</span>
        </div>
        <div className={cx('stat-item')}>
          <span className={cx('stat-number')}>{Array.isArray(artistsData) ? artistsData.filter(a => a.type === 'artist').length : 0}</span>
          <span className={cx('stat-label')}>Artist</span>
        </div>
        <div className={cx('stat-item')}>
          <span className={cx('stat-number')}>{Array.isArray(artistsData) ? artistsData.filter(a => a.type === 'creator').length : 0}</span>
          <span className={cx('stat-label')}>Creator</span>
        </div>
      </div>
      
      <div className={cx('artist-container')}>
        {viewMode === 'grid' ? renderGridView() : renderListView()}
      </div>

      {/* Popup chi tiết artist */}
      {showDetailModal && selectedArtist && (
        <div className={cx('modal-overlay')} onClick={handleCloseModal}>
          <div className={cx('modal-content')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2 className={cx('modal-title')}>Thông tin chi tiết</h2>
              <button className={cx('modal-close')} onClick={handleCloseModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className={cx('modal-body')}>
              {/* Header Image */}
              {selectedArtist.header_image_url && (
                <div className={cx('artist-header-image')} 
                     style={{ backgroundImage: `url(${selectedArtist.header_image_url})` }}>
                </div>
              )}
              
              <div className={cx('artist-detail-content')}>
                {/* Avatar và tên */}
                <div className={cx('artist-main-info')}>
                  <div className={cx('artist-detail-avatar')} 
                       style={{ 
                         backgroundImage: `url(${selectedArtist.profile_image_url || 'https://i.scdn.co/image/ab6761610000e5eb474bd6c955e3670a9b26b39d'})` 
                       }}>
                  </div>
                  <div className={cx('artist-main-text')}>
                    <h3 className={cx('artist-detail-name')}>
                      {selectedArtist.name}
                    </h3>
                    <div className={cx('artist-detail-badges')}>
                       <span className={cx('artist-type-badge', selectedArtist.type)}>
                         {selectedArtist.display_type}
                       </span>
                    </div>
                  </div>
                </div>

                {/* Bio */}
                {selectedArtist.bio && (
                  <div className={cx('artist-detail-section')}>
                    <h4 className={cx('section-title')}>Tiểu sử</h4>
                    <p className={cx('artist-bio')}>{selectedArtist.bio}</p>
                  </div>
                )}

                {/* Thông tin khác */}
                <div className={cx('artist-detail-info')}>
                  <div className={cx('info-grid')}>
                    <div className={cx('info-item')}>
                      <span className={cx('info-label')}>Ngày tạo:</span>
                      <span className={cx('info-value')}>{formatDate(selectedArtist.created_at)}</span>
                    </div>
                    <div className={cx('info-item')}>
                      <span className={cx('info-label')}>Cập nhật lần cuối:</span>
                      <span className={cx('info-value')}>{formatDate(selectedArtist.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ArtistManagement; 