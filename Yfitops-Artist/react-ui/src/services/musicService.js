import axiosInstance from './axiosConfig';

/**
 * Service xử lý các chức năng liên quan đến Music
 */

/**
 * Lấy danh sách tất cả bài hát với phân trang
 */
export const getSongs = async (artistId = null, page = 1, perPage = 10, search = '') => {
  try {
    console.log('Fetching songs for current artist with pagination');
    const params = {
      page,
      per_page: perPage,
      ...(search && { search }),
      ...(artistId && { artist_id: artistId })
    };
    
    const response = await axiosInstance.get('/artist/tracks', { params });
    
    // Kiểm tra cấu trúc response để xác định dữ liệu trả về
    if (response.data && response.data.status === 'success') {
      console.log('Retrieved tracks:', response.data.tracks.length);
      return {
        data: response.data.tracks,
        pagination: response.data.pagination
      };
    }
    
    console.log('Received song data:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi lấy danh sách bài hát:', error);
    throw error;
  }
};

/**
 * Lấy thông tin chi tiết của một bài hát
 */
export const getSongDetails = async (songId) => {
  try {
    const response = await axiosInstance.get(`/songs/${songId}`);
    return response.data;
  } catch (error) {
    console.error(`Lỗi khi lấy thông tin bài hát ${songId}:`, error);
    throw error;
  }
};

/**
 * Upload ảnh playlist lên S3
 */
export const uploadPlaylistImage = async (imageFile) => {
  try {
    // Tạo form data để gửi file
    const formData = new FormData();
    formData.append('image', imageFile);
    
    // Sử dụng API endpoint mới /artist/playlists/upload-image
    const response = await axiosInstance.post('/artist/playlists/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Lỗi khi upload ảnh playlist:', error);
    throw error;
  }
};

/**
 * Tạo playlist mới cho nghệ sĩ
 */
export const createArtistPlaylist = async (playlistData) => {
  try {
    console.log('Gửi request tạo playlist với dữ liệu:', playlistData);
    
    // Sử dụng API endpoint mới /playlists thay vì /artist-playlists
    const response = await axiosInstance.post('/playlists', playlistData);
    console.log('Kết quả từ server khi tạo playlist:', response.data);
    
    return response.data;
  } catch (error) {
    console.error('Lỗi khi tạo playlist:', error);
    
    // Log chi tiết lỗi để debug
    if (error.response) {
      console.error('Status code:', error.response.status);
      console.error('Response data:', error.response.data);
    } else if (error.request) {
      console.error('Không nhận được phản hồi từ server', error.request);
    } else {
      console.error('Lỗi khi thiết lập request', error.message);
    }
    
    // Ném lỗi để component có thể xử lý
    throw {
      message: error.response?.data?.message || error.message || 'Không thể tạo playlist',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Lấy danh sách playlist của nghệ sĩ với phân trang
 */
export const getArtistPlaylists = async (page = 1, perPage = 10, search = '', artistId = null) => {
  try {
    console.log('Gọi API lấy playlist của nghệ sĩ với phân trang...');
    
    const params = {
      page,
      per_page: perPage,
      ...(search && { search }),
      ...(artistId && { artist_id: artistId })
    };
    
    // Sử dụng API endpoint mới /artist/playlists thay vì /artist-playlists
    const response = await axiosInstance.get('/artist/playlists', { params });
    console.log('Response từ /artist/playlists:', response.data);

    // Kiểm tra cấu trúc response
    if (response.data && response.data.success) {
      console.log('Lấy playlist thành công. Tổng số playlist:', response.data.data ? response.data.data.length : 0);
      return {
        success: true,
        data: response.data.data || [],
        pagination: response.data.pagination
      };
    } else if (response.data && response.data.data) {
      // Có thể API trả về dữ liệu theo cấu trúc khác
      console.log('API trả về dữ liệu trong field data:', response.data.data);
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } else if (Array.isArray(response.data)) {
      console.log('API trả về mảng playlists trực tiếp:', response.data);
      return {
        success: true,
        data: response.data,
        pagination: null
      };
    }
    
    // Trường hợp không lấy được dữ liệu
    console.warn('Định dạng response không đúng:', response.data);
    return {
      success: false,
      data: [],
      pagination: null,
      message: 'Định dạng phản hồi không đúng'
    };
  } catch (error) {
    console.error('Lỗi khi lấy danh sách playlist:', error);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
      console.error('Response headers:', error.response.headers);
    }
    
    return {
      success: false,
      data: [],
      pagination: null,
      message: error.response?.data?.message || error.message || 'Không thể lấy danh sách playlist'
    };
  }
};

/**
 * Upload ảnh album lên S3
 */
export const uploadAlbumImage = async (imageFile) => {
  try {
    // Tạo form data để gửi file
    const formData = new FormData();
    formData.append('image', imageFile);
    
    console.log('Đang upload ảnh album');
    // Log thông tin để debug xác thực
    const token = localStorage.getItem('token');
    console.log('Authentication token present:', token ? 'Yes' : 'No');
    
    // Đảm bảo sử dụng đúng API endpoint theo routes/api.php
    const response = await axiosInstance.post('/artist/albums/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    console.log('Kết quả upload ảnh album:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi upload ảnh album:', error);
    
    // Log chi tiết lỗi để debug
    if (error.response) {
      console.error('Status code:', error.response.status);
      console.error('Response data:', error.response.data);
    } else if (error.request) {
      console.error('Không nhận được phản hồi từ server', error.request);
    } else {
      console.error('Lỗi khi thiết lập request', error.message);
    }
    
    throw {
      message: error.response?.data?.message || error.message || 'Không thể upload ảnh album',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Tạo album mới
 */
export const createArtistAlbum = async (albumData) => {
  try {
    console.log('Gửi request tạo album với dữ liệu:', albumData);
    
    const response = await axiosInstance.post('/albums', albumData);
    console.log('Kết quả từ server khi tạo album:', response.data);
    
    return response.data;
  } catch (error) {
    console.error('Lỗi khi tạo album:', error);
    
    // Log chi tiết lỗi để debug
    if (error.response) {
      console.error('Status code:', error.response.status);
      console.error('Response data:', error.response.data);
    } else if (error.request) {
      console.error('Không nhận được phản hồi từ server', error.request);
    } else {
      console.error('Lỗi khi thiết lập request', error.message);
    }
    
    // Ném lỗi để component có thể xử lý
    throw {
      message: error.response?.data?.message || error.message || 'Không thể tạo album',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Lấy danh sách albums của nghệ sĩ với phân trang
 */
export const getArtistAlbums = async (page = 1, perPage = 10, search = '', artistId = null) => {
  try {
    console.log('Gọi API lấy albums của nghệ sĩ với phân trang...');
    
    const params = {
      page,
      per_page: perPage,
      ...(search && { search }),
      ...(artistId && { artist_id: artistId })
    };
    
    const response = await axiosInstance.get('/artist/albums', { params });
    console.log('Response từ /artist/albums:', response.data);

    // Kiểm tra cấu trúc response
    if (response.data && response.data.status === 'success') {
      console.log('Lấy albums thành công. Tổng số albums:', response.data.data ? response.data.data.length : 0);
      return {
        success: true,
        data: response.data.data || [],
        pagination: response.data.pagination
      };
    } else if (response.data && response.data.data) {
      // Có thể API trả về dữ liệu theo cấu trúc khác
      console.log('API trả về dữ liệu trong field data:', response.data.data);
      return {
        success: true,
        data: response.data.data,
        pagination: response.data.pagination
      };
    } else if (Array.isArray(response.data)) {
      console.log('API trả về mảng albums trực tiếp:', response.data);
      return {
        success: true,
        data: response.data,
        pagination: null
      };
    }
    
    // Trường hợp không lấy được dữ liệu
    console.warn('Định dạng response không đúng:', response.data);
    return {
      success: false,
      data: [],
      pagination: null,
      message: 'Định dạng phản hồi không đúng'
    };
  } catch (error) {
    console.error('Lỗi khi lấy danh sách albums:', error);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
      console.error('Response headers:', error.response.headers);
    }
    
    return {
      success: false,
      data: [],
      pagination: null,
      message: error.response?.data?.message || error.message || 'Không thể lấy danh sách albums'
    };
  }
};

/**
 * Cập nhật playlist
 */
export const updatePlaylist = async (playlistId, playlistData) => {
  try {
    console.log('Cập nhật playlist:', playlistId, playlistData);
    const response = await axiosInstance.put(`/playlists/${playlistId}`, playlistData);
    console.log('Kết quả cập nhật playlist:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi cập nhật playlist:', error);
    throw {
      message: error.response?.data?.message || error.message || 'Không thể cập nhật playlist',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Xóa playlist
 */
export const deletePlaylist = async (playlistId) => {
  try {
    console.log('Xóa playlist:', playlistId);
    const response = await axiosInstance.delete(`/playlists/${playlistId}`);
    console.log('Kết quả xóa playlist:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi xóa playlist:', error);
    throw {
      message: error.response?.data?.message || error.message || 'Không thể xóa playlist',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Cập nhật album
 */
export const updateAlbum = async (albumId, albumData) => {
  try {
    console.log('Cập nhật album:', albumId, albumData);
    const response = await axiosInstance.put(`/albums/${albumId}`, albumData);
    console.log('Kết quả cập nhật album:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi cập nhật album:', error);
    throw {
      message: error.response?.data?.message || error.message || 'Không thể cập nhật album',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

/**
 * Xóa album
 */
export const deleteAlbum = async (albumId) => {
  try {
    console.log('Xóa album:', albumId);
    const response = await axiosInstance.delete(`/albums/${albumId}`);
    console.log('Kết quả xóa album:', response.data);
    return response.data;
  } catch (error) {
    console.error('Lỗi khi xóa album:', error);
    throw {
      message: error.response?.data?.message || error.message || 'Không thể xóa album',
      status: error.response?.status,
      details: error.response?.data
    };
  }
};

// Cập nhật trạng thái nghe nhạc
export const updateListeningStatus = async (trackId, isPlaying) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      console.warn('No token found, skipping listening status update');
      return;
    }

    const response = await axiosInstance.post('/user/listening-status', {
      track_id: trackId,
      is_playing: isPlaying
    });

    console.log('Listening status updated:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error updating listening status:', error);
    throw error;
  }
};