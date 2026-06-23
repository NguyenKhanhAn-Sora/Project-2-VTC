import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCheckCircle, 
  faTimesCircle, 
  faSpinner, 
  faMusic, 
  faPlay,
  faPause,
  faVolumeUp,
  faVolumeDown,
  faCalendarAlt,
  faUser,
  faEye,
  faSearch
} from '@fortawesome/free-solid-svg-icons';
import styles from './ContentModeration.module.scss';
import classNames from 'classnames/bind';
import WithAdminAuth from '../../components/WithAdminAuth';

const cx = classNames.bind(styles);

function ContentModeration() {
  console.log('ContentModeration component rendered'); // Debug log
  
  // State quản lý
  const [contentList, setContentList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedContent, setSelectedContent] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [contentTypeFilter, setContentTypeFilter] = useState('track');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  
  // State cho modal
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  
  // State cho audio player
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioElement, setAudioElement] = useState(null);
  const [volume, setVolume] = useState(0.5);
  const [currentAudioUrl, setCurrentAudioUrl] = useState(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchContentForModeration();
    
    // Cleanup khi component unmount
    return () => {
      if (audioElement) {
        audioElement.pause();
        setAudioElement(null);
      }
    };
  }, [contentTypeFilter, statusFilter, currentPage]);

  useEffect(() => {
    if (audioElement) {
      audioElement.volume = volume;
    }
  }, [volume, audioElement]);

  const fetchContentForModeration = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Bạn cần đăng nhập để truy cập');
        return;
      }

      const response = await fetch(`http://localhost:8000/api/admin/content-moderation?page=${currentPage}&per_page=${itemsPerPage}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success') {
        setContentList(data.data.data || []);
        setTotalPages(data.data.last_page || 1);
        setTotalItems(data.data.total || 0);
      } else {
        throw new Error(data.message || 'Không thể tải dữ liệu');
      }
    } catch (err) {
      console.error('Error fetching content:', err);
      setError('Không thể tải danh sách nội dung cần kiểm duyệt: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (content) => {
    setSelectedContent(content);
    setAdminNotes('');
    setShowModal(true);
    
    // Reset audio state
    if (audioElement) {
      audioElement.pause();
      setAudioElement(null);
      setAudioPlaying(false);
      setCurrentAudioUrl(null);
    }
  };

  const handleCloseModal = () => {
    if (audioElement) {
      audioElement.pause();
      setAudioElement(null);
      setAudioPlaying(false);
      setCurrentAudioUrl(null);
    }
    
    setShowModal(false);
    setSelectedContent(null);
  };

  const handleUpdateStatus = async (status) => {
    if (!selectedContent) return;

    try {
      setProcessing(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Bạn cần đăng nhập để thực hiện hành động này');
        return;
      }

      const endpoint = status === 'approved' 
        ? `http://localhost:8000/api/admin/content-moderation/${selectedContent.submission_id}/approve`
        : `http://localhost:8000/api/admin/content-moderation/${selectedContent.submission_id}/reject`;

      const body = status === 'rejected' 
        ? { rejection_reason: adminNotes || 'Không đạt yêu cầu' }
        : {};

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success') {
        // Cập nhật UI
        setContentList(contentList.filter(item => item.submission_id !== selectedContent.submission_id));
        setShowModal(false);
        setSelectedContent(null);
        
        alert(data.message || `Nội dung đã được ${status === 'approved' ? 'phê duyệt' : 'từ chối'}`);
      } else {
        throw new Error(data.message || 'Không thể cập nhật trạng thái');
      }
    } catch (err) {
      console.error('Error updating content status:', err);
      setError(`Không thể cập nhật trạng thái: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  // Handle direct action from card (approve/reject without opening modal)
  const handleDirectAction = async (status, content) => {
    const confirmMessage = status === 'approved' 
      ? `Bạn có chắc chắn muốn phê duyệt bài hát "${content.title}"?`
      : `Bạn có chắc chắn muốn từ chối bài hát "${content.title}"?`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      setProcessing(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Bạn cần đăng nhập để thực hiện hành động này');
        return;
      }

      const endpoint = status === 'approved' 
        ? `http://localhost:8000/api/admin/content-moderation/${content.submission_id}/approve`
        : `http://localhost:8000/api/admin/content-moderation/${content.submission_id}/reject`;

      const body = status === 'rejected' 
        ? { rejection_reason: 'Từ chối nhanh từ admin' }
        : {};

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === 'success') {
        // Cập nhật UI
        setContentList(contentList.filter(item => item.submission_id !== content.submission_id));
        alert(data.message || `Nội dung đã được ${status === 'approved' ? 'phê duyệt' : 'từ chối'}`);
      } else {
        throw new Error(data.message || 'Không thể cập nhật trạng thái');
      }
    } catch (err) {
      console.error('Error updating content status:', err);
      setError(`Không thể cập nhật trạng thái: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const playAudio = (url) => {
    if (!url) return;
    
    if (audioPlaying && audioElement) {
      audioElement.pause();
      setAudioPlaying(false);
      return;
    }
    
    if (audioElement && currentAudioUrl === url) {
      audioElement.play()
        .then(() => setAudioPlaying(true))
        .catch(err => {
          console.error('Không thể phát audio:', err);
          alert('Không thể phát file audio. Vui lòng thử lại sau.');
        });
    } else {
      const audio = new Audio(url);
      audio.addEventListener('ended', () => setAudioPlaying(false));
      audio.volume = volume;
      
      audio.play()
        .then(() => {
          setAudioPlaying(true);
          setAudioElement(audio);
          setCurrentAudioUrl(url);
        })
        .catch(err => {
          console.error('Không thể phát audio:', err);
          alert('Không thể phát file audio. Vui lòng thử lại sau.');
        });
    }
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioElement) {
      audioElement.volume = newVolume;
    }
  };

  const increaseVolume = () => {
    const newVolume = Math.min(1, volume + 0.1);
    setVolume(newVolume);
    if (audioElement) {
      audioElement.volume = newVolume;
    }
  };

  const decreaseVolume = () => {
    const newVolume = Math.max(0, volume - 0.1);
    setVolume(newVolume);
    if (audioElement) {
      audioElement.volume = newVolume;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1); // Reset về trang đầu khi search
    fetchContentForModeration();
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];

    // Previous button
    if (currentPage > 1) {
      pages.push(
        <button
          key="prev"
          onClick={() => handlePageChange(currentPage - 1)}
          className={cx('pagination-btn')}
        >
          ‹ Trước
        </button>
      );
    }

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 || // First page
        i === totalPages || // Last page
        (i >= currentPage - 1 && i <= currentPage + 1) // Pages around current
      ) {
        pages.push(
          <button
            key={i}
            onClick={() => handlePageChange(i)}
            className={cx('pagination-btn', { active: currentPage === i })}
          >
            {i}
          </button>
        );
      } else if (
        i === currentPage - 2 ||
        i === currentPage + 2
      ) {
        pages.push(
          <span key={`ellipsis-${i}`} className={cx('pagination-ellipsis')}>
            ...
          </span>
        );
      }
    }

    // Next button
    if (currentPage < totalPages) {
      pages.push(
        <button
          key="next"
          onClick={() => handlePageChange(currentPage + 1)}
          className={cx('pagination-btn')}
        >
          Tiếp ›
        </button>
      );
    }

    return (
      <div className={cx('pagination-container')}>
        <div className={cx('pagination-info')}>
          Hiển thị {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} trong tổng số {totalItems} bài hát
        </div>
        <div className={cx('pagination')}>
          {pages}
        </div>
      </div>
    );
  };

  return (
    <div className={cx('content-moderation-container')} style={{backgroundColor: '#f5f5f5', minHeight: '100vh', padding: '20px', width: '100%'}}>
      <h1 className={cx('page-title')} style={{color: '#333', textAlign: 'center', fontSize: '28px', marginBottom: '30px'}}>Kiểm duyệt nội dung</h1>

      {error && <div className={cx('error-message')}>{error}</div>}

      {/* Bộ lọc và tìm kiếm */}
      <div className={cx('filters-section')}>
        <div className={cx('filter-group')}>
          <label>Loại nội dung:</label>
          <span className={cx('content-type-label')}>Bài hát chờ phê duyệt</span>
        </div>

        <form onSubmit={handleSearch} className={cx('search-form')}>
          <input
            type="text"
            placeholder="Tìm kiếm theo tên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={cx('search-input')}
          />
          <button type="submit" className={cx('search-button')}>
            <FontAwesomeIcon icon={faSearch} />
          </button>
        </form>
      </div>

      {/* Danh sách nội dung */}
      <div className={cx('content-list-section')}>
        {loading ? (
          <div className={cx('loading-container')}>
            <FontAwesomeIcon icon={faSpinner} spin className={cx('loading-icon')} />
            <p>Đang tải danh sách nội dung...</p>
          </div>
        ) : (
          <>
            <div className={cx('content-stats')}>
              <span>Tổng số: {totalItems} bài hát chờ duyệt</span>
            </div>

            {contentList.length === 0 ? (
              <div className={cx('no-content')}>
                <FontAwesomeIcon icon={faMusic} className={cx('no-content-icon')} />
                <p>Không có bài hát nào cần kiểm duyệt</p>
              </div>
            ) : (
              <div className={cx('content-list')}>
                {contentList.map((content) => (
                  <div key={content.submission_id} className={cx('content-item')}>
                    <div className={cx('content-thumbnail')}>
                      {content.trackimage_url ? (
                        <img src={content.trackimage_url} alt={content.title || 'Track'} />
                      ) : (
                        <div className={cx('music-icon')}>
                          <FontAwesomeIcon icon={faMusic} />
                        </div>
                      )}
                    </div>
                    
                    <div className={cx('content-details')}>
                      <h3 className={cx('content-title')}>{content.title || 'Không có tiêu đề'}</h3>
                      <p className={cx('content-artist')}>{content.artist_name || 'Không rõ nghệ sĩ'}</p>
                    </div>

                    <div className={cx('content-actions')}>
                      <button 
                        onClick={() => handleViewDetails(content)}
                        className={cx('details-btn')}
                      >
                        <FontAwesomeIcon icon={faEye} />
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Phân trang */}
            {renderPagination()}
          </>
        )}
      </div>

      {/* Modal chi tiết */}
      {showModal && selectedContent && (
        <div className={cx('modal-overlay')} onClick={handleCloseModal}>
          <div className={cx('modal-content')} onClick={(e) => e.stopPropagation()}>
            <div className={cx('modal-header')}>
              <h2>Chi tiết bài hát</h2>
              <button onClick={handleCloseModal} className={cx('close-button')}>×</button>
            </div>

            <div className={cx('modal-body')}>
              <div className={cx('content-detail-section')}>
                <div className={cx('detail-row')}>
                  <strong>Tên bài hát:</strong>
                  <span>{selectedContent.title || 'Không có tiêu đề'}</span>
                </div>
                <div className={cx('detail-row')}>
                  <strong>Nghệ sĩ:</strong>
                  <span>{selectedContent.artist_name || 'Không rõ nghệ sĩ'}</span>
                </div>
                <div className={cx('detail-row')}>
                  <strong>Người gửi:</strong>
                  <span>{selectedContent.submitted_by || 'Không rõ'}</span>
                </div>
                <div className={cx('detail-row')}>
                  <strong>Ngày gửi:</strong>
                  <span>{formatDate(selectedContent.submitted_at)}</span>
                </div>
                {selectedContent.duration && (
                  <div className={cx('detail-row')}>
                    <strong>Thời lượng:</strong>
                    <span>{Math.floor(selectedContent.duration / 60)}:{(selectedContent.duration % 60).toString().padStart(2, '0')}</span>
                  </div>
                )}
                {selectedContent.explicit && (
                  <div className={cx('detail-row')}>
                    <strong>Nội dung:</strong>
                    <span className={cx('explicit-tag')}>Explicit</span>
                  </div>
                )}
                {selectedContent.genres && selectedContent.genres.length > 0 && (
                  <div className={cx('detail-row')}>
                    <strong>Thể loại:</strong>
                    <span>{selectedContent.genres.join(', ')}</span>
                  </div>
                )}
              </div>

              {/* Audio player cho track */}
              {selectedContent.audio_url && (
                <div className={cx('audio-section')}>
                  <h4>Preview âm thanh:</h4>
                  <div className={cx('audio-controls')}>
                    <button 
                      onClick={() => playAudio(selectedContent.audio_url)}
                      className={cx('audio-button')}
                    >
                      <FontAwesomeIcon icon={audioPlaying ? faPause : faPlay} />
                      {audioPlaying ? 'Dừng' : 'Phát'}
                    </button>
                    
                    <div className={cx('volume-controls')}>
                      <button onClick={decreaseVolume}>
                        <FontAwesomeIcon icon={faVolumeDown} />
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={volume}
                        onChange={handleVolumeChange}
                        className={cx('volume-slider')}
                      />
                      <button onClick={increaseVolume}>
                        <FontAwesomeIcon icon={faVolumeUp} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Ghi chú admin */}
              <div className={cx('admin-notes-section')}>
                <label htmlFor="admin-notes">Ghi chú của admin:</label>
                <textarea
                  id="admin-notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Nhập ghi chú về quyết định kiểm duyệt..."
                  rows={4}
                  className={cx('admin-notes-textarea')}
                />
              </div>
            </div>

            <div className={cx('modal-footer')}>
              <div className={cx('action-buttons-group')}>
                <button 
                  onClick={() => handleUpdateStatus('approved')}
                  disabled={processing}
                  className={cx('action-button', 'approve-button')}
                >
                  {processing ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faCheckCircle} />}
                  Phê duyệt
                </button>
                
                <button 
                  onClick={() => handleUpdateStatus('rejected')}
                  disabled={processing}
                  className={cx('action-button', 'reject-button')}
                >
                  {processing ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faTimesCircle} />}
                  Từ chối
                </button>
              </div>
              
              <button 
                onClick={handleCloseModal}
                className={cx('action-button', 'cancel-button')}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WithAdminAuth(ContentModeration); 