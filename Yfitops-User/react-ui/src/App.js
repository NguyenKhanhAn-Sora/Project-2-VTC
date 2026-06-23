import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { publicRoutes } from './routes';
import { DefaultLayout } from './components/Layout';
import MobileLayout from './components/Layout/MobileLayout';
import { Fragment, useEffect, useState, createContext, useContext } from 'react';
import { checkAuthSession } from './services/axiosConfig';
import { AudioProvider } from './store/AudioContext';
import { LoginProvider } from './store/LoginContext';
import { DataCacheProvider } from './store/DataCacheContext/';
import { FavoriteProvider } from './store/FavoriteContext';
import { PlaylistProvider } from './store/PlaylistContext';
import { AlbumProvider } from './store/AlbumContext';
import { ArtistPlaylistProvider } from './store/ArtistPlaylistContext';
import { SavedPlaylistsProfileProvider } from './store/SavedPlaylistsProfileContext';
import { ReportModalProvider } from './contexts/ReportModalContext';
import { ReportCooldownProvider } from './contexts/ReportCooldownContext';
import { CreatePlaylistModalProvider } from './contexts/CreatePlaylistModalContext';
import { SimpleContextMenuProvider } from './contexts/SimpleContextMenuManager';
import { ShareNotificationProvider } from './contexts/ShareNotificationContext';
import GlobalLoginModal from './components/GlobalLoginModal';
import ScrollToTop from './components/ScrollToTop';
import useMediaQuery from './hooks/useMediaQuery';
// Import mobile responsive styles
import './styles/mobile-track-sections.css';
import './styles/mobile-layout-overrides.css';

// App context for login state
const Context = createContext();

function App() {
    // Kiểm tra token và user trong localStorage ngay khi component được tạo
    const initialLoginState = Boolean(localStorage.getItem('token') && localStorage.getItem('user'));
    const [isLogin, setIsLogin] = useState(initialLoginState);
    const [authChecked, setAuthChecked] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    
    // Detect mobile device
    const isMobile = useMediaQuery('(max-width: 768px)');

    useEffect(() => {
        // Kiểm tra xem đã đăng nhập bằng session hoặc token khi ứng dụng khởi động
        // Chạy mỗi khi component mount và khi tải lại trang
        const checkAuth = async () => {
            try {
                // Kiểm tra lại thông tin user và token trong localStorage mỗi khi load trang
                const storedUser = localStorage.getItem('user');
                const storedToken = localStorage.getItem('token');

                if (storedToken && storedUser) {
                    // Đã có đầy đủ thông tin đăng nhập, thiết lập trạng thái ngay lập tức
                    setIsLogin(true);
                    setAuthChecked(true);
                    setIsLoading(false);

                    // Sau đó xác thực token trong nền để đảm bảo token còn hợp lệ
                    const isValidSession = await checkAuthSession();
                    if (!isValidSession) {
                        // Token không hợp lệ, cập nhật trạng thái
                        setIsLogin(false);
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                        // Dispatch logout event for cache invalidation
                        window.dispatchEvent(new CustomEvent('userLoggedOut'));
                        // No redirect here, allow user to stay on the page
                    } else {
                        // Valid session, user is logged in
                        setIsLogin(true);
                        // Dispatch login event for cache invalidation (if needed)
                        window.dispatchEvent(new CustomEvent('userLoggedIn'));
                    }
                } else {
                    // Thiếu token hoặc user info, thiết lập trạng thái đăng xuất
                    setIsLogin(false);
                    setAuthChecked(true);
                    setIsLoading(false);
                    // No redirect here, allow user to stay on the page
                }
            } catch (error) {
                setIsLogin(false); // Ensure isLogin is false on error
                setAuthChecked(true);
                setIsLoading(false);
                // No redirect here, allow user to stay on the page
            }
        };

        checkAuth();
    }, [setIsLogin]);    return (        <Context.Provider value={{ isLogin, setIsLogin }}>            
            <AudioProvider>
                <LoginProvider>
                    <DataCacheProvider>                          
                        <FavoriteProvider>                            
                            <PlaylistProvider>
                                <AlbumProvider>
                                    <ArtistPlaylistProvider>
                                        <SavedPlaylistsProfileProvider>
                                            <SimpleContextMenuProvider><ReportModalProvider>
                                            <ReportCooldownProvider>
                                                <CreatePlaylistModalProvider>
                                                    <ShareNotificationProvider>
                                                    <Router>
                                                        <ScrollToTop />
                                                        <div className="App">
                                                            <Routes>
                                                                {publicRoutes.map((route, index) => {
                                                                    const Page = route.component;
                                                                    
                                                                    // Choose layout based on device type and route config
                                                                    let Layout;
                                                                    if (route.layout === null) {
                                                                        Layout = Fragment;
                                                                    } else {
                                                                        Layout = isMobile ? MobileLayout : DefaultLayout;
                                                                    }
                                                                    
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
                                                            <GlobalLoginModal />
                                                            </div>
                                                            </Router>                                            
                                                            </ShareNotificationProvider>
                                                        </CreatePlaylistModalProvider>
                                                    </ReportCooldownProvider>
                                                </ReportModalProvider>                                    
                                            </SimpleContextMenuProvider>
                                        </SavedPlaylistsProfileProvider>
                                    </ArtistPlaylistProvider>
                                </AlbumProvider>
                            </PlaylistProvider>
                        </FavoriteProvider>
                    </DataCacheProvider>
                </LoginProvider>
            </AudioProvider>
        </Context.Provider>
    );
}

export default App;
