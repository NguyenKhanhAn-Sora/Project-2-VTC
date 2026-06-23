import axios from 'axios';


const API_URL = process.env.REACT_APP_API_URL || 'https://api.yfitops.online';
export { API_URL };

const axiosInstance = axios.create({
    baseURL: `${API_URL}/api`,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest', 
    },
    withCredentials: true, 
});


axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    },
);


axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;        
        if (error.response && error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            
            const isExplicitLogout = sessionStorage.getItem('explicit_logout') === 'true';
            
            
            
            if ((!originalRequest.url.includes('/user') || window.location.pathname !== '/') && !isExplicitLogout) {
                
                localStorage.removeItem('token');
                localStorage.removeItem('user');

                
                if (window.location.pathname !== '/login' && window.location.pathname !== '/signup' && !isExplicitLogout) {
                    window.location.href = '/login';
                }
            }
        }

        return Promise.reject(error);
    },
);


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


export const checkAuthSession = async () => {
    
    const token = localStorage.getItem('token');
    if (!token) {
        return false;
    }

    try {
        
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
            
            localStorage.setItem('user', JSON.stringify(response.data));
            return true;
        }
        return false;
    } catch (error) {
        
        console.error('[Auth Check] Lỗi khi kiểm tra token:', error.response?.status, error.response?.data);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return false;
    }
};

export default axiosInstance;
