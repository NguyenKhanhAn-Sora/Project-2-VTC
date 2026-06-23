import React, { useState, useEffect } from 'react';
import styles from '../AdminDashboard.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

function ApprovalForms() {
  const [activeTab, setActiveTab] = useState('artist');
  const [expandedForm, setExpandedForm] = useState(null); // ID của form đang mở rộng
  const [formsData, setFormsData] = useState({
    artist: [],
    music: [],
    show: []
  }); // Sẽ được lấy từ API
  
  // Xử lý chuyển tab
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setExpandedForm(null); // Đóng form mở rộng khi chuyển tab
  };
  
  // Xử lý chấp thuận form
  const handleApprove = (id) => {
    alert(`Đã chấp thuận form #${id}`);
  };
  
  // Xử lý từ chối form
  const handleReject = (id) => {
    alert(`Đã từ chối form #${id}`);
  };
  
  // Xử lý xem chi tiết/đóng mở form
  const handleToggleDetails = (id) => {
    setExpandedForm(expandedForm === id ? null : id);
  };

  // API giả lập để lấy dữ liệu sau này
  const fetchFormsData = async () => {
    try {
      // Trong tương lai sẽ gọi API thực
      // const artistResponse = await axios.get('/api/admin/approval/artist');
      // const musicResponse = await axios.get('/api/admin/approval/music');
      // const showResponse = await axios.get('/api/admin/approval/show');
      
      // setFormsData({
      //   artist: artistResponse.data,
      //   music: musicResponse.data,
      //   show: showResponse.data
      // });
    } catch (error) {
      console.error('Lỗi khi lấy dữ liệu form xét duyệt:', error);
    }
  };
  
  // Gọi API khi component mount
  useEffect(() => {
    fetchFormsData();
  }, []);
  
  // Render nội dung cho tab đăng ký nghệ sĩ
  const renderArtistForms = () => {
    if (formsData.artist.length === 0) {
      return (
        <div className={cx('no-forms-message')}>
          <i className="fa fa-file-o fa-3x"></i>
          <p>Không có đơn đăng ký nghệ sĩ nào đang chờ xét duyệt</p>
        </div>
      );
    }
    
    return (
      <div className={cx('form-grid')}>
        {formsData.artist.map(form => (
          <div 
            className={cx('modern-form-card', { expanded: expandedForm === form.id })} 
            key={form.id}
          >
            <div className={cx('form-status-badge', 'pending')}>
              Chờ duyệt
            </div>
            
            <div className={cx('form-card-header')}>
              <div 
                className={cx('user-avatar-large')} 
                style={{ backgroundImage: `url(${form.avatar})` }}
              ></div>
              
              <div className={cx('form-card-info')}>
                <h3 className={cx('form-card-title')}>
                  Đơn đăng ký nghệ sĩ
                </h3>
                <div className={cx('form-user-name')}>{form.userName}</div>
                <div className={cx('form-user-email')}>{form.email}</div>
                <div className={cx('form-date')}>Ngày đăng ký: {form.requestDate}</div>
              </div>
            </div>
            
            <div className={cx('form-card-body')}>
              <div className={cx('form-preview')}>
                <p className={cx('form-description')}>{form.description}</p>
              </div>
              
              {expandedForm === form.id && (
                <div className={cx('form-details-expanded')}>
                  <div className={cx('detail-section')}>
                    <h4 className={cx('detail-title')}>Thông tin chi tiết</h4>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Mô tả:</div>
                      <div className={cx('detail-value')}>{form.description}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Liên kết MXH:</div>
                      <div className={cx('detail-value')}>
                        {form.socialLinks.split(',').map((link, index) => (
                          <a 
                            key={index}
                            href={`https://${link.trim()}`} 
                            className={cx('social-link')}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {link.trim()}
                          </a>
                        ))}
                      </div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Kinh nghiệm:</div>
                      <div className={cx('detail-value')}>{form.experience}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className={cx('form-card-actions')}>
              <button 
                className={cx('form-btn', 'toggle', { active: expandedForm === form.id })}
                onClick={() => handleToggleDetails(form.id)}
              >
                {expandedForm === form.id ? 'Thu gọn' : 'Xem thêm'}
              </button>
              
              <div className={cx('approval-buttons')}>
                <button 
                  className={cx('form-btn', 'approve')}
                  onClick={() => handleApprove(form.id)}
                >
                  Chấp thuận
                </button>
                <button 
                  className={cx('form-btn', 'reject')}
                  onClick={() => handleReject(form.id)}
                >
                  Từ chối
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };
  
  // Render nội dung cho tab upload nhạc
  const renderMusicForms = () => {
    if (formsData.music.length === 0) {
      return (
        <div className={cx('no-forms-message')}>
          <i className="fa fa-music fa-3x"></i>
          <p>Không có bài hát nào đang chờ xét duyệt</p>
        </div>
      );
    }
    
    return (
      <div className={cx('form-grid')}>
        {formsData.music.map(form => (
          <div 
            className={cx('modern-form-card', { expanded: expandedForm === form.id })} 
            key={form.id}
          >
            <div className={cx('form-status-badge', 'pending')}>
              Chờ duyệt
            </div>
            
            <div className={cx('form-card-header')}>
              <div 
                className={cx('user-avatar-large')} 
                style={{ backgroundImage: `url(${form.avatar})` }}
              ></div>
              
              <div className={cx('form-card-info')}>
                <div className={cx('form-song-title')}>{form.songTitle}</div>
                <div className={cx('form-user-name')}>{form.userName}</div>
                <div className={cx('form-user-email')}>{form.email}</div>
                <div className={cx('form-date')}>Ngày đăng ký: {form.requestDate}</div>
              </div>
            </div>
            
            <div className={cx('form-card-body')}>
              <div className={cx('form-preview')}>
                <div className={cx('song-info')}>
                  <span className={cx('song-genre')}>{form.genre}</span>
                  <span className={cx('song-duration')}>{form.duration}</span>
                </div>
                <p className={cx('form-description')}>{form.description}</p>
              </div>
              
              {expandedForm === form.id && (
                <div className={cx('form-details-expanded')}>
                  <div className={cx('detail-section')}>
                    <h4 className={cx('detail-title')}>Thông tin chi tiết</h4>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Tên bài hát:</div>
                      <div className={cx('detail-value')}>{form.songTitle}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Thể loại:</div>
                      <div className={cx('detail-value')}>{form.genre}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Thời lượng:</div>
                      <div className={cx('detail-value')}>{form.duration}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Mô tả:</div>
                      <div className={cx('detail-value')}>{form.description}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>File nhạc:</div>
                      <div className={cx('detail-value')}>
                        <a href={form.fileUrl} className={cx('music-file-link')} target="_blank" rel="noopener noreferrer">
                          <span>Nghe thử bài hát</span>
                        </a>
                      </div>
                    </div>
                  </div>
                  
                  <div className={cx('audio-player')}>
                    <div className={cx('player-title')}>Nghe thử:</div>
                    <audio controls className={cx('audio-control')}>
                      <source src={form.fileUrl} type="audio/mp3" />
                      Trình duyệt của bạn không hỗ trợ phát âm thanh.
                    </audio>
                  </div>
                </div>
              )}
            </div>
            
            <div className={cx('form-card-actions')}>
              <button 
                className={cx('form-btn', 'toggle', { active: expandedForm === form.id })}
                onClick={() => handleToggleDetails(form.id)}
              >
                {expandedForm === form.id ? 'Thu gọn' : 'Xem thêm'}
              </button>
              
              <div className={cx('approval-buttons')}>
                <button 
                  className={cx('form-btn', 'approve')}
                  onClick={() => handleApprove(form.id)}
                >
                  Chấp thuận
                </button>
                <button 
                  className={cx('form-btn', 'reject')}
                  onClick={() => handleReject(form.id)}
                >
                  Từ chối
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };
  
  // Render nội dung cho tab đăng ký show
  const renderShowForms = () => {
    if (formsData.show.length === 0) {
      return (
        <div className={cx('no-forms-message')}>
          <i className="fa fa-calendar fa-3x"></i>
          <p>Không có show nào đang chờ xét duyệt</p>
        </div>
      );
    }
    
    return (
      <div className={cx('form-grid')}>
        {formsData.show.map(form => (
          <div 
            className={cx('modern-form-card', { expanded: expandedForm === form.id })} 
            key={form.id}
          >
            <div className={cx('form-status-badge', 'pending')}>
              Chờ duyệt
            </div>
            
            <div className={cx('form-card-header')}>
              <div 
                className={cx('user-avatar-large')} 
                style={{ backgroundImage: `url(${form.avatar})` }}
              ></div>
              
              <div className={cx('form-card-info')}>
                <div className={cx('form-show-title')}>{form.showTitle}</div>
                <div className={cx('form-user-name')}>{form.userName}</div>
                <div className={cx('form-user-email')}>{form.email}</div>
                <div className={cx('form-date')}>Ngày đăng ký: {form.requestDate}</div>
              </div>
            </div>
            
            <div className={cx('form-card-body')}>
              <div className={cx('form-preview')}>
                <div className={cx('show-info')}>
                  <span className={cx('show-venue')}>{form.venue}</span>
                  <span className={cx('show-date')}>{form.showDate}</span>
                </div>
                <p className={cx('form-description')}>{form.description}</p>
              </div>
              
              {expandedForm === form.id && (
                <div className={cx('form-details-expanded')}>
                  <div className={cx('detail-section')}>
                    <h4 className={cx('detail-title')}>Thông tin chi tiết</h4>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Tên show:</div>
                      <div className={cx('detail-value')}>{form.showTitle}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Địa điểm:</div>
                      <div className={cx('detail-value')}>{form.venue}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Ngày tổ chức:</div>
                      <div className={cx('detail-value')}>{form.showDate}</div>
                    </div>
                    
                    <div className={cx('detail-row')}>
                      <div className={cx('detail-label')}>Mô tả:</div>
                      <div className={cx('detail-value')}>{form.description}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className={cx('form-card-actions')}>
              <button 
                className={cx('form-btn', 'toggle', { active: expandedForm === form.id })}
                onClick={() => handleToggleDetails(form.id)}
              >
                {expandedForm === form.id ? 'Thu gọn' : 'Xem thêm'}
              </button>
              
              <div className={cx('approval-buttons')}>
                <button 
                  className={cx('form-btn', 'approve')}
                  onClick={() => handleApprove(form.id)}
                >
                  Chấp thuận
                </button>
                <button 
                  className={cx('form-btn', 'reject')}
                  onClick={() => handleReject(form.id)}
                >
                  Từ chối
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };
  
  // Render tổng số lượng form theo trạng thái
  const getFormCounters = () => {
    const totalForms = formsData.artist.length + formsData.music.length + formsData.show.length;
    
    return (
      <div className={cx('form-counter')}>
        <div className={cx('counter-item')}>
          <div className={cx('counter-number')}>{totalForms}</div>
          <div className={cx('counter-label')}>Tổng form</div>
        </div>
        <div className={cx('counter-item')}>
          <div className={cx('counter-number')}>{formsData.artist.length}</div>
          <div className={cx('counter-label')}>Nghệ sĩ</div>
        </div>
        <div className={cx('counter-item')}>
          <div className={cx('counter-number')}>{formsData.music.length}</div>
          <div className={cx('counter-label')}>Bài hát</div>
        </div>
        <div className={cx('counter-item')}>
          <div className={cx('counter-number')}>{formsData.show.length}</div>
          <div className={cx('counter-label')}>Show</div>
        </div>
      </div>
    );
  };
  
  // Render nội dung chính dựa trên tab đang active
  const renderContent = () => {
    switch (activeTab) {
      case 'artist':
        return renderArtistForms();
      case 'music':
        return renderMusicForms();
      case 'show':
        return renderShowForms();
      default:
        return renderArtistForms();
    }
  };
  
  return (
    <div className={cx('artist-management')}>
      <h1 className={cx('section-title')}>Xét duyệt Form</h1>
      
      <div className={cx('approval-header')}>
        {getFormCounters()}
      </div>
      
      <div className={cx('modern-tabs')}>
        <button 
          className={cx('tab-button', { active: activeTab === 'artist' })}
          onClick={() => handleTabChange('artist')}
        >
          <i className="fa fa-user-o"></i>
          Đăng ký nghệ sĩ
          {formsData.artist.length > 0 && (
            <span className={cx('tab-badge')}>{formsData.artist.length}</span>
          )}
        </button>
        <button 
          className={cx('tab-button', { active: activeTab === 'music' })}
          onClick={() => handleTabChange('music')}
        >
          <i className="fa fa-music"></i>
          Upload nhạc
          {formsData.music.length > 0 && (
            <span className={cx('tab-badge')}>{formsData.music.length}</span>
          )}
        </button>
        <button 
          className={cx('tab-button', { active: activeTab === 'show' })}
          onClick={() => handleTabChange('show')}
        >
          <i className="fa fa-calendar"></i>
          Đăng ký show
          {formsData.show.length > 0 && (
            <span className={cx('tab-badge')}>{formsData.show.length}</span>
          )}
        </button>
      </div>
      
      <div className={cx('forms-container')}>
        {renderContent()}
      </div>
    </div>
  );
}

export default ApprovalForms; 