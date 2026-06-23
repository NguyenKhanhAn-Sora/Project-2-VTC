// Global cache for save status to prevent duplicate API calls
class SaveStatusCache {  constructor() {
    this.albumCache = new Map();
    this.playlistCache = new Map();
    this.pendingRequests = new Map();
    this.cacheTimeout = 5000; // Reduce to 5 seconds for faster refresh
  }
  // Get cache key
  getCacheKey(id, userId) {
    return `${id}-${userId || 'guest'}`;
  }

  // Check if cached data is still valid
  isValidCache(cacheEntry) {
    return cacheEntry && (Date.now() - cacheEntry.timestamp) < this.cacheTimeout;
  }
  // Get album save status from cache
  getAlbumStatus(albumId, userId) {
    const key = this.getCacheKey(albumId, userId);
    const cached = this.albumCache.get(key);
    return this.isValidCache(cached) ? cached : null;
  }

  // Set album save status in cache
  setAlbumStatus(albumId, userId, isSaved) {
    const key = this.getCacheKey(albumId, userId);
    this.albumCache.set(key, {
      isSaved,
      timestamp: Date.now()
    });
  }

  // Get playlist save status from cache
  getPlaylistStatus(playlistId, userId) {
    const key = this.getCacheKey(playlistId, userId);
    const cached = this.playlistCache.get(key);
    return this.isValidCache(cached) ? cached : null;
  }

  // Set playlist save status in cache
  setPlaylistStatus(playlistId, userId, isSaved) {
    const key = this.getCacheKey(playlistId, userId);
    this.playlistCache.set(key, {
      isSaved,
      timestamp: Date.now()
    });
  }

  // Check if there's a pending request
  hasPendingRequest(type, id) {
    const key = `${type}-${id}`;
    return this.pendingRequests.has(key);
  }

  // Set pending request
  setPendingRequest(type, id, promise) {
    const key = `${type}-${id}`;
    this.pendingRequests.set(key, promise);
    
    // Auto-cleanup after request completes
    promise.finally(() => {
      this.pendingRequests.delete(key);
    });
    
    return promise;
  }
  // Clear cache for specific user
  clearUserCache(userId) {
    // Clear album cache for user
    for (const [key, value] of this.albumCache.entries()) {
      if (key.endsWith(`-${userId}`)) {
        this.albumCache.delete(key);
      }
    }
    
    // Clear playlist cache for user
    for (const [key, value] of this.playlistCache.entries()) {
      if (key.endsWith(`-${userId}`)) {
        this.playlistCache.delete(key);
      }
    }
    
  }

  // Debug: Get cache stats
  getCacheStats() {
    return {
      albumCache: this.albumCache.size,
      playlistCache: this.playlistCache.size,
      pendingRequests: this.pendingRequests.size
    };
  }
  // Clear all cache
  clearAll() {
    this.albumCache.clear();
    this.playlistCache.clear();
    this.pendingRequests.clear();
  }

  // Force clear specific item cache
  clearItemCache(type, id, userId) {
    const key = this.getCacheKey(id, userId);
    if (type === 'album') {
      this.albumCache.delete(key);
    } else if (type === 'playlist') {
      this.playlistCache.delete(key);
    }
  }
}

// Export singleton instance
export const saveStatusCache = new SaveStatusCache();

// Clear cache when user logs out
if (typeof window !== 'undefined') {
  window.addEventListener('userLoggedOut', () => {
    saveStatusCache.clearAll();
  });
  
  // Clear cache when user logs in with different account
  window.addEventListener('userLoggedIn', () => {
    saveStatusCache.clearAll();
  });
  
  // Debug helper - expose cache to window for debugging
  window.saveStatusCache = saveStatusCache;
}
