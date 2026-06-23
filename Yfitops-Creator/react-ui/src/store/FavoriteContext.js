import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

const FavoriteContext = createContext();

export const FavoriteProvider = ({ children }) => {
    // Cache favorite status to avoid redundant API calls
    const favoriteCache = useRef(new Map());
    const [, forceUpdate] = useState({});
    
    // Debounce events to prevent excessive dispatching
    const eventDebounceTimeout = useRef(null);

    // Optimized cache key generation
    const getCacheKey = useCallback((contentId, contentType) => {
        return `${contentType}_${contentId}`;
    }, []);

    // Get favorite status from cache
    const getFavoriteStatus = useCallback((contentId, contentType) => {
        if (!contentId || !contentType) return false;
        const key = getCacheKey(contentId, contentType);
        return favoriteCache.current.get(key) || false;
    }, [getCacheKey]);

    // Set favorite status in cache (with debounced events)
    const setFavoriteStatus = useCallback((contentId, contentType, status) => {
        if (!contentId || !contentType) return;
        
        const key = getCacheKey(contentId, contentType);
        const currentStatus = favoriteCache.current.get(key);
        
        // Only update if status actually changed
        if (currentStatus !== status) {
            favoriteCache.current.set(key, status);
            
            // Debounce event dispatching
            if (eventDebounceTimeout.current) {
                clearTimeout(eventDebounceTimeout.current);
            }
            
            eventDebounceTimeout.current = setTimeout(() => {
                // Dispatch event for real-time sync
                window.dispatchEvent(new CustomEvent('favoriteStatusChanged', {
                    detail: {
                        contentId,
                        contentType,
                        isFavorited: status,
                        action: status ? 'add' : 'remove',
                        source: 'cache-update'
                    }
                }));
                eventDebounceTimeout.current = null;
            }, 100);
            
            // Force components to re-render if needed
            forceUpdate({});
        }
    }, [getCacheKey]);

    // Batch update multiple favorites (for performance)
    const batchUpdateFavorites = useCallback((updates) => {
        let hasChanges = false;
        
        updates.forEach(({ contentId, contentType, status }) => {
            if (contentId && contentType) {
                const key = getCacheKey(contentId, contentType);
                favoriteCache.current.set(key, status);
                hasChanges = true;
            }
        });

        if (hasChanges) {
            // Dispatch batch update event
            window.dispatchEvent(new CustomEvent('favoritesBatchUpdated', {
                detail: { updates }
            }));
            forceUpdate({});
        }
    }, [getCacheKey]);    // Clear cache (useful for logout or data refresh)
    const clearFavoriteCache = useCallback(() => {
        favoriteCache.current.clear();
        if (eventDebounceTimeout.current) {
            clearTimeout(eventDebounceTimeout.current);
            eventDebounceTimeout.current = null;
        }
        forceUpdate({});
    }, []);

    // Check if cache has data for an item
    const hasCachedStatus = useCallback((contentId, contentType) => {
        if (!contentId || !contentType) return false;
        const key = getCacheKey(contentId, contentType);
        return favoriteCache.current.has(key);
    }, [getCacheKey]);

    const value = {
        getFavoriteStatus,
        setFavoriteStatus,
        batchUpdateFavorites,
        clearFavoriteCache,
        hasCachedStatus
    };

    return (
        <FavoriteContext.Provider value={value}>
            {children}
        </FavoriteContext.Provider>
    );
};

export const useFavoriteContext = () => {
    const context = useContext(FavoriteContext);
    if (!context) {
        throw new Error('useFavoriteContext must be used within a FavoriteProvider');
    }
    return context;
};
