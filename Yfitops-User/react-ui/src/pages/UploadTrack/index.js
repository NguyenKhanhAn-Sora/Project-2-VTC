import { useState } from 'react';
import styles from './UploadTrack.module.scss';
import classNames from 'classnames/bind';
import { uploadTrack } from '../../services/trackService';

const cx = classNames.bind(styles);

function UploadTrack() {  const [form, setForm] = useState({
    title: '',
    artist_name: '',
    duration: '',
    explicit: false,
    file: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    if (type === 'checkbox') {
      setForm({ ...form, [name]: checked });
    } else if (type === 'file') {
      setForm({ ...form, file: files[0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);    // Validate cơ bản
    if (!form.title || !form.artist_name || !form.duration || !form.file) {
      setError('Vui lòng nhập đầy đủ các trường bắt buộc và chọn file mp3.');
      setLoading(false);
      return;
    }
    try {
      await uploadTrack(form);
      setSuccess('Tải lên thành công!');
      setForm({
        title: '',
        artist_name: '',
        duration: '',
        explicit: false,
        file: null,
      });
    } catch (err) {
      setError(err.message || 'Lỗi khi tải lên.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cx('upload-track-container')}>
      <h2>Đăng nhạc mới</h2>
      <form onSubmit={handleSubmit} className={cx('upload-form')}>
        <div className={cx('form-group')}>
          <label>Tiêu đề bài hát *</label>
          <input name="title" value={form.title} onChange={handleChange} required />
        </div>        <div className={cx('form-group')}>
          <label>Tên nghệ sĩ *</label>
          <input name="artist_name" value={form.artist_name} onChange={handleChange} required />
        </div>
        <div className={cx('form-group')}>
          <label>Thời lượng (giây) *</label>
          <input name="duration" type="number" min="0" value={form.duration} onChange={handleChange} required />
        </div>
        <div className={cx('form-group')}>
          <label>
            <input type="checkbox" name="explicit" checked={form.explicit} onChange={handleChange} /> Explicit
          </label>
        </div>
        <div className={cx('form-group')}>
          <label>File nhạc (mp3) *</label>
          <input name="file" type="file" accept="audio/mp3" onChange={handleChange} required />
        </div>
        {error && <div className={cx('error')}>{error}</div>}
        {success && <div className={cx('success')}>{success}</div>}
        <button type="submit" disabled={loading}>{loading ? 'Đang tải lên...' : 'Tải lên'}</button>
      </form>
    </div>
  );
}

export default UploadTrack; 