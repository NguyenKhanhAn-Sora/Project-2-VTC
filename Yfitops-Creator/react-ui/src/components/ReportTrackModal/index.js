import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames/bind';
import styles from './ReportTrackModal.module.scss';
import { reportTrack } from '../../services/api';

const cx = classNames.bind(styles);

const ReportTrackModal = ({ track, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        reason: '',
        additional_details: ''
    });    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [showSuccessMessage, setShowSuccessMessage] = useState(false);
    const [timeRemaining, setTimeRemaining] = useState(3);
    
    // Word count for textarea (max 600 words)
    const getWordCount = (text) => {
        if (!text) return 0;
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    };
    
    const wordCount = getWordCount(formData.additional_details);
    const maxWords = 600;
    const isOverLimit = wordCount > maxWords;

    // Prevent body scroll when modal is open
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);    // Handle escape key press
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && !isSubmitting && !showSuccessMessage) {
                onClose();
            }
        };
        
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [onClose, isSubmitting, showSuccessMessage]);

    // Handle form input changes
    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        
        // Clear field-specific errors when user starts typing
        if (errors[field]) {
            setErrors(prev => ({
                ...prev,
                [field]: ''
            }));
        }
        
        // Clear submit error
        if (submitError) {
            setSubmitError('');
        }
    };

    // Validate form
    const validateForm = () => {
        const newErrors = {};
        
        if (!formData.reason) {
            newErrors.reason = 'Please select a reason for reporting';
        }
        
        if (isOverLimit) {
            newErrors.additional_details = `Description exceeds ${maxWords} words limit`;
        }
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }
        
        setIsSubmitting(true);
        setSubmitError('');
        
        try {
            const reportData = {
                track_id: track.track_id,
                reason: formData.reason,
                additional_details: formData.additional_details.trim() || undefined
            };
            
            const response = await reportTrack(reportData);
              if (response.success) {
                // Show success message with countdown
                setShowSuccessMessage(true);
                setTimeRemaining(3);
                
                // Start countdown timer
                const countdownInterval = setInterval(() => {
                    setTimeRemaining(prev => {
                        if (prev <= 1) {
                            clearInterval(countdownInterval);
                            onSuccess && onSuccess();
                            onClose();
                            return 0;
                        }
                        return prev - 1;
                    });
                }, 1000);
                
                return;
            } else {
                setSubmitError(response.message || 'Failed to submit report. Please try again.');
            }
        } catch (error) {
            console.error('Error submitting report:', error);
            
            if (error.response?.status === 409) {
                setSubmitError('You have already reported this track for this reason.');
            } else if (error.response?.status === 429) {
                setSubmitError('You have reached the daily limit for submitting reports. Please try again tomorrow.');
            } else if (error.response?.data?.message) {
                setSubmitError(error.response.data.message);
            } else {
                setSubmitError('Failed to submit report. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };    // Handle modal backdrop click
    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget && !isSubmitting && !showSuccessMessage) {
            onClose();
        }
    };

    // Report reason options
    const reasonOptions = [
        { value: 'copyright', label: 'Copyright Violation' },
        { value: 'inappropriate_content', label: 'Inappropriate Content' },
        { value: 'spam', label: 'Spam' },
        { value: 'hate_speech', label: 'Hate Speech' },
        { value: 'violence', label: 'Violence' },
        { value: 'other', label: 'Other' }
    ];    // Get track image with fallback
    const getTrackImage = () => {
        const imageUrl = track?.trackimage_url || 
                        track?.image || 
                        track?.trackImage || 
                        'https://via.placeholder.com/60x60/2a2a2a/666?text=♪';
        return imageUrl;
    };

    // Get track title with fallback
    const getTrackTitle = () => {
        return track?.title || track?.name || 'Unknown Track';
    };

    // Get track artist with fallback  
    const getTrackArtist = () => {
        return track?.artist_name || track?.artist || track?.artists?.[0]?.name || 'Unknown Artist';
    };

    // Debug track data
    console.log('ReportTrackModal - Track data:', track);    const modalContent = (
        <div className={cx('modal-overlay')} onClick={handleBackdropClick}>
            {/* Success Message Overlay */}
            {showSuccessMessage && (
                <div className={cx('success-overlay')}>
                    <div className={cx('success-message')}>
                        <div className={cx('success-icon')}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                            </svg>
                        </div>
                        <div className={cx('success-text')}>
                            <h3>Report Submitted Successfully!</h3>
                            <p>Thank you for helping keep our community safe</p>
                        </div>
                        <div className={cx('success-timer')}>
                            <div className={cx('timer-circle')}>
                                <span>{timeRemaining}</span>
                            </div>
                            <div className={cx('progress-bar')}>
                                <div 
                                    className={cx('progress-fill')}
                                    style={{ 
                                        animationDuration: `${timeRemaining}s`,
                                        animationPlayState: showSuccessMessage ? 'running' : 'paused'
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            <div 
                className={cx('modal-content', { 'with-success': showSuccessMessage })} 
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className={cx('modal-header')}>
                    <h2 className={cx('modal-title')}>Report Track</h2>
                    <button                        type="button"
                        className={cx('close-button')}
                        onClick={onClose}
                        disabled={isSubmitting || showSuccessMessage}
                        aria-label="Close modal"
                    >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>

                {/* Modal Body */}
                <div className={cx('modal-body')}>                    {/* Track Information */}
                    <div className={cx('track-info')}>
                        <div className={cx('track-image')}>
                            <img 
                                src={getTrackImage()} 
                                alt={getTrackTitle()} 
                                loading="lazy"
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/60x60/2a2a2a/666?text=♪';
                                }}
                            />
                        </div>
                        <div className={cx('track-details')}>
                            <h3 className={cx('track-title')}>
                                {getTrackTitle()}
                            </h3>
                            <p className={cx('track-artist')}>
                                {getTrackArtist()}
                            </p>
                        </div>
                    </div>

                    {/* Report Form */}
                    <form className={cx('report-form')} onSubmit={handleSubmit}>
                        {/* Reason Selection */}
                        <div className={cx('form-group')}>
                            <label className={cx('form-label')} htmlFor="reason">
                                Reason for reporting *
                            </label>
                            <select
                                id="reason"
                                className={cx('form-select', { error: errors.reason })}
                                value={formData.reason}                                onChange={(e) => handleInputChange('reason', e.target.value)}
                                disabled={isSubmitting || showSuccessMessage}
                            >
                                <option value="">Select a reason</option>
                                {reasonOptions.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            {errors.reason && (
                                <div className={cx('error-message')}>{errors.reason}</div>
                            )}
                        </div>

                        {/* Additional Details */}
                        <div className={cx('form-group')}>
                            <label className={cx('form-label')} htmlFor="details">
                                Additional details (optional)
                                <span className={cx('word-count', { 'over-limit': isOverLimit })}>
                                    {wordCount}/{maxWords} words
                                </span>
                            </label>
                            <textarea
                                id="details"
                                className={cx('form-textarea', { error: errors.additional_details })}
                                placeholder="Please provide any additional information that might help us understand this report..."
                                value={formData.additional_details}                                onChange={(e) => handleInputChange('additional_details', e.target.value)}
                                disabled={isSubmitting || showSuccessMessage}
                                rows={6}
                            />
                            {errors.additional_details && (
                                <div className={cx('error-message')}>{errors.additional_details}</div>
                            )}
                        </div>

                        {/* Submit Error */}
                        {submitError && (
                            <div className={cx('submit-error')}>
                                {submitError}
                            </div>
                        )}

                        {/* Form Actions */}
                        <div className={cx('form-actions')}>                            <button
                                type="button"
                                className={cx('cancel-button')}
                                onClick={onClose}
                                disabled={isSubmitting || showSuccessMessage}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={cx('submit-button')}
                                disabled={isSubmitting || showSuccessMessage || !formData.reason || isOverLimit}
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className={cx('loading-spinner')}>
                                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                                <path d="M8 0C3.58 0 0 3.58 0 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z" opacity="0.3"/>
                                                <path d="M14 8c0-3.31-2.69-6-6-6V0c4.42 0 8 3.58 8 8h-2z"/>
                                            </svg>
                                        </div>
                                        Submitting...
                                    </>
                                ) : (
                                    'Submit Report'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );

    // Render modal using portal
    return createPortal(modalContent, document.body);
};

export default ReportTrackModal;
