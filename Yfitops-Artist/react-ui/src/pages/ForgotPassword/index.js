import { useState } from 'react';
import { forgotPassword } from '../../services/authService';
import { Link } from 'react-router-dom';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);
        try {
            await forgotPassword(email);
            setSuccess('We have sent a password recovery email!');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };
    const containerStyle = {
        maxWidth: 500,
        margin: '80px auto',
        padding: 40,
        background: 'linear-gradient(145deg, #ffffff, #f8f9fa)',
        borderRadius: 16,
        boxShadow: '0 12px 35px rgba(0,0,0,0.08)',
        textAlign: 'center',
        fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    };

    const headerStyle = {
        color: '#1DB954', // Spotify green
        fontSize: 30,
        marginBottom: 15,
        fontWeight: 700,
        letterSpacing: '-0.5px',
    };

    const formGroupStyle = {
        marginBottom: 26,
        textAlign: 'left',
    };

    const labelStyle = {
        display: 'block',
        marginBottom: 8,
        fontSize: 15,
        fontWeight: 500,
        color: '#333',
    };
    const inputStyle = {
        width: '100%',
        padding: '12px 15px',
        borderRadius: 6,
        border: '1px solid #e0e0e0',
        fontSize: 16,
        transition: 'all 0.3s ease',
        outline: 'none',
        boxSizing: 'border-box',
        boxShadow: '0 0 0 0 rgba(29, 185, 84, 0)',
    };

    const inputFocusStyle = {
        ...inputStyle,
        border: '1px solid #1DB954',
        boxShadow: '0 0 0 3px rgba(29, 185, 84, 0.1)',
    };

    const buttonStyle = {
        width: '100%',
        padding: '14px',
        background: '#1DB954', // Spotify green
        color: 'white',
        border: 'none',
        borderRadius: 30,
        fontSize: 16,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 0.3s ease',
        marginTop: 10,
    };

    const buttonHoverStyle = {
        ...buttonStyle,
        background: '#18a046', // Darker green for hover
    };
    const errorStyle = {
        color: '#e74c3c',
        marginBottom: 15,
        fontSize: 15,
        textAlign: 'left',
        padding: '10px 12px',
        background: '#ffebee',
        borderRadius: 8,
        border: '1px solid #ffcdd2',
        display: 'flex',
        alignItems: 'center',
    };

    const successStyle = {
        color: '#2ecc71',
        marginBottom: 15,
        fontSize: 15,
        textAlign: 'left',
        padding: '10px 12px',
        background: '#e8f5e9',
        borderRadius: 8,
        border: '1px solid #c8e6c9',
        display: 'flex',
        alignItems: 'center',
    };

    const linkStyle = {
        color: '#1DB954',
        textDecoration: 'none',
        display: 'inline-block',
        marginTop: 20,
        fontSize: 15,
        fontWeight: 500,
        transition: 'color 0.3s ease',
    };
    return (
        <div style={containerStyle}>
            <div style={{ marginBottom: 30 }}>
                <h2 style={headerStyle}>Forgot Password</h2>
                <p style={{ color: '#666', marginBottom: 25 }}>
                    Enter your email address to receive a password reset link
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                {' '}
                <div style={formGroupStyle}>
                    <label style={labelStyle}>Email</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={inputStyle}
                        placeholder="Enter your email address"
                        onFocus={(e) => {
                            Object.assign(e.target.style, {
                                border: '1px solid #1DB954',
                                boxShadow: '0 0 0 3px rgba(29, 185, 84, 0.1)',
                                transform: 'translateY(-2px)',
                            });
                        }}
                        onBlur={(e) => {
                            Object.assign(e.target.style, {
                                border: '1px solid #e0e0e0',
                                boxShadow: '0 0 0 0 rgba(29, 185, 84, 0)',
                                transform: 'translateY(0)',
                            });
                        }}
                    />
                </div>
                {error && (
                    <div style={errorStyle}>
                        {error === 'Đã xảy ra lỗi khi gửi yêu cầu đặt lại mật khẩu' ?
                            'Email tài khoản không tồn tại.' : error}
                    </div>
                )}
                {success && <div style={successStyle}>{success}</div>}
                <button
                    type="submit"
                    disabled={loading}
                    style={loading ? buttonStyle : buttonHoverStyle}
                    onMouseOver={(e) => (e.currentTarget.style.background = '#18a046')}
                    onMouseOut={(e) => (e.currentTarget.style.background = '#1DB954')}
                >
                    {loading ? 'Sending...' : 'Send Recovery Email'}
                </button>
                <Link to="/login" style={linkStyle}>
                    Back to Login
                </Link>
            </form>
        </div>
    );
}

export default ForgotPassword;
