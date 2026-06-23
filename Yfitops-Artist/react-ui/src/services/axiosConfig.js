import axios from 'axios';

// Lấy API URL từ biến môi trường hoặc sử dụng giá trị mặc định
const API_URL = process.env.REACT_APP_API_URL || 'https://api.artist.yfitops.online';
export { API_URL };

console.log('API URL được cấu hình:', API_URL);

// Tạo instance Axios với URL cơ sở và headers mặc định
const axiosInstance = axios.create({
    baseURL: `${API_URL}/api`,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest', // Required for Laravel to identify AJAX requests
    },
    withCredentials: true, // Quan trọng cho việc gửi cookie cross-domain
});

// Log các request để debug
axiosInstance.interceptors.request.use(
    (config) => {
        console.log('Sending API request to:', config.url);
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
            console.log('Token included in request');
        } else {
            console.log('No token found in localStorage');
        }
        return config;
    },
    (error) => {
        console.error('Request error:', error);
        return Promise.reject(error);
    },
);

// Log các response để debug
axiosInstance.interceptors.response.use(
    (response) => {
        console.log('API response success:', response.config.url);
        return response;
    },
    async (error) => {
        console.error('API response error:', error.config?.url, error.response?.status, error.response?.data);

        // Nếu lỗi là 401 (Unauthorized) và không phải là request retry
        if (error.response && error.response.status === 401 && !error.config._retry) {
            error.config._retry = true;

            // Tạo một whitelist của các URL không cần redirect khi 401
            const noRedirectEndpoints = ['/user', '/admin/test'];
            const shouldRedirect = !noRedirectEndpoints.some(endpoint => 
                error.config.url.includes(endpoint)
            );
            
            if (shouldRedirect) {
                // Xóa token và thông tin người dùng nếu không được xác thực
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                
                // Chỉ chuyển hướng nếu không đang ở trang login/signup
                if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
                    console.log('Redirecting to login due to 401 unauthorized');
                    window.location.href = '/login';
                }
            }
        }

        return Promise.reject(error);
    },
);

// Function to get CSRF cookie from Laravel
export const getCsrfCookie = async () => {
    try {
        await axios.get(`${API_URL}/sanctum/csrf-cookie`, {
            withCredentials: true,
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                Accept: 'application/json',
            },
        });
        return true;
    } catch (error) {
        console.error('Failed to get CSRF cookie:', error);
        return false;
    }
};

// Trước khi ứng dụng khởi động, kiểm tra nếu đã đăng nhập thông qua token
export const checkAuthSession = async () => {
    // Kiểm tra token ngay từ đầu
    const token = localStorage.getItem('token');
    if (!token) {
        console.log('Không tìm thấy token trong localStorage');
        return false;
    }

    try {
        // Sử dụng axios trực tiếp để tránh interceptor vòng lặp
        const response = await axios.get(`${API_URL}/api/user`, {
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                Authorization: `Bearer ${token}`,
            },
            withCredentials: true,
        });

        if (response.data) {
            // Token vẫn hợp lệ, cập nhật thông tin người dùng
            localStorage.setItem('user', JSON.stringify(response.data));
            return true;
        }
        return false;
    } catch (error) {
        // Token không hợp lệ hoặc đã hết hạn, xóa khỏi localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        console.log('Token đã hết hạn hoặc không hợp lệ, đã xóa thông tin đăng nhập.');
        return false;
    }
};

// Tạo một hàm helper để gọi API admin
export const callAdminAPI = async (endpoint, method = 'GET', data = null, params = null) => {
    const token = localStorage.getItem('token');
    if (!token) {
        throw new Error('Không có token xác thực');
    }

    try {
        const config = {
            method,
            url: `${API_URL}/api/admin/${endpoint}`,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                Authorization: `Bearer ${token}`
            },
            withCredentials: true
        };

        if (data) {
            config.data = data;
        }

        if (params) {
            config.params = params;
        }

        const response = await axios(config);
        return response.data;
    } catch (error) {
        console.error(`Lỗi khi gọi admin API ${endpoint}:`, error.response || error);
        throw error;
    }
};

export default axiosInstance;
