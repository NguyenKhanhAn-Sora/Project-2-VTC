// Service để lấy dữ liệu nghệ sĩ cho trang Spotify for Artists
import axiosInstance from './axiosConfig';
import axios from 'axios';
import { API_URL } from './axiosConfig';

// Config cho các API endpoint
const config = {
    artistsEndpoint: '/artist-interviews',
    searchEndpoint: '/search-artist-content',
    artistApplicationsEndpoint: '/artist-applications',
    userArtistApplicationsEndpoint: '/user/artist-applications',
    adminArtistApplicationsEndpoint: '/admin/artist-applications',
    myArtistApplicationsEndpoint: '/user/artist-applications'
};

// Hàm xử lý lỗi API chung
const handleApiError = (error) => {
    console.error('API Error:', error.response?.data || error.message);
    
    if (error.response && error.response.data) {
        if (error.response.data.message) {
            throw new Error(error.response.data.message);
        } else if (error.response.data.errors) {
            const errorMessages = Object.values(error.response.data.errors).flat().join(', ');
            throw new Error(errorMessages);
        }
    }
    throw new Error('Đã xảy ra lỗi khi kết nối đến máy chủ');
};

// Lấy danh sách nghệ sĩ có video
export const getArtistsWithVideos = async () => {
    try {
        const response = await axiosInstance.get('/artist-interviews');
        return response.data.data || [];
    } catch (error) {
        console.error('Error fetching artists with videos:', error);
        throw error;
    }
};

// Tìm kiếm nội dung nghệ sĩ
export const searchArtistContent = async (query) => {
    try {
        const response = await axiosInstance.get(`/search-artist-content?query=${encodeURIComponent(query)}`);
        return response.data.data || [];
    } catch (error) {
        console.error('Error searching artist content:', error);
        throw error;
    }
};

/**
 * Gửi đơn đăng ký trở thành nghệ sĩ
 * @param {Object} formData - Dữ liệu form gồm thông tin nghệ sĩ
 * @returns {Promise<Object>} - Phản hồi từ API
 */
export const submitArtistApplication = async (formData) => {
    try {
        console.log('Bắt đầu gửi đơn đăng ký nghệ sĩ...');
        
        // Kiểm tra xem formData có phải là FormData object không
        let postData = formData;
        let demoaudioUrl = null;
        
        // Xử lý trường hợp formData là FormData object (tương thích với code cũ)
        if (formData instanceof FormData) {
            console.log('Converting FormData to object...');
            // Tạo object từ FormData
            postData = {};
            for (let [key, value] of formData.entries()) {
                if (key !== 'musicFile') { // Bỏ qua file
                    postData[key] = value;
                }
            }
            
            // Lấy file từ FormData nếu có
            if (formData.has('musicFile')) {
                const musicFile = formData.get('musicFile');
                if (musicFile instanceof File && musicFile.size > 0) {
                    console.log('Uploading audio file before submitting form...');
                    // Upload file và lấy URL
                    try {
                        const uploadResult = await uploadDemoAudio(musicFile, (progress) => {
                            console.log('Upload progress:', progress);
                        });
                        
                        if (uploadResult && uploadResult.demoaudio_url) {
                            demoaudioUrl = uploadResult.demoaudio_url;
                            console.log('Audio file uploaded successfully, URL:', demoaudioUrl);
                        }
                    } catch (error) {
                        console.error('Lỗi khi upload file:', error);
                        throw new Error('Không thể tải lên file audio. Vui lòng thử lại sau.');
                    }
                }
            }
            
            // Thêm URL vào postData
            if (demoaudioUrl) {
                postData.demoaudioUrl = demoaudioUrl;
            } else if (formData.has('demoaudioUrl')) {
                postData.demoaudioUrl = formData.get('demoaudioUrl');
            }
        }
        
        // Kiểm tra xem có demoaudioUrl trong postData không
        if (postData.demoaudioUrl) {
            console.log('Including demoaudioUrl in submission:', postData.demoaudioUrl);
        } else {
            console.log('No demoaudioUrl included in submission');
        }
        
        // Log dữ liệu trước khi gửi
        console.log('Sending data to server:', postData);
        
        // Gọi API
        const response = await axiosInstance.post('/artist-applications', postData, {
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Phản hồi thành công:', response.data);
        
        // Kiểm tra kết quả xem demoaudio_url đã được lưu chưa
        if (response.data && response.data.application) {
            const savedApp = response.data.application;
            if (postData.demoaudioUrl && !savedApp.demoaudio_url) {
                console.warn('demoaudio_url không được lưu trong database. Giá trị gửi:', postData.demoaudioUrl);
            } else if (savedApp.demoaudio_url) {
                console.log('demoaudio_url đã được lưu thành công:', savedApp.demoaudio_url);
            }
        }
        
        return response.data;
    } catch (error) {
        console.error('Error submitting artist application:', error);
        
        // Log chi tiết lỗi
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data);
            console.error('Response headers:', error.response.headers);
            
            // Xử lý chi tiết lỗi từ backend
            if (error.response.data.errors) {
                // Trả về lỗi validation đầu tiên
                const firstError = Object.values(error.response.data.errors)[0];
                throw new Error(firstError[0] || 'Dữ liệu không hợp lệ');
            } else if (error.response.data.message) {
                throw new Error(error.response.data.message);
            }
        } else if (error.request) {
            console.error('Request sent, but no response received:', error.request);
            throw new Error('Không nhận được phản hồi từ máy chủ. Vui lòng kiểm tra kết nối mạng.');
        }
        
        throw new Error('Đã xảy ra lỗi khi gửi đơn đăng ký. Vui lòng thử lại sau.');
    }
};

/**
 * Upload file demo audio lên S3 sử dụng chunking
 * @param {File} file - File âm nhạc cần upload
 * @param {Function} onProgress - Callback theo dõi tiến trình
 * @returns {Promise<Object>} - URL của file trên S3
 */
export const uploadDemoAudio = async (file, onProgress) => {
    if (!file) {
        throw new Error('Không có file để upload');
    }

    try {
        console.log('Starting demo audio upload process...', file.name, file.size);
        
        const CHUNK_SIZE = 1024 * 1024; // 1MB chunk size
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
        let lastResponse = null;
        
        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
            const start = chunkIndex * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, file.size);
            const chunk = file.slice(start, end);
            
            const chunkForm = new FormData();
            
            // Thêm thông tin chunk
            chunkForm.append('musicFile', chunk, file.name);
            chunkForm.append('resumableChunkNumber', chunkIndex + 1);
            chunkForm.append('resumableTotalChunks', totalChunks);
            chunkForm.append('resumableChunkSize', CHUNK_SIZE);
            chunkForm.append('resumableTotalSize', file.size);
            chunkForm.append('resumableIdentifier', `${file.size}-${file.name.replace(/[^0-9a-zA-Z_-]/img, '')}`);
            chunkForm.append('resumableFilename', file.name);
            chunkForm.append('resumableRelativePath', file.name);
            
            console.log(`Uploading chunk ${chunkIndex + 1}/${totalChunks}`);
            
            try {
                const response = await axiosInstance.post('/upload-demo-audio', chunkForm, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                    onUploadProgress: (progressEvent) => {
                        if (onProgress) {
                            // Tính phần trăm tổng thể
                            const percentComplete = Math.round(
                                ((chunkIndex * CHUNK_SIZE + progressEvent.loaded) / file.size) * 100
                            );
                            onProgress(percentComplete);
                        }
                    }
                });
                
                lastResponse = response.data;
                console.log(`Chunk ${chunkIndex + 1} uploaded, response:`, lastResponse);
                
                // Nếu là chunk cuối hoặc đã hoàn tất, trả về dữ liệu
                if (chunkIndex === totalChunks - 1 || response.data.status === 'success') {
                    console.log('Final upload response:', lastResponse);
                    
                    // Kiểm tra response và trả về demoaudio_url
                    if (lastResponse && lastResponse.demoaudio_url) {
                        console.log('S3 upload successful, URL:', lastResponse.demoaudio_url);
                        return lastResponse;
                    } else if (lastResponse && lastResponse.status === 'chunking') {
                        // Trường hợp chưa hoàn tất nhưng đã upload chunk cuối
                        if (chunkIndex === totalChunks - 1) {
                            throw new Error('Upload hoàn tất nhưng không nhận được URL');
                        }
                    }
                }
            } catch (err) {
                console.error(`Error uploading chunk ${chunkIndex + 1}:`, err);
                if (err.response && err.response.data) {
                    console.error('Server response:', err.response.data);
                }
                throw new Error(err.response?.data?.message || 'Lỗi khi upload file demo. Vui lòng thử lại sau.');
            }
        }
        
        // Nếu không có response thành công từ server
        if (!lastResponse || !lastResponse.demoaudio_url) {
            throw new Error('Không nhận được URL file từ server sau khi upload hoàn tất');
        }
        
        return lastResponse;
    } catch (error) {
        console.error('Upload demo audio failed:', error);
        throw error;
    }
};

/**
 * Lấy danh sách đơn đăng ký nghệ sĩ của người dùng hiện tại
 * @returns {Promise<Object>} - Danh sách đơn đăng ký
 */
export const getUserArtistApplications = async () => {
    try {
        const response = await axiosInstance.get('/user/artist-applications');
        return response.data;
    } catch (error) {
        const errorMessage = error.response?.data?.message || 'Không thể lấy danh sách đơn đăng ký';
        throw new Error(errorMessage);
    }
};

/**
 * Xác thực URL hồ sơ nghệ sĩ
 * @param {string} url - URL nghệ sĩ cần kiểm tra
 * @returns {Promise<Object>} - Kết quả kiểm tra
 */
export const verifyArtistProfileUrl = async (url) => {
    try {
        const response = await axiosInstance.post('/verify-artist-url', { url });
        return response.data;
    } catch (error) {
        const errorMessage = error.response?.data?.message || 'Không thể xác thực URL nghệ sĩ';
        throw new Error(errorMessage);
    }
};

/**
 * Lấy danh sách đơn đăng ký của người dùng hiện tại
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const getMyArtistApplications = async () => {
    try {
        const response = await axiosInstance.get(config.myArtistApplicationsEndpoint);
        return response.data;
    } catch (error) {
        handleApiError(error);
    }
};

/**
 * Lấy danh sách tất cả đơn đăng ký (cho admin)
 * @param {Object} filters - Các tiêu chí lọc (status, page, perPage, search)
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const getAllArtistApplications = async (filters = {}) => {
    try {
        const { status = 'pending', page = 1, perPage = 10, search = '' } = filters;
        
        console.log('Fetching artist applications with filters:', filters);
        
        const response = await axiosInstance.get(config.adminArtistApplicationsEndpoint, {
            params: { status, page, perPage, search }
        });
        
        console.log('Applications fetched successfully:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching applications:', error);
        // Trả về một object có cấu trúc tương tự nhưng rỗng để không gây lỗi
        return { 
            data: [],
            total: 0,
            per_page: filters.perPage || 10,
            current_page: filters.page || 1,
            last_page: 1
        };
    }
};

/**
 * Xem chi tiết đơn đăng ký
 * @param {string} id - ID của đơn đăng ký
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const getArtistApplicationDetail = async (id) => {
    try {
        console.log('Fetching application details for ID:', id);
        
        const response = await axiosInstance.get(`${config.adminArtistApplicationsEndpoint}/${id}`);
        
        console.log('Application details fetched successfully:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching application details:', error);
        handleApiError(error);
    }
};

/**
 * Lấy thống kê đơn đăng ký (cho admin)
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const getArtistApplicationStats = async () => {
    try {
        const response = await axiosInstance.get(`${config.adminArtistApplicationsEndpoint}/stats`);
        console.log('Application stats fetched:', response.data);
        return response.data.stats;
    } catch (error) {
        console.error('Error fetching application stats:', error);
        return {
            total: 0,
            pending: 0,
            approved: 0,
            rejected: 0,
            today: 0,
            this_week: 0,
            this_month: 0,
            latest: []
        };
    }
};

/**
 * Duyệt hoặc từ chối đơn đăng ký (cho admin)
 * @param {string} id - ID của đơn đăng ký
 * @param {Object} data - Dữ liệu cập nhật (status, admin_notes)
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const updateApplicationStatus = async (id, data) => {
    try {
        console.log('Updating application status:', id, data);
        
        // Sử dụng POST thay vì PATCH để tránh vấn đề CORS
        const response = await axiosInstance.post(`${config.adminArtistApplicationsEndpoint}/${id}/status`, data);
        
        console.log('Application status updated successfully:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error updating application status:', error);
        handleApiError(error);
    }
};

/**
 * Kiểm tra xem người dùng có thể tạo đơn đăng ký mới dựa trên trạng thái đơn đăng ký hiện tại
 * @param {Array} applications - Danh sách đơn đăng ký của người dùng
 * @returns {boolean} - Kết quả kiểm tra
 */
export const canCreateNewApplication = (applications) => {
    // Nếu không có đơn đăng ký nào, cho phép tạo mới
    if (!applications || applications.length === 0) {
        return true;
    }

    // Lấy đơn đăng ký mới nhất
    const latestApplication = applications[0];
    
    // Nếu đơn đăng ký mới nhất bị từ chối, cho phép tạo mới
    if (latestApplication.status === 'rejected') {
        return true;
    }
    
    // Nếu đơn đăng ký mới nhất đang chờ xét duyệt hoặc đã được phê duyệt, không cho phép tạo mới
    return false;
};

// Cấu hình headers
const getAuthHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  },
});

// Lấy thông tin nghệ sĩ của user hiện tại
export const getCurrentArtistInfo = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/auth/artist-info`, getAuthHeaders());
    return response.data;
  } catch (error) {
    console.error('Error getting current artist info:', error);
    throw error;
  }
};

// Lấy danh sách tracks của nghệ sĩ hiện tại
export const getArtistTracks = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/artist/tracks`, getAuthHeaders());
    return response.data;
  } catch (error) {
    console.error('Error getting artist tracks:', error);
    throw error;
  }
};

// Lấy danh sách albums của nghệ sĩ hiện tại
export const getArtistAlbums = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/artist/albums`, getAuthHeaders());
    return response.data;
  } catch (error) {
    console.error('Error getting artist albums:', error);
    throw error;
  }
};

// Lấy danh sách playlists của nghệ sĩ hiện tại
export const getArtistPlaylists = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/artist-playlists`, getAuthHeaders());
    console.log('Artist service - getArtistPlaylists response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error getting artist playlists:', error);
    throw error;
  }
};

// Tạo playlist mới cho nghệ sĩ hiện tại
export const createArtistPlaylist = async (playlistData) => {
  try {
    const response = await axios.post(`${API_URL}/api/artist-playlists`, playlistData, getAuthHeaders());
    return response.data;
  } catch (error) {
    console.error('Error creating artist playlist:', error);
    throw error;
  }
};

// Upload ảnh playlist
export const uploadPlaylistImage = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    const response = await axios.post(
      `${API_URL}/api/artist-playlists/upload-image`,
      formData,
      {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('Error uploading playlist image:', error);
    throw error;
  }
};

// Tạo album mới cho nghệ sĩ hiện tại
export const createArtistAlbum = async (albumData) => {
  try {
    const response = await axios.post(`${API_URL}/api/albums`, albumData, getAuthHeaders());
    return response.data;
  } catch (error) {
    console.error('Error creating artist album:', error);
    throw error;
  }
};

// Upload ảnh album
export const uploadAlbumImage = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    const response = await axios.post(
      `${API_URL}/api/artist/albums/upload-image`,
      formData,
      {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('Error uploading album image:', error);
    throw error;
  }
};

/**
 * Kiểm tra trùng lặp một trường dữ liệu
 * @param {string} field - Tên trường (fullName, stageName, email, phone)
 * @param {string} value - Giá trị cần kiểm tra
 * @returns {Promise<Object>} - Kết quả kiểm tra
 */
export const checkDuplicateField = async (field, value) => {
    try {
        console.log(`Checking duplicate for ${field}: ${value}`);
        const response = await axiosInstance.post('/artist-applications/check-duplicate', {
            field,
            value
        });
        console.log(`Duplicate check result for ${field}:`, response.data);
        return response.data;
    } catch (error) {
        console.error(`Error checking duplicate ${field}:`, error);
        throw error;
    }
};

/**
 * Kiểm tra trùng lặp nhiều trường cùng lúc
 * @param {Object} data - Object chứa các trường cần kiểm tra
 * @returns {Promise<Object>} - Kết quả kiểm tra tất cả các trường
 */
export const checkMultipleFields = async (data) => {
    try {
        console.log('Checking multiple fields:', data);
        const response = await axiosInstance.post('/artist-applications/check-multiple', data);
        console.log('Multiple fields check result:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error checking multiple fields:', error);
        throw error;
    }
};

/**
 * Kiểm tra tính khả dụng của tên nghệ sĩ
 * @param {string} name - Tên cần kiểm tra
 * @param {string} type - Loại tên ('full_name' hoặc 'stage_name')
 * @returns {Promise<Object>} - Kết quả kiểm tra
 */
export const checkNameAvailability = async (name, type) => {
    try {
        const response = await axiosInstance.post('/artist-applications/check-name', {
            name: name.trim(),
            type: type
        });
        return response.data;
    } catch (error) {
        console.error('Error checking name availability:', error);
        handleApiError(error);
    }
};

/**
 * Kiểm tra tính khả dụng của email
 * @param {string} email - Email cần kiểm tra
 * @returns {Promise<Object>} - Kết quả kiểm tra
 */
export const checkEmailAvailability = async (email) => {
    try {
        const response = await axiosInstance.post('/artist-applications/check-email', {
            email: email.trim()
        });
        return response.data;
    } catch (error) {
        console.error('Error checking email availability:', error);
        handleApiError(error);
    }
};

// Lấy dữ liệu analytics của nghệ sĩ cho Dashboard
export const getArtistAnalytics = async () => {
    try {
        // Sử dụng axios trực tiếp để tránh duplicate /api trong URL
        const token = localStorage.getItem('token');
        const response = await axios.get(`${API_URL}/api/artist/dashboard/analytics`, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching artist analytics:', error);
        throw error;
    }
};

/**
 * Lấy số lượng người đang nghe nhạc real-time của artist
 * @returns {Promise<Object>} - Số lượng người đang nghe real-time
 */
export const getRealTimeListeners = async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await axios.get(`${API_URL}/api/artist/real-time-listeners`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });

        // Kiểm tra và format response
        if (response.data && response.data.success) {
            return {
                success: true,
                data: {
                    real_time_listeners: response.data.data.real_time_listeners || 0,
                    updated_at: response.data.data.updated_at,
                    debug_info: response.data.data.debug_info
                }
            };
        }

        return {
            success: false,
            message: response.data.message || 'Invalid response format'
        };
    } catch (error) {
        console.error('Error fetching real-time listeners:', error);
        return {
            success: false,
            message: error.response?.data?.message || 'Could not fetch real-time listeners'
        };
    }
};

/**
 * Lấy số lượng người đang nghe nhạc real-time của artist (TEST - không cần auth)
 * @returns {Promise<Object>} - Số lượng người đang nghe real-time
 */
export const getRealTimeListenersTest = async () => {
    try {
        console.log('Calling real-time listeners TEST API...');
        const response = await axios.get(`${API_URL}/api/artist/dashboard/real-time-listeners/test`);
        console.log('Real-time listeners TEST response:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error fetching real-time listeners TEST:', error);
        throw error;
    }
};

/**
 * Cập nhật thông tin profile của artist
 * @param {Object} profileData - Dữ liệu profile (name, gender, birth_date)
 * @returns {Promise<Object>} - Dữ liệu artist đã cập nhật
 */
export const updateArtistProfile = async (profileData) => {
    try {
        console.log('Updating artist profile:', profileData);
        
        const token = localStorage.getItem('token');
        const response = await axios.post(`${API_URL}/api/artist/profile/update`, profileData, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('Profile update response:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error updating artist profile:', error);
        handleApiError(error);
    }
};

/**
 * Cập nhật chỉ bio của artist
 * @param {string} bio - Tiểu sử của artist
 * @returns {Promise<Object>} - Dữ liệu artist đã cập nhật
 */
export const updateArtistBio = async (bio) => {
    try {
        console.log('Updating artist bio:', bio);
        
        const token = localStorage.getItem('token');
        const response = await axios.post(`${API_URL}/api/artist/bio/update`, { bio }, {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        console.log('Bio update response:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error updating artist bio:', error);
        handleApiError(error);
    }
};

