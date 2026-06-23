import { useEffect } from 'react';
import libraryEventSystem from '../utils/libraryEventSystem';

/**
 * Hook to easily subscribe to library events
 * @param {string|Array} eventTypes - Event type(s) to listen for
 * @param {function} callback - Callback function
 * @param {Array} deps - Dependencies array for useEffect
 */
export const useLibraryEvents = (eventTypes, callback, deps = []) => {
    useEffect(() => {
        if (!callback) return;

        const events = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
        const unsubscribeFunctions = [];

        events.forEach(eventType => {
            const unsubscribe = libraryEventSystem.subscribe(eventType, callback);
            unsubscribeFunctions.push(unsubscribe);
        });

        return () => {
            unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
        };
    }, [...deps, callback]); 
};

/**
 * Hook to listen to all album events
 * @param {function} callback - Callback function that receives (eventType, data)
 * @param {Array} deps - Dependencies array
 */
export const useAlbumLibraryEvents = (callback, deps = []) => {
    useEffect(() => {
        if (!callback) return;

        const unsubscribe = libraryEventSystem.subscribeToAlbumEvents(callback);
        return unsubscribe;
    }, [...deps, callback]); 
};

/**
 * Hook to listen to all playlist events
 * @param {function} callback - Callback function that receives (eventType, data)
 * @param {Array} deps - Dependencies array
 */
export const usePlaylistLibraryEvents = (callback, deps = []) => {
    useEffect(() => {
        if (!callback) return;

        const unsubscribe = libraryEventSystem.subscribeToPlaylistEvents(callback);
        return unsubscribe;
    }, [...deps, callback]); 
};

/**
 * Hook to manually emit library events (for testing or special cases)
 */
export const useLibraryEventEmitter = () => {
    return {
        emitAlbumSaved: (albumId, albumData) => 
            libraryEventSystem.emitAlbumSaveChange(albumId, true, albumData),
        emitAlbumUnsaved: (albumId, albumData) => 
            libraryEventSystem.emitAlbumSaveChange(albumId, false, albumData),
        emitPlaylistSaved: (playlistId, playlistType, playlistData) => 
            libraryEventSystem.emitPlaylistSaveChange(playlistId, true, playlistType, playlistData),
        emitPlaylistUnsaved: (playlistId, playlistType, playlistData) => 
            libraryEventSystem.emitPlaylistSaveChange(playlistId, false, playlistType, playlistData),
    };
};

export default {
    useLibraryEvents,
    useAlbumLibraryEvents,
    usePlaylistLibraryEvents,
    useLibraryEventEmitter
};
