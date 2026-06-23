import React, { useState, useRef, useEffect } from 'react';
import styles from './EditProfileModal.module.scss';

const EditProfileModal = ({ user, isOpen, onClose, onSave }) => {    const [formData, setFormData] = useState({
        display_name: user?.display_name || '',
        profile_image_url: user?.profile_image_url || ''
    });
    const [avatarFile, setAvatarFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(user?.profile_image_url || '');
    const [isLoading, setIsLoading] = useState(false);
    const [removeAvatar, setRemoveAvatar] = useState(false); // Flag to track if user wants to remove avatar
    const fileInputRef = useRef(null);    // Reset form when modal opens or user changes
    useEffect(() => {
        if (isOpen && user) {
            setFormData({
                display_name: user.display_name || '',
                profile_image_url: user.profile_image_url || ''
            });
            setPreviewUrl(user.profile_image_url || '');
            setAvatarFile(null);
            setRemoveAvatar(false);
        }
    }, [isOpen, user]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Check file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert('File size must be less than 5MB');
                return;
            }

            // Check file type
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file');
                return;
            }

            setAvatarFile(file);
            setRemoveAvatar(false); // Reset remove flag when new file is selected
            
            // Create preview URL
            const reader = new FileReader();
            reader.onload = (e) => {
                setPreviewUrl(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    };    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const submitData = {
                ...formData,
                avatarFile: avatarFile,
                removeAvatar: removeAvatar // Include remove avatar flag
            };
            
            await onSave(submitData);
            onClose();
        } catch (error) {
            console.error('Error updating profile:', error);
            alert('Failed to update profile. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };    const generateAvatar = (displayName) => {
        if (!displayName) return '?';
        // Lấy chữ cái đầu tiên của từ cuối cùng
        const words = displayName.trim().split(' ').filter(word => word.length > 0);
        if (words.length === 0) return '?';
        const lastWord = words[words.length - 1];
        return lastWord.charAt(0).toUpperCase();
    };

    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <h2>Edit Profile</h2>                    <button 
                        className={styles.closeButton} 
                        onClick={onClose}
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path 
                                d="M18 6L6 18M6 6L18 18" 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                strokeLinecap="round" 
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.avatarSection}>
                        <div className={styles.avatarPreview}>
                            {previewUrl ? (
                                <img src={previewUrl} alt="Avatar preview" />
                            ) : (
                                <div className={styles.defaultAvatar}>
                                    {generateAvatar(formData.display_name)}
                                </div>
                            )}
                        </div>
                        <div className={styles.avatarActions}>
                            <button 
                                type="button"
                                className={styles.changeAvatarBtn}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                Change Photo
                            </button>
                            {previewUrl && (                                <button 
                                    type="button"
                                    className={styles.removeAvatarBtn}
                                    onClick={() => {
                                        setAvatarFile(null);
                                        setPreviewUrl('');
                                        setRemoveAvatar(true); // Set flag to remove avatar
                                        setFormData(prev => ({
                                            ...prev,
                                            profile_image_url: ''
                                        }));
                                    }}
                                >
                                    Remove Photo
                                </button>
                            )}
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            style={{ display: 'none' }}
                        />
                    </div>                    <div className={styles.formGroup}>
                        <label htmlFor="display_name">Display Name</label>
                        <input
                            type="text"
                            id="display_name"
                            name="display_name"
                            value={formData.display_name}
                            onChange={handleInputChange}
                            required
                            maxLength={50}
                            placeholder="Enter your display name"
                        />
                    </div>

                    <div className={styles.modalFooter}>
                        <button 
                            type="button" 
                            className={styles.cancelBtn}
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className={styles.saveBtn}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Saving...' : 'Save Profile'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditProfileModal;
