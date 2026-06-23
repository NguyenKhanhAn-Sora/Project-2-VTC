import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { publicRoutes } from './routes';
import { DefaultLayout } from './components/Layout';
import { Fragment, useEffect, useState } from 'react';
import { checkAuthSession } from './services/axiosConfig';
import Context from './store/Context';
import { useContext } from 'react';
import NotificationBell from './components/NotificationBell';
import { showYfitopsNotification } from './utils/notification';

// Component con để xử lý logic token từ URL
function AppContent() {
    const { setIsLogin } = useContext(Context);
    const [authChecked, setAuthChecked] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();

    // Xử lý token từ URL khi xác thực email thành công
    useEffect(() => {
        const urlParams = new URLSearchParams(location.search);
        const tokenFromUrl = urlParams.get('token');
        const verifiedStatus = urlParams.get('verified');

        if (tokenFromUrl && verifiedStatus) {
            // Lưu token vào localStorage
            localStorage.setItem('token', tokenFromUrl);
            
            // Lấy thông tin user từ API
            const fetchUserInfo = async () => {
                try {
                    // Import axios để gọi API
                    const axiosInstance = (await import('./services/axiosConfig')).default;
                    const response = await axiosInstance.get('/user');
                    
                    if (response.data) {
                        localStorage.setItem('user', JSON.stringify(response.data));
                        setIsLogin(true);
                        
                        // Hiển thị thông báo thành công ngay lập tức
                        if (verifiedStatus === 'success') {
                            showYfitopsNotification('Xác thực email thành công!', 'Chào mừng bạn đến với Yfitops!');
                        } else if (verifiedStatus === 'already') {
                            showYfitopsNotification('Email đã được xác thực!', 'Chào mừng trở lại với Yfitops!');
                        }
                    }
                } catch (error) {
                    console.error('Lỗi khi lấy thông tin user:', error);
                    // Vẫn set login = true vì đã có token
                    setIsLogin(true);
                    
                    // Hiển thị thông báo thành công dù có lỗi API
                    if (verifiedStatus === 'success') {
                        showYfitopsNotification('Xác thực email thành công!', 'Chào mừng bạn đến với Yfitops!');
                    } else if (verifiedStatus === 'already') {
                        showYfitopsNotification('Email đã được xác thực!', 'Chào mừng trở lại với Yfitops!');
                    }
                }
            };
            
            fetchUserInfo();
            
            // Xóa token khỏi URL để bảo mật
            urlParams.delete('token');
            urlParams.delete('verified');
            const newUrl = `${location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
            navigate(newUrl, { replace: true });
        }
    }, [location.search, navigate, setIsLogin]);

    useEffect(() => {
        // Kiểm tra xem đã đăng nhập bằng session hoặc token khi ứng dụng khởi động
        // Chỉ chạy một lần khi component mount
        const checkAuth = async () => {
            try {
                // Kiểm tra nếu đã có thông tin user trong localStorage
                const storedUser = localStorage.getItem('user');
                const storedToken = localStorage.getItem('token');

                if (storedToken && storedUser) {
                    // Đã có thông tin đăng nhập, thiết lập trạng thái ngay lập tức
                    setIsLogin(true);
                    setAuthChecked(true);
                    setIsLoading(false);

                    // Sau đó xác thực token trong nền
                    const isValidSession = await checkAuthSession();
                    if (!isValidSession) {
                        setIsLogin(false);
                        // Không redirect, để người dùng luôn vào trang CLaimArtist
                    }
                } else {
                    // Không có thông tin đăng nhập, kiểm tra session
                    const isLoggedIn = await checkAuthSession();
                    setIsLogin(isLoggedIn);
                    setAuthChecked(true);
                    setIsLoading(false);
                    // Không redirect, để người dùng luôn vào trang CLaimArtist
                }
            } catch (error) {
                console.error('Lỗi khi kiểm tra phiên đăng nhập:', error);
                setAuthChecked(true);
                setIsLoading(false);
            }
        };

        checkAuth();
    }, [setIsLogin]);

    // Lắng nghe sự kiện storage (xóa token ở tab khác)
    useEffect(() => {
        const handleStorage = (event) => {
            if (event.key === 'token' && !event.newValue) {
                // Không redirect, để người dùng luôn ở trang CLaimArtist
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    // Kiểm tra token định kỳ (kể cả khi xóa ở tab hiện tại)
    useEffect(() => {
        const interval = setInterval(() => {
            if (!localStorage.getItem('token')) {
                // Không redirect, để người dùng luôn ở trang CLaimArtist
            }
        }, 1000); // kiểm tra mỗi 1 giây
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="App">
            <Routes>
                {publicRoutes.map((route, index) => {
                    const Page = route.component;
                    const Layout = route.layout === null ? Fragment : DefaultLayout;
                    return (
                        <Route
                            key={index}
                            path={route.path}
                            element={
                                <Layout>
                                    <Page />
                                </Layout>
                            }
                        />
                    );
                })}
            </Routes>
            
            {/* Notification Bell - Hiển thị ở tất cả trang */}
            <NotificationBell />
        </div>
    );
}

// Component chính với Router
function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}

export default App;
