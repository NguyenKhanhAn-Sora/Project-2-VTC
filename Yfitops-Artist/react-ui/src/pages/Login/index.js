import styles from './Login.module.scss';
import classNames from 'classnames/bind';
import { useState, useContext, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Signup from '../Signup';
import { loginUser, startGoogleLogin } from '../../services/authService';
import Context from '../../store/Context';

function Login() {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();
    const { setIsLogin } = useContext(Context);
    const [searchParams, setSearchParams] = useSearchParams();

    const [passwordShown, setPasswordShown] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    // Đơn giản hóa: chỉ dùng một thông báo lỗi
    const [error, setError] = useState('');
    const [errorType, setErrorType] = useState(''); // 'account', 'email', 'password'
    const [successMessage, setSuccessMessage] = useState('');

    // Kiểm tra error từ URL khi component mount
    useEffect(() => {
        const errorFromUrl = searchParams.get('error');
        const verifiedFromUrl = searchParams.get('verified');
        
        if (errorFromUrl) {
            setError(decodeURIComponent(errorFromUrl));
            setErrorType('general');
            // Xóa error khỏi URL sau khi đã hiển thị
            searchParams.delete('error');
            setSearchParams(searchParams, { replace: true });
        }
        
        if (verifiedFromUrl === '1') {
            setSuccessMessage('Email của bạn đã được xác thực thành công! Bây giờ bạn có thể đăng nhập.');
            // Xóa verified khỏi URL sau khi đã hiển thị
            searchParams.delete('verified');
            setSearchParams(searchParams, { replace: true });
            
            // Tự động ẩn thông báo sau 10 giây
            setTimeout(() => {
                setSuccessMessage('');
            }, 10000);
        }
    }, [searchParams, setSearchParams]);

    const handleOnClickPassword = () => {
        setPasswordShown(!passwordShown);
    };

    const handleSubmit = async (e) => {
        e.preventDefault(); // Ngăn trang tải lại
        setLoading(true);

        // Reset lỗi
        setError('');
        setErrorType('');

        try {
            // Gọi API đăng nhập với email/username và password
            const response = await loginUser({
                login: username,
                password: password,
            });

            // Đăng nhập thành công - chuyển hướng dựa trên role
            setIsLogin(true);
            
            // Kiểm tra role của user để chuyển hướng phù hợp
            if (response.user && response.user.role === 'admin') {
                navigate('/admin/dashboard');
            } else {
                navigate('/');
            }
        } catch (error) {
            // Phân loại lỗi theo thông báo
            if (error.message.includes('Chưa có tài khoản')) {
                setError("Email or username isn't linked to a Spotify account");
                setErrorType('account');
            } else if (error.message.includes('mật khẩu không đúng')) {
                setError("Password isn't correct");
                setErrorType('password');
            } else if (error.message.includes('Email hoặc mật khẩu không đúng')) {
                setError("Email isn't correct");
                setErrorType('email');
            } else {
                setError(error.message);
                setErrorType('general');
            }
            // Đảm bảo trang không reload sau khi hiển thị lỗi
            setLoading(false);
        }
    };

    // Hàm xử lý ngăn chặn hành vi mặc định cho các nút
    const handleButtonClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    // Xử lý đăng nhập bằng Google
    const handleGoogleLogin = async () => {
        try {
            setLoading(true);
            setError('');
            setErrorType('');
            
            const googleAuthUrl = await startGoogleLogin();
            window.location.href = googleAuthUrl;
        } catch (error) {
            console.error('Lỗi khi đăng nhập bằng Google:', error);
            setError(error.message || 'Không thể kết nối đến dịch vụ Google');
            setErrorType('general');
            setLoading(false);
        }
    };

    return (
        <div className={cx('main--login')}>
            <main>
                <div className={cx('content')}>
                    <div className={cx('logo_spotify')}>
                        <Link to="/">
                            <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="80" cy="80" r="56" stroke="#a78bfa" fill='none' strokeWidth="10"/>
                                <circle cx="80" cy="80" r="20" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
                                <circle cx="80" cy="80" r="9" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
                                <path d="M138 80 
                                        A58 58 0 0 0 117 118
                                        L110 111
                                        M110 111 
                                        L94 95
                                        M110 111
                                        L110 117
                                        " stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                                <circle cx="110" cy="111" r="4" fill="none" stroke="#a78bfa" strokeWidth="5"/>
                            </svg>
                        </Link>
                    </div>
                    <h1>Log in to Yfitops</h1>
                    
                    {/* Hiển thị thông báo thành công */}
                    {successMessage && (
                        <div className={cx('login-success-banner')}>
                            <div className={cx('success-content')}>
                                <span className={cx('success-icon')}>
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <circle cx="8" cy="8" r="7" stroke="#1db954" strokeWidth="2" fill="none"/>
                                        <path d="M5 8l2 2 4-4" stroke="#1db954" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </span>
                                <span className={cx('success-text')}>{successMessage}</span>
                                <button 
                                    className={cx('success-close')}
                                    onClick={() => setSuccessMessage('')}
                                    type="button"
                                >
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                        <path d="M9 3L3 9M3 3L9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    )}
                    
                    {/* Hiển thị thông báo lỗi ngay dưới tiêu đề */}
                    {error && (
                        <div className={cx('login-error-banner')}>
                            <div className={cx('error-content')}>
                                <span className={cx('error-icon')}>
                                    <svg
                                        data-encore-id="icon"
                                        role="img"
                                        aria-label="Error:"
                                        aria-hidden="true"
                                        viewBox="0 0 16 16"
                                        width="16"
                                        height="16"
                                    >
                                        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                        <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                    </svg>
                                </span>
                                <span className={cx('error-text')}>{error}</span>
                                <button 
                                    className={cx('error-close')}
                                    onClick={() => {
                                        setError('');
                                        setErrorType('');
                                    }}
                                    type="button"
                                >
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                        <path d="M9 3L3 9M3 3L9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    )}
                    <ul className={cx('login-list')}>
                        <li className={cx('login-item')}>
                            <button type="button" className={cx('google-login')} onClick={handleGoogleLogin}>
                                <span>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        x="0px"
                                        y="0px"
                                        width="100"
                                        height="100"
                                        viewBox="0 0 48 48"
                                    >
                                        <path
                                            fill="#FFC107"
                                            d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                                        ></path>
                                        <path
                                            fill="#FF3D00"
                                            d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                                        ></path>
                                        <path
                                            fill="#4CAF50"
                                            d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                                        ></path>
                                        <path
                                            fill="#1976D2"
                                            d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                                        ></path>
                                    </svg>
                                </span>
                                <span>Continue with Google</span>
                            </button>
                        </li>
                    </ul>

                    <form className={cx('login-form')} onSubmit={handleSubmit} noValidate>
                        <div className={cx('username-gr')}>
                            <label htmlFor="username">Email or username</label>
                            <input
                                type="text"
                                placeholder="Email or username"
                                name="username"
                                id="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                autoComplete="new-password"
                            />
                        </div>
                        <div className={cx('password-gr')}>
                            <label htmlFor="password">Password</label>
                            <div className={cx('input-password')}>
                                <input
                                    type={passwordShown ? 'text' : 'password'}
                                    placeholder="Password"
                                    name="password"
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    autoComplete="off"
                                />
                                <button
                                    type="button"
                                    className={
                                        passwordShown ? cx('btn-show-password', 'show') : cx('btn-show-password')
                                    }
                                    onClick={handleOnClickPassword}
                                >
                                    <svg
                                        data-encore-id="icon"
                                        role="img"
                                        aria-hidden="true"
                                        viewBox="0 0 24 24"
                                        className="Svg-sc-ytk21e-0 gVGzpx"
                                    >
                                        <path d="M22.207 2.824a1 1 0 1 0-1.414-1.414L17.15 5.053C15.621 4.363 13.92 4 12 4 8.671 4 5.996 5.091 3.742 7.089c-.896.794-2.3 2.353-3.381 4.453L.125 12l.236.458c1.082 2.1 2.485 3.659 3.381 4.453.278.246.562.479.853.697L1.793 20.41a1 1 0 1 0 1.414 1.414l3.126-3.126.003.002 1.503-1.503-.004-.001 1.73-1.73.004.001 1.567-1.567h-.004l4.68-4.681.001.004 1.595-1.595-.002-.003.11-.109.002.002 1.444-1.444-.003-.002 3.248-3.248zM14.884 7.32l-5.57 5.57A4.035 4.035 0 0 1 8.113 10c0-2.23 1.761-4 3.886-4 1.137 0 2.17.506 2.884 1.319zM7.9 14.304l-1.873 1.873a11.319 11.319 0 0 1-.957-.763C4.396 14.818 3.3 13.621 2.387 12c.913-1.62 2.01-2.818 2.683-3.414.519-.46 1.061-.863 1.634-1.204A6.073 6.073 0 0 0 6.113 10c0 1.681.682 3.21 1.786 4.304zm11.568-5.2 1.415-1.415a16.503 16.503 0 0 1 2.756 3.853l.236.458-.236.458c-1.082 2.1-2.485 3.659-3.381 4.453C18.004 18.908 15.328 20 12 20a13.22 13.22 0 0 1-3.08-.348l1.726-1.726c.435.05.886.074 1.354.074 2.833 0 5.037-.907 6.931-2.586.674-.596 1.77-1.793 2.683-3.414a14.515 14.515 0 0 0-2.146-2.896z"></path>
                                        <path d="M17.843 10.729c-.328 2.755-2.494 4.956-5.24 5.24l5.24-5.24z"></path>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <button type="submit" className={cx('login-button')} disabled={loading}>
                            {loading ? 'Login...' : 'Log in'}
                        </button>
                    </form>
                    <h2 className={cx('forgot-password')}>
                        <Link to="/forgot-password">Forgot your password?</Link>
                    </h2>
                    <h2 className={cx('sign-up')}>
                        Don't have an account?&nbsp;&nbsp;
                        <Link to="/signup">Sign up for Spotify.</Link>
                    </h2>
                </div>
            </main>
            <footer>
                <div>
                    <p>
                        This site is protected by reCAPTCHA and the Google&nbsp;
                        <a href="#" onClick={handleButtonClick}>
                            Privacy Policy
                        </a>
                        &nbsp;and&nbsp;
                        <a href="#" onClick={handleButtonClick}>
                            Terms of Service
                        </a>
                        &nbsp;apply.
                    </p>
                </div>
            </footer>
        </div>
    );
}

export default Login;
