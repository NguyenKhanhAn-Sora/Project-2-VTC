import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { updatePlaylist } from '../../services/api';
import { usePlaylistManager } from '../../store/PlaylistContext';
import styles from './EditPlaylistModal.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

function EditPlaylistModal({ isOpen, onClose, playlist, onPlaylistUpdated }) {
    const { refreshPlaylists } = usePlaylistManager();
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        is_public: false
    });
    const [originalData, setOriginalData] = useState({
        title: '',
        description: '',
        is_public: false
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [titleError, setTitleError] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const fileInputRef = useRef(null);
    const modalRef = useRef(null);
    const contentRef = useRef(null);

    // Initialize form data when playlist changes
    useEffect(() => {
        if (playlist && isOpen) {
            const initialData = {
                title: playlist.title || '',
                description: playlist.description || '',
                is_public: playlist.is_public || false
            };
            setFormData(initialData);
            setOriginalData(initialData);
            setError('');
            setTitleError('');            // Set initial image preview from playlist
            // Try multiple possible property names for playlist image
            const playlistImage = playlist.playlist_image_url || 
                                  playlist.image_url || 
                                  playlist.playlist_image || 
                                  null;
            setImagePreview(playlistImage);
            setSelectedImage(null);
        }
    }, [playlist, isOpen]);

    // Handle body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            // Prevent body scroll
            const originalStyle = window.getComputedStyle(document.body);
            const originalOverflow = originalStyle.overflow;
            const originalPosition = originalStyle.position;
            const originalTop = originalStyle.top;
            const scrollY = window.scrollY;
            
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.width = '100%';
            
            return () => {
                // Restore body scroll
                document.body.style.overflow = originalOverflow;
                document.body.style.position = originalPosition;
                document.body.style.top = originalTop;
                document.body.style.width = '';
                window.scrollTo(0, scrollY);
            };
        }
    }, [isOpen]);

    // Add event listener for clicks outside the modal
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Chỉ xử lý khi modal đang mở và click vào đúng overlay (không phải nội dung)
            if (isOpen && modalRef.current && contentRef.current) {
                // Kiểm tra xem click có phải vào overlay nhưng không phải content không
                if (modalRef.current === event.target && !contentRef.current.contains(event.target)) {
                    handleClose();
                }
            }
        };

        // Thêm event listener khi component mount
        document.addEventListener('mousedown', handleClickOutside);
        
        // Cleanup event listener khi component unmount
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Check if form has been modified
    const hasChanges = () => {
        return (
            formData.title !== originalData.title ||
            formData.description !== originalData.description ||
            formData.is_public !== originalData.is_public ||
            selectedImage !== null
        );
    };

    // Function to validate playlist title (only allow letters, numbers, and spaces)
    const validateTitle = (title) => {
        const regex = /^[a-zA-Z0-9\s]*$/;
        return regex.test(title);
    };

    // Handle title input with validation
    const handleTitleChange = (e) => {
        const newTitle = e.target.value;
        
        if (newTitle === '' || validateTitle(newTitle)) {
            setFormData(prev => ({ ...prev, title: newTitle }));
            setTitleError('');
        } else {
            setTitleError('Playlist name can only contain letters, numbers, and spaces');
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                setError('Image size must be less than 5MB');
                return;
            }
            
            const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
            if (!allowedTypes.includes(file.type)) {
                setError('Please select a valid image file (JPEG, PNG, JPG, GIF)');
                return;
            }
            
            setSelectedImage(file);
            const reader = new FileReader();
            reader.onload = (e) => {
                setImagePreview(e.target.result);
            };
            reader.readAsDataURL(file);
            setError('');
        }
    };    const handleRemoveImage = () => {
        setSelectedImage(null);
        setImagePreview(playlist.playlist_image_url || playlist.playlist_image || null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.title.trim()) {
            setError('Playlist name is required');
            return;
        }

        if (!hasChanges()) {
            setError('No changes detected');
            return;
        }

        setIsLoading(true);
        setError('');        try {
            console.log('=== EditPlaylistModal handleSubmit ===');
            console.log('formData:', formData);
            console.log('selectedImage:', selectedImage);
            
            const updateData = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                is_public: formData.is_public
            };

            // Include selected image if there is one
            if (selectedImage) {
                updateData.playlist_image = selectedImage;
            }

            console.log('updateData being sent:', updateData);
            
            const response = await updatePlaylist(playlist.playlist_id, updateData);
              if (response.success) {
                // Trigger refresh through PlaylistManager
                refreshPlaylists(true);
                
                // Notify parent component
                if (onPlaylistUpdated) {
                    onPlaylistUpdated({
                        ...playlist,
                        ...updateData
                    });
                }
                
                onClose();
            } else {
                setError(response.message || 'Failed to update playlist');
            }
        } catch (error) {
            console.error('Error updating playlist:', error);
            setError('An error occurred while updating the playlist');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setError('');
        onClose();
    };    const handleDiscard = () => {
        setFormData({ ...originalData });
        setSelectedImage(null);
        setImagePreview(playlist.playlist_image_url || playlist.playlist_image || null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        setError('');
        setTitleError('');
    };

    const modalContent = (
        <div className={cx('modal-overlay')} ref={modalRef}>
            <div className={cx('modal-content')} ref={contentRef}>
                <div className={cx('modal-header')}>
                    <h2>Edit details</h2>
                    <button 
                        className={cx('close-btn')} 
                        onClick={handleClose}
                    >
                        ×
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className={cx('playlist-form')}>
                    <div className={cx('form-layout')}>
                        <div className={cx('image-section')}>
                            <div className={cx('image-upload-container')}>
                                {imagePreview ? (
                                    <div className={cx('image-preview')}>
                                        <img src={imagePreview} alt="Playlist cover" />
                                        <div className={cx('image-overlay')}>
                                            <button
                                                type="button"
                                                className={cx('change-image-btn')}
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                                    <path d="M13.5 2h-11A1.5 1.5 0 001 3.5v9A1.5 1.5 0 002.5 14h11a1.5 1.5 0 001.5-1.5v-9A1.5 1.5 0 0013.5 2zm-11 1h11a.5.5 0 01.5.5v6.06l-2.72-2.72a.75.75 0 00-1.06 0L8 8.586 5.22 5.81a.75.75 0 00-1.061 0L2 7.969V3.5a.5.5 0 01.5-.5z"/>
                                                    <circle cx="5.5" cy="5.5" r="1"/>
                                                </svg>
                                                Change photo
                                            </button>
                                            <button
                                                type="button"
                                                className={cx('remove-image-btn')}
                                                onClick={handleRemoveImage}
                                            >
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                                    <path d="M6.5 1h3a.5.5 0 01.5.5v1H6v-1a.5.5 0 01.5-.5zM11 2.5v-1A1.5 1.5 0 009.5 0h-3A1.5 1.5 0 005 1.5v1H2.5a.5.5 0 000 1h.085l.461 7.396A2 2 0 005.035 13h5.93a2 2 0 001.989-1.604L13.415 3.5h.085a.5.5 0 000-1H11z"/>
                                                </svg>
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className={cx('image-placeholder')} onClick={() => fileInputRef.current?.click()}>
                                        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                                        </svg>
                                        <div className={cx('upload-text')}>
                                            <span>Choose photo</span>
                                            <p>Must be JPEG, PNG, JPG or GIF and less than 5MB.</p>
                                        </div>
                                    </div>
                                )}
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className={cx('file-input')}
                                />
                            </div>
                        </div>

                        <div className={cx('form-fields')}>
                            <div className={cx('form-group')}>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={handleTitleChange}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                        }
                                    }}
                                    placeholder={`${playlist?.content_type === 'track' ? 'playlist' : 'podcast collection'} name`}
                                    required
                                    className={cx('title-input', titleError ? 'error' : '')}
                                    disabled={isLoading}
                                />
                                {titleError && <div className={cx('field-error')}>{titleError}</div>}
                            </div>
                            
                            <div className={cx('form-group')}>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                        }
                                    }}
                                    placeholder="Add an optional description"
                                    rows={4}
                                    className={cx('description-input')}
                                    disabled={isLoading}
                                />
                            </div>
                            
                            <div className={cx('form-group', 'toggle-group')}>
                                <label className={cx('toggle-label')}>
                                    <span>Make {formData.is_public ? 'public' : 'private'}</span>
                                    <div className={cx('toggle-switch')}>
                                        <input
                                            type="checkbox"
                                            checked={formData.is_public}
                                            onChange={(e) => setFormData(prev => ({ ...prev, is_public: e.target.checked }))}
                                            className={cx('toggle-input')}
                                            disabled={isLoading}
                                        />
                                        <div className={cx('toggle-slider')}></div>
                                    </div>
                                </label>
                            </div>
                        </div>
                    </div>
                    
                    {error && <div className={cx('error-message')}>{error}</div>}
                    
                    <div className={cx('form-actions')}>
                        <button 
                            type="button"
                            className={cx('cancel-btn')}
                            onClick={handleClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button 
                            type="button" 
                            className={cx('discard-btn', { 'disabled': !hasChanges() })} 
                            onClick={handleDiscard}
                            disabled={isLoading || !hasChanges()}
                        >
                            Discard
                        </button>
                        <button 
                            type="submit" 
                            className={cx('submit-btn')}
                            disabled={isLoading || !formData.title.trim() || !hasChanges()}
                        >
                            {isLoading ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}

export default EditPlaylistModal;
