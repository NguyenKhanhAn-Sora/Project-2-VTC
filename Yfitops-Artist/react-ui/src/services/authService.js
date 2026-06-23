import axiosInstance, { API_URL, getCsrfCookie } from './axiosConfig';
import { jwtDecode } from 'jwt-decode';

// Hàm đăng ký người dùng
export const registerUser = async (userData) => {
    try {
        // Get CSRF cookie first
        await getCsrfCookie();

        // Chuyển đổi dữ liệu sang định dạng backend yêu cầu
        const formattedData = {
            username: userData.username,
            email: userData.email,
            password: userData.password,
            display_name: userData.username,
            date_of_birth: userData.date_of_birth || null,
            gender: userData.gender || null,
            country: userData.country || 'VN',
        };

        const response = await axiosInstance.post(`/auth/register`, formattedData);

        // Không lưu token khi đăng ký, chỉ trả về thông tin user và message
        return response.data;
    } catch (error) {
        if (error.response) {
            // Hiển thị lỗi chi tiết nếu có
            const errorMessage =
                error.response.data.message ||
                (typeof error.response.data === 'object'
                    ? Object.values(error.response.data).join(', ')
                    : 'Đăng ký thất bại');
            throw new Error(errorMessage);
        }
        throw new Error('Không thể kết nối đến máy chủ');
    }
};

// Hàm đăng nhập
export const loginUser = async (credentials) => {
    try {
        // Get CSRF cookie first
        await getCsrfCookie();

        // Chuyển đổi từ camelCase sang format backend yêu cầu
        const formattedCredentials = {
            login: credentials.login, // Email hoặc Username
            password: credentials.password, // Backend sẽ so sánh với PasswordHash
        };

        const response = await axiosInstance.post(`/auth/login`, formattedCredentials);

        if (response.data.access_token) {
            localStorage.setItem('token', response.data.access_token);
            localStorage.setItem('user', JSON.stringify(response.data.user));
        }

        return response.data;
    } catch (error) {
        if (error.response) {
            const status = error.response.status;
            const errorMessage = error.response.data.message || '';

            if (status === 401) {
                // Kiểm tra loại lỗi cụ thể dựa vào thông báo từ backend
                if (errorMessage.includes('Không tìm thấy tài khoản')) {
                    throw new Error('Chưa có tài khoản Spotify. Vui lòng đăng ký!');
                } else {
                    throw new Error('Email hoặc mật khẩu không đúng');
                }
            } else if (status === 404) {
                throw new Error('Tài khoản không tồn tại');
            } else {
                // Hiển thị lỗi chi tiết nếu có
                const errorMessage =
                    error.response.data.message ||
                    (typeof error.response.data === 'object'
                        ? Object.values(error.response.data).join(', ')
                        : 'Đăng nhập thất bại');
                throw new Error(errorMessage);
            }
        }
        throw new Error('Không thể kết nối đến máy chủ');
    }
};

// Kiểm tra người dùng đã đăng nhập hay chưa
export const isAuthenticated = () => {
    const token = localStorage.getItem('token');
    return !!token;
};

// Lấy thông tin người dùng hiện tại từ localStorage
export const getCurrentUser = () => {
    try {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            return JSON.parse(userStr);
        }
        return null;
    } catch (error) {
        console.error('Lỗi khi lấy thông tin người dùng:', error);
        return null;
    }
};

// Đăng xuất
export const logout = async () => {
    try {
        // Cleanup listening status trước khi đăng xuất
        try {
            await axiosInstance.post('/user/listening-status', {
                track_id: 'cleanup',
                is_playing: false
            });
            console.log('✅ Cleaned up listening status before logout');
        } catch (cleanupError) {
            console.warn('⚠️ Could not cleanup listening status:', cleanupError);
        }

        // Không cần thêm header vì axiosInstance đã tự động thêm token
        await axiosInstance.post(`/auth/logout`);
    } catch (error) {
        console.error('Lỗi khi đăng xuất:', error);
    } finally {
        // Xóa hoàn toàn tất cả localStorage và sessionStorage
        localStorage.clear(); // Xóa tất cả localStorage
        sessionStorage.clear(); // Xóa tất cả sessionStorage
        
        // Đảm bảo xóa các cookies nếu có
        document.cookie.split(";").forEach(function(c) { 
            document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
        });
        
        console.log('Đã xóa toàn bộ localStorage và sessionStorage');
        
        // Chuyển về trang đăng nhập
        window.location.href = '/login';
    }
};

/**
 * Gửi yêu cầu đặt lại mật khẩu
 * @param {string} email - Địa chỉ email của người dùng
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const forgotPassword = async (email) => {
    try {
        const response = await axiosInstance.post('/forgot-password', { email });
        return response.data;
    } catch (error) {
        const errorMessage =
            error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'Đã xảy ra lỗi khi gửi yêu cầu đặt lại mật khẩu';
        throw new Error(errorMessage);
    }
};

/**
 * Đặt lại mật khẩu với token
 * @param {Object} data - Dữ liệu đặt lại mật khẩu
 * @param {string} data.token - Token xác thực
 * @param {string} data.email - Email người dùng
 * @param {string} data.password - Mật khẩu mới
 * @param {string} data.password_confirmation - Xác nhận mật khẩu mới
 * @returns {Promise} - Promise chứa kết quả từ API
 */
export const resetPassword = async (data) => {
    try {
        const response = await axiosInstance.post('/reset-password', data);
        return response.data;
    } catch (error) {
        // Nếu có lỗi validate chi tiết, trả về luôn
        if (error.response && error.response.data && error.response.data.errors) {
            const errors = error.response.data.errors;
            const errorMessages = Object.values(errors).flat().join(' ');
            throw new Error(errorMessages);
        }
        // Nếu có message chung
        if (error.response && error.response.data && error.response.data.message) {
            throw new Error(error.response.data.message);
        }
        throw new Error('Đã xảy ra lỗi khi đặt lại mật khẩu');
    }
};

/**
 * Kiểm tra độ mạnh của mật khẩu
 * @param {string} password - Mật khẩu cần kiểm tra
 * @returns {Object} - Kết quả kiểm tra với thông tin về độ mạnh và lý do
 */
export const checkPasswordStrength = (password) => {
    const result = {
        isStrong: true,
        score: 0,
        feedback: [],
    };

    // Kiểm tra độ dài
    if (password.length < 8) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu phải có ít nhất 8 ký tự');
    } else {
        result.score += 1;
    }

    // Kiểm tra chữ thường
    if (!/[a-z]/.test(password)) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu phải có ít nhất một chữ cái thường');
    } else {
        result.score += 1;
    }

    // Kiểm tra chữ hoa
    if (!/[A-Z]/.test(password)) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu phải có ít nhất một chữ cái hoa');
    } else {
        result.score += 1;
    }

    // Kiểm tra số
    if (!/[0-9]/.test(password)) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu phải có ít nhất một chữ số');
    } else {
        result.score += 1;
    }

    // Kiểm tra ký tự đặc biệt
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu phải có ít nhất một ký tự đặc biệt');
    } else {
        result.score += 1;
    }

    // Kiểm tra mật khẩu phổ biến
    const commonPasswords = ['password', '123456', 'qwerty', 'abc123', 'admin', '123456789', 'password123'];
    if (commonPasswords.includes(password.toLowerCase())) {
        result.isStrong = false;
        result.feedback.push('Mật khẩu quá phổ biến và dễ đoán');
        result.score = 0;
    }

    return result;
};

/**
 * Kiểm tra mật khẩu đã tồn tại trong CSDL chưa (sử dụng API)
 * @param {string} password - Mật khẩu cần kiểm tra
 * @returns {Promise<boolean>} - Promise chứa kết quả kiểm tra
 */
export const checkPasswordExists = async (password) => {
    try {
        const response = await axiosInstance.post('/auth/check-password', { password });
        return response.data.exists;
    } catch (error) {
        console.error('Lỗi khi kiểm tra mật khẩu:', error);
        return false;
    }
};

/**
 * Bắt đầu quá trình đăng nhập/đăng ký bằng Google
 * @param {string} mode - Chế độ: "login" hoặc "signup" (mặc định là "login")
 * @returns {Promise} - Promise chứa URL chuyển hướng đến trang đăng nhập Google
 */
export const startGoogleLogin = async (mode = 'login') => {
    try {
        // Thêm query parameter mode để backend biết người dùng đang đăng ký hay đăng nhập
        const response = await axiosInstance.get(`/auth/google?mode=${mode}`);
        if (!response.data || !response.data.url) {
            throw new Error('Máy chủ không trả về URL chuyển hướng Google hợp lệ');
        }
        
        // Lưu mode vào localStorage để sử dụng khi callback trở lại
        localStorage.setItem('google_auth_mode', mode);
        
        return response.data.url;
    } catch (error) {
        console.error('Lỗi khi bắt đầu đăng nhập Google:', error);
        const errorMessage =
            error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'Đã xảy ra lỗi khi kết nối đến Google. Vui lòng thử lại sau.';
        throw new Error(errorMessage);
    }
};

/**
 * Xử lý callback từ Google và hoàn tất quá trình đăng nhập
 * @param {string} token - Token từ callback URL
 * @returns {Promise} - Promise chứa thông tin người dùng đăng nhập
 */
export const handleGoogleCallback = async (token) => {
    if (!token) {
        throw new Error('Token không hợp lệ');
    }

    // Lưu token vào localStorage
    localStorage.setItem('token', token);

    // Lấy thông tin người dùng hiện tại
    try {
        const response = await axiosInstance.get('/user', {
            withCredentials: true, // Đảm bảo cookie được gửi
        });

        if (!response.data) {
            throw new Error('Không nhận được thông tin người dùng từ máy chủ');
        }

        // Lưu thông tin user
        localStorage.setItem('user', JSON.stringify(response.data));

        console.log('Đăng nhập Google thành công:', response.data);
        return response.data;
    } catch (error) {
        localStorage.removeItem('token');
        console.error('Lỗi xử lý callback Google:', error);
        
        const errorMessage =
            error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'Đăng nhập không thành công. Vui lòng thử lại.';
        throw new Error(errorMessage);
    }
};

export const checkEmailExists = async (email) => {
    try {
        const response = await axiosInstance.get(`/auth/check-email?email=${encodeURIComponent(email)}`);
        return response.data.exists; // true nếu đã tồn tại
    } catch (error) {
        return false; // hoặc xử lý lỗi khác nếu cần
    }
};

/**
 * Lấy thông tin nghệ sĩ của user hiện tại
 */
export const getCurrentArtistInfo = async () => {
  try {
    const response = await axiosInstance.get('/auth/artist-info');
    return response.data;
  } catch (error) {
    console.error('Lỗi khi lấy thông tin nghệ sĩ:', error);
    
    return {
      success: false,
      message: error.response?.data?.message || 'Không thể lấy thông tin nghệ sĩ'
    };
  }
};

/**
 * Kiểm tra trạng thái xác thực email
 * @param {string} email - Email cần kiểm tra
 * @returns {Promise} - Promise chứa trạng thái xác thực email
 */
export const checkEmailVerificationStatus = async (email) => {
    try {
        const response = await axiosInstance.post('/check-email-verification', { email });
        return response.data;
    } catch (error) {
        console.error('Lỗi khi kiểm tra trạng thái xác thực email:', error);
        throw new Error('Không thể kiểm tra trạng thái xác thực email');
    }
};

/**
 * Kiểm tra tên hiển thị đã tồn tại chưa
 * @param {string} displayName - Tên hiển thị cần kiểm tra
 * @returns {Promise} - Promise chứa kết quả kiểm tra
 */
export const checkDisplayNameExists = async (displayName) => {
    try {
        const response = await axiosInstance.post('/check-display-name', { display_name: displayName });
        return response.data;
    } catch (error) {
        console.error('Lỗi khi kiểm tra tên hiển thị:', error);
        throw new Error('Không thể kiểm tra tên hiển thị');
    }
};
