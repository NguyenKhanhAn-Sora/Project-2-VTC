import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { createPlaylist } from '../../services/api';
import { usePlaylistManager } from '../../store/PlaylistContext';
import styles from './CreatePlaylistButton.module.scss';
import classNames from 'classnames/bind';

function CreatePlaylistButton({ onSuccess, onCancel, defaultContentType = 'track', customClass = '', autoOpen = false }) {
  const cx = classNames.bind(styles);
  const { refreshPlaylists } = usePlaylistManager();
  const [showModal, setShowModal] = useState(autoOpen);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  // Function to validate playlist title (only allow letters, numbers, and spaces)
  const validateTitle = (title) => {
    const regex = /^[a-zA-Z0-9\s]*$/;
    return regex.test(title);
  };

  // Handle title input with validation
  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    
    if (newTitle === '' || validateTitle(newTitle)) {
      setTitle(newTitle);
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
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  const resetForm = () => {
    setTitle('');
    setDescription('');
    setIsPublic(true);
    setSelectedImage(null);
    setImagePreview(null);
    setError('');
    setTitleError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('Please enter a playlist title');
      return;
    }

    if (titleError) {
      setError('Please fix the playlist name error before submitting');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const response = await createPlaylist({
        title,
        description,
        is_public: isPublic,
        content_type: defaultContentType,
        favorite: false,
        playlist_image: selectedImage // Only send the selected image file, not URL
      });
        if (response.success) {
        // Trigger refresh through PlaylistManager
        refreshPlaylists(true);
        
        resetForm();
        setShowModal(false);
        
        if (onSuccess) {
          onSuccess(response.playlist);
        }
      } else {
        setError('Failed to create playlist');
      }
    } catch (err) {
      console.error('Error creating playlist:', err);
      setError('An error occurred while creating the playlist');
    } finally {
      setLoading(false);
    }
  };

  const buttonLabel = defaultContentType === 'track' ? 'Create Playlist' : 'Create Podcast Playlist';
  const contentTypeLabel = defaultContentType === 'track' ? 'playlist' : 'podcast collection';
  return (
    <div className={cx('create-playlist-container', customClass)}>
      {!autoOpen && (
        <button 
          className={cx('create-playlist-btn', defaultContentType === 'podcast' ? 'podcast-btn' : '')} 
          onClick={() => setShowModal(true)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M15.25 8a.75.75 0 01-.75.75H8.75v5.75a.75.75 0 01-1.5 0V8.75H1.5a.75.75 0 010-1.5h5.75V1.5a.75.75 0 011.5 0v5.75h5.75a.75.75 0 01.75.75z"></path>
          </svg>
          <span>{buttonLabel}</span>
        </button>      )}        {showModal && createPortal(
        <div 
          className={cx('modal-overlay')} 
          onClick={(e) => {
            console.log('Modal overlay clicked:', e.target === e.currentTarget);
            if (e.target === e.currentTarget) {
              setShowModal(false);
              if (onCancel) onCancel();
            }
          }}
          style={{
            pointerEvents: 'auto',
            zIndex: 10001
          }}
        >
          <div 
            className={cx('modal-content')}
            onClick={(e) => {
              // Prevent modal from closing when clicking inside content
              e.stopPropagation();
            }}
            style={{
              pointerEvents: 'auto',
              zIndex: 10002
            }}
          >
            <div className={cx('modal-header')}>
              <h2>{defaultContentType === 'track' ? 'Create a new playlist' : 'Create a podcast playlist'}</h2>
              <button 
                className={cx('close-btn')} 
                onClick={() => {
                  setShowModal(false);
                  if (onCancel) onCancel();
                }}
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

                <div className={cx('form-fields')}>                  <div className={cx('form-group')}>
                    <input
                      type="text"
                      value={title}
                      onChange={handleTitleChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault(); // Prevent form submission on Enter
                        }
                      }}
                      placeholder={`${contentTypeLabel} name`}
                      required
                      className={cx('title-input', titleError ? 'error' : '')}
                    />
                    {titleError && <div className={cx('field-error')}>{titleError}</div>}
                  </div>
                    <div className={cx('form-group')}>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault(); // Prevent form submission on Enter (allow Shift+Enter for new lines)
                        }
                      }}
                      placeholder="Add an optional description"
                      rows={4}
                      className={cx('description-input')}
                    />
                  </div>
                  
                  <div className={cx('form-group', 'toggle-group')}>
                    <label className={cx('toggle-label')}>
                      <span>Make {isPublic ? 'public' : 'private'}</span>
                      <div className={cx('toggle-switch')}>
                        <input
                          type="checkbox"
                          checked={isPublic}
                          onChange={(e) => setIsPublic(e.target.checked)}
                          className={cx('toggle-input')}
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
                  onClick={() => {
                    setShowModal(false);
                    if (onCancel) onCancel();
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={cx('submit-btn')} 
                  disabled={loading || !title.trim()}
                >
                  {loading ? 'Creating...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default CreatePlaylistButton;
