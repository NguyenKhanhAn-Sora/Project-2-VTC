/**
 * Centralized Library Event System
 * Handles real-time updates for library lists when save/unsave actions occur
 */

class LibraryEventSystem {
    constructor() {
        this.listeners = new Map();
    }

    /**
     * Subscribe to library events
     * @param {string} eventType - Type of event ('album-saved', 'album-unsaved', 'playlist-saved', 'playlist-unsaved', 'artist-playlist-saved', 'artist-playlist-unsaved')
     * @param {function} callback - Function to call when event occurs
     * @returns {function} Unsubscribe function
     */
    subscribe(eventType, callback) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, new Set());
        }
        
        this.listeners.get(eventType).add(callback);
        
        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(eventType);
            if (callbacks) {
                callbacks.delete(callback);
                if (callbacks.size === 0) {
                    this.listeners.delete(eventType);
                }
            }
        };
    }

    /**
     * Emit a library event
     * @param {string} eventType - Type of event
     * @param {object} data - Event data
     */
    emit(eventType, data = {}) {
        
        const callbacks = this.listeners.get(eventType);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`❌ LibraryEventSystem: Error in callback for ${eventType}:`, error);
                }
            });
        }
    }

    /**
     * Emit album save event
     * @param {string} albumId - ID of the album
     * @param {boolean} isSaved - Whether the album is now saved
     * @param {object} albumData - Optional album data
     */
    emitAlbumSaveChange(albumId, isSaved, albumData = null) {
        const eventType = isSaved ? 'album-saved' : 'album-unsaved';
        this.emit(eventType, {
            albumId,
            isSaved,
            albumData,
            timestamp: Date.now()
        });
    }

    /**
     * Emit playlist save event
     * @param {string} playlistId - ID of the playlist
     * @param {boolean} isSaved - Whether the playlist is now saved
     * @param {string} playlistType - Type of playlist ('artist' or 'public')
     * @param {object} playlistData - Optional playlist data
     */
    emitPlaylistSaveChange(playlistId, isSaved, playlistType = 'public', playlistData = null) {
        const eventType = playlistType === 'artist' 
            ? (isSaved ? 'artist-playlist-saved' : 'artist-playlist-unsaved')
            : (isSaved ? 'playlist-saved' : 'playlist-unsaved');
            
        this.emit(eventType, {
            playlistId,
            isSaved,
            playlistType,
            playlistData,
            timestamp: Date.now()
        });
    }

    /**
     * Subscribe to all album events
     * @param {function} callback - Callback function that receives (eventType, data)
     * @returns {function} Unsubscribe function
     */
    subscribeToAlbumEvents(callback) {
        const unsubscribeFunctions = [
            this.subscribe('album-saved', (data) => callback('album-saved', data)),
            this.subscribe('album-unsaved', (data) => callback('album-unsaved', data))
        ];

        // Return combined unsubscribe function
        return () => {
            unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
        };
    }

    /**
     * Subscribe to all playlist events
     * @param {function} callback - Callback function that receives (eventType, data)
     * @returns {function} Unsubscribe function
     */
    subscribeToPlaylistEvents(callback) {
        const unsubscribeFunctions = [
            this.subscribe('playlist-saved', (data) => callback('playlist-saved', data)),
            this.subscribe('playlist-unsaved', (data) => callback('playlist-unsaved', data)),
            this.subscribe('artist-playlist-saved', (data) => callback('artist-playlist-saved', data)),
            this.subscribe('artist-playlist-unsaved', (data) => callback('artist-playlist-unsaved', data))
        ];

        // Return combined unsubscribe function
        return () => {
            unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
        };
    }

    /**
     * Clear all listeners (for cleanup)
     */
    clear() {
        this.listeners.clear();
    }

    /**
     * Get current listener count for debugging
     */
    getListenerCount() {
        let total = 0;
        this.listeners.forEach(callbacks => {
            total += callbacks.size;
        });
        return total;
    }
}

// Create singleton instance
const libraryEventSystem = new LibraryEventSystem();

export default libraryEventSystem;
