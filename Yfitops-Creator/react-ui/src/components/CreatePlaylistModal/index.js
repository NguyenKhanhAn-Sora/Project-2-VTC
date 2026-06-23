import React, { useState } from 'react';
import { createPlaylist } from '../../services/api';
import styles from './CreatePlaylistModal.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

function CreatePlaylistModal({ isOpen, onClose, contentType = 'track', onPlaylistCreated }) {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        is_public: false
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.title.trim()) {
            setError('Playlist name is required');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const playlistData = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                is_public: formData.is_public,
                content_type: contentType,
                favorite: false
            };

            const response = await createPlaylist(playlistData);
            
            if (response.success) {
                // Reset form
                setFormData({
                    title: '',
                    description: '',
                    is_public: false
                });
                
                // Notify parent component
                if (onPlaylistCreated) {
                    onPlaylistCreated(response.playlist);
                }
                
                onClose();
            } else {
                setError(response.message || 'Failed to create playlist');
            }
        } catch (error) {
            console.error('Error creating playlist:', error);
            setError('An error occurred while creating the playlist');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setFormData({
            title: '',
            description: '',
            is_public: false
        });
        setError('');
        onClose();
    };

    return (
        <div className={cx('modal-overlay')} onClick={handleClose}>
            <div className={cx('modal')} onClick={(e) => e.stopPropagation()}>
                <div className={cx('modal-header')}>
                    <h2 className={cx('modal-title')}>Create playlist</h2>
                    <button className={cx('close-button')} onClick={handleClose}>
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path
                                d="M18 6L6 18M6 6l12 12"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                </div>

                <form className={cx('modal-form')} onSubmit={handleSubmit}>
                    {error && (
                        <div className={cx('error-message')}>
                            {error}
                        </div>
                    )}

                    <div className={cx('form-group')}>
                        <label htmlFor="playlist-title" className={cx('form-label')}>
                            Name
                        </label>
                        <input
                            id="playlist-title"
                            type="text"
                            className={cx('form-input')}
                            placeholder={`My ${contentType === 'track' ? 'playlist' : 'podcast playlist'} #1`}
                            value={formData.title}
                            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                            maxLength={100}
                            disabled={isLoading}
                        />
                    </div>

                    <div className={cx('form-group')}>
                        <label htmlFor="playlist-description" className={cx('form-label')}>
                            Description (optional)
                        </label>
                        <textarea
                            id="playlist-description"
                            className={cx('form-textarea')}
                            placeholder="Add an optional description"
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            rows={3}
                            maxLength={500}
                            disabled={isLoading}
                        />
                    </div>

                    <div className={cx('form-group', 'checkbox-group')}>
                        <label className={cx('checkbox-label')}>
                            <input
                                type="checkbox"
                                className={cx('checkbox-input')}
                                checked={formData.is_public}
                                onChange={(e) => setFormData(prev => ({ ...prev, is_public: e.target.checked }))}
                                disabled={isLoading}
                            />
                            <span className={cx('checkbox-text')}>Make public</span>
                        </label>
                    </div>

                    <div className={cx('modal-actions')}>
                        <button 
                            type="button" 
                            className={cx('cancel-button')} 
                            onClick={handleClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className={cx('create-button')}
                            disabled={isLoading || !formData.title.trim()}
                        >
                            {isLoading ? 'Creating...' : 'Create'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreatePlaylistModal;
