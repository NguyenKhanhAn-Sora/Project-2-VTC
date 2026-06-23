// This file contains the fixes for the artist information display in queue sections.
// Apply these updates to the respective files.

// For AudioContext.js - addToQueue function:
const addToQueue = async (track, type = 'track') => {
    // Process artist information to ensure it's correctly formatted
    let artists = null;
    if (track.artists && Array.isArray(track.artists)) {
        artists = track.artists;
    } else if (track.artist_name) {
        // If artist_name contains commas, split into multiple artist objects
        if (track.artist_name.includes(',')) {
            artists = track.artist_name.split(',').map(name => ({ name: name.trim() }));
        } else {
            artists = [{ name: track.artist_name }];
        }
    } else if (track.publisher_name) {
        artists = [{ name: track.publisher_name }];
    }

    // Ensure artist_name is always present with proper format
    const artist_name = track.artist_name || 
                       (artists && artists.length > 0 ? 
                         artists.map(a => a.name).join(', ') : 
                         'Unknown Artist');

    // Ensure track has all necessary properties
    const queueItem = {
        ...track,
        content_type: type,
        type: type,
        track_id: track.track_id || track.id,
        artists: artists || [{ name: 'Unknown Artist' }],
        artist_name: artist_name
    };
    
    // Update local state first for immediate UI response
    setQueue(prevQueue => [...prevQueue, queueItem]);
    
    // Rest of the function remains unchanged
};

// For AudioContext.js - queue loading from backend:
const loadQueueCode = `
const response = await QueueService.getQueue();
if (response.status === 'success' && Array.isArray(response.data)) {
    // Process each queue item to ensure it has proper artist information
    const processedQueue = response.data.map(item => {
        // Set content type if not present
        const contentType = item.content_type || 
                         (item.podcast_id ? 'podcast' : 'track');
        
        // Process artist information
        let artists = null;
        if (item.artists && Array.isArray(item.artists)) {
            artists = item.artists;
        } else if (item.artist_name) {
            if (item.artist_name.includes(',')) {
                artists = item.artist_name.split(',').map(name => ({ name: name.trim() }));
            } else {
                artists = [{ name: item.artist_name }];
            }
        } else if (item.publisher_name) {
            artists = [{ name: item.publisher_name }];
        }
        
        // Ensure artist_name is always present with proper format
        const artist_name = item.artist_name || 
                          (artists && artists.length > 0 ? 
                            artists.map(a => a.name).join(', ') : 
                            'Unknown Artist');
        
        return {
            ...item,
            content_type: contentType,
            artists: artists || [{ name: 'Unknown Artist' }],
            artist_name: artist_name
        };
    });
    
    setQueue(processedQueue);
} else {
    console.warn('Failed to load queue or queue is empty:', response);
}`;

// For Aside/index.js - safeQueue implementation:
const safeQueueCode = `
const safeQueue = useMemo(() => {
    if (!Array.isArray(queue)) return [];
    
    return queue.filter(track => isValidTrack(track)).map(track => {
        const processedTrack = { ...track };
        
        if (!processedTrack.content_type) {
            processedTrack.content_type = processedTrack.podcast_id ? 'podcast' : 'track';
        }
        
        if (!processedTrack.artist_name || processedTrack.artist_name === 'Unknown Artist') {
            if (processedTrack.artists && Array.isArray(processedTrack.artists) && processedTrack.artists.length > 0) {
                processedTrack.artist_name = processedTrack.artists.map(artist => artist.name).join(', ');
            } else if (processedTrack.publisher_name) {
                processedTrack.artist_name = processedTrack.publisher_name;
            }
        }
        
        if (!processedTrack.artists || !Array.isArray(processedTrack.artists) || processedTrack.artists.length === 0) {
            if (processedTrack.artist_name) {
                if (processedTrack.artist_name.includes(',')) {
                    processedTrack.artists = processedTrack.artist_name.split(',').map(name => ({ name: name.trim() }));
                } else {
                    processedTrack.artists = [{ name: processedTrack.artist_name }];
                }
            } else {
                processedTrack.artists = [{ name: 'Unknown Artist' }];
                processedTrack.artist_name = 'Unknown Artist';
            }
        }
        
        return processedTrack;
    });
}, [queue, isValidTrack]);`;

// For Aside/index.js - getArtistDisplay function:
const getArtistDisplayCode = `
const getArtistDisplay = useCallback((track) => {
    if (!track) return 'Unknown Artist';
    
    try {
        // First priority: Use artist_name field (this matches the Home page behavior)
        if (track.artist_name) {
            return track.artist_name; // This should be a comma-separated string from the backend
        }
        
        // Second priority: Process an array of artist objects if available
        if (track.artists) {
            if (Array.isArray(track.artists) && track.artists.length > 0) {
                return track.artists.map(artist => artist.name).join(', ');
            }
            if (typeof track.artists === 'string') {
                return track.artists; // Handle case where artists is a string
            }
        }
        
        // For podcasts, use publisher name
        if (track.content_type === 'podcast' || track.podcast_id) {
            return track.publisher_name || 'Unknown Publisher';
        }
        
        // Default fallback
        return 'Unknown Artist';
    } catch (error) {
        console.error('Error displaying artist:', error);
        return 'Unknown Artist';
    }
}, []);`;
