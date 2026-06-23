import { useEffect, useState, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { handleGoogleCallback } from '../../services/authService';
import Context from '../../store/Context';
import classNames from 'classnames/bind';
import styles from './GoogleCallback.module.scss';

function GoogleCallback() {
    const cx = classNames.bind(styles);
    const location = useLocation();
    const navigate = useNavigate();
    const { setIsLogin } = useContext(Context);
    const [loading, setLoading] = useState(true);
    const [isNewUser, setIsNewUser] = useState(false);
    const [isSignup, setIsSignup] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        const processCallback = async () => {
            const params = new URLSearchParams(location.search);
            const token = params.get('token');
            const errorMessage = params.get('error');
            const newUser = params.get('newUser') === '1';
            const signup = params.get('signup') === '1';

            if (errorMessage) {
                // Chuyển hướng về trang login với thông báo lỗi
                navigate(`/login?error=${encodeURIComponent(errorMessage)}`);
                return;
            }

            if (!token) {
                // Chuyển hướng về trang login với thông báo lỗi
                navigate('/login?error=' + encodeURIComponent('Không tìm thấy token trong URL callback'));
                return;
            }

            try {
                const userData = await handleGoogleCallback(token);
                setIsLogin(true);
                setSuccess(true);
                setIsNewUser(newUser);
                setIsSignup(signup);
                setLoading(false);
                
                // Tự động chuyển hướng dựa trên role sau 2 giây
                setTimeout(() => {
                    // Kiểm tra role để chuyển hướng phù hợp
                    if (userData && userData.role === 'admin') {
                        navigate('/admin/dashboard');
                    } else {
                        navigate('/');
                    }
                }, 2000);
            } catch (error) {
                console.error('Lỗi xử lý callback:', error);
                // Chuyển hướng về trang login với thông báo lỗi
                navigate('/login?error=' + encodeURIComponent(error.message));
            }
        };

        processCallback();
    }, [location, navigate, setIsLogin]);

    // Xác định tiêu đề và thông báo dựa trên trạng thái
    const getSuccessMessage = () => {
        if (isNewUser || isSignup) {
            return 'Đăng ký thành công bằng Google. Đang chuyển hướng...';
        }
        return 'Đăng nhập thành công bằng Google. Đang chuyển hướng...';
    };

    const getSuccessTitle = () => {
        if (isNewUser || isSignup) {
            return 'Đăng ký thành công!';
        }
        return 'Đăng nhập thành công!';
    };

    return (
        <div className={cx('google-callback')}>
            <div className={cx('content')}>
                {loading ? (
                    <div className={cx('loading')}>
                        <div className={cx('spinner')}></div>
                        <p>Đang xử lý đăng nhập...</p>
                    </div>
                ) : success ? (
                    <div className={cx('success')}>
                        <div className={cx('check-icon')}>✓</div>
                        <h2>{getSuccessTitle()}</h2>
                        <p>{getSuccessMessage()}</p>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

export default GoogleCallback; 