import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditPassword.module.scss';

const EditPassword = () => {
    const navigate = useNavigate();
    const { userId } = useParams();
    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
        confirm: false
    });
    const [passwordStrength, setPasswordStrength] = useState({
        length: false,
        uppercase: false,
        special: false
    });
    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [notification, setNotification] = useState(null);

    // Get current user info from localStorage
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const parsedUser = JSON.parse(userData);
                setCurrentUser(parsedUser);
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
    }, []);

    // Check password strength
    useEffect(() => {
        const { newPassword } = formData;
        setPasswordStrength({
            length: newPassword.length >= 8,
            uppercase: /[A-Z]/.test(newPassword),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
        });
    }, [formData.newPassword]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const togglePasswordVisibility = (field) => {
        setShowPassword(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.currentPassword) {
            newErrors.currentPassword = 'Current password is required';
        }

        if (!formData.newPassword) {
            newErrors.newPassword = 'New password is required';
        } else if (formData.newPassword.length < 8) {
            newErrors.newPassword = 'Password must be at least 8 characters';
        }

        if (!formData.confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your new password';
        } else if (formData.newPassword !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        if (formData.currentPassword === formData.newPassword) {
            newErrors.newPassword = 'New password must be different from current password';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };    const showNotification = (type, title, message) => {
        setNotification({ type, title, message });
        
        // Auto-close notification after 3 seconds if it's success
        if (type === 'success') {
            setTimeout(() => {
                setNotification(null);
                navigate(`/settings/${userId}`);
            }, 2000);
        }
    };

    const closeNotification = () => {
        setNotification(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm() || !currentUser) {
            return;
        }

        setIsLoading(true);

        try {
            // API call to change password
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/auth/change-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    user_id: currentUser.user_id || userId,
                    current_password: formData.currentPassword,
                    new_password: formData.newPassword
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update password');
            }

            // Show success notification
            showNotification(
                'success', 
                'Password Updated!', 
                'Your password has been updated successfully.'
            );
            
        } catch (error) {
            console.error('Error updating password:', error);
            
            // Show error notification for incorrect password
            if (error.message.includes('incorrect')) {
                showNotification(
                    'error',
                    'Incorrect Password',
                    'The current password you entered is incorrect. Please try again.'
                );
            } else {
                showNotification(
                    'error',
                    'Update Failed',
                    'We couldn\'t update your password. Please try again later.'
                );
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => {
        navigate(`/settings/${userId}`);
    };

    const EyeIcon = ({ show }) => (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {show ? (
                <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </>
            ) : (
                <>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </>
            )}
        </svg>
    );

    const CheckIcon = () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const LockIcon = () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="12" cy="16" r="1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    return (
        <div className={styles.editPasswordContainer}>
            <div className={styles.editPasswordHeader}>
                <div className={styles.headerIcon}>
                    <LockIcon />
                </div>
                <div className={styles.headerContent}>
                    <h1>Change Password</h1>
                    <p>Update your account password to keep your account secure</p>
                </div>
            </div>

            <div className={styles.editPasswordContent}>
                <form onSubmit={handleSubmit} className={styles.passwordForm}>
                    {/* Current Password */}
                    <div className={styles.inputGroup}>
                        <label htmlFor="currentPassword">Current Password</label>
                        <div className={styles.inputWrapper}>
                            <input
                                type={showPassword.current ? "text" : "password"}
                                id="currentPassword"
                                name="currentPassword"
                                value={formData.currentPassword}
                                onChange={handleInputChange}
                                className={errors.currentPassword ? styles.error : ''}
                                placeholder="Enter your current password"
                            />
                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => togglePasswordVisibility('current')}
                            >
                                <EyeIcon show={showPassword.current} />
                            </button>
                        </div>
                        {errors.currentPassword && (
                            <span className={styles.errorText}>{errors.currentPassword}</span>
                        )}
                    </div>

                    {/* New Password */}
                    <div className={styles.inputGroup}>
                        <label htmlFor="newPassword">New Password</label>
                        <div className={styles.inputWrapper}>
                            <input
                                type={showPassword.new ? "text" : "password"}
                                id="newPassword"
                                name="newPassword"
                                value={formData.newPassword}
                                onChange={handleInputChange}
                                className={errors.newPassword ? styles.error : ''}
                                placeholder="Enter your new password"
                            />
                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => togglePasswordVisibility('new')}
                            >
                                <EyeIcon show={showPassword.new} />
                            </button>
                        </div>
                        {errors.newPassword && (
                            <span className={styles.errorText}>{errors.newPassword}</span>
                        )}
                        
                        {/* Password Strength Indicators */}
                        <div className={styles.passwordRequirements}>
                            <p>Your password must be at least:</p>
                            <div className={styles.requirementsList}>
                                <div className={`${styles.requirement} ${passwordStrength.length ? styles.met : ''}`}>
                                    <span className={styles.checkIcon}>
                                        {passwordStrength.length && <CheckIcon />}
                                    </span>
                                    <span>8 characters long</span>
                                </div>
                                <div className={`${styles.requirement} ${passwordStrength.uppercase ? styles.met : ''}`}>
                                    <span className={styles.checkIcon}>
                                        {passwordStrength.uppercase && <CheckIcon />}
                                    </span>
                                    <span>1 uppercase letter</span>
                                </div>
                                <div className={`${styles.requirement} ${passwordStrength.special ? styles.met : ''}`}>
                                    <span className={styles.checkIcon}>
                                        {passwordStrength.special && <CheckIcon />}
                                    </span>
                                    <span>1 special character</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className={styles.inputGroup}>
                        <label htmlFor="confirmPassword">Repeat New Password</label>
                        <div className={styles.inputWrapper}>
                            <input
                                type={showPassword.confirm ? "text" : "password"}
                                id="confirmPassword"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleInputChange}
                                className={errors.confirmPassword ? styles.error : ''}
                                placeholder="Confirm your new password"
                            />
                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => togglePasswordVisibility('confirm')}
                            >
                                <EyeIcon show={showPassword.confirm} />
                            </button>
                        </div>
                        {errors.confirmPassword && (
                            <span className={styles.errorText}>{errors.confirmPassword}</span>
                        )}
                    </div>

                    {/* Submit Error */}
                    {errors.submit && (
                        <div className={styles.submitError}>
                            {errors.submit}
                        </div>
                    )}

                    {/* Form Actions */}
                    <div className={styles.formActions}>
                        <button
                            type="button"
                            className={styles.cancelButton}
                            onClick={handleCancel}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.submitButton}
                            disabled={isLoading || !Object.values(passwordStrength).every(Boolean)}
                        >
                            {isLoading ? (
                                <span className={styles.loadingSpinner}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 2V6M12 18V22M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M2 12H6M18 12H22M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                    Updating...
                                </span>
                            ) : (
                                'Set New Password'
                            )}
                        </button>
                    </div>                </form>
            </div>
            
            {/* Notification */}
            {notification && (
                <>
                    <div className={styles.overlay} onClick={closeNotification}></div>
                    <div className={`${styles.notification} ${styles[notification.type]}`}>
                        <div className={styles.notificationIcon}>
                            {notification.type === 'success' ? (
                                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    <path d="M22 4L12 14.01l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            ) : (
                                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    <path d="M12 8v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    <path d="M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            )}
                        </div>
                        <h3 className={styles.notificationTitle}>{notification.title}</h3>
                        <p className={styles.notificationMessage}>{notification.message}</p>
                        <button 
                            className={styles.notificationButton}
                            onClick={closeNotification}
                        >
                            {notification.type === 'success' ? 'Great!' : 'Try Again'}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default EditPassword;
