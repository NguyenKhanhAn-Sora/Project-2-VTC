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
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const processCallback = async () => {
            const params = new URLSearchParams(location.search);
            const token = params.get('token');
            const errorMessage = params.get('error');

            if (errorMessage) {
                setError(decodeURIComponent(errorMessage));
                setLoading(false);
                return;
            }

            if (!token) {
                setError('Không tìm thấy token trong URL callback');
                setLoading(false);
                return;
            }

            try {
                await handleGoogleCallback(token);
                setIsLogin(true);
                navigate('/');
            } catch (error) {
                setError(error.message);
                setLoading(false);
            }
        };

        processCallback();
    }, [location, navigate, setIsLogin]);

    return (
        <div className={cx('google-callback')}>
            <div className={cx('content')}>
                {loading ? (
                    <div className={cx('loading')}>
                        <div className={cx('spinner')}></div>
                        <p>Đang xử lý đăng nhập...</p>
                    </div>
                ) : error ? (
                    <div className={cx('error')}>
                        <p>Đã xảy ra lỗi: {error}</p>
                        <button onClick={() => navigate('/login')}>Quay lại đăng nhập</button>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

export default GoogleCallback; 