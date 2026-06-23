import axiosInstance from './axiosConfig';

/**
 * Upload avatar image cho nghệ sĩ
 * @param {File} imageFile - File hình ảnh avatar
 * @param {string} artistId - ID của nghệ sĩ
 * @returns {Promise<Object>} - Thông tin kết quả upload
 */
export const uploadArtistAvatar = async (imageFile, artistId) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('artist_id', artistId);

    const response = await axiosInstance.post('/artist/upload-avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error) {
    console.error('Lỗi khi upload avatar:', error);
    
    const errorMessage = 
      error.response?.data?.message || 
      'Không thể upload avatar. Vui lòng thử lại sau.';
    
    throw new Error(errorMessage);
  }
};

/**
 * Upload header image cho nghệ sĩ
 * @param {File} imageFile - File hình ảnh header
 * @param {string} artistId - ID của nghệ sĩ
 * @returns {Promise<Object>} - Thông tin kết quả upload
 */
export const uploadArtistHeader = async (imageFile, artistId) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('artist_id', artistId);

    const response = await axiosInstance.post('/artist/upload-header', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error) {
    console.error('Lỗi khi upload header image:', error);
    
    const errorMessage = 
      error.response?.data?.message || 
      'Không thể upload ảnh bìa. Vui lòng thử lại sau.';
    
    throw new Error(errorMessage);
  }
};

/**
 * Xóa header image của nghệ sĩ
 * @param {string} artistId - ID của nghệ sĩ
 * @returns {Promise<Object>} - Thông tin kết quả xóa
 */
export const removeArtistHeader = async (artistId) => {
  try {
    const response = await axiosInstance.post('/artist/remove-header', {
      artist_id: artistId
    });

    return response.data;
  } catch (error) {
    console.error('Lỗi khi xóa header image:', error);
    
    const errorMessage = 
      error.response?.data?.message || 
      'Không thể xóa ảnh bìa. Vui lòng thử lại sau.';
    
    throw new Error(errorMessage);
  }
}; 