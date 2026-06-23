import styles from './Signup.module.scss';
import classNames from 'classnames/bind';
import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser, checkPasswordStrength, checkPasswordExists, startGoogleLogin, checkEmailExists, checkEmailVerificationStatus, checkDisplayNameExists } from '../../services/authService';
import Context from '../../store/Context';

// Custom debounce hook
const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
};

function Signup() {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();
    const { setIsLogin } = useContext(Context);

    const [passwordShown, setPasswordShown] = useState(false);
    const [step, setStep] = useState(0);
    const [email, setEmail] = useState('');
    const [isEmail, setIsEmail] = useState(true);
    const [arrCheckPass, setArrCheckPass] = useState([]);
    const [pass, setPass] = useState('');
    const [isPassWord, setIsPassword] = useState(true);
    const [name, setName] = useState('');
    const [isName, setIsName] = useState(true);
    const genderList = ['male', 'female', 'something else'];
    const genderDisplayNames = {
        'male': 'Male',
        'female': 'Female',
        'something else': 'Something Else'
    };
    const [gender, setGender] = useState('');
    const [isGender, setIsGender] = useState(true);
    const [day, setDay] = useState('');
    const [month, setMonth] = useState('');
    const [year, setYear] = useState('');
    const [isBirth, setIsBirth] = useState(true);
    const [isYear, setIsYear] = useState(true);
    const [isAgeEnough, setIsAgeEnough] = useState(true);
    const termList = [
            'I would prefer not to receive marketing messages from Yfitops',
    "Share my registration data with Yfitops's content providers for marketing purposes.",
    ];
    const [term, setTerm] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isPassWordExists, setIsPasswordExists] = useState(false);
    const [passwordChecking, setPasswordChecking] = useState(false);
    const [strengthResult, setStrengthResult] = useState(null);
    const [showGoogleWarning, setShowGoogleWarning] = useState(false);
    const [waitingForVerification, setWaitingForVerification] = useState(false);
    const [userEmail, setUserEmail] = useState('');
    const [verificationInterval, setVerificationInterval] = useState(null);
    const [nameChecking, setNameChecking] = useState(false);
    const [nameStatus, setNameStatus] = useState(''); // 'available', 'taken', ''
    const [emailChecking, setEmailChecking] = useState(false);
    const [emailCheckResult, setEmailCheckResult] = useState(''); // '', 'available', 'taken'
    
    // Error messages for each field
    const [nameError, setNameError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [genderError, setGenderError] = useState('');
    const [birthError, setBirthError] = useState('');

    // Debounced values for validation
    const debouncedEmail = useDebounce(email, 500);
    const debouncedName = useDebounce(name, 500);

    // Cleanup interval khi component unmount
    useEffect(() => {
        return () => {
            if (verificationInterval) {
                clearInterval(verificationInterval);
            }
        };
    }, [verificationInterval]);

    const handleOnChangeDay = (e) => {
        const inputValue = e.target.value;

        if (inputValue.length <= 2) {
            setDay(inputValue);
        }
    };

    const handleOnChangeYear = (e) => {
        const inputValue = e.target.value;

        if (inputValue.length <= 4) {
            setYear(inputValue);
        }
    };

    function hasSpecialCharacter(str) {
        const regex = /[!@#$%^&*(),.?":{}|<>~`'[\]\\\/\-+=;]/;
        return regex.test(str);
    }

    const handlePrevClick = () => {
        setStep(step - 1);
    };

    const handleNextClick = () => {
        setStep(step + 1);
    };

    const handleOnChangePass = (e) => {
        const newPass = e.target.value;
        setPass(newPass);
        
        // Kiểm tra độ mạnh mật khẩu ngay khi người dùng nhập
        const strength = checkPasswordStrength(newPass);
        setStrengthResult(strength);
        
        let newArrCheckPass = [...arrCheckPass];

        if (newPass.length >= 1 && !newArrCheckPass.includes(1)) {
            newArrCheckPass.push(1);
        } else if (newPass.length < 1 && newArrCheckPass.includes(1)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 1);
        }

        if (hasSpecialCharacter(newPass) && !newArrCheckPass.includes(2)) {
            newArrCheckPass.push(2);
        } else if (!hasSpecialCharacter(newPass) && newArrCheckPass.includes(2)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 2);
        }
        if (newPass.length >= 10 && !newArrCheckPass.includes(3)) {
            newArrCheckPass.push(3);
        } else if (newPass.length < 10 && newArrCheckPass.includes(3)) {
            newArrCheckPass = newArrCheckPass.filter((arr) => arr !== 3);
        }

        setArrCheckPass(newArrCheckPass);
        
        // Đặt lại trạng thái kiểm tra mật khẩu tồn tại khi mật khẩu thay đổi
        setIsPasswordExists(false);
    };

    // Kiểm tra mật khẩu khi người dùng kết thúc nhập
    const handlePasswordBlur = async () => {
        if (pass.length > 0) {
            setPasswordChecking(true);
            try {
                const exists = await checkPasswordExists(pass);
                setIsPasswordExists(exists);
            } catch (error) {
                console.error('Lỗi khi kiểm tra mật khẩu:', error);
            } finally {
                setPasswordChecking(false);
            }
        }
    };

    async function handleNextClickStep1(e) {
        e.preventDefault();
        
        const testEmail = validateEmail(email);
        if (!testEmail) {
            setError('Invalid email format. Please enter a valid email address like example@email.com');
            setIsEmail(false);
            return;
        }

        if (email.trim() === '') {
            setError('Please enter your email address.');
            setIsEmail(false);
            return;
        }

        // Check email validation result
        if (emailCheckResult === 'taken') {
            setError('This email is already linked to another account.');
            setIsEmail(false);
            return;
        }

        if (emailCheckResult === 'invalid') {
            setError('Invalid email format. Please enter a valid email address.');
            setIsEmail(false);
            return;
        }

        if (emailCheckResult === 'error') {
            setError('Unable to verify email address. Please try again.');
            setIsEmail(false);
            return;
        }

        if (emailCheckResult === 'available') {
            setError('');
            setIsEmail(true);
            handleNextClick();
        }
    }

    function handleonBlurEmail(e) {
        const testEmail = validateEmail(email);
        if (testEmail) {
            setIsEmail(true);
        } else {
            e.preventDefault();
            setIsEmail(false);
        }
    }

    async function handleNextClickStep2(e) {
        e.preventDefault();

        // Check if password is empty
        if (pass.trim() === '') {
            setPasswordError('Please enter a password.');
            setIsPassword(false);
            return;
        }

        // Check password strength
        if (arrCheckPass.length !== 3) {
            setPasswordError('Password does not meet the requirements. Please check the requirements below.');
            setIsPassword(false);
            return;
        }

        // Client-side password validation only - no password existence check
        setPasswordError('');
        setIsPassword(true);
        setStep(step + 1);
    }

    const handleNextClickStep3 = async (e) => {
        e.preventDefault();
        let isvalid = true;

        // Check name with debounce validation
        if (name.trim().length < 1) {
            setIsName(false);
            setNameError('Please enter a display name.');
            isvalid = false;
        } else {
            // Use debounced validation result
            if (nameChecking) {
                setNameError('Please wait while we verify your display name.');
                isvalid = false;
            } else if (nameStatus === 'taken') {
                setIsName(false);
                setNameError('Display name is already taken. Please choose another one.');
                isvalid = false;
            } else if (!nameStatus || nameStatus !== 'available') {
                setNameError('Please wait for name verification to complete.');
                isvalid = false;
            } else {
                setIsName(true);
                setNameError('');
            }
        }

        // Check gender
        if (gender === '') {
            setIsGender(false);
            setGenderError('Please select your gender.');
            isvalid = false;
        } else {
            setIsGender(true);
            setGenderError('');
        }

        // Check date of birth
        if (day === '' || month === '' || year === '') {
            setIsBirth(false);
            setBirthError('Please enter your complete date of birth.');
            isvalid = false;
        } else {
            if (year <= 1900) {
                setIsYear(false);
                setBirthError('Birth year must be greater than 1900.');
                isvalid = false;
            } else if (!isValidDate(day, month, year)) {
                setIsBirth(false);
                setBirthError('Date of birth is invalid. Please check your day, month, and year.');
                isvalid = false;
            } else {
                setIsYear(true);
                setIsBirth(true);
                setBirthError('');
            }
        }

        // Check age
        if (isvalid) {
            const birthDate = new Date(year, month - 1, day);
            const today = new Date();
            const currentDay = today.getDate();
            const currentMonth = today.getMonth() + 1;
            const currentYear = today.getFullYear();

            let age = currentYear - birthDate.getFullYear();
            if (currentMonth < month || (currentMonth === month && currentDay < day)) {
                age--;
            }

            if (age < 13) {
                setIsAgeEnough(false);
                setBirthError('You must be at least 13 years old to sign up.');
                isvalid = false;
            } else {
                setIsAgeEnough(true);
                setBirthError('');
            }
        }

        if (isvalid) {
            setStep(step + 1);
        }
    };

    // Function để kiểm tra trạng thái xác thực email
    const checkVerificationStatus = async (emailToCheck) => {
        try {
            const result = await checkEmailVerificationStatus(emailToCheck);
            if (result.email_verified) {
                // Clear interval
                if (verificationInterval) {
                    clearInterval(verificationInterval);
                    setVerificationInterval(null);
                }
                
                // Hiển thị thông báo thành công
                setError('Email đã được xác thực thành công! Đang chuyển hướng đến trang nghệ sĩ...');
                setWaitingForVerification(false);
                
                // Chuyển hướng về trang nghệ sĩ
                setTimeout(() => {
                    navigate('/artists.Yfitops/home');
                }, 2000);
                
                return true;
            }
            return false;
        } catch (error) {
            console.error('Lỗi khi kiểm tra trạng thái xác thực:', error);
            return false;
        }
    };

    // Function để bắt đầu kiểm tra định kỳ trạng thái xác thực
    const startVerificationCheck = (emailToCheck) => {
        // Clear interval cũ nếu có
        if (verificationInterval) {
            clearInterval(verificationInterval);
        }

        // Tạo interval mới để kiểm tra mỗi 3 giây
        const intervalId = setInterval(() => {
            checkVerificationStatus(emailToCheck);
        }, 3000);

        setVerificationInterval(intervalId);
    };

    // Function để kiểm tra email ngay lập tức
    // These functions are now replaced by debounced validation

    // Function để validate ngày sinh
    const isValidDate = (day, month, year) => {
        const dayNum = parseInt(day);
        const monthNum = parseInt(month);
        const yearNum = parseInt(year);

        if (!dayNum || !monthNum || !yearNum) return false;
        if (monthNum < 1 || monthNum > 12) return false;
        if (dayNum < 1) return false;

        // Số ngày tối đa trong mỗi tháng
        const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        
        // Kiểm tra năm nhuận
        const isLeapYear = (yearNum % 4 === 0 && yearNum % 100 !== 0) || (yearNum % 400 === 0);
        if (isLeapYear && monthNum === 2) {
            daysInMonth[1] = 29;
        }

        return dayNum <= daysInMonth[monthNum - 1];
    };
    
    const handleSignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Check required fields
            if (!name || !email || !pass) {
                throw new Error('Please fill in all required information');
            }

            // Check if at least one checkbox is checked (which means user agrees to terms)
            if (term.length === 0) {
                throw new Error('Please check at least one option to agree to our Terms and Conditions and Privacy Policy');
            }

            const userData = {
                username: name.trim(),
                email: email.trim(),
                password: pass,
                display_name: name.trim(),
                date_of_birth: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
                gender: gender,
                country: 'VN'
            };

            const result = await registerUser(userData);
            
            // If registration successful and requires email verification
            if (result.email_verification_required) {
                setUserEmail(email.trim());
                setWaitingForVerification(true);
                
                // Start checking email verification status
                startVerificationCheck(email.trim());
                
                setError('Registration successful! Please check your email to verify your account.');
            } else {
                // If no email verification required (legacy case)
                setIsLogin(true);
                navigate('/');
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    function validateEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    const handleOnClickPassword = () => {
        setPasswordShown(passwordShown ? false : true);
    };

    const stepTitle = ['Create a password', 'Tell us about yourself', 'Terms & Conditions'];
    const currentTitle = stepTitle[step - 1];

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            if (step == 0) {
                handleNextClickStep1(e);
            } else if (step == 1) {
                handleNextClickStep2(e);
            } else if (step == 3) {
                handleNextClickStep3(e);
            }
        }
    });

    // Xử lý đăng ký bằng Google
    const handleGoogleSignup = async () => {
        // Kiểm tra nếu người dùng đã nhập email
        if (email.trim() !== '') {
            setShowGoogleWarning(true);
            // Tự động ẩn thông báo sau 5 giây
            setTimeout(() => {
                setShowGoogleWarning(false);
            }, 5000);
            return;
        }

        try {
            setLoading(true);
            setError('');
            setShowGoogleWarning(false);
            const googleAuthUrl = await startGoogleLogin('signup');
            window.location.href = googleAuthUrl;
        } catch (error) {
            setError(error.message);
            setLoading(false);
        }
    };

    // Enhanced name validation function
    function validateDisplayName(name) {
        if (!name || name.trim().length === 0) {
            return { valid: false, message: 'Please enter a display name.' };
        }
        if (hasSpecialCharacter(name)) {
            return { valid: false, message: 'Display name cannot contain special characters.' };
        }
        return { valid: true, message: '' };
    }

    // Email validation with debounce
    useEffect(() => {
        if (debouncedEmail && debouncedEmail.length > 0) {
            checkEmailWithDebounce();
        } else {
            setEmailCheckResult('');
        }
    }, [debouncedEmail]);

    // Name validation with debounce
    useEffect(() => {
        if (debouncedName && debouncedName.length > 0) {
            checkNameWithDebounce();
        } else {
            setNameStatus('');
            setNameError('');
        }
    }, [debouncedName]);

    const checkEmailWithDebounce = async () => {
        // Validate format first
        const isValidFormat = validateEmail(debouncedEmail);
        if (!isValidFormat) {
            setEmailCheckResult('invalid');
            setIsEmail(false);
            return;
        }

        setEmailChecking(true);
        try {
            const exists = await checkEmailExists(debouncedEmail.trim());
            setEmailCheckResult(exists ? 'taken' : 'available');
            setIsEmail(!exists);
        } catch (error) {
            console.error('Error checking email:', error);
            setEmailCheckResult('error');
            setIsEmail(false);
        } finally {
            setEmailChecking(false);
        }
    };

    const checkNameWithDebounce = async () => {
        // Validate name format first
        const validation = validateDisplayName(debouncedName);
        if (!validation.valid) {
            setNameError(validation.message);
            setNameStatus('');
            setIsName(false);
            return;
        }

        setNameChecking(true);
        try {
            const result = await checkDisplayNameExists(debouncedName.trim());
            setNameStatus(result.exists ? 'taken' : 'available');
            setIsName(!result.exists);
            setNameError(result.exists ? 'Display name is already taken. Please choose another one.' : '');
        } catch (error) {
            console.error('Error checking name:', error);
            setNameError('Unable to check display name. Please try again.');
            setNameStatus('');
            setIsName(false);
        } finally {
            setNameChecking(false);
        }
    };

    return (
        <div className={cx('main--signup')}>
            <div className={cx('root-main')}>
                <div className={cx('root-wrapper')}>
                    <div className={cx('logo_yfitops')}>
                        <Link to="/">
                            <a>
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
                            </a>
                        </Link>
                    </div>
                    <div className={step != 0 ? cx('step-header', 'show') : cx('step-header')}>
                        <div className={cx('step-process-wrapper')}>
                            <div className={cx('step-process', `process-step-${step}`)}></div>
                        </div>
                        <div className={cx('step-info')}>
                            <button onClick={handlePrevClick}>
                                <span>
                                    <svg
                                        data-encore-id="icon"
                                        role="img"
                                        aria-hidden="true"
                                        viewBox="0 0 24 24"
                                        className={cx('Svg-sc-ytk21e-0', 'dDkLMK')}
                                    >
                                        <path d="M15.957 2.793a1 1 0 0 1 0 1.414L8.164 12l7.793 7.793a1 1 0 1 1-1.414 1.414L5.336 12l9.207-9.207a1 1 0 0 1 1.414 0z"></path>
                                    </svg>
                                </span>
                            </button>
                            <div className={cx('step-info-wrapper')}>
                                <div className={cx('step-count')}>Step {step} of 3</div>
                                <p className={cx('step-title')}>{currentTitle}</p>
                            </div>
                        </div>
                    </div>
                    <div className={cx('content')}>
                        <form onSubmit={handleSignup} className={cx('register-form')}>
                            <div className={step == 0 ? cx('step-1', 'show') : cx('step-1')}>
                                <h1>Sign up to start listening</h1>
                                {/* Hiển thị thông báo lỗi ngay dưới tiêu đề */}
                                {error && (
                                    <div className={cx('signup-error-banner')}>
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
                                                onClick={() => setError('')}
                                                type="button"
                                            >
                                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                    <path d="M9 3L3 9M3 3L9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                <div className={!isEmail ? cx('username-gr', 'error') : cx('username-gr', 'not-error')}>
                                    <label htmlFor="email">Email address</label>
                                    <input
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            // Hide Google warning when user changes email
                                            if (showGoogleWarning) {
                                                setShowGoogleWarning(false);
                                            }
                                            // Reset email validation result when email changes
                                            setEmailCheckResult('');
                                            setError('');
                                        }}
                                        onBlur={handleonBlurEmail}
                                        required
                                        type="email"
                                        placeholder="name@domain.com"
                                        name="email"
                                        id="email"
                                        value={email}
                                        autoComplete='off'
                                    />
                                    
                                    {/* Email validation status */}
                                    {emailChecking && (
                                        <div className={cx('validation-status', 'checking')}>
                                            <span className={cx('loading-icon')}>⏳</span>
                                            <span>Checking email availability...</span>
                                        </div>
                                    )}
                                    
                                    {emailCheckResult && !emailChecking && (
                                        <div className={cx('validation-status', emailCheckResult)}>
                                            {emailCheckResult === 'available' && (
                                                <>
                                                    <span className={cx('success-icon')}>✓</span>
                                                    <span>Email is available</span>
                                                </>
                                            )}
                                            {emailCheckResult === 'taken' && (
                                                <>
                                                    <span className={cx('error-icon')}>✗</span>
                                                    <span>Email is already taken</span>
                                                </>
                                            )}
                                            {emailCheckResult === 'invalid' && (
                                                <>
                                                    <span className={cx('error-icon')}>✗</span>
                                                    <span>Invalid email format</span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                    
                                    <div className={!isEmail ? cx('email-error', 'active') : cx('email-error')}>
                                        <span>
                                            <svg
                                                data-encore-id="icon"
                                                role="img"
                                                aria-label="Error:"
                                                aria-hidden="true"
                                                className="Svg-sc-ytk21e-0 kisTW IconExclamationCircleForText-sc-1lnefk5-0 ryVAU"
                                                viewBox="0 0 16 16"
                                            >
                                                <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                                <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                            </svg>
                                        </span>
                                        <span>
                                            This email is invalid. Make sure it's written like example@email.com
                                        </span>
                                    </div>
                                </div>

                                <button onClick={handleNextClickStep1} className={cx('next-step')} type="button">
                                    <span>Next</span>
                                </button>
                                <div className={cx('or')}></div>
                                {showGoogleWarning && (
                                    <div className={cx('google-warning')}>
                                        <div className={cx('warning-content')}>
                                            <span className={cx('warning-icon')}>
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-label="Warning:"
                                                    aria-hidden="true"
                                                    viewBox="0 0 16 16"
                                                    width="16"
                                                    height="16"
                                                >
                                                    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                                    <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                                </svg>
                                            </span>
                                            <span className={cx('warning-text')}>
                                                You have already entered an email for registration. Please continue with email or clear the email to sign up with Google.
                                            </span>
                                            <button 
                                                className={cx('warning-close')}
                                                onClick={() => setShowGoogleWarning(false)}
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
                                        <button 
                                            className={cx('google-login')}
                                            id="google-signup-button"
                                            type="button"
                                            onClick={handleGoogleSignup}
                                        >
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
                                            <span>Sign up with Google</span>
                                        </button>
                                    </li>
                                </ul>
                                <div className={cx('line')}></div>
                                <div className={cx('already-account')}>
                                    Already have an account?
                                    <Link to="/login"> Log in here</Link> .
                                </div>
                            </div>
                            <div className={step == 1 ? cx('step-2', 'show') : cx('step-2')}>
                                <div className={cx('step-content')}>
                                    <div
                                        className={
                                            isPassWord ? cx('password-gr', 'not-error') : cx('password-gr', 'error')
                                        }
                                    >
                                        <label htmlFor="password">Password</label>
                                        <div className={cx('input-password')}>
                                            <input
                                                onChange={handleOnChangePass}
                                                onBlur={handlePasswordBlur}
                                                type={passwordShown ? 'text' : 'password'}
                                                placeholder="Password"
                                                name="password"
                                                id="password"
                                                value={pass}
                                            />
                                            <button
                                                type="button"
                                                className={
                                                    passwordShown
                                                        ? cx('btn-show-password', 'show')
                                                        : cx('btn-show-password')
                                                }
                                                onClick={handleOnClickPassword}
                                            >
                                                <svg
                                                    data-encore-id="icon"
                                                    role="img"
                                                    aria-hidden="true"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path d="M22.207 2.824a1 1 0 0 0-1.414-1.414L17.15 5.053C15.621 4.363 13.92 4 12 4 8.671 4 5.996 5.091 3.742 7.089c-.896.794-2.3 2.353-3.381 4.453L.125 12l.236.458c1.082 2.1 2.485 3.659 3.381 4.453.278.246.562.479.853.697L1.793 20.41a1 1 0 1 0 1.414 1.414l3.126-3.126.003.002 1.503-1.503-.004-.001 1.73-1.73.004.001 1.567-1.567h-.004l4.68-4.681.001.004 1.595-1.595-.002-.003.11-.109.002.002 1.444-1.444-.003-.002 3.248-3.248zM14.884 7.32l-5.57 5.57A4.035 4.035 0 0 1 8.113 10c0-2.23 1.761-4 3.886-4 1.137 0 2.17.506 2.884 1.319zM7.9 14.304l-1.873 1.873a11.319 11.319 0 0 1-.957-.763C4.396 14.818 3.3 13.621 2.387 12c.913-1.62 2.01-2.818 2.683-3.414.519-.46 1.061-.863 1.634-1.204A6.073 6.073 0 0 0 6.113 10c0 1.681.682 3.21 1.786 4.304zm11.568-5.2 1.415-1.415a16.503 16.503 0 0 1 2.756 3.853l.236.458-.236.458c-1.082 2.1-2.485 3.659-3.381 4.453C18.004 18.908 15.328 20 12 20a13.22 13.22 0 0 1-3.08-.348l1.726-1.726c.435.05.886.074 1.354.074 2.833 0 5.037-.907 6.931-2.586.674-.596 1.77-1.793 2.683-3.414a14.515 14.515 0 0 0-2.146-2.896z"></path>
                                                    <path d="M17.843 10.729c-.328 2.755-2.494 4.956-5.24 5.24l5.24-5.24z"></path>
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                    <div className={cx('password-condition')}>
                                        <p>Your password must contain at least</p>
                                        <ul className={cx('condition-list')}>
                                            <li className={cx('condition-item', 'active')}>
                                                {arrCheckPass.includes(1) ? (
                                                    <span>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            data-testid="password_requirement_one_letter-true"
                                                            className={cx('Svg-sc-ytk21e-0', 'cshJEm sc-esHPOb cdejvP')}
                                                            viewBox="0 0 16 16"
                                                        >
                                                            <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                                        </svg>
                                                    </span>
                                                ) : (
                                                    <span>
                                                        <svg aria-hidden="true" width="12" height="12">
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
                                                    </span>
                                                )}
                                                <span>1 letter</span>
                                            </li>
                                            <li className={cx('condition-item', 'active')}>
                                                {arrCheckPass.includes(2) ? (
                                                    <span>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            data-testid="password_requirement_one_letter-true"
                                                            className={cx('Svg-sc-ytk21e-0', 'cshJEm sc-esHPOb cdejvP')}
                                                            viewBox="0 0 16 16"
                                                        >
                                                            <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                                        </svg>
                                                    </span>
                                                ) : (
                                                    <span>
                                                        <svg aria-hidden="true" width="12" height="12">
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
                                                    </span>
                                                )}
                                                <span>1 number or special character (example: # ? ! &)</span>
                                            </li>
                                            <li className={cx('condition-item', 'active')}>
                                                {arrCheckPass.includes(3) ? (
                                                    <span>
                                                        <svg
                                                            data-encore-id="icon"
                                                            role="img"
                                                            aria-hidden="true"
                                                            data-testid="password_requirement_one_letter-true"
                                                            className={cx('Svg-sc-ytk21e-0', 'cshJEm sc-esHPOb cdejvP')}
                                                            viewBox="0 0 16 16"
                                                        >
                                                            <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z"></path>
                                                        </svg>
                                                    </span>
                                                ) : (
                                                    <span>
                                                        <svg aria-hidden="true" width="12" height="12">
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
                                                    </span>
                                                )}
                                                <span>10 characters</span>
                                            </li>
                                        </ul>
                                    </div>
                                    
                                    {passwordError && (
                                        <div className={cx('error-message')}>
                                            {passwordError}
                                        </div>
                                    )}
                                    
                                    <button onClick={handleNextClickStep2} className={cx('next-step')} type="button">
                                        <span>Next</span>
                                    </button>
                                </div>
                            </div>
                            <div className={step == 2 ? cx('step-3', 'show') : cx('step-3')}>
                                <div className={cx('step-content')}>
                                    <div
                                        className={isName ? cx('username-gr', 'not-error') : cx('username-gr', 'error')}
                                    >
                                        <label htmlFor="username">Name</label>
                                        <p>This name will appear on your profile</p>
                                        <input
                                            onChange={(e) => {
                                                setName(e.target.value);
                                                setIsName(true);
                                                setNameStatus(''); // Reset name status when changing
                                                setNameError(''); // Reset name error when changing
                                                if (e.target.value.length < 1) {
                                                    setIsName(false);
                                                }
                                            }}
                                            type="text"
                                            name="username"
                                            id="username"
                                            value={name}
                                        />
                                        
                                        {/* Name validation status with debounce */}
                                        {nameChecking && (
                                            <div className={cx('validation-status', 'checking')}>
                                                <span className={cx('loading-icon')}>⏳</span>
                                                <span>Checking name availability...</span>
                                            </div>
                                        )}
                                        
                                        {nameStatus && !nameChecking && (
                                            <div className={cx('validation-status', nameStatus)}>
                                                {nameStatus === 'available' && (
                                                    <>
                                                        <span className={cx('success-icon')}>✓</span>
                                                        <span>Name is available</span>
                                                    </>
                                                )}
                                                {nameStatus === 'taken' && (
                                                    <>
                                                        <span className={cx('error-icon')}>✗</span>
                                                        <span>Name is already taken</span>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                        {(nameError || !isName) && (
                                            <div className={cx('email-error', 'active')}>
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-label="Error:"
                                                        aria-hidden="true"
                                                        className="Svg-sc-ytk21e-0 kisTW IconExclamationCircleForText-sc-1lnefk5-0 ryVAU"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                                        <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                                    </svg>
                                                </span>
                                                <span>{nameError || 'Enter a name for your profile.'}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className={cx('date-of-birth')}>
                                        <label htmlFor="">Date of birth</label>
                                        <p>
                                            Why do we need your date of birth? <a href="">Learn more</a>.
                                        </p>
                                        <div className={cx('input-dob')}>
                                            <input
                                                placeholder="dd"
                                                type="number"
                                                id="day"
                                                name="day"
                                                inputMode="numeric"
                                                min="0"
                                                max="99"
                                                pattern="\d*"
                                                autoComplete="bday-day"
                                                onChange={handleOnChangeDay}
                                                value={day}
                                            />
                                            <div className={cx('select-month')}>
                                                <select
                                                    name="month"
                                                    id="month"
                                                    value={month}
                                                    onChange={(e) => {
                                                        setMonth(e.target.value);
                                                    }}
                                                >
                                                    <option value="">Month</option>
                                                    <option value="1">January</option>
                                                    <option value="2">February</option>
                                                    <option value="3">March</option>
                                                    <option value="4">April</option>
                                                    <option value="5">May</option>
                                                    <option value="6">June</option>
                                                    <option value="7">July</option>
                                                    <option value="8">August</option>
                                                    <option value="9">September</option>
                                                    <option value="10">October</option>
                                                    <option value="11">November</option>
                                                    <option value="12">December</option>
                                                </select>
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-hidden="true"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path d="M2.793 8.043a1 1 0 0 1 1.414 0L12 15.836l7.793-7.793a1 1 0 1 1 1.414 1.414L12 18.664 2.793 9.457a1 1 0 0 1 0-1.414z"></path>
                                                    </svg>
                                                </span>
                                            </div>
                                            <input
                                                placeholder="yyyy"
                                                type="number"
                                                id="year"
                                                name="year"
                                                inputMode="numeric"
                                                maxLength={4}
                                                pattern="\d*"
                                                autoComplete="bday-year"
                                                onChange={handleOnChangeYear}
                                                value={year}
                                            />
                                        </div>
                                        {(birthError || !isBirth || !isYear || !isAgeEnough) && (
                                            <div className={cx('email-error', 'active')}>
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-label="Error:"
                                                        aria-hidden="true"
                                                        className="Svg-sc-ytk21e-0 kisTW IconExclamationCircleForText-sc-1lnefk5-0 ryVAU"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                                        <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                                    </svg>
                                                </span>
                                                <span>
                                                    {birthError || 
                                                        (!isAgeEnough ? 'You must be at least 13 years old to sign up.' :
                                                         !isYear ? 'Birth year must be greater than 1900.' :
                                                         (day === '' || month === '' || year === '') ? 'Please enter your complete date of birth.' :
                                                         'Date of birth is invalid.')
                                                    }
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div className={cx('gender')}>
                                        <label htmlFor="">Gender</label>
                                        <p>
                                            We use your gender to help personalize our content recommendations and ads
                                            for you.
                                        </p>
                                        <div className={cx('gender-option')}>
                                            {genderList.map((genderItem, index) => (
                                                <label
                                                    key={index}
                                                    onClick={() => {
                                                        setGender(genderItem);
                                                    }}
                                                    className={genderItem === gender ? cx('active') : cx('')}
                                                    htmlFor=""
                                                >
                                                    <span className={cx('radio-gender')}></span>
                                                    <span>{genderDisplayNames[genderItem]}</span>
                                                </label>
                                            ))}
                                        </div>
                                        {(genderError || !isGender) && (
                                            <div className={cx('email-error', 'active')}>
                                                <span>
                                                    <svg
                                                        data-encore-id="icon"
                                                        role="img"
                                                        aria-label="Error:"
                                                        aria-hidden="true"
                                                        className="Svg-sc-ytk21e-0 kisTW IconExclamationCircleForText-sc-1lnefk5-0 ryVAU"
                                                        viewBox="0 0 16 16"
                                                    >
                                                        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"></path>
                                                        <path d="M7.25 9V4h1.5v5h-1.5zm0 3.026v-1.5h1.5v1.5h-1.5z"></path>
                                                    </svg>
                                                </span>
                                                <span>{genderError || 'Please select your gender.'}</span>
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={handleNextClickStep3} className={cx('next-step')} type="button">
                                        <span>Next</span>
                                    </button>
                                </div>
                            </div>
                            <div className={step == 3 ? cx('last-step', 'show') : cx('last-step')}>
                                <div className={cx('step-content')}>
                                    <div className={cx('clause-wrapper')}>
                                        {/* Marketing preferences with integrated Terms & Privacy */}
                                        <label
                                            onClick={() => {
                                                if (term.includes('I would prefer not to receive marketing messages from Spotify')) {
                                                    setTerm(term.filter((item) => item !== 'I would prefer not to receive marketing messages from Spotify'));
                                                } else {
                                                    setTerm([...term, 'I would prefer not to receive marketing messages from Spotify']);
                                                }
                                            }}
                                            className={term.includes('I would prefer not to receive marketing messages from Spotify') ? cx('active') : cx('')}
                                            htmlFor=""
                                        >
                                            <span></span>
                                            <span>I would prefer not to receive marketing messages from Spotify and I agree to Spotify's Terms and Conditions of Use.</span>
                                        </label>
                                        
                                        <label
                                            onClick={() => {
                                                if (term.includes('Share my registration data with Spotify\'s content providers for marketing purposes.')) {
                                                    setTerm(term.filter((item) => item !== 'Share my registration data with Spotify\'s content providers for marketing purposes.'));
                                                } else {
                                                    setTerm([...term, 'Share my registration data with Spotify\'s content providers for marketing purposes.']);
                                                }
                                            }}
                                            className={term.includes('Share my registration data with Spotify\'s content providers for marketing purposes.') ? cx('active') : cx('')}
                                            htmlFor=""
                                        >
                                            <span></span>
                                            <span>Share my registration data with Spotify's content providers for marketing purposes and I agree to Spotify's Privacy Policy.</span>
                                        </label>
                                    </div>
                                    
                                    <span className={cx('clause-notice')}>
                                        By checking either box above, you agree to our Terms and Conditions and Privacy Policy.
                                    </span>
                                    
                                    {waitingForVerification && (
                                        <div className={cx('verification-waiting')}>
                                            <div className={cx('verification-info')}>
                                                <span className={cx('verification-icon')}>
                                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                                        <circle cx="10" cy="10" r="9" stroke="#1db954" strokeWidth="2" fill="none"/>
                                                        <path d="M6 10l3 3 5-5" stroke="#1db954" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    </svg>
                                                </span>
                                                <div className={cx('verification-text')}>
                                                    <h4>Verification email has been sent!</h4>
                                                    <p>We have sent a verification email to <strong>{userEmail}</strong></p>
                                                    <p>Please check your email and click the verification link. This page will automatically redirect after you verify your email.</p>
                                                    <small>You can verify your email in another tab and return to this tab.</small>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                                        {/* Error message if required checkboxes are not checked */}
                    {term.length < 2 && (
                        <div className={cx('error-message', 'terms-error')}>
                            Please check both options to agree to our Terms and Conditions and Privacy Policy.
                        </div>
                    )}
                    
                    <button 
                        className={cx('next-step')} 
                        type="submit"
                        disabled={loading || waitingForVerification || term.length < 2}
                    >
                        {waitingForVerification ? 'Waiting for verification...' : loading ? 'Signing up...' : 'Sign up'}
                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Signup;

