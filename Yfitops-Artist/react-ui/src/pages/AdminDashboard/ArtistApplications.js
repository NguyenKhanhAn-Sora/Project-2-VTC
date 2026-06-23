import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheckCircle, faTimesCircle, faSpinner, faMusic, faUser, faEnvelope, faPhone, faTag, faCalendarAlt, faVolumeUp, faVolumeDown } from '@fortawesome/free-solid-svg-icons';
import styles from './AdminArtistApplications.module.scss';
import classNames from 'classnames/bind';
import { getAllArtistApplications, updateApplicationStatus } from '../../services/artistsService';
import WithAdminAuth from '../../components/WithAdminAuth';

const cx = classNames.bind(styles);

function ArtistApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioElement, setAudioElement] = useState(null);
  const [volume, setVolume] = useState(0.5);
  const [currentAudioUrl, setCurrentAudioUrl] = useState(null);
  
  // Thêm state cho phân trang
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const perPage = 10;

  useEffect(() => {
    fetchApplications();
    
    // Dọn dẹp khi component unmount
    return () => {
      if (audioElement) {
        audioElement.pause();
        setAudioElement(null);
      }
    };
  }, [statusFilter, currentPage]); // Thêm currentPage vào dependencies

  useEffect(() => {
    if (audioElement) {
      audioElement.volume = volume;
    }
  }, [volume, audioElement]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await getAllArtistApplications({
        status: statusFilter,
        page: currentPage,
        perPage: perPage
      });
      
      if (response.data) {
        setApplications(response.data);
        setTotalPages(response.last_page || 1);
      }
    } catch (err) {
      console.error('Error fetching applications:', err);
      setError('Không thể tải danh sách đơn đăng ký');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (application) => {
    setSelectedApplication(application);
    setAdminNotes('');
    setShowModal(true);
    
    // Reset audio state when changing application
    if (audioElement) {
      audioElement.pause();
      setAudioElement(null);
      setAudioPlaying(false);
      setCurrentAudioUrl(null);
    }
  };

  const handleCloseModal = () => {
    // Stop audio when closing modal
    if (audioElement) {
      audioElement.pause();
      setAudioElement(null);
      setAudioPlaying(false);
      setCurrentAudioUrl(null);
    }
    
    setShowModal(false);
    setSelectedApplication(null);
  };

  const handleUpdateStatus = async (status) => {
    if (!selectedApplication) return;

    try {
      setProcessing(true);
      // Sử dụng hàm từ artistsService
      await updateApplicationStatus(selectedApplication.application_id, {
        status,
        admin_notes: adminNotes
      });

      // Cập nhật UI
      setApplications(applications.filter(app => app.application_id !== selectedApplication.application_id));
      setShowModal(false);
      setSelectedApplication(null);
      
      // Hiển thị thông báo thành công
      alert(`Đơn đăng ký đã được ${status === 'approved' ? 'chấp nhận' : 'từ chối'}`);
    } catch (err) {
      console.error('Error updating application status:', err);
      setError(`Không thể cập nhật trạng thái đơn đăng ký: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const playAudio = (url) => {
    if (!url) return;
    
    // Nếu đang phát, dừng lại
    if (audioPlaying && audioElement) {
      audioElement.pause();
      setAudioPlaying(false);
      return;
    }
    
    // Kiểm tra xem đã có audio element cho URL này chưa
    if (audioElement && currentAudioUrl === url) {
      // Nếu đã có và URL trùng khớp, tiếp tục phát từ vị trí hiện tại
      audioElement.play()
        .then(() => {
          setAudioPlaying(true);
        })
        .catch(err => {
          console.error('Không thể phát file audio:', err);
          alert('Không thể phát file audio. Vui lòng thử lại sau.');
        });
    } else {
      // Tạo audio element mới nếu chưa có hoặc URL khác
      const audio = new Audio(url);
      audio.addEventListener('ended', () => {
        setAudioPlaying(false);
      });
      
      // Đặt âm lượng cho audio mới tạo
      audio.volume = volume;
      
      audio.play()
        .then(() => {
          setAudioPlaying(true);
          setAudioElement(audio);
          setCurrentAudioUrl(url); // Lưu URL hiện tại
        })
        .catch(err => {
          console.error('Không thể phát file audio:', err);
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

  return (
    <div className={cx('artist-applications-container')}>
      <h1 className={cx('page-title')}>Quản lý đơn đăng ký nghệ sĩ</h1>

      {error && <div className={cx('error-message')}>{error}</div>}

      <div className={cx('filter-controls')}>
        <label>Lọc theo trạng thái:</label>
        <select 
          value={statusFilter} 
          onChange={(e) => setStatusFilter(e.target.value)}
          className={cx('status-filter')}
        >
          <option value="pending">Đang chờ duyệt</option>
          <option value="approved">Đã duyệt</option>
          <option value="rejected">Đã từ chối</option>
          <option value="">Tất cả</option>
        </select>
        
        <button className={cx('refresh-button')} onClick={fetchApplications}>
          Làm mới
        </button>
      </div>

      {loading ? (
        <div className={cx('loading')}>
          <FontAwesomeIcon icon={faSpinner} spin />
          <span>Đang tải...</span>
        </div>
      ) : applications.length === 0 ? (
        <div className={cx('empty-state')}>
          <p>Không có đơn đăng ký {statusFilter === 'pending' ? 'đang chờ duyệt' : 
            (statusFilter === 'approved' ? 'đã duyệt' : 
            (statusFilter === 'rejected' ? 'đã từ chối' : ''))}
          </p>
        </div>
      ) : (
        <>
          <div className={cx('applications-table-container')}>
            <table className={cx('applications-table')}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên đầy đủ</th>
                  <th>Tên nghệ danh</th>
                  <th>Email</th>
                  <th>Thể loại</th>
                  <th>Ngày đăng ký</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.application_id}>
                    <td>{app.application_id.substring(0, 8)}...</td>
                    <td>{app.full_name}</td>
                    <td>{app.stage_name || 'N/A'}</td>
                    <td>{app.email}</td>
                    <td>{app.genre}</td>
                    <td>{formatDate(app.created_at)}</td>
                    <td>
                      <span className={cx('status-badge', app.status)}>
                        {app.status === 'pending' ? 'Đang chờ' : 
                         (app.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối')}
                      </span>
                    </td>
                    <td>
                      <button
                        className={cx('view-details-button')}
                        onClick={() => handleViewDetails(app)}
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Thêm phân trang */}
          <div className={cx('pagination')}>
            <button
              className={cx('pagination-button')}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              Trang trước
            </button>
            
            <span className={cx('pagination-info')}>
              Trang {currentPage} / {totalPages}
            </span>
            
            <button
              className={cx('pagination-button')}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              Trang sau
            </button>
          </div>
        </>
      )}

      {/* Modal xem chi tiết đơn đăng ký */}
      {showModal && selectedApplication && (
        <div className={cx('modal-overlay')}>
          <div className={cx('modal-content')}>
            <div className={cx('modal-header')}>
              <h2>Chi tiết đơn đăng ký</h2>
              <button className={cx('close-button')} onClick={handleCloseModal}>×</button>
            </div>
            
            <div className={cx('modal-body')}>
              <div className={cx('application-details')}>
                <h3>Thông tin cơ bản</h3>
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faUser} /> Họ tên:</span>
                  <span className={cx('value')}>{selectedApplication.full_name}</span>
                </div>
                
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faUser} /> Tên nghệ danh:</span>
                  <span className={cx('value')}>{selectedApplication.stage_name || 'N/A'}</span>
                </div>
                
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faEnvelope} /> Email:</span>
                  <span className={cx('value')}>{selectedApplication.email}</span>
                </div>
                
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faPhone} /> Điện thoại:</span>
                  <span className={cx('value')}>{selectedApplication.phone}</span>
                </div>
                
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faTag} /> Thể loại:</span>
                  <span className={cx('value')}>{selectedApplication.genre}</span>
                </div>
                
                <div className={cx('detail-row')}>
                  <span className={cx('label')}><FontAwesomeIcon icon={faCalendarAlt} /> Ngày đăng ký:</span>
                  <span className={cx('value')}>{formatDate(selectedApplication.created_at)}</span>
                </div>
                
                <h3>Mạng xã hội</h3>
                <div className={cx('detail-row')}>
                  <span className={cx('value')}>
                    {selectedApplication.social_media || 'Không có thông tin'}
                  </span>
                </div>
                
                <h3>Demo Audio</h3>
                <div className={cx('detail-row')}>
                  {selectedApplication.demoaudio_url ? (
                    <div className={cx('audio-player')}>
                      <button 
                        className={cx('play-button', { 'playing': audioPlaying })}
                        onClick={() => playAudio(selectedApplication.demoaudio_url)}
                      >
                        <FontAwesomeIcon icon={faMusic} />
                        {audioPlaying ? ' Dừng' : ' Phát'} Demo
                      </button>
                      
                      <div className={cx('volume-controls')}>
                        <button 
                          className={cx('volume-button')} 
                          onClick={decreaseVolume} 
                          disabled={volume <= 0}
                        >
                          <FontAwesomeIcon icon={faVolumeDown} />
                        </button>
                        
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={volume}
                          onChange={handleVolumeChange}
                          className={cx('volume-slider')}
                        />
                        
                        <button 
                          className={cx('volume-button')} 
                          onClick={increaseVolume} 
                          disabled={volume >= 1}
                        >
                          <FontAwesomeIcon icon={faVolumeUp} />
                        </button>
                      </div>
                      
                      <span className={cx('audio-url')}>
                        <a href={selectedApplication.demoaudio_url} target="_blank" rel="noopener noreferrer">
                          Mở liên kết
                        </a>
                      </span>
                    </div>
                  ) : (
                    <span>Không có demo audio</span>
                  )}
                </div>
                
                {/* Chỉ hiển thị phần ghi chú và nút khi đơn đang ở trạng thái chờ duyệt */}
                {selectedApplication.status === 'pending' && (
                  <>
                    <h3>Ghi chú của Admin</h3>
                    <div className={cx('admin-notes')}>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Nhập ghi chú về đơn đăng ký này..."
                        rows={4}
                      />
                    </div>
                    
                    <div className={cx('action-buttons')}>
                      <button
                        className={cx('approve-button')}
                        onClick={() => handleUpdateStatus('approved')}
                        disabled={processing}
                      >
                        {processing ? (
                          <FontAwesomeIcon icon={faSpinner} spin />
                        ) : (
                          <FontAwesomeIcon icon={faCheckCircle} />
                        )}
                        Phê duyệt
                      </button>
                      
                      <button
                        className={cx('reject-button')}
                        onClick={() => handleUpdateStatus('rejected')}
                        disabled={processing}
                      >
                        {processing ? (
                          <FontAwesomeIcon icon={faSpinner} spin />
                        ) : (
                          <FontAwesomeIcon icon={faTimesCircle} />
                        )}
                        Từ chối
                      </button>
                    </div>
                  </>
                )}
                
                {selectedApplication.status !== 'pending' && (
                  <div className={cx('status-info')}>
                    <h3>Trạng thái</h3>
                    <div className={cx('detail-row')}>
                      <span className={cx('label')}>Xử lý bởi:</span>
                      <span className={cx('value')}>{selectedApplication.reviewed_by || 'N/A'}</span>
                    </div>
                    <div className={cx('detail-row')}>
                      <span className={cx('label')}>Thời gian xử lý:</span>
                      <span className={cx('value')}>{formatDate(selectedApplication.reviewed_at)}</span>
                    </div>
                    <div className={cx('detail-row')}>
                      <span className={cx('label')}>Ghi chú:</span>
                      <span className={cx('value')}>{selectedApplication.admin_notes || 'Không có ghi chú'}</span>
                    </div>
                    
                    {selectedApplication.status === 'approved' && selectedApplication.artist_profile_url && (
                      <div className={cx('detail-row')}>
                        <span className={cx('label')}>URL hồ sơ nghệ sĩ:</span>
                        <span className={cx('value', 'profile-url')}>{selectedApplication.artist_profile_url}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WithAdminAuth(ArtistApplications); 