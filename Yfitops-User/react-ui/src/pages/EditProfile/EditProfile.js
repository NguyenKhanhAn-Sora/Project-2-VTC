import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './EditProfile.module.scss';

const EditProfile = () => {
    const navigate = useNavigate();
    const { userId } = useParams();
    const [originalData, setOriginalData] = useState({});
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        gender: '',
        date_of_birth: {
            day: '',
            month: '',
            year: ''
        }
    });    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const [isPasswordEnabled, setIsPasswordEnabled] = useState(false);
    const [emailValidation, setEmailValidation] = useState({ isValid: true, message: '' });
    const [showSuccessNotification, setShowSuccessNotification] = useState(false);

    // Load user data from localStorage
    useEffect(() => {
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const parsedUser = JSON.parse(userData);
                const dobParts = parsedUser.date_of_birth ? new Date(parsedUser.date_of_birth) : null;
                
                const initialData = {
                    email: parsedUser.email || '',
                    password: '',
                    gender: parsedUser.gender || '',
                    date_of_birth: {
                        day: dobParts ? dobParts.getDate().toString().padStart(2, '0') : '',
                        month: dobParts ? (dobParts.getMonth() + 1).toString().padStart(2, '0') : '',
                        year: dobParts ? dobParts.getFullYear().toString() : ''
                    }
                };
                
                setFormData(initialData);
                setOriginalData(initialData);
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
    }, []);    // Check for changes
    useEffect(() => {
        const hasFormChanges = (
            formData.email !== originalData.email ||
            formData.gender !== originalData.gender ||
            formData.date_of_birth.day !== originalData.date_of_birth.day ||
            formData.date_of_birth.month !== originalData.date_of_birth.month ||
            formData.date_of_birth.year !== originalData.date_of_birth.year
        );
        
        setHasChanges(hasFormChanges);
    }, [formData, originalData]);

    // Handle password field enable/disable separately
    useEffect(() => {
        if (formData.email !== originalData.email) {
            setIsPasswordEnabled(true);
        } else {
            setIsPasswordEnabled(false);
            // Only clear password if it's not already empty to avoid infinite loop
            if (formData.password !== '') {
                setFormData(prev => ({ ...prev, password: '' }));
            }
        }
    }, [formData.email, originalData.email, formData.password]);

    // Email validation
    useEffect(() => {
        if (formData.email && formData.email !== originalData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                setEmailValidation({ 
                    isValid: false, 
                    message: 'Please enter a valid email address' 
                });
            } else {
                setEmailValidation({ isValid: true, message: '' });
            }
        } else {
            setEmailValidation({ isValid: true, message: '' });
        }
    }, [formData.email, originalData.email]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        
        if (name.startsWith('dob_')) {
            const dobField = name.split('_')[1];
            setFormData(prev => ({
                ...prev,
                date_of_birth: {
                    ...prev.date_of_birth,
                    [dobField]: value
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }

        // Clear specific error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // Date validation helper functions
    const isLeapYear = (year) => {
        return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
    };

    const getDaysInMonth = (month, year) => {
        const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if (month === 2 && isLeapYear(year)) {
            return 29;
        }
        return daysInMonth[month - 1];
    };

    const validateDateOfBirth = (day, month, year) => {
        if (!day || !month || !year) {
            return { isValid: true, message: '' }; // Optional field
        }

        const dayNum = parseInt(day);
        const monthNum = parseInt(month);
        const yearNum = parseInt(year);

        // Check year range
        const currentYear = new Date().getFullYear();
        if (yearNum < 1900 || yearNum > currentYear - 13) {
            return { 
                isValid: false, 
                message: `You must be at least 13 years old (year must be between 1900-${currentYear - 13})` 
            };
        }

        // Check month range
        if (monthNum < 1 || monthNum > 12) {
            return { isValid: false, message: 'Month must be between 1-12' };
        }        // Check day range
        const maxDays = getDaysInMonth(monthNum, yearNum);
        if (dayNum < 1 || dayNum > maxDays) {
            const monthNames = ['', 'January', 'February', 'March', 'April', 'May', 'June', 
                               'July', 'August', 'September', 'October', 'November', 'December'];
            return { 
                isValid: false, 
                message: `Invalid day for ${monthNames[monthNum]}. Must be between 1-${maxDays}` 
            };
        }

        return { isValid: true, message: '' };
    };

    const checkEmailExists = async (email) => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/auth/check-email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email })
            });
            
            const data = await response.json();
            return data.exists;
        } catch (error) {
            console.error('Error checking email:', error);
            return false;
        }
    };    const validateForm = async () => {
        const newErrors = {};

        // Email validation
        if (!formData.email) {
            newErrors.email = 'Email is required';
        } else if (!emailValidation.isValid) {
            newErrors.email = emailValidation.message;
        } else if (formData.email !== originalData.email) {
            const emailExists = await checkEmailExists(formData.email);
            if (emailExists) {
                newErrors.email = 'This email is already taken';
            }
        }

        // Password validation (only if email changed)
        if (isPasswordEnabled && !formData.password) {
            newErrors.password = 'Password is required to change email';
        }

        // Date of birth validation
        const { day, month, year } = formData.date_of_birth;
        if (day || month || year) {
            const dateValidation = validateDateOfBirth(day, month, year);
            if (!dateValidation.isValid) {
                newErrors.date_of_birth = dateValidation.message;
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!hasChanges) return;
        
        const isValid = await validateForm();
        if (!isValid) return;

        setIsLoading(true);

        try {
            // If email changed, verify password first
            if (isPasswordEnabled) {
                // Here you would verify current password with API
                // For now, simulate password check
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            // Prepare update data
            const updateData = {
                user_id: userId,
                email: formData.email,
                gender: formData.gender,
                date_of_birth: formData.date_of_birth.year && formData.date_of_birth.month && formData.date_of_birth.day 
                    ? `${formData.date_of_birth.year}-${formData.date_of_birth.month}-${formData.date_of_birth.day}`
                    : null
            };

            if (isPasswordEnabled) {
                updateData.current_password = formData.password;
            }

            // API call to update profile
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/users/update-profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            if (!response.ok) {
                throw new Error('Failed to update profile');
            }            // Update localStorage
            const userData = JSON.parse(localStorage.getItem('user'));
            const updatedUser = {
                ...userData,
                email: formData.email,
                gender: formData.gender,
                date_of_birth: updateData.date_of_birth
            };
            localStorage.setItem('user', JSON.stringify(updatedUser));

            // Show success notification
            setShowSuccessNotification(true);
            
            // Auto refresh after 3 seconds
            setTimeout(() => {
                window.location.reload();
            }, 3000);
            
        } catch (error) {
            console.error('Error updating profile:', error);
            if (error.message.includes('password')) {
                setErrors({ password: 'Incorrect password' });
            } else {
                setErrors({ submit: 'Failed to update profile. Please try again.' });
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleDiscard = () => {
        setFormData(originalData);
        setErrors({});
        setIsPasswordEnabled(false);
    };

    const handleCancel = () => {
        navigate(`/settings/${userId}`);
    };

    // Generate days, months, years for dropdowns
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const months = [
        { value: '01', label: 'January' },
        { value: '02', label: 'February' },
        { value: '03', label: 'March' },
        { value: '04', label: 'April' },
        { value: '05', label: 'May' },
        { value: '06', label: 'June' },
        { value: '07', label: 'July' },
        { value: '08', label: 'August' },
        { value: '09', label: 'September' },
        { value: '10', label: 'October' },
        { value: '11', label: 'November' },
        { value: '12', label: 'December' }
    ];
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

    const UserIcon = () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    return (
        <div className={styles.editProfileContainer}>
            <div className={styles.editProfileHeader}>
                <div className={styles.headerIcon}>
                    <UserIcon />
                </div>
                <div className={styles.headerContent}>
                    <h1>Edit Profile</h1>
                    <p>Update your personal information and account details</p>
                </div>
            </div>

            <div className={styles.editProfileContent}>
                <form onSubmit={handleSubmit} className={styles.profileForm}>
                    {/* Email Field */}
                    <div className={styles.inputGroup}>
                        <label htmlFor="email">Email Address</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            className={errors.email || !emailValidation.isValid ? styles.error : ''}
                            placeholder="Enter your email address"
                        />
                        {!emailValidation.isValid && emailValidation.message && (
                            <span className={styles.errorText}>{emailValidation.message}</span>
                        )}
                        {errors.email && (
                            <span className={styles.errorText}>{errors.email}</span>
                        )}
                    </div>

                    {/* Password Field */}
                    <div className={styles.inputGroup}>
                        <label htmlFor="password">Current Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            disabled={!isPasswordEnabled}
                            className={`${errors.password ? styles.error : ''} ${!isPasswordEnabled ? styles.disabled : ''}`}
                            placeholder={isPasswordEnabled ? "Enter your current password" : "Required only when changing email"}
                        />
                        {errors.password && (
                            <span className={styles.errorText}>{errors.password}</span>
                        )}
                        {isPasswordEnabled && (
                            <span className={styles.helpText}>Enter your current password to change email</span>
                        )}
                    </div>

                    {/* Gender Field */}
                    <div className={styles.inputGroup}>
                        <label>Gender</label>
                        <div className={styles.radioGroup}>
                            <label className={styles.radioLabel}>
                                <input
                                    type="radio"
                                    name="gender"
                                    value="male"
                                    checked={formData.gender === 'male'}
                                    onChange={handleInputChange}
                                />
                                <span className={styles.radioButton}></span>
                                Male
                            </label>
                            <label className={styles.radioLabel}>
                                <input
                                    type="radio"
                                    name="gender"
                                    value="female"
                                    checked={formData.gender === 'female'}
                                    onChange={handleInputChange}
                                />
                                <span className={styles.radioButton}></span>
                                Female
                            </label>
                            <label className={styles.radioLabel}>
                                <input
                                    type="radio"
                                    name="gender"
                                    value="something else"
                                    checked={formData.gender === 'something else'}
                                    onChange={handleInputChange}
                                />
                                <span className={styles.radioButton}></span>
                                Something Else
                            </label>
                        </div>
                    </div>                    {/* Date of Birth */}
                    <div className={styles.inputGroup}>
                        <label>Date of Birth</label>
                        <div className={styles.dateInputs}>
                            <input
                                type="number"
                                name="dob_day"
                                value={formData.date_of_birth.day}
                                onChange={handleInputChange}
                                className={styles.dateInput}
                                placeholder="DD"
                                min="1"
                                max="31"
                            />

                            <select
                                name="dob_month"
                                value={formData.date_of_birth.month}
                                onChange={handleInputChange}
                                className={styles.dateSelect}
                            >
                                <option value="">Month</option>
                                {months.map(month => (
                                    <option key={month.value} value={month.value}>
                                        {month.label}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="number"
                                name="dob_year"
                                value={formData.date_of_birth.year}
                                onChange={handleInputChange}
                                className={styles.dateInput}
                                placeholder="YYYY"
                                min="1900"
                                max={new Date().getFullYear() - 13}
                            />
                        </div>
                        {errors.date_of_birth && (
                            <span className={styles.errorText}>{errors.date_of_birth}</span>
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
                            className={styles.discardButton}
                            onClick={handleDiscard}
                            disabled={!hasChanges || isLoading}
                        >
                            Discard
                        </button>
                        <button
                            type="submit"
                            className={styles.saveButton}
                            disabled={!hasChanges || isLoading || !emailValidation.isValid}
                        >
                            {isLoading ? (
                                <span className={styles.loadingSpinner}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 2V6M12 18V22M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M2 12H6M18 12H22M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                    Saving...
                                </span>
                            ) : (
                                'Save'
                            )}
                        </button>                    </div>
                </form>
            </div>

            {/* Success Notification */}
            {showSuccessNotification && (
                <>
                    <div className={styles.overlay}></div>
                    <div className={styles.notification}>
                        <div className={styles.notificationIcon}>
                            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M22 4L12 14.01l-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </div>
                        <h3 className={styles.notificationTitle}>Profile Updated!</h3>
                        <p className={styles.notificationMessage}>
                            Your profile information has been successfully updated.
                        </p>
                        <div className={styles.notificationProgress}>
                            <div className={styles.notificationProgressBar}></div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default EditProfile;
