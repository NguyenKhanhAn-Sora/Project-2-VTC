import React, { useState, useEffect, useRef } from 'react';
import styles from './PayPalCheckout.module.scss';

const PayPalCheckout = ({ onSuccess, onError, onCancel, isVisible, onClose }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [paypalLoaded, setPaypalLoaded] = useState(false);
    const [scriptLoading, setScriptLoading] = useState(false);
    const paypalRef = useRef();

    // PayPal configuration for Sandbox testing
    const initialOptions = {
        "client-id": process.env.REACT_APP_PAYPAL_CLIENT_ID || "AQBFf8QrBywqXIFTeExyjWd1117M6RJHw3UPK-GH_Xe0o4_kv9VwzfI5LWVRaYDTGuEsL3UOt8qvrKnm",
        currency: "USD",
        intent: "capture",
        vault: false,
        "enable-funding": "paypal",
        "disable-funding": "credit,card,paylater,venmo",
        "buyer-country": "US",
        debug: process.env.REACT_APP_PAYPAL_ENVIRONMENT === 'sandbox'
    };

    // Function to dynamically load PayPal script
    const loadPayPalScript = () => {
        return new Promise((resolve, reject) => {
            // Check if script already exists
            if (window.paypal) {
                resolve();
                return;
            }

            // Check if script is already being loaded
            const existingScript = document.querySelector('script[src*="paypal.com/sdk/js"]');
            if (existingScript) {
                existingScript.addEventListener('load', resolve);
                existingScript.addEventListener('error', reject);
                return;
            }

            setScriptLoading(true);
            const script = document.createElement('script');
            script.src = `https://www.paypal.com/sdk/js?client-id=${initialOptions["client-id"]}&currency=${initialOptions.currency}&intent=${initialOptions.intent}&enable-funding=${initialOptions["enable-funding"]}&disable-funding=${initialOptions["disable-funding"]}&buyer-country=${initialOptions["buyer-country"]}&debug=${initialOptions.debug}`;
            script.async = true;
            
            script.onload = () => {
                console.log('PayPal script loaded successfully');
                setScriptLoading(false);
                resolve();
            };
            
            script.onerror = (error) => {
                console.error('Failed to load PayPal script:', error);
                setScriptLoading(false);
                reject(error);
            };

            document.head.appendChild(script);
        });
    };

    // Load PayPal script when modal becomes visible
    useEffect(() => {
        if (isVisible && !paypalLoaded && !scriptLoading) {
            // Set timeout to prevent infinite loading
            const timeoutId = setTimeout(() => {
                if (!paypalLoaded) {
                    setError('PayPal loading timeout. Please try again or contact support.');
                    setScriptLoading(false);
                }
            }, 15000); // 15 second timeout

            loadPayPalScript()
                .then(() => {
                    clearTimeout(timeoutId);
                    setPaypalLoaded(true);
                    // Small delay to ensure DOM is ready
                    setTimeout(() => {
                        renderPayPalButtons();
                    }, 100);
                })
                .catch((error) => {
                    clearTimeout(timeoutId);
                    console.error('Error loading PayPal:', error);
                    setError('Failed to load PayPal. This might be due to network restrictions or ad blockers. Please try again.');
                });

            return () => clearTimeout(timeoutId);
        }
    }, [isVisible, paypalLoaded, scriptLoading]);

    // Render PayPal buttons using native SDK
    const renderPayPalButtons = () => {
        if (!window.paypal || !paypalRef.current) {
            console.error('PayPal SDK not available or ref not ready');
            setError('PayPal SDK not properly loaded. Please refresh and try again.');
            return;
        }

        try {
            // Clear any existing buttons
            paypalRef.current.innerHTML = '';

            window.paypal.Buttons({
                style: {
                    layout: 'vertical',
                    color: 'blue',
                    shape: 'rect',
                    label: 'paypal',
                    height: 50,
                    tagline: false
                },
                createOrder: (data, actions) => {
                    setLoading(true);
                    setError(null);
                    
                    return actions.order.create({
                        purchase_units: [{
                            amount: {
                                currency_code: "USD",
                                value: "1.99"
                            },
                            description: "Yfitops Premium Subscription - Monthly Plan"
                        }],
                        application_context: {
                            shipping_preference: "NO_SHIPPING",
                            user_action: "PAY_NOW",
                            brand_name: "Yfitops Music",
                            landing_page: "LOGIN"
                        }
                    });
                },
                onApprove: async (data, actions) => {
                    try {
                        const details = await actions.order.capture();
                        console.log('Payment successful:', details);
                        
                        setLoading(false);
                        
                        if (onSuccess) {
                            onSuccess({
                                orderID: data.orderID,
                                paymentID: details.id,
                                status: details.status,
                                amount: details.purchase_units[0].amount.value,
                                currency: details.purchase_units[0].amount.currency_code,
                                payer: details.payer
                            });
                        }
                    } catch (error) {
                        console.error('Payment capture error:', error);
                        setLoading(false);
                        setError('Payment failed. Please try again.');
                        if (onError) {
                            onError(error);
                        }
                    }
                },
                onError: (error) => {
                    console.error('PayPal error:', error);
                    setLoading(false);
                    setError('Payment error occurred. Please try again.');
                    if (onError) {
                        onError(error);
                    }
                },
                onCancel: () => {
                    setLoading(false);
                    console.log('Payment cancelled by user');
                    if (onCancel) {
                        onCancel();
                    }
                }
            }).render(paypalRef.current).then(() => {
                console.log('PayPal buttons rendered successfully');
            }).catch((error) => {
                console.error('Error rendering PayPal buttons:', error);
                setError('Failed to render PayPal buttons. Please try again.');
            });
        } catch (error) {
            console.error('Error in renderPayPalButtons:', error);
            setError('Error initializing PayPal. Please refresh and try again.');
        }
    };

    useEffect(() => {
        console.log('PayPal Modal Visible:', isVisible);
        console.log('Environment Variables Check:');
        console.log('- REACT_APP_PAYPAL_CLIENT_ID:', process.env.REACT_APP_PAYPAL_CLIENT_ID);
        console.log('- REACT_APP_PAYPAL_ENVIRONMENT:', process.env.REACT_APP_PAYPAL_ENVIRONMENT);
        console.log('- NODE_ENV:', process.env.NODE_ENV);
        if (isVisible) {
            console.log('PayPal Client ID:', initialOptions["client-id"]);
            console.log('PayPal Debug Mode:', initialOptions.debug);
        }
    }, [isVisible]);

    if (!isVisible) return null;

    return (
        <div className={styles.paypalOverlay}>
            <div className={styles.paypalModal}>
                <div className={styles.modalHeader}>
                    <h2>Upgrade to Premium</h2>
                    <button 
                        className={styles.closeBtn}
                        onClick={onClose}
                        disabled={loading}
                    >
                        ×
                    </button>
                </div>

                <div className={styles.modalContent}>
                    <div className={styles.planSummary}>
                        <div className={styles.planIcon}>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 16L3 4L7.5 8L12 4L16.5 8L21 4L19 16H5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M5 16H19V20H5V16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </div>
                        <h3>Yfitops Premium</h3>
                        <div className={styles.price}>
                            <span className={styles.amount}>$1.99</span>
                            <span className={styles.period}>/month</span>
                        </div>
                        
                        <div className={styles.features}>
                            <div className={styles.feature}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                Unlimited downloads
                            </div>
                            <div className={styles.feature}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                High quality audio
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className={styles.errorMessage}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                                <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
                                <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
                            </svg>
                            {error}
                        </div>
                    )}

                    <div className={styles.paypalContainer}>
                        {loading && (
                            <div className={styles.loadingOverlay}>
                                <div className={styles.spinner}></div>
                                <p>Processing payment...</p>
                            </div>
                        )}
                        
                        {paypalLoaded ? (
                            <div ref={paypalRef} className={styles.paypalButtonsContainer}></div>
                        ) : error ? (
                            <div className={styles.errorContainer}>
                                <p style={{ color: '#ff4444', marginBottom: '16px' }}>{error}</p>
                                <button 
                                    className={styles.retryBtn}
                                    onClick={() => {
                                        setError(null);
                                        setPaypalLoaded(false);
                                        setScriptLoading(false);
                                    }}
                                >
                                    Retry Loading PayPal
                                </button>
                                <div style={{ marginTop: '16px', fontSize: '14px', color: '#666' }}>
                                    <p>Having trouble? This might help:</p>
                                    <ul style={{ textAlign: 'left', paddingLeft: '20px' }}>
                                        <li>Check your internet connection</li>
                                        <li>Disable ad blockers temporarily</li>
                                        <li>Try refreshing the page</li>
                                    </ul>
                                </div>
                            </div>
                        ) : (
                            <div className={styles.loadingPayPal}>
                                <div className={styles.spinner}></div>
                                <p>{scriptLoading ? 'Loading PayPal SDK...' : 'Initializing PayPal...'}</p>
                            </div>
                        )}
                    </div>

                    <div className={styles.securityNote}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span>Your payment is secured by PayPal Sandbox</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PayPalCheckout;
