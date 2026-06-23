import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { resetPassword } from '../../services/authService';

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const [password, setPassword] = useState('');
    const [password_confirmation, setPasswordConfirmation] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    // Password states
    const [passwordShown, setPasswordShown] = useState(false);
    const [confirmPasswordShown, setConfirmPasswordShown] = useState(false);
    const [arrCheckPass, setArrCheckPass] = useState([]);
    const [isPassWord, setIsPassword] = useState(true);
    const [passwordsMatch, setPasswordsMatch] = useState(true);

    const token = searchParams.get('token') || '';

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation before submission
        if (arrCheckPass.length !== 3) {
            setIsPassword(false);
            setError('Your password does not meet the requirements.');
            return;
        }

        if (password !== password_confirmation) {
            setPasswordsMatch(false);
            setError('Passwords do not match.');
            return;
        }

        setError('');
        setSuccess('');
        setLoading(true);
        try {
            await resetPassword({
                token,
                password,
                password_confirmation,
            });
            setSuccess('Mật khẩu của bạn đã được đổi thành công!');
        } catch (err) {
            if (err.message.includes('Mật khẩu đã tồn tại trong hệ thống')) {
                setError('Mật khẩu đã tồn tại trong hệ thống.');
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    // Password strength check
    function hasSpecialCharacter(str) {
        const regex = /[!@#$%^&*(),.?":{}|<>~`'[\]\\\/\-+=;]|[0-9]/;
        return regex.test(str);
    }

    const handleOnChangePass = (e) => {
        const newPass = e.target.value;
        setPassword(newPass);

        let newArrCheckPass = [...arrCheckPass];

        // Check for at least 1 letter
        if (newPass.length >= 1 && !newArrCheckPass.includes(1)) {
            newArrCheckPass.push(1);
        } else if (newPass.length < 1 && newArrCheckPass.includes(1)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 1);
        }

        // Check for special character or number
        if (hasSpecialCharacter(newPass) && !newArrCheckPass.includes(2)) {
            newArrCheckPass.push(2);
        } else if (!hasSpecialCharacter(newPass) && newArrCheckPass.includes(2)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 2);
        }

        // Check for length >= 10
        if (newPass.length >= 10 && !newArrCheckPass.includes(3)) {
            newArrCheckPass.push(3);
        } else if (newPass.length < 10 && newArrCheckPass.includes(3)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 3);
        }

        setArrCheckPass(newArrCheckPass);

        // Check if passwords match (only if confirmation has a value)
        if (password_confirmation) {
            setPasswordsMatch(newPass === password_confirmation);
        }
    };

    // Check if passwords match on confirmation change
    const handleConfirmPasswordChange = (e) => {
        const confirmValue = e.target.value;
        setPasswordConfirmation(confirmValue);
        setPasswordsMatch(password === confirmValue);
    };

    const togglePasswordVisibility = () => {
        setPasswordShown(!passwordShown);
    };

    const toggleConfirmPasswordVisibility = () => {
        setConfirmPasswordShown(!confirmPasswordShown);
    };
    const containerStyle = {
        maxWidth: 450,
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

    const inputPasswordGroupStyle = {
        position: 'relative',
        width: '100%',
    };

    const passwordToggleButtonStyle = {
        position: 'absolute',
        right: '10px',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: '#777',
        padding: '5px',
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

    const passwordConditionStyle = {
        marginTop: 15,
        marginBottom: 20,
        textAlign: 'left',
    };

    const conditionListStyle = {
        listStyle: 'none',
        padding: 0,
        margin: '10px 0',
    };

    const conditionItemStyle = {
        display: 'flex',
        alignItems: 'center',
        margin: '5px 0',
        fontSize: 14,
    };
    return (
        <div style={containerStyle}>
            <div style={{ marginBottom: 30 }}>
                <h2 style={headerStyle}>Reset Password</h2>
                <p style={{ color: '#666', marginBottom: 25 }}>Please enter your new password</p>
            </div>{' '}
            <form onSubmit={handleSubmit}>
                <div style={formGroupStyle}>
                    <label style={labelStyle}>New Password</label>
                    <div style={inputPasswordGroupStyle}>
                        <input
                            type={passwordShown ? 'text' : 'password'}
                            value={password}
                            onChange={handleOnChangePass}
                            required
                            style={inputStyle}
                            placeholder="Enter your new password"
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
                        <button type="button" style={passwordToggleButtonStyle} onClick={togglePasswordVisibility}>
                            <svg
                                data-encore-id="icon"
                                role="img"
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                height="20"
                                width="20"
                                fill={passwordShown ? '#1DB954' : '#777'}
                            >
                                {passwordShown ? (
                                    <path d="M12 3.75C7.99 3.75 4.25 5.725 1.25 9.75 4.25 13.775 7.99 15.75 12 15.75s7.75-1.975 10.75-6C19.75 5.725 16.01 3.75 12 3.75zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm0-6c-1.105 0-2 .895-2 2s.895 2 2 2 2-.895 2-2-.895-2-2-2z"></path>
                                ) : (
                                    <path d="M22.207 2.824a1 1 0 1 0-1.414-1.414L17.15 5.053C15.621 4.363 13.92 4 12 4 8.671 4 5.996 5.091 3.742 7.089c-.896.794-2.3 2.353-3.381 4.453L.125 12l.236.458c1.082 2.1 2.485 3.659 3.381 4.453.278.246.562.479.853.697L1.793 20.41a1 1 0 1 0 1.414 1.414l3.126-3.126.003.002 1.503-1.503-.004-.001 1.73-1.73.004.001 1.567-1.567h-.004l4.68-4.681.001.004 1.595-1.595-.002-.003.11-.109.002.002 1.444-1.444-.003-.002 3.248-3.248zM14.884 7.32l-5.57 5.57A4.035 4.035 0 0 1 8.113 10c0-2.23 1.761-4 3.886-4 1.137 0 2.17.506 2.884 1.319zM7.9 14.304l-1.873 1.873a11.319 11.319 0 0 1-.957-.763C4.396 14.818 3.3 13.621 2.387 12c.913-1.62 2.01-2.818 2.683-3.414.519-.46 1.061-.863 1.634-1.204A6.073 6.073 0 0 0 6.113 10c0 1.681.682 3.21 1.786 4.304zm11.568-5.2 1.415-1.415a16.503 16.503 0 0 1 2.756 3.853l.236.458-.236.458c-1.082 2.1-2.485 3.659-3.381 4.453C18.004 18.908 15.328 20 12 20a13.22 13.22 0 0 1-3.08-.348l1.726-1.726c.435.05.886.074 1.354.074 2.833 0 5.037-.907 6.931-2.586.674-.596 1.77-1.793 2.683-3.414a14.515 14.515 0 0 0-2.146-2.896z"></path>
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                <div style={passwordConditionStyle}>
                    <p style={{ margin: '0 0 8px 0', color: '#555', fontSize: '14px' }}>
                        Your password must contain at least:
                    </p>
                    <ul style={conditionListStyle}>
                        <li style={conditionItemStyle}>
                            <span style={{ marginRight: '8px' }}>
                                {arrCheckPass.includes(1) ? (
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="#1DB954">
                                        <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                    </svg>
                                ) : (
                                    <svg width="12" height="12">
                                        <ellipse
                                            cx="6"
                                            cy="6"
                                            rx="5.5"
                                            ry="5.5"
                                            stroke="#A7A7A7"
                                            strokeWidth="1"
                                            fill="none"
                                        ></ellipse>
                                    </svg>
                                )}
                            </span>
                            <span style={{ color: arrCheckPass.includes(1) ? '#333' : '#777' }}>1 letter</span>
                        </li>
                        <li style={conditionItemStyle}>
                            <span style={{ marginRight: '8px' }}>
                                {arrCheckPass.includes(2) ? (
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="#1DB954">
                                        <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                    </svg>
                                ) : (
                                    <svg width="12" height="12">
                                        <ellipse
                                            cx="6"
                                            cy="6"
                                            rx="5.5"
                                            ry="5.5"
                                            stroke="#A7A7A7"
                                            strokeWidth="1"
                                            fill="none"
                                        ></ellipse>
                                    </svg>
                                )}
                            </span>
                            <span style={{ color: arrCheckPass.includes(2) ? '#333' : '#777' }}>
                                1 number or special character (example: # ? ! &)
                            </span>
                        </li>
                        <li style={conditionItemStyle}>
                            <span style={{ marginRight: '8px' }}>
                                {arrCheckPass.includes(3) ? (
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="#1DB954">
                                        <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                    </svg>
                                ) : (
                                    <svg width="12" height="12">
                                        <ellipse
                                            cx="6"
                                            cy="6"
                                            rx="5.5"
                                            ry="5.5"
                                            stroke="#A7A7A7"
                                            strokeWidth="1"
                                            fill="none"
                                        ></ellipse>
                                    </svg>
                                )}
                            </span>
                            <span style={{ color: arrCheckPass.includes(3) ? '#333' : '#777' }}>10 characters</span>
                        </li>
                    </ul>
                </div>

                <div style={formGroupStyle}>
                    <label style={labelStyle}>Confirm New Password</label>
                    <div style={inputPasswordGroupStyle}>
                        <input
                            type={confirmPasswordShown ? 'text' : 'password'}
                            value={password_confirmation}
                            onChange={handleConfirmPasswordChange}
                            required
                            style={{
                                ...inputStyle,
                                borderColor: password_confirmation && !passwordsMatch ? '#e74c3c' : inputStyle.border,
                            }}
                            placeholder="Confirm your new password"
                            onFocus={(e) => {
                                Object.assign(e.target.style, {
                                    border: '1px solid #1DB954',
                                    boxShadow: '0 0 0 3px rgba(29, 185, 84, 0.1)',
                                    transform: 'translateY(-2px)',
                                });
                            }}
                            onBlur={(e) => {
                                Object.assign(e.target.style, {
                                    border:
                                        password_confirmation && !passwordsMatch
                                            ? '1px solid #e74c3c'
                                            : '1px solid #e0e0e0',
                                    boxShadow: '0 0 0 0 rgba(29, 185, 84, 0)',
                                    transform: 'translateY(0)',
                                });
                            }}
                        />
                        <button
                            type="button"
                            style={passwordToggleButtonStyle}
                            onClick={toggleConfirmPasswordVisibility}
                        >
                            <svg
                                data-encore-id="icon"
                                role="img"
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                height="20"
                                width="20"
                                fill={confirmPasswordShown ? '#1DB954' : '#777'}
                            >
                                {confirmPasswordShown ? (
                                    <path d="M12 3.75C7.99 3.75 4.25 5.725 1.25 9.75 4.25 13.775 7.99 15.75 12 15.75s7.75-1.975 10.75-6C19.75 5.725 16.01 3.75 12 3.75zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm0-6c-1.105 0-2 .895-2 2s.895 2 2 2 2-.895 2-2-.895-2-2-2z"></path>
                                ) : (
                                    <path d="M22.207 2.824a1 1 0 1 0-1.414-1.414L17.15 5.053C15.621 4.363 13.92 4 12 4 8.671 4 5.996 5.091 3.742 7.089c-.896.794-2.3 2.353-3.381 4.453L.125 12l.236.458c1.082 2.1 2.485 3.659 3.381 4.453.278.246.562.479.853.697L1.793 20.41a1 1 0 1 0 1.414 1.414l3.126-3.126.003.002 1.503-1.503-.004-.001 1.73-1.73.004.001 1.567-1.567h-.004l4.68-4.681.001.004 1.595-1.595-.002-.003.11-.109.002.002 1.444-1.444-.003-.002 3.248-3.248zM14.884 7.32l-5.57 5.57A4.035 4.035 0 0 1 8.113 10c0-2.23 1.761-4 3.886-4 1.137 0 2.17.506 2.884 1.319zM7.9 14.304l-1.873 1.873a11.319 11.319 0 0 1-.957-.763C4.396 14.818 3.3 13.621 2.387 12c.913-1.62 2.01-2.818 2.683-3.414.519-.46 1.061-.863 1.634-1.204A6.073 6.073 0 0 0 6.113 10c0 1.681.682 3.21 1.786 4.304zm11.568-5.2 1.415-1.415a16.503 16.503 0 0 1 2.756 3.853l.236.458-.236.458c-1.082 2.1-2.485 3.659-3.381 4.453C18.004 18.908 15.328 20 12 20a13.22 13.22 0 0 1-3.08-.348l1.726-1.726c.435.05.886.074 1.354.074 2.833 0 5.037-.907 6.931-2.586.674-.596 1.77-1.793 2.683-3.414a14.515 14.515 0 0 0-2.146-2.896z"></path>
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {error && <div style={errorStyle}>{error}</div>}
                {success && <div style={successStyle}>{success}</div>}

                <button
                    type="submit"
                    disabled={loading}
                    style={loading ? buttonStyle : buttonHoverStyle}
                     onMouseOver={(e) => (e.currentTarget.style.background = '#18a046')}
                     onMouseOut={(e) => (e.currentTarget.style.background = '#1DB954')}
                >
                    {loading ? 'Resetting...' : 'Reset Password'}
                </button>

                {/* <Link to="/login" style={linkStyle}>
                    Back to Login
                </Link> */}
            </form>
        </div>
    );
}

export default ResetPassword;
