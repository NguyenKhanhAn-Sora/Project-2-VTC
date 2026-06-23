import axiosInstance from './axiosConfig';

export const uploadTrack = async (form, featuredArtists, onUploadProgress) => {
  const formData = new FormData();
  formData.append('title', form.title);
  
  // Không cần gửi artist_id hoặc artist_name nữa vì sẽ lấy từ user đang đăng nhập
  
  formData.append('duration', form.duration);
  if (form.isrc) formData.append('isrc', form.isrc);
  formData.append('explicit', form.explicit ? 1 : 0);
  
  // Thêm hình ảnh track nếu có
  if (form.trackimage) {
    formData.append('trackimage', form.trackimage);
  }
  
  // Thêm thông tin genres nếu có (multiple genres)
  if (form.genres && form.genres.length > 0) {
    console.log('Adding genres to upload request:', form.genres);
    form.genres.forEach((genre, index) => {
      if (genre && genre.trim() !== '') {
        formData.append(`genres[${index}]`, genre);
      }
    });
  } else {
    console.log('No genres selected for upload');
  }
  
  // Thêm thông tin featured artists nếu có
  if (featuredArtists && featuredArtists.length > 0) {
    featuredArtists.forEach((artist, index) => {
      if (artist.artist_id) {
        formData.append(`featured_artists[${index}][artist_id]`, artist.artist_id);
        formData.append(`featured_artists[${index}][role]`, artist.role);
      }
    });
  }
  
  // Thêm thông tin chunk cho file lớn
  const file = form.file;
  const CHUNK_SIZE = 1024 * 1024; // 1MB chunk size
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  
  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);
    
    const chunkForm = new FormData();
    // Copy tất cả dữ liệu từ formData cũ
    formData.forEach((value, key) => {
      chunkForm.append(key, value);
    });
    
    // Thêm thông tin chunk
    chunkForm.append('file', chunk, file.name);
    chunkForm.append('resumableChunkNumber', chunkIndex + 1);
    chunkForm.append('resumableTotalChunks', totalChunks);
    chunkForm.append('resumableChunkSize', CHUNK_SIZE);
    chunkForm.append('resumableTotalSize', file.size);
    chunkForm.append('resumableIdentifier', `${file.size}-${file.name.replace(/[^0-9a-zA-Z_-]/img, '')}`);
    chunkForm.append('resumableFilename', file.name);
    chunkForm.append('resumableRelativePath', file.name);
    
    try {
      const res = await axiosInstance.post('/upload-song', chunkForm, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          // Tính phần trăm tổng thể
          const percentComplete = Math.round(
            ((chunkIndex * CHUNK_SIZE + progressEvent.loaded) / file.size) * 100
          );
          onUploadProgress({ loaded: percentComplete, total: 100 });
        }
      });
      
      // Nếu là chunk cuối hoặc đã hoàn tất, trả về dữ liệu
      if (chunkIndex === totalChunks - 1 || res.data.status === 'success') {
        return res.data;
      }
    } catch (err) {
      console.error('Upload error:', err);
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Lỗi khi upload track. Vui lòng thử lại sau.');
    }
  }
}; 