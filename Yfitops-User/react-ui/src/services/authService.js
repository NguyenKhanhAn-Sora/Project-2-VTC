import axiosInstance, { API_URL, getCsrfCookie } from './axiosConfig';

// Hàm đăng ký người dùng
export const registerUser = async (userData) => {
    try {
        // Get CSRF cookie first
        await getCsrfCookie();        // Chuyển đổi dữ liệu sang định dạng backend yêu cầu
        const formattedData = {
            username: userData.username,
            email: userData.email,
            password: userData.password,
            display_name: userData.username,
            date_of_birth: userData.date_of_birth || null,
            country: userData.country || 'VN',
            gender: userData.gender || null,
            role: userData.role || 'user',
        };

        const response = await axiosInstance.post(`/auth/register`, formattedData);        // Lưu token nếu đăng ký và đăng nhập tự động
        if (response.data.access_token) {
            localStorage.setItem('token', response.data.access_token);
            localStorage.setItem('user', JSON.stringify(response.data.user));
            
            // Dispatch custom event to notify AudioContext of registration/login
            window.dispatchEvent(new CustomEvent('userLoggedIn'));
        }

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
            // Lưu token và thông tin người dùng vào localStorage
            localStorage.setItem('token', response.data.access_token);
            localStorage.setItem('user', JSON.stringify(response.data.user));

            // Dispatch custom event to notify AudioContext of login
            window.dispatchEvent(new CustomEvent('userLoggedIn'));

            // Kiểm tra lại xem đã lưu thành công chưa
            const storedToken = localStorage.getItem('token');
            const storedUser = localStorage.getItem('user');
        } else {
            console.warn('[Login] Không nhận được token từ phản hồi');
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

// Lấy thông tin người dùng từ localStorage
export const getCurrentUser = () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
};

// Đăng xuất
export const logout = async () => {
    try {
        
        // Set a flag to indicate this is an explicit logout by the user
        sessionStorage.setItem('explicit_logout', 'true');
        
        // Không cần thêm header vì axiosInstance đã tự động thêm token
        await axiosInstance.post(`/auth/logout`);
    } catch (error) {
        console.error('[Logout] Lỗi khi đăng xuất:', error);    
    } finally {
        // Luôn xóa thông tin người dùng khỏi localStorage, ngay cả khi API gặp lỗi
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new CustomEvent('userLoggedOut'));

        // Kiểm tra xem đã xóa thành công chưa
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        if (!token && !user) {
            return;
        } else {
            console.warn('[Logout] Cảnh báo: Vẫn còn dữ liệu trong localStorage', { token, user });
        }
        
        // Clear the explicit_logout flag after 2 seconds
        setTimeout(() => {
            sessionStorage.removeItem('explicit_logout');
        }, 2000);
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
 * Kiểm tra email đã tồn tại trong CSDL chưa (sử dụng API)
 * @param {string} email - Email cần kiểm tra
 * @returns {Promise<boolean>} - Promise chứa kết quả kiểm tra
 */
export const checkEmailExists = async (email) => {
    try {
        const response = await axiosInstance.post('/auth/check-email', { email });
        return response.data.exists;
    } catch (error) {
        console.error('Lỗi khi kiểm tra email:', error);
        return false;
    }
};

/**
 * Bắt đầu quá trình đăng nhập bằng Google
 * @returns {Promise} - Promise chứa URL chuyển hướng đến trang đăng nhập Google
 */
export const startGoogleLogin = async () => {
    try {
        const response = await axiosInstance.get('/auth/google');
        return response.data.url;
    } catch (error) {
        const errorMessage =
            error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'Đã xảy ra lỗi khi bắt đầu đăng nhập bằng Google';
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
        });        // Lưu thông tin user
        localStorage.setItem('user', JSON.stringify(response.data));

        // Dispatch custom event to notify AudioContext of Google login
        window.dispatchEvent(new CustomEvent('userLoggedIn'));

        // Xác minh cookie session đã được thiết lập đúng cách

        return response.data;
    } catch (error) {
        localStorage.removeItem('token');
        const errorMessage =
            error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : 'Đã xảy ra lỗi khi xử lý đăng nhập bằng Google';
        throw new Error(errorMessage);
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
