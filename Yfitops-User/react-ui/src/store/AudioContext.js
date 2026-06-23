import { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { Howl } from 'howler';
import { PlaybackService } from '../services/PlaybackService';
import { QueueService } from '../services/QueueService';
import { getArtistTopTracks, getRecommendations, getAllTracks } from '../services/api';

const AudioContext = createContext();

export function AudioProvider({ children }) {
    const [currentTrack, setCurrentTrack] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [volume, setVolume] = useState(0.5);    
    const [repeatMode, setRepeatMode] = useState(0); 
    const [isShuffleOn, setIsShuffleOn] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const [trackType, setTrackType] = useState(null);
    const [playbackRate, setPlaybackRateState] = useState(1.0);    const [queue, setQueue] = useState([]);
    const [previousQueue, setPreviousQueue] = useState([]); 
    const [queueHistory, setQueueHistory] = useState([]);
    const [isAddingToQueue, setIsAddingToQueue] = useState(false);
    const [savedPosition, setSavedPosition] = useState(0);
    const [userSeekPosition, setUserSeekPosition] = useState(null);
    
    // Auto-add related tracks state
    const [isAutoAddingTracks, setIsAutoAddingTracks] = useState(false);
    const [autoAddEnabled, setAutoAddEnabled] = useState(true); // Allow users to disable auto-add
    
    const [isShuffling, setIsShuffling] = useState(false);
    const [shuffleAnimationCallbacks, setShuffleAnimationCallbacks] = useState([]);
      
    const [sessionHistory, setSessionHistory] = useState([]); 
    const [persistentHistory, setPersistentHistory] = useState([]); 
    const [currentSessionId, setCurrentSessionId] = useState(null);
    
    
    const [userDataReady, setUserDataReady] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);    const soundRef = useRef(null);
    const seekBarIntervalRef = useRef(null);
    const trackEndHandledRef = useRef(false); 
    const repeatModeRef = useRef(0); 
    const playNextInProgressRef = useRef(false); // Prevent multiple simultaneous playNextFromQueue calls 
    const autoAddInProgressRef = useRef(false); // Prevent multiple simultaneous auto-add operations 
    
    
    const playTrackingRef = useRef({
        startPlayTime: null,          
        pausedAt: null,               
        cumulativePlayTime: 0,         
        trackSaved: false,             
        currentTrackData: null,       
        currentContentType: null       
    });    

    const generateSessionId = () => {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    };

    const initializeSession = () => {
        if (!currentSessionId) {
            const newSessionId = generateSessionId();
            setCurrentSessionId(newSessionId);
            return newSessionId;
        }
        return currentSessionId;
    };

    const resetPlayTracking = (track, type) => {
        playTrackingRef.current = {
            startPlayTime: null,
            pausedAt: null,
            cumulativePlayTime: 0,
            trackSaved: false,
            currentTrackData: track,
            currentContentType: type
        };
    };

    
    const startPlayTracking = () => {
        if (playTrackingRef.current.pausedAt !== null) {
            playTrackingRef.current.pausedAt = null;
        }
        if (playTrackingRef.current.startPlayTime === null) {
            playTrackingRef.current.startPlayTime = Date.now();
        }
    };

    
    const pausePlayTracking = () => {
        if (playTrackingRef.current.startPlayTime !== null && playTrackingRef.current.pausedAt === null) {
            const now = Date.now();
            const elapsed = (now - playTrackingRef.current.startPlayTime) / 1000; 
            
            
            playTrackingRef.current.cumulativePlayTime += elapsed;
            playTrackingRef.current.pausedAt = now;
            playTrackingRef.current.startPlayTime = null;
            
            
            
            checkAndSaveRecentlyPlayed();
        }
    };
    
    
    const checkAndSaveRecentlyPlayed = () => {
        const tracking = playTrackingRef.current;
        
        if (tracking.trackSaved) return;
        
        let totalPlayTime = tracking.cumulativePlayTime;
        
        if (tracking.startPlayTime !== null) {
            totalPlayTime += (Date.now() - tracking.startPlayTime) / 1000;
        }
        
        if (totalPlayTime >= 30 && !tracking.trackSaved && tracking.currentTrackData) {
            
            
            saveToRecentlyPlayed(
                tracking.currentTrackData,
                tracking.currentContentType
            );
            
            
            tracking.trackSaved = true;
        }
    };    useEffect(() => {
        return () => {
            if (soundRef.current) {
                soundRef.current.unload();
            }
            if (seekBarIntervalRef.current) {
                clearInterval(seekBarIntervalRef.current);
            }
        };
    }, []);

    useEffect(() => {
        const checkUserDataAvailability = () => {
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('user');
            
            if (token && user) {
                setUserDataReady(true);
            } else {
                setUserDataReady(false);
            }
            setIsInitialized(true);
        };

        checkUserDataAvailability();

        const handleStorageChange = (event) => {
            if (event.key === 'token' || event.key === 'user' || event.key === null) {
                checkUserDataAvailability();
            }
        };

        const handleAuthStateChange = () => {
            checkUserDataAvailability();
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('userLoggedIn', handleAuthStateChange);
        window.addEventListener('userLoggedOut', handleAuthStateChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('userLoggedIn', handleAuthStateChange);
            window.removeEventListener('userLoggedOut', handleAuthStateChange);
        };
    }, []);
    
    useEffect(() => {
        
        if (!isInitialized) return;

        const loadPlaybackState = async () => {
            try {
                if (!userDataReady) {
                    setVolume(0.5);
                    setRepeatMode(0);
                    setIsShuffleOn(false);
                    setPlaybackRateState(1.0);
                    return;
                }
                
                const response = await PlaybackService.getPlaybackState();
                if (response.status === 'success' && response.data) {
                    const { current_track, current_position_ms, repeat_mode, shuffle_mode, volume_percent, content_type } = response.data;

                    
                    if (repeat_mode !== undefined) setRepeatMode(repeat_mode);
                    if (shuffle_mode !== undefined) setIsShuffleOn(shuffle_mode);
                    if (volume_percent !== undefined) setVolume(volume_percent / 100); 
                    if (content_type !== undefined) setTrackType(content_type);                    if (current_track) {
                        setCurrentTrack(current_track);
                        setSavedPosition(current_position_ms / 1000);
                        setCurrentTime(current_position_ms / 1000);
                        
                        
                        if (content_type !== undefined) setTrackType(content_type);
                        
                        
                        if (current_track.audio_url) {
                            const actualVolume = volume_percent !== undefined ? volume_percent / 100 : volume;
                            createSoundInstance(current_track, current_position_ms / 1000, content_type, actualVolume);
                        }

                    }
                } else {
                    setVolume(0.5);
                    setRepeatMode(0);
                    setIsShuffleOn(false);
                    setPlaybackRateState(1.0);
                }
            } catch (error) {
                console.error('Error loading user playback state from API:', error);
                
                setVolume(0.5);
                setRepeatMode(0);
                setIsShuffleOn(false);
        setPlaybackRateState(1.0);
            }
        };

        loadPlaybackState();
    }, [isInitialized, userDataReady]);    
    useEffect(() => {
        if (!isInitialized) return;
        
        if (userDataReady) {
            loadPersistentHistory();
        }
    }, [isInitialized, userDataReady]);

    
    useEffect(() => {
        repeatModeRef.current = repeatMode;
    }, [repeatMode]);

    useEffect(() => {
        const savePlaybackState = async () => {
            try {
                if (currentTrack) {
                    const currentPositionMs = Math.round(currentTime * 1000); 
                    const trackId = trackType === 'podcast' ? currentTrack.podcast_id : currentTrack.track_id;                    
                    const result = await PlaybackService.savePlaybackState({
                        isPlaying,
                        currentTrackId: trackId,
                        currentPositionMs,
                        repeatMode,
                        shuffleMode: isShuffleOn,
                        contentType: trackType,
                        volumePercent: Math.round(volume * 100)
                    });
                    
                    if (result.status === 'error') {
                        console.warn('Failed to save playback state:', result.message);
                    }
                }
            } 
            
            catch (error) {
                console.error('Error saving user playback state:', error);
            }
        };

        const debounceTimeout = setTimeout(() => {
            savePlaybackState();
        }, 1000);

        return () => clearTimeout(debounceTimeout);    
    }, [currentTrack, isPlaying, currentTime, volume, repeatMode, isShuffleOn, playbackRate]);    
      
    const saveToRecentlyPlayed = async (track, type) => {
        try {
            if (!track) {
                console.error('Cannot save to recently played: Track is null or undefined');
                return;
            }

            let contentId;
            let contentType = type;

            if (type === 'track') {
                contentId = track.track_id || track.id;
                if (!contentId) {
                    console.error('Invalid track: Missing track_id', track);
                    return;
                }
            } else if (type === 'podcast') {
                contentId = track.podcast_id;
                if (!contentId) {
                    console.error('Invalid podcast: Missing podcast_id', track);
                    return;
                }
            } else {
                console.error('Invalid content type:', type);
                return;
            }            try {
                const result = await PlaybackService.saveRecentlyPlayed(contentId, contentType, {
                    volumePercent: Math.round(volume * 100)
                });
                
                
                if (result && result.status === 'success') {
                    window.dispatchEvent(new CustomEvent('recentlyPlayedUpdated', {
                        detail: { contentId, contentType }
                    }));
                }
            } catch (apiError) {
                console.error('Exception during API call to save recently played:', apiError);
            }
        } catch (error) {
            console.error('Error saving to recently played:', error);
        }
    };        const play = (track, type = 'track', fromQueue = false, fromPrevious = false) => {
        if (!track || !track.audio_url) {
            console.error('Cannot play: Invalid track or missing audio URL', track);
            return;
        }
        
        if (track) {
            if (!track.content_type) {
                track.content_type = type === 'podcast' || track.podcast_id ? 'podcast' : 'track';
            }
            
            if (track.content_type === 'track') {
                if (!track.artists || !Array.isArray(track.artists) || track.artists.length === 0) {
                    if (track.artist_name) {
                        if (typeof track.artist_name === 'string' && track.artist_name.includes(',')) {
                            track.artists = track.artist_name.split(',').map(name => ({ name: name.trim() }));
                        } else {
                            track.artists = [{ name: track.artist_name }];
                        }
                    } else {
                        track.artists = [{ name: 'Unknown Artist' }];
                    }
                }
            } 
            else if (track.content_type === 'podcast') {
                if (!track.publisher_name) {
                    track.publisher_name = 'Unknown Publisher';
                }
                track.artists = [{ name: track.publisher_name }];
            }
            
            else if (!track.artists) {
                track.artists = [{ name: track.artist_name || 'Unknown Artist' }];
            }
        }

        
        const isCurrentTrack = () => {
            if (!currentTrack) return false;
            
            
            const currentType = currentTrack.podcast_id ? 'podcast' : 'track';
            if (currentType !== type) return false;
            
            
            if (type === 'podcast') {
                return currentTrack.podcast_id === track.podcast_id;
            } else {
                return currentTrack.track_id === track.id || currentTrack.track_id === track.track_id;
            }
        };     
        if (isCurrentTrack() && !fromQueue && !fromPrevious) {
            if (!isPlaying) {
                soundRef.current.play();
                
                startPlayTracking();
            } else {
                soundRef.current.pause();
                
                pausePlayTracking();
            }
            return;
        }        
        if (soundRef.current) {
            try {
                
                if (currentTrack) {
                    const currentPositionMs = Math.round(soundRef.current.seek() * 1000);
                    let contentId = trackType === 'podcast' ? currentTrack.podcast_id : currentTrack.track_id;
                    
                    
                    pausePlayTracking();
                    
                    PlaybackService.savePlaybackState({
                        isPlaying: false,
                        currentTrackId: contentId,
                        currentPositionMs,
                        repeatMode,
                        shuffleMode: isShuffleOn,
                        contentType: trackType,
                        volumePercent: Math.round(volume * 100)
                    });
                }
                
                
                soundRef.current.unload();
            } catch (error) {
                console.error('Error during sound cleanup:', error);
            }
            
            soundRef.current = null; 
            
            if (seekBarIntervalRef.current) {
                clearInterval(seekBarIntervalRef.current);
                seekBarIntervalRef.current = null;
            }
        }        
        const contentType = type === 'podcast' || track.podcast_id ? 'podcast' : 'track';
        
        
        if (currentTrack && !fromPrevious) {
            addToSessionHistory(currentTrack, trackType);
        } else if (fromPrevious) {
        }
        
        
        resetPlayTracking(track, contentType);
        
        
        track.content_type = contentType;        
        
        setCurrentTime(0);
        setUserSeekPosition(null);
        
        
        const shouldResetPosition = !fromQueue && repeatMode !== 2;
        let effectiveSavedPosition = savedPosition;
        
        
        
        if (shouldResetPosition) {
            setSavedPosition(0);
            effectiveSavedPosition = 0; 
        }        
        const sound = new Howl({
            src: [track.audio_url],
            html5: true,
            volume: volume, // Use current volume state
            rate: playbackRate,
            loop: false, 
            format: ['mp3'],            
            onload: () => {
                setDuration(sound.duration());
                setIsLoaded(true);
                
                // Ensure volume is set correctly after load
                sound.volume(volume);
                
                // Handle saved position
                if (effectiveSavedPosition > 0 && !fromQueue) {
                    sound.seek(effectiveSavedPosition);
                    setCurrentTime(effectiveSavedPosition);
                    setSavedPosition(0);
                } else {
                    return;
                }
            },
            onloaderror: (id, error) => {
                console.error('Error loading audio:', error);
                if (track.fallback_url) {
                    sound.src = track.fallback_url;
                    sound.load();
                }
            },            onplay: () => {
                setIsPlaying(true);
                
                // Ensure volume is correct when playing
                sound.volume(volume);
                
                startPlayTracking();
                updateSeekBarInterval();
                
                const contentId = contentType === 'podcast' ? track.podcast_id : track.track_id;
                  
                const sessionId = initializeSession(); 
                try {
                    PlaybackService.addToPlaybackHistory(contentId, contentType, sessionId);
                } catch (error) {
                    console.error('Error saving to playback history:', error);
                }
                
                try {
                    PlaybackService.savePlaybackState({
                        isPlaying: true,
                        currentTrackId: contentId,
                        currentPositionMs: Math.round(sound.seek() * 1000),
                        repeatMode,
                        shuffleMode: isShuffleOn,
                        contentType: contentType,
                        volumePercent: Math.round(volume * 100)
                    });
                } catch (error) {
                    console.error('Error saving playback state on play:', error);
                }
            },            
            onpause: () => {
                setIsPlaying(false);
                
                pausePlayTracking();
                
                if (seekBarIntervalRef.current) {
                    clearInterval(seekBarIntervalRef.current);
                }
                
                
                const currentPos = sound.seek();
                setSavedPosition(currentPos);
                setCurrentTime(currentPos);
                
                try {
                    const currentPositionMs = Math.round(currentPos * 1000);
                    const contentId = contentType === 'podcast' ? track.podcast_id : track.track_id;
                    
                    PlaybackService.savePlaybackState({
                        isPlaying: false,
                        currentTrackId: contentId,
                        currentPositionMs,
                        repeatMode,
                        shuffleMode: isShuffleOn,
                        contentType: contentType,
                        volumePercent: Math.round(volume * 100)
                    });
                } catch (error) {
                    console.error('Error saving state on pause:', error);
                }
            },            onstop: () => {
                setIsPlaying(false);
                setCurrentTime(0);
                
                pausePlayTracking();
                
                if (seekBarIntervalRef.current) {
                    clearInterval(seekBarIntervalRef.current);
                }
            },
            
            onend: () => {
                console.log('🎵 Howl onend triggered');
                console.log(`🔄 Current repeat mode: ${repeatModeRef.current}`);
                console.log(`🚩 Track end handled flag: ${trackEndHandledRef.current}`);
                
                // Prevent multiple triggers
                if (trackEndHandledRef.current) {
                    console.log('⚠️ Track end already handled, ignoring');
                    return;
                }
                
                // Ensure this is still the active sound instance
                if (sound !== soundRef.current) {
                    console.log('⚠️ Sound instance mismatch, ignoring end event');
                    return;
                }
                
                // Mark as handled to prevent re-entry IMMEDIATELY
                trackEndHandledRef.current = true;
                
                // Handle track end with delay to avoid conflicts with state updates
                setTimeout(() => {
                    handleTrackEnd(track, contentType);
                }, 100);
            },
            
            onseek: () => {
                setCurrentTime(sound.seek());
            }
        });        soundRef.current = sound;
        setCurrentTrack(track);
        setTrackType(contentType);        // Reset track end flag for new track
        trackEndHandledRef.current = false;
        
        // Start playing the sound
        sound.play();
        
        console.log(`🎵 Started playing: ${track.title || track.name || 'Unknown'} (${contentType})`);
    };
      const updateSeekBarInterval = () => {
        
        if (seekBarIntervalRef.current) {
            clearInterval(seekBarIntervalRef.current);
            seekBarIntervalRef.current = null;
        }

        let lastSaveTime = Date.now();
          
        seekBarIntervalRef.current = setInterval(() => {
            if (soundRef.current && !soundRef.current.seeking) {
                const now = Date.now();
                const currentPos = soundRef.current.seek();
                setCurrentTime(currentPos);
                  
                
                const dur = soundRef.current.duration();
                if (dur && dur !== duration) {
                    setDuration(dur);
                }
                
                  // Check if track is near end (within 0.3 seconds) and handle end
                // If onend event doesn't trigger, this will serve as backup
                if (dur && currentPos >= (dur - 0.3) && isPlaying && !trackEndHandledRef.current) {
                    console.log('⏰ Track very close to end detected in seek bar interval');
                    
                    // If we're very close to the end and onend hasn't triggered yet, 
                    // manually trigger track end handling as backup
                    if (currentPos >= (dur - 0.1)) {
                        console.log('🚨 Manually triggering track end as backup');
                        trackEndHandledRef.current = true;
                        
                        // Use setTimeout to avoid conflicts with potential onend event
                        setTimeout(() => {
                            const track = currentTrack;
                            const type = trackType;
                            handleTrackEnd(track, type);
                        }, 200);
                    }
                }

                
                if (now - lastSaveTime >= 5000) { 
                    
                    const contentId = trackType === 'podcast' ? currentTrack?.podcast_id : currentTrack?.track_id;
                    if (contentId && currentTrack) {
                        const currentPositionMs = Math.round(currentPos * 1000);
                        PlaybackService.savePlaybackState({
                            isPlaying,
                            currentTrackId: contentId,
                            currentPositionMs,
                            repeatMode,
                            shuffleMode: isShuffleOn,
                            contentType: trackType,
                            volumePercent: Math.round(volume * 100)
                        }).catch(error => {
                            console.error('Error saving periodic playback state:', error);
                        });
                        
                        lastSaveTime = now; 
                    }
                }                checkAndSaveRecentlyPlayed();
            }
        }, 1000); 
    };
        
    const togglePlay = () => {
        if (!soundRef.current) {
            console.error('No sound instance available for togglePlay');
            return;
        }

        if (isPlaying) {
            soundRef.current.pause();
            
            pausePlayTracking();
            
            if (seekBarIntervalRef.current) {
                clearInterval(seekBarIntervalRef.current);
                seekBarIntervalRef.current = null;
            }
        } else {
            
            if (userSeekPosition !== null) {
                soundRef.current.seek(userSeekPosition);
                setCurrentTime(userSeekPosition);
                setUserSeekPosition(null); 
            } else if (savedPosition > 0) {
                soundRef.current.seek(savedPosition);
                setCurrentTime(savedPosition);
            }
            
            soundRef.current.play();
            
            startPlayTracking();
            
            updateSeekBarInterval();
        }
    };

    
    const seek = (position) => {
        if (!soundRef.current) return;
        
        
        if (isPlaying) {
            
            pausePlayTracking();
            
            startPlayTracking();
        }
        
        
        setUserSeekPosition(position);
        
        soundRef.current.seek(position);
        setCurrentTime(position);

        
        if (isPlaying) {
            updateSeekBarInterval();
        }
    };

    const setNewVolume = (value) => {
        if (!soundRef.current) return;
        
        
        const normalizedValue = Math.max(0, Math.min(1, value));
        soundRef.current.volume(normalizedValue);
        setVolume(normalizedValue);

        

        
        if (currentTrack) {
            PlaybackService.savePlaybackState({
                isPlaying,
                currentTrackId: currentTrack.track_id || currentTrack.podcast_id,
                currentPositionMs: Math.round(soundRef.current.seek() * 1000),
                repeatMode,
                shuffleMode: isShuffleOn ? 1 : 0,
                contentType: currentTrack.podcast_id ? 'podcast' : 'track',
                volumePercent: Math.round(normalizedValue * 100)
            }).catch(error => console.error('Error saving playback state:', error));
        }
    };    
    
    const cycleRepeatMode = () => {
        
        const newMode = (repeatMode + 1) % 3; 
        
        setRepeatMode(newMode);
        repeatModeRef.current = newMode; 

        
        if (soundRef.current) {
            soundRef.current.loop(false);
        }
        
        
        const modeNames = ['Normal', 'Loop Queue', 'Loop Track'];
    };
    
    const toggleShuffle = async () => {
        try {
            const newShuffleState = !isShuffleOn;
            
            
            const oldQueue = [...queue];
            
            
            setIsShuffling(true);
            
            
            const response = await QueueService.toggleShuffle(newShuffleState);
            
            if (response.status === 'success') {
                setIsShuffleOn(newShuffleState);
                
                
                const queueResponse = await QueueService.getQueue();
                if (queueResponse.status === 'success' && Array.isArray(queueResponse.data)) {
                    const processedQueue = queueResponse.data
                        .map(item => {
                            
                            const contentType = item.content_type || 
                                             (item.podcast_id ? 'podcast' : 'track');
                            
                            
                            let artists = null;
                            if (item.artists && Array.isArray(item.artists)) {
                                artists = item.artists;
                            } else if (item.artist_name) {
                                if (item.artist_name.includes(',')) {
                                    artists = item.artist_name.split(',').map(name => ({ name: name.trim() }));
                                } else {
                                    artists = [{ name: item.artist_name }];
                                }
                            }
                            
                            return {
                                ...item,
                                content_type: contentType,
                                artists: artists
                            };
                        })
                        .filter(item => item && (item.track_id || item.podcast_id));
                    
                    
                    setPreviousQueue(oldQueue);
                    
                    
                    if (oldQueue.length > 0 && processedQueue.length > 0) {
                        
                        shuffleAnimationCallbacks.forEach(callback => {
                            if (typeof callback === 'function') {
                                callback(oldQueue, processedQueue);
                            }
                        });
                    }
                    
                    setQueue(processedQueue);
                    
                    
                    setTimeout(() => {
                        setIsShuffling(false);
                    }, 800);
                }
                
            } else {
                console.error('Failed to toggle shuffle:', response.message);
                setIsShuffling(false);
            }
        } catch (error) {
            console.error('Error toggling shuffle:', error);
            setIsShuffling(false);
        }
    };    
    const registerShuffleAnimationCallback = useCallback((callback) => {
        setShuffleAnimationCallbacks(prev => {
            if (!prev.includes(callback)) {
                return [...prev, callback];
            }
            return prev;
        });
    }, []);

    
    const unregisterShuffleAnimationCallback = useCallback((callback) => {
        setShuffleAnimationCallbacks(prev => prev.filter(cb => cb !== callback));
    }, []);    
    const skipForward = () => {
        if (!soundRef.current) {
            console.error('No sound instance available for skipForward');
            return;
        }
        
        const currentPosition = soundRef.current.seek();
        const newPosition = Math.min(currentPosition + 10, duration);
        
        soundRef.current.seek(newPosition);
        setCurrentTime(newPosition);
        
        
        if (!isPlaying) {
            setSavedPosition(newPosition);
            setUserSeekPosition(newPosition);
        }
    };

    
    const skipBackward = () => {
        if (!soundRef.current) {
            console.error('No sound instance available for skipBackward');
            return;
        }
        
        const currentPosition = soundRef.current.seek();
        const newPosition = Math.max(currentPosition - 10, 0);
        
        soundRef.current.seek(newPosition);
        setCurrentTime(newPosition);
        
        
        if (!isPlaying) {
            setSavedPosition(newPosition);
            setUserSeekPosition(newPosition);
        }
    };
    const rewindToStart = () => {
        if (!soundRef.current) return;
        soundRef.current.seek(0);
        setCurrentTime(0);
        
        
        if (!isPlaying) {
            setSavedPosition(0);
            setUserSeekPosition(0);
        }
    };    
    const skipToEnd = () => {
        
        if (!soundRef.current) {
            console.error('No sound instance available for skipToEnd');
            return;
        }
        
        
        trackEndHandledRef.current = true;
        
        
        soundRef.current.stop();
        
        
        if (playNextFromQueue()) {
            return;
        }
        
        
        playNextTrack();
    };
    
    const setPlaybackRate = (rate) => {
        if (!soundRef.current) return;
        soundRef.current.rate(rate);
        setPlaybackRateState(rate);
    }; 
    
    const getRecentlyPlayed = async () => {
        try {
            const response = await PlaybackService.getRecentlyPlayed();
            if (response.status === 'success' && response.data && response.data.length > 0) {
                return response.data;
            }
            return [];
        } catch (error) {
            console.error('Error getting recently played:', error);
            return [];
        }
    }; 
   
    
    const playNextTrack = async () => {
        
        if (playNextFromQueue()) {
            return;
        }

        
        if (!soundRef.current) return;

        try {
            const recentlyPlayed = await getRecentlyPlayed();
            if (!recentlyPlayed || recentlyPlayed.length === 0) return;

            const currentIndex = recentlyPlayed.findIndex(
                (track) => track.track_id === currentTrack.track_id || track.podcast_id === currentTrack.podcast_id,
            );

            if (currentIndex === -1) return;

            let nextIndex;
            if (isShuffleOn) {
                do {
                    nextIndex = Math.floor(Math.random() * recentlyPlayed.length);
                } while (nextIndex === currentIndex);
            } else {
                nextIndex = (currentIndex + 1) % recentlyPlayed.length;
            }            const nextTrack = recentlyPlayed[nextIndex];
            const type = nextTrack.contentType || (nextTrack.podcast_id ? 'podcast' : 'track');
            play(nextTrack, type);
        } catch (error) {
            console.error('Error playing next track:', error);
        }
    };    
    
    
    const playPreviousTrack = async () => {
        
        
        const previousTrack = getPreviousTrack();
        if (!previousTrack || !currentTrack) {
            await playPreviousTrackFallback();
            return;
        }        try {
              
            
            setQueueHistory(prev => [...prev, currentTrack]);
            
            try {
                const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
                if (user && currentTrack) {
                    const currentContentType = trackType || (currentTrack.podcast_id ? 'podcast' : 'track');
                    const currentContentId = currentContentType === 'podcast' ? currentTrack.podcast_id : currentTrack.track_id;
                    
                    if (currentContentId) {
                        
                        const result = await QueueService.addToQueueFront(currentContentId, currentContentType);
                        if (result.status === 'success') {
                            
                            
                            setQueue(prev => {
                                
                                const existingIndex = prev.findIndex(item => {
                                    const itemId = currentContentType === 'podcast' ? item.podcast_id : item.track_id;
                                    return itemId === currentContentId && item.content_type === currentContentType;
                                });
                                
                                
                                if (existingIndex !== -1) {
                                    const newQueue = [...prev];
                                    const [existingTrack] = newQueue.splice(existingIndex, 1);
                                    return [existingTrack, ...newQueue];
                                } else {
                                    
                                    return [currentTrack, ...prev];
                                }
                            });
                        }
                    }
                } else {
                    
                    setQueue(prev => {
                        
                        const currentContentType = trackType || (currentTrack.podcast_id ? 'podcast' : 'track');
                        const currentContentId = currentContentType === 'podcast' ? currentTrack.podcast_id : currentTrack.track_id;
                        
                        const existingIndex = prev.findIndex(item => {
                            const itemId = currentContentType === 'podcast' ? item.podcast_id : item.track_id;
                            return itemId === currentContentId && item.content_type === currentContentType;
                        });
                        
                        if (existingIndex !== -1) {
                            
                            const newQueue = [...prev];
                            const [existingTrack] = newQueue.splice(existingIndex, 1);
                            return [existingTrack, ...newQueue];
                        } else {
                            
                            return [currentTrack, ...prev];
                        }
                    });
                }
            } catch (queueError) {
                console.warn('⚠️ Could not add current track to queue front:', queueError.message);
                
            }
            
            
            setSessionHistory(prev => prev.slice(1));
            
            
            
            const contentType = previousTrack.content_type || (previousTrack.podcast_id ? 'podcast' : 'track');
            await play(previousTrack, contentType, false, true);
                        
        } catch (error) {
            console.error('❌ Error in playPreviousTrack:', error);
            await playPreviousTrackFallback();
        }
    };

    
    const playPreviousTrackFallback = async () => {
        
        
        if (playPreviousFromHistory()) {
            return;
        }

        
        if (!soundRef.current) return;

        try {
            const recentlyPlayed = await getRecentlyPlayed();
            if (!recentlyPlayed || recentlyPlayed.length === 0) return;

            const currentIndex = recentlyPlayed.findIndex(
                (track) => track.track_id === currentTrack.track_id || track.podcast_id === currentTrack.podcast_id,
            );

            if (currentIndex === -1) return;

            let prevIndex;
            if (isShuffleOn) {
                do {
                    prevIndex = Math.floor(Math.random() * recentlyPlayed.length);
                } while (prevIndex === currentIndex);
            } else {
                prevIndex = (currentIndex - 1 + recentlyPlayed.length) % recentlyPlayed.length;
            }            
            const prevTrack = recentlyPlayed[prevIndex];
            const type = prevTrack.contentType || (prevTrack.podcast_id ? 'podcast' : 'track');
            play(prevTrack, type);
        } catch (error) {
            console.error('Error playing previous track in fallback:', error);
        }
    };

    
    const addToQueue = async (track, type = 'track') => {
        
        if (!track) {
            console.error('Cannot add null track to queue');
            return false;
        }

        
        setIsAddingToQueue(true);

        
        const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
        if (user) {
            try {
                
                const contentId = type === 'podcast' ? track.podcast_id : (track.track_id || track.id);
                if (!contentId) {
                    console.error('Cannot add to queue: Missing content ID', track);
                    setIsAddingToQueue(false);
                    return false;
                }

                
                const result = await QueueService.addToQueue(contentId, type);
                if (result.status === 'success') {
                    
                    
                    if (result.data && result.data.queue_item_id) {
                        
                        const queueResponse = await QueueService.getQueue();
                        
                        if (queueResponse.status === 'success' && Array.isArray(queueResponse.data)) {
                            
                            const newItemFromServer = queueResponse.data.find(
                                item => item.queue_item_id === result.data.queue_item_id
                            );
                            
                            if (newItemFromServer) {
                                
                                let processedTrack = {
                                    ...newItemFromServer,
                                    content_type: type,
                                    type: type,
                                };

                                
                                processedTrack.title = processedTrack.title || processedTrack.name || 'Unknown Title';
                                processedTrack.name = processedTrack.name || processedTrack.title || 'Unknown Title';
                                
                                
                                if (type === 'track') {
                                    if (processedTrack.artists && Array.isArray(processedTrack.artists) && processedTrack.artists.length > 0) {
                                        processedTrack.artists = processedTrack.artists.map(artist => ({
                                            ...artist,
                                            name: artist.name || 'Unknown Artist'
                                        }));
                                        processedTrack.artist_name = processedTrack.artists.map(a => a.name).join(', ');
                                    } else if (processedTrack.artist_name) {
                                        const artistNames = processedTrack.artist_name.includes(',') 
                                            ? processedTrack.artist_name.split(',').map(name => ({ name: name.trim() }))
                                            : [{ name: processedTrack.artist_name.trim() }];
                                        processedTrack.artists = artistNames;
                                    } else {
                                        processedTrack.artists = [{ name: 'Unknown Artist' }];
                                        processedTrack.artist_name = 'Unknown Artist';
                                    }
                                } else if (type === 'podcast') {
                                    const publisherName = processedTrack.publisher_name || 'Unknown Publisher';
                                    processedTrack.artists = [{ name: publisherName }];
                                    processedTrack.artist_name = publisherName;
                                    processedTrack.publisher_name = publisherName;
                                }

                                
                                setQueue(prevQueue => [...prevQueue, processedTrack]);
                                
                                setIsAddingToQueue(false);
                                return true;
                            }
                        }
                    }
                    
                    
                    console.warn('Could not get complete track data from server, adding basic track info');
                }
            } catch (error) {
                console.error('Error adding track to queue in database:', error);
                setIsAddingToQueue(false);
                return false;
            }
        }

        
        let processedTrack = {
            ...track,
            content_type: type,
            type: type,
            track_id: track.track_id || track.id,
        };

        
        processedTrack.title = processedTrack.title || processedTrack.name || 'Unknown Title';
        processedTrack.name = processedTrack.name || processedTrack.title || 'Unknown Title';
        
        
        processedTrack.trackimage_url = processedTrack.trackimage_url || 
                                       processedTrack.album_image_url || 
                                       processedTrack.podcast_image_url ||
                                       (processedTrack.album && processedTrack.album.image_url) ||
                                       null;
                                       
        processedTrack.album_image_url = processedTrack.album_image_url || 
                                        processedTrack.trackimage_url ||
                                        (processedTrack.album && processedTrack.album.image_url) ||
                                        null;

        
        if (type === 'track') {
            if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
                processedTrack.artists = track.artists.map(artist => ({
                    ...artist,
                    name: artist.name || 'Unknown Artist'
                }));
                processedTrack.artist_name = processedTrack.artists.map(a => a.name).join(', ');
            } else if (track.artist_name) {
                const artistNames = track.artist_name.includes(',') 
                    ? track.artist_name.split(',').map(name => ({ name: name.trim() }))
                    : [{ name: track.artist_name.trim() }];
                processedTrack.artists = artistNames;
                processedTrack.artist_name = track.artist_name;
            } else {
                processedTrack.artists = [{ name: 'Unknown Artist' }];
                processedTrack.artist_name = 'Unknown Artist';
            }
        } else if (type === 'podcast') {
            const publisherName = track.publisher_name || 'Unknown Publisher';
            processedTrack.artists = [{ name: publisherName }];
            processedTrack.artist_name = publisherName;
            processedTrack.publisher_name = publisherName;
        }
        
        
        if (!processedTrack.album && type === 'track') {
            processedTrack.album = processedTrack.album || {
                name: processedTrack.album_name || 'Unknown Album',
                image_url: processedTrack.album_image_url || processedTrack.trackimage_url
            };
        }
          
        setQueue(prevQueue => [...prevQueue, processedTrack]);
        
        setIsAddingToQueue(false);
        return true;
    };

    
    const addMultipleToQueue = async (tracks, sourceType, sourceId, sourceTitle = null) => {
        if (!Array.isArray(tracks) || tracks.length === 0) {
            console.error('Cannot add multiple tracks: Invalid tracks array');
            return { success: false, message: 'No valid tracks provided' };
        }

        setIsAddingToQueue(true);

        try {
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            if (user) {
                
                const contentItems = tracks.map(track => {
                    const contentType = track.podcast_id ? 'podcast' : 'track';
                    const contentId = contentType === 'podcast' ? track.podcast_id : (track.track_id || track.id);
                    
                    if (!contentId) {
                        console.warn('Track missing content ID:', track);
                        return null;
                    }
                    
                    return {
                        content_id: contentId,
                        content_type: contentType
                    };
                }).filter(item => item !== null);

                if (contentItems.length === 0) {
                    console.error('No valid content items to add');
                    setIsAddingToQueue(false);
                    return { success: false, message: 'No valid tracks found' };
                }

                
                const backendResponse = await QueueService.addMultipleToQueue(
                    contentItems, 
                    sourceType, 
                    sourceId, 
                    sourceTitle
                );                if (backendResponse.status === 'success') {
                    
                    const queueResponse = await QueueService.getQueue();
                    if (queueResponse.status === 'success' && Array.isArray(queueResponse.data)) {
                        setQueue(queueResponse.data);
                    }
                    
                    setIsAddingToQueue(false);
                    return { 
                        success: true, 
                        message: backendResponse.message || `Added ${contentItems.length} items to queue`,
                        data: backendResponse.data
                    };
                } else {
                    console.error('Backend failed to add multiple tracks:', backendResponse.message);
                    setIsAddingToQueue(false);
                    return { success: false, message: backendResponse.message };
                }
            } else {
                
                const processedTracks = [];
                
                for (const track of tracks) {
                    const type = track.podcast_id ? 'podcast' : 'track';
                    
                    
                    const processedTrack = {
                        ...track,
                        content_type: type,
                        track_id: type === 'track' ? (track.track_id || track.id) : undefined,
                        podcast_id: type === 'podcast' ? track.podcast_id : undefined,
                        title: track.title || track.name || 'Unknown Title',
                        name: track.name || track.title || 'Unknown Title'
                    };

                    
                    if (type === 'track') {
                        if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
                            processedTrack.artists = track.artists.map(artist => ({
                                ...artist,
                                name: artist.name || 'Unknown Artist'
                            }));
                            processedTrack.artist_name = processedTrack.artists.map(a => a.name).join(', ');
                        } else if (track.artist_name) {
                            const artistNames = track.artist_name.includes(',') 
                                ? track.artist_name.split(',').map(name => ({ name: name.trim() }))
                                : [{ name: track.artist_name.trim() }];
                            processedTrack.artists = artistNames;
                            processedTrack.artist_name = track.artist_name;
                        } else {
                            processedTrack.artists = [{ name: 'Unknown Artist' }];
                            processedTrack.artist_name = 'Unknown Artist';
                        }
                    } else if (type === 'podcast') {
                        const publisherName = track.publisher_name || 'Unknown Publisher';
                        processedTrack.artists = [{ name: publisherName }];
                        processedTrack.artist_name = publisherName;
                        processedTrack.publisher_name = publisherName;
                    }

                    
                    if (!processedTrack.album && type === 'track') {
                        processedTrack.album = {
                            name: processedTrack.album_name || 'Unknown Album',
                            image_url: processedTrack.album_image_url || processedTrack.trackimage_url
                        };
                    }

                    processedTracks.push(processedTrack);
                }                
                setQueue(prevQueue => [...prevQueue, ...processedTracks]);
                
                setIsAddingToQueue(false);
                console.log(`✅ Successfully added ${processedTracks.length} items from "${sourceTitle || sourceType}" to queue`);
                return { 
                    success: true, 
                    message: `Added ${processedTracks.length} items from ${sourceTitle || sourceType} to queue`,
                    data: { added_count: processedTracks.length }
                };
            }
        } catch (error) {
            console.error('Error adding multiple tracks to queue:', error);
            setIsAddingToQueue(false);
            return { success: false, message: 'Failed to add tracks to queue' };
        }
    };    
    const playNextFromQueue = useCallback(() => {
        console.log(`📋 playNextFromQueue called - autoAddInProgress: ${autoAddInProgressRef.current}`);
        
        // Prevent multiple simultaneous calls
        if (playNextInProgressRef.current) {
            console.log('⚠️ playNextFromQueue already in progress, skipping');
            return false;
        }
        
        playNextInProgressRef.current = true;
        let playResult = false;
        
        // Use setQueue to get fresh queue state and update it atomically
        setQueue(currentQueue => {
            console.log(`📋 Fresh queue length: ${currentQueue.length} (auto-add in progress: ${autoAddInProgressRef.current})`);
            
            if (currentQueue.length > 0) {
                // Get the next track (first in queue)
                const nextTrack = currentQueue[0];
                console.log(`▶️ Playing next track: ${nextTrack.title || nextTrack.name || 'Unknown'}`);
                
                try {
                    // Add current track to history if exists
                    if (currentTrack) {
                        setQueueHistory(prevHistory => [...prevHistory, currentTrack]);
                    }
                    
                    // Remove from backend queue if needed (only once per track)
                    if (nextTrack.queue_item_id && !nextTrack.queue_item_id.startsWith('local_')) {
                        // Mark as being removed to prevent duplicate calls
                        const queueItemId = nextTrack.queue_item_id;
                        nextTrack.queue_item_id = null; // Clear to prevent duplicate removal
                        
                        QueueService.removeFromQueue(queueItemId)
                            .catch(error => {
                                // Handle 404 errors gracefully (item already removed)
                                if (error.response && error.response.status === 404) {
                                    console.warn('Queue item already removed from database:', queueItemId);
                                } else {
                                    console.error('Failed to remove played track from queue in database:', error);
                                }
                            });
                    }
                } catch (error) {
                    console.error('Error handling queue item removal:', error);
                }
                
                // Process track artists if needed - SPECIAL HANDLING FOR PODCASTS
                if (nextTrack.podcast_id || nextTrack.content_type === 'podcast') {
                    // This is a podcast
                    nextTrack.content_type = 'podcast';
                    if (!nextTrack.publisher_name && nextTrack.artist_name) {
                        nextTrack.publisher_name = nextTrack.artist_name;
                    } else if (!nextTrack.publisher_name) {
                        nextTrack.publisher_name = 'Unknown Publisher';
                    }
                    nextTrack.artists = [{ name: nextTrack.publisher_name }];
                    nextTrack.artist_name = nextTrack.publisher_name;
                } else {
                    // This is a track
                    if (nextTrack.artists && Array.isArray(nextTrack.artists) && nextTrack.artists.length > 0) {
                        // Ensure artist names are properly set
                        nextTrack.artists = nextTrack.artists.map(artist => ({
                            ...artist,
                            name: artist.name || 'Unknown Artist'
                        }));
                        nextTrack.artist_name = nextTrack.artists.map(a => a.name).join(', ');
                    } else if (nextTrack.artist_name) {
                        const artistNames = nextTrack.artist_name.includes(',')
                            ? nextTrack.artist_name.split(',').map(name => ({ name: name.trim() }))
                            : [{ name: nextTrack.artist_name.trim() }];
                        nextTrack.artists = artistNames;
                    } else {
                        nextTrack.artists = [{ name: 'Unknown Artist' }];
                        nextTrack.artist_name = 'Unknown Artist';
                    }
                }
                
                // Determine content type
                const type = nextTrack.content_type || nextTrack.type || 
                    (nextTrack.podcast_id ? 'podcast' : 'track');
                
                // Reset track end flag before playing - IMPORTANT!
                trackEndHandledRef.current = false;
                
                // Play the track (fromQueue = true to avoid position restoration)
                setTimeout(() => {
                    try {
                        play(nextTrack, type, true);
                        console.log(`✅ Successfully played track: ${nextTrack.title || nextTrack.name}`);
                    } catch (error) {
                        console.error('Error playing track:', error);
                    } finally {
                        // Reset the flag after a delay to ensure play completes
                        setTimeout(() => {
                            playNextInProgressRef.current = false;
                        }, 200);
                    }
                }, 100); // Small delay to ensure state updates
                
                playResult = true;
                
                // Return queue without the first item
                return currentQueue.slice(1);
            } else {
                console.log('📭 No tracks in queue');
                playResult = false;
                playNextInProgressRef.current = false; // Reset the flag
                return currentQueue; // Return unchanged queue
            }
        });
        
        return playResult;
    }, [currentTrack]);
    const playPreviousFromHistory = () => {
        if (queueHistory.length > 0) {
            
            const previousTrack = queueHistory[queueHistory.length - 1];
            
            setQueueHistory(prevHistory => prevHistory.slice(0, -1));
            
            
            const type = previousTrack.content_type || previousTrack.type || 
                (previousTrack.podcast_id ? 'podcast' : 'track');
            play(previousTrack, type);
            return true;
        }
        return false;
    };

    
    const removeFromQueue = async (index) => {
        if (index >= 0 && index < queue.length) {
            
            const queueItem = queue[index];
            
            
            setQueue(prevQueue => {
                const newQueue = [...prevQueue];
                newQueue.splice(index, 1);
                return newQueue;
            });
            
            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            if (user && queueItem.queue_item_id) {
                try {
                    await QueueService.removeFromQueue(queueItem.queue_item_id);
                } catch (error) {
                    console.error('Error removing item from queue in database:', error);
                }
            }
            
            return true;
        }
        return false;
    };    
    const clearQueue = async () => {
        
        setQueue([]);
        
        
        const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
        if (user) {
            try {
                await QueueService.clearQueue();
            } catch (error) {
                console.error('Error clearing queue in database:', error);
            }
        }
        
        return true;
    };    
    const playTrackFromQueue = async (index, options = {}) => {
        if (index < 0 || index >= queue.length) {
            console.error('Invalid queue index:', index);
            return false;
        }

        
        const trackToPlay = queue[index];
        if (!trackToPlay) {
            console.error('No track found at index:', index);
            return false;
        }

        try {
            
            const tracksToRemove = queue.slice(0, index + 1);
            
            
            if (options.onStartAnimation) {
                options.onStartAnimation(tracksToRemove, index);
            }

            
            if (currentTrack) {
                setQueueHistory(prevHistory => [...prevHistory, currentTrack]);
            }            
            const type = trackToPlay.content_type || trackToPlay.type || 
                (trackToPlay.podcast_id ? 'podcast' : 'track');
            play(trackToPlay, type, true);  

            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            if (user) {
                
                for (const track of tracksToRemove) {
                    if (track.queue_item_id) {
                        QueueService.removeFromQueue(track.queue_item_id)
                            .catch(error => console.error('Failed to remove track from queue in database:', error));
                    }
                }
            }

            
            const animationDelay = options.animationDelay || 600; 
            setTimeout(() => {
                
                setQueue(prevQueue => prevQueue.slice(index + 1));
                
                
                if (options.onComplete) {
                    options.onComplete();
                }
            }, animationDelay);
            
            return true;
        } catch (error) {
            console.error('Error playing track from queue:', error);
            return false;
        }
    };    
    const stopPlayback = () => {
        if (!soundRef.current) {
            console.warn('No sound instance to stop');
            return;
        }
        
        
        pausePlayTracking();
        
        
        if (seekBarIntervalRef.current) {
            clearInterval(seekBarIntervalRef.current);
            seekBarIntervalRef.current = null;
        }
        
        
        soundRef.current.stop();
        
        
        setIsPlaying(false);
        setCurrentTime(0);
        
    };    
    
    useEffect(() => {
        
        if (!isInitialized) return;
        
        const loadUserQueue = async () => {
            try {
                
                if (!userDataReady) {
                    return;
                }

                const response = await QueueService.getQueue();
                
                if (response.status === 'success') {
                    if (Array.isArray(response.data)) {
                        const processedQueue = response.data
                            .map(item => {
                                
                                const contentType = item.content_type || 
                                                 (item.podcast_id ? 'podcast' : 'track');
                                
                                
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
                        
                        setQueue([]);
                    }
                } else {
                    console.warn('Failed to load queue:', response.status, response.message);
                    
                    if (response.message && response.message.includes('timeout')) {
                    }
                }
            } catch (error) {
                console.error('Error loading queue from database:', error);
                
            }
        };
        
        if (userDataReady) {
            loadUserQueue();
        }
    }, [isInitialized, userDataReady]);
    

    
    useEffect(() => {
        setQueue(currentQueue => 
            currentQueue.map(track => {
                const type = track.content_type || track.type || (track.podcast_id ? 'podcast' : 'track');
                
                if (type === 'track') {
                    if (track.artists && Array.isArray(track.artists) && track.artists.length > 0) {
                        
                        const processedArtists = track.artists.map(artist => ({
                            ...artist,
                            name: artist.name || 'Unknown Artist'
                        }));
                        return {
                            ...track,
                            artists: processedArtists,
                            artist_name: processedArtists.map(a => a.name).join(', ')
                        };
                    } else if (track.artist_name) {
                        const artistNames = track.artist_name.includes(',')
                            ? track.artist_name.split(',').map(name => ({ name: name.trim() }))
                            : [{ name: track.artist_name.trim() }];
                        return {
                            ...track,
                            artists: artistNames,
                            artist_name: track.artist_name
                        };
                    } else {
                        return {
                            ...track,
                            artists: [{ name: 'Unknown Artist' }],
                            artist_name: 'Unknown Artist'
                        };
                    }
                } else if (type === 'podcast') {
                    const publisherName = track.publisher_name || 'Unknown Publisher';
                    return {
                        ...track,
                        artists: [{ name: publisherName }],
                        artist_name: publisherName,
                        publisher_name: publisherName
                    };
                }                return track;
            })
        );
    }, [currentTrack, trackType]); 

    
    const addToSessionHistory = (track, contentType) => {
        if (!track) return;
        
        const historyItem = {
            ...track,
            content_type: contentType,
            played_at: new Date().toISOString(),
            id: contentType === 'podcast' ? track.podcast_id : track.track_id
        };
        
        setSessionHistory(prev => {
            
            const filtered = prev.filter(item => {
                const itemId = item.content_type === 'podcast' ? item.podcast_id : item.track_id;
                const newItemId = contentType === 'podcast' ? track.podcast_id : track.track_id;
                return !(itemId === newItemId && item.content_type === contentType);
            });
            
            
            return [historyItem, ...filtered].slice(0, 20);
        });
    };    
    const loadPersistentHistory = async () => {
        try {
            const response = await PlaybackService.getPlaybackHistory();
            if (response.status === 'success' && response.data) {
                setPersistentHistory(response.data);
            } else {
                console.warn('Failed to load persistent history:', response.message || 'Unknown error');
            }
        } catch (error) {
            setPersistentHistory([]);
        }
    };

    
    const getPreviousTrack = () => {
        
        if (sessionHistory.length > 0) {
            return sessionHistory[0];
        }
        
        
        if (persistentHistory.length > 0) {
            return persistentHistory[0];
        }
        
        return null;
    };    
    useEffect(() => {
        
        initializeSession();
        
        
        loadPersistentHistory();
    }, []);    
    const addTrackToQueueEnd = async (trackToAdd = null, trackTypeToAdd = null) => {
        const trackToUse = trackToAdd || currentTrack;
        const typeToUse = trackTypeToAdd || trackType;

        
        if (!trackToUse || !typeToUse) {
            return false;
        }

        try {
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            const contentId = typeToUse === 'podcast' ? trackToUse.podcast_id : trackToUse.track_id;

            
            if (!contentId) {
                return false;
            }

            
            const isDuplicate = queue.some(item => {
                const itemId = typeToUse === 'podcast' ? item.podcast_id : item.track_id;
                return itemId === contentId && item.content_type === typeToUse;
            });
            
            if (isDuplicate) {
                return false;
            }

            
            if (user) {
                const result = await QueueService.addToQueue(contentId, typeToUse);
                if (result.status !== 'success') {
                    console.error('Failed to add track to queue end:', result.message);
                    return false;
                }

                const queueResponse = await QueueService.getQueue();
                if (queueResponse.status === 'success' && Array.isArray(queueResponse.data)) {
                    const processedQueue = queueResponse.data.map(item => {
                        const contentType = item.content_type || (item.podcast_id ? 'podcast' : 'track');
                        let artists = null;
                        if (item.artists && Array.isArray(item.artists)) {
                            artists = item.artists;
                        } else if (item.artist_name) {
                            if (item.artist_name.includes(',')) {
                                artists = item.artist_name.split(',').map(name => ({ name: name.trim() }));
                            } else {
                                artists = [{ name: item.artist_name }];
                            }
                        }
                        
                        return {
                            ...item,
                            content_type: item.content_type || (item.podcast_id ? 'podcast' : 'track'),
                            artists: artists || [{ name: 'Unknown Artist' }],
                            artist_name: artists ? artists.map(a => a.name).join(', ') : 'Unknown Artist'
                        };
                    });
                      setQueue(processedQueue);
                    
                    
                    setTimeout(() => {
                    }, 0);
                } else {
                    console.error('Failed to reload queue after adding track');
                    return false;
                }
            } else {
                
                setQueue(prevQueue => {
                    const trackCopy = {
                        ...trackToUse,
                        content_type: typeToUse,
                        queue_item_id: `local_${Date.now()}`
                    };
                    
                    const newQueue = [...prevQueue, trackCopy];
                    return newQueue;
                });
            }

            return true;
        } catch (error) {
            console.error('Error adding current track to queue end:', error);
            return false;
        }
    };
    const addCurrentTrackToQueueEnd = async () => {
        return await addTrackToQueueEnd(currentTrack, trackType);
    };    
    const handleTrackEnd = async (endingTrack = null, endingTrackType = null) => {
        const currentRepeatMode = repeatModeRef.current;
        const trackToUse = endingTrack || currentTrack;
        const trackTypeToUse = endingTrackType || trackType;
        
        console.log(`🎵 Track ended, repeat mode: ${currentRepeatMode}`);
        
        // Save tracking data
        pausePlayTracking();
        if (!playTrackingRef.current.trackSaved && playTrackingRef.current.currentTrackData) {
            saveToRecentlyPlayed(
                playTrackingRef.current.currentTrackData, 
                playTrackingRef.current.currentContentType
            );
            playTrackingRef.current.trackSaved = true;
        }

        // Clear seek bar interval
        if (seekBarIntervalRef.current) {
            clearInterval(seekBarIntervalRef.current);
            seekBarIntervalRef.current = null;
        }
        
        // Handle different repeat modes
        switch (currentRepeatMode) {            
            case 2: // Repeat single track
                console.log('🔂 Repeating current track');
                if (trackToUse && trackTypeToUse) {
                    // Reset position and play again
                    setCurrentTime(0);
                    // Reset track end flag BEFORE playing to allow next track end
                    trackEndHandledRef.current = false;
                    // Use setTimeout to avoid immediate re-trigger
                    setTimeout(() => {
                        play(trackToUse, trackTypeToUse, true);
                    }, 200); // Increased delay for better stability
                } else {
                    console.warn('⚠️ No track to repeat');
                    setIsPlaying(false);
                    setCurrentTime(0);
                }
                break;
                
            case 1: // Repeat queue/playlist
                console.log('🔁 Loop queue mode');
                // Set playing state to false temporarily
                setIsPlaying(false);
                setCurrentTime(0);
                // Handle loop queue mode
                await handleLoopQueueMode(trackToUse, trackTypeToUse);
                break;
                
            case 0: // No repeat
            default:
                console.log('➡️ Normal mode - trying to play next');
                // Set playing state to false first
                setIsPlaying(false);
                setCurrentTime(0);
                
                // Try to play next track with delay and use fresh queue state
                setTimeout(async () => {
                    // Get FRESH queue state instead of using closure
                    const freshQueueState = await new Promise(resolve => {
                        setQueue(currentQueue => {
                            console.log(`🔍 FRESH queue length: ${currentQueue.length}`);
                            resolve({
                                length: currentQueue.length,
                                hasNext: currentQueue.length > 0
                            });
                            return currentQueue;
                        });
                    });
                    
                    console.log(`🔍 Fresh queue check - Length: ${freshQueueState.length}, HasNext: ${freshQueueState.hasNext}`);
                    
                    // First try to play from existing queue
                    const hasNextTrack = playNextFromQueue();
                    
                    // Only auto-add if FRESH queue is actually empty AND playNext failed
                    if (!hasNextTrack && currentRepeatMode === 0 && trackToUse && trackTypeToUse === 'track' && !autoAddInProgressRef.current && freshQueueState.length === 0) {
                        console.log('📭 Queue CONFIRMED empty with fresh state, attempting to auto-add related tracks...');
                        
                        try {
                            const autoAddSuccess = await autoAddRelatedTracks(trackToUse, trackTypeToUse);
                            
                            if (autoAddSuccess) {
                                // Wait a bit for queue to be populated, then play first track
                                setTimeout(() => {
                                    console.log('🎵 Auto-add successful, playing first related track...');
                                    const playedFromAutoAdd = playNextFromQueue();
                                    
                                    if (!playedFromAutoAdd) {
                                        console.warn('⚠️ Failed to play from auto-added tracks');
                                    }
                                }, 500);
                            } else {
                                console.log('📭 No related tracks found, playback stopped');
                            }
                        } catch (error) {
                            console.error('❌ Error during auto-add related tracks:', error);
                        }
                    } else if (autoAddInProgressRef.current) {
                        console.log('🔄 Auto-add already in progress, skipping duplicate auto-add...');
                    } else if (hasNextTrack) {
                        console.log('✅ Playing next track from existing queue');
                    } else if (freshQueueState.length > 0) {
                        console.log(`🔍 Fresh queue has ${freshQueueState.length} tracks, but playNext failed - investigating...`);
                        // Try one more time to play next
                        setTimeout(() => {
                            console.log('🔄 Retrying playNext after queue state refresh...');
                            playNextFromQueue();
                        }, 200);
                    } else {
                        console.log('📭 Fresh queue confirmed empty, no auto-add conditions met');
                    }
                }, 200); // Increased delay for better stability
                break;
        }
    };

    
    const handleLoopQueueMode = async (endingTrack, endingTrackType) => {
        console.log('🔄 Handling loop queue mode');
        
        // First, try to add the ending track back to the end of queue for loop
        if (endingTrack && endingTrackType) {
            try {
                console.log('➕ Adding ending track to queue end for loop');
                const addResult = await addTrackToQueueEnd(endingTrack, endingTrackType);
                if (addResult) {
                    console.log('✅ Successfully added track to queue end');
                } else {
                    console.warn('⚠️ Failed to add track to queue end, but continuing...');
                }
            } catch (error) {
                console.error('🔄 Error adding ending track to queue end:', error);
            }
        }

        // Use a longer delay to ensure state updates are complete
        setTimeout(() => {
            // Reset track end flag before playing
            trackEndHandledRef.current = false;
            
            // Try to play next from queue - this will use fresh state internally
            playNextFromQueue();
        }, 300); // Longer delay to ensure queue operations complete
    };
    const moveQueueItem = async (fromIndex, toIndex) => {
        if (fromIndex < 0 || fromIndex >= queue.length || 
            toIndex < 0 || toIndex >= queue.length || 
            fromIndex === toIndex) {
            return false;
        }

        try {
            
            setQueue(prevQueue => {
                const newQueue = [...prevQueue];
                const [movedItem] = newQueue.splice(fromIndex, 1);
                newQueue.splice(toIndex, 0, movedItem);
                return newQueue;
            });

            
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            if (user) {
                const movedItem = queue[fromIndex];
                if (movedItem.queue_item_id) {
                    await QueueService.moveQueueItem(movedItem.queue_item_id, toIndex);
                }
            }

            return true;
        } catch (error) {
            console.error('Error moving queue item:', error);
            
            const originalQueue = [...queue];
            setQueue(originalQueue);
            return false;
        }
    };

    
    const addToRecentlyPlayed = async (track, contentType) => {
        try {
            const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
            if (!user || !track) return false;

            const contentId = contentType === 'podcast' ? track.podcast_id : track.track_id;
            if (!contentId) return false;

            
            const result = await PlaybackService.addToRecentlyPlayed(contentId, contentType);
            return result.status === 'success';
        } catch (error) {
            console.error('Error adding to recently played:', error);
            return false;
        }
    };

    
    const getQueueAnimationCallbacks = () => {
        return shuffleAnimationCallbacks;
    };

    
    const createSoundInstance = (track, savedPosition, contentType, customVolume) => {
        if (!track || !track.audio_url) {
            console.error('Cannot create sound instance: Invalid track or missing audio URL', track);
            return;
        }
        
        
        if (soundRef.current) {
            soundRef.current.unload();
        }

        
        if (seekBarIntervalRef.current) {
            clearInterval(seekBarIntervalRef.current);
            seekBarIntervalRef.current = null;
        }
        
        
        const finalContentType = contentType || (track.podcast_id ? 'podcast' : 'track');
          
        track.content_type = finalContentType;
        
        
        if (track.content_type === 'track') {
            if (!track.artists && track.artist_name) {
                if (typeof track.artist_name === 'string' && track.artist_name.includes(',')) {
                    track.artists = track.artist_name.split(',').map(name => ({ name: name.trim() }));
                } else {
                    track.artists = [{ name: track.artist_name }];
                }
            } else if (!track.artists && !track.artist_name) {
                track.artist_name = 'Unknown Artist';
                track.artists = [{ name: 'Unknown Artist' }];
            } else if (track.artists && !track.artist_name) {
                track.artist_name = Array.isArray(track.artists)
                    ? track.artists.map(artist => artist.name).join(', ')
                    : 'Unknown Artist';
            }
        } else if (track.content_type === 'podcast') {
            track.publisher_name = track.publisher_name || 'Unknown Publisher';
            track.artists = [{ name: track.publisher_name }];
            track.artist_name = track.publisher_name;
        }
        
        
        resetPlayTracking(track, finalContentType);
        
        
        const audioVolume = customVolume !== undefined ? customVolume : volume;
        
        
        if (customVolume !== undefined) {
            setVolume(customVolume);
        }
        
        
        const sound = new Howl({
            src: [track.audio_url],
            html5: true,
            volume: audioVolume,
            rate: playbackRate,
            loop: false,
            format: ['mp3'],
            onload: () => {
                setDuration(sound.duration());
                setIsLoaded(true);
                
                if (savedPosition > 0) {
                    sound.seek(savedPosition);
                    setCurrentTime(savedPosition);
                }
                
                sound.volume(audioVolume);
            },
            onloaderror: (id, error) => {
                console.error('Error loading audio:', error);
                if (track.fallback_url) {
                    sound.src = track.fallback_url;
                    sound.load();
                }
            },
            onplay: () => {
                setIsPlaying(true);
                startPlayTracking();
                updateSeekBarInterval();
            },
            onpause: () => {
                setIsPlaying(false);
                pausePlayTracking();
                
                const currentPos = sound.seek();
                setSavedPosition(currentPos);
                setCurrentTime(currentPos);
                
                if (seekBarIntervalRef.current) {
                    clearInterval(seekBarIntervalRef.current);
                    seekBarIntervalRef.current = null;
                }
            },
            onstop: () => {
                setIsPlaying(false);
                setCurrentTime(0);
                pausePlayTracking();
                if (seekBarIntervalRef.current) {
                    clearInterval(seekBarIntervalRef.current);
                    seekBarIntervalRef.current = null;
                }
            },            
            onend: () => {
                console.log('🎵 Howl onend triggered');
                console.log(`🔄 Current repeat mode: ${repeatModeRef.current}`);
                console.log(`🚩 Track end handled flag: ${trackEndHandledRef.current}`);
                
                // Prevent multiple triggers
                if (trackEndHandledRef.current) {
                    console.log('⚠️ Track end already handled, ignoring');
                    return;
                }
                
                // Ensure this is still the active sound instance
                if (sound !== soundRef.current) {
                    console.log('⚠️ Sound instance mismatch, ignoring end event');
                    return;
                }
                
                // Mark as handled to prevent re-entry IMMEDIATELY
                trackEndHandledRef.current = true;
                
                // Handle track end with delay to avoid conflicts with state updates
                setTimeout(() => {
                    handleTrackEnd(track, contentType);
                }, 100);
            },
            onseek: () => {
                setCurrentTime(sound.seek());
            }
        });

        
        soundRef.current = sound;
        
        
        trackEndHandledRef.current = false;
        
    };

    // Auto-add related tracks when queue is empty (only in normal mode)
    const autoAddRelatedTracks = useCallback(async (sourceTrack, sourceTrackType) => {
        console.log(`🔍 AutoAdd called - Current queue length: ${queue.length}, autoAddInProgress: ${autoAddInProgressRef.current}`);
        
        // Prevent multiple simultaneous auto-add operations
        if (autoAddInProgressRef.current || !sourceTrack || sourceTrackType !== 'track') {
            console.log('🚫 Auto-add skipped: already in progress or invalid track');
            return false;
        }

        // Check if auto-add is enabled
        if (!autoAddEnabled) {
            console.log('🔇 Auto-add disabled by user');
            return false;
        }

        // Only auto-add in normal mode (not in loop modes)
        if (repeatModeRef.current !== 0) {
            console.log('🔄 Auto-add skipped: Not in normal mode');
            return false;
        }

        // Final check: make sure queue is still empty before proceeding
        const currentQueueState = await new Promise(resolve => {
            setQueue(currentQueue => {
                resolve(currentQueue.length);
                return currentQueue;
            });
        });
        
        if (currentQueueState > 0) {
            console.log(`🚫 Auto-add skipped: Queue is no longer empty (${currentQueueState} tracks)`);
            return false;
        }

        autoAddInProgressRef.current = true;
        setIsAutoAddingTracks(true);
        console.log('🟢 Starting auto-add operation...');

        try {
            console.log('🎯 Auto-adding related tracks for:', sourceTrack.title || sourceTrack.name);
            console.log('🎯 Source track data:', sourceTrack);
            
            let relatedTracks = [];
            
            // Strategy 1: Try to get ALL tracks from same artist (album-like experience)
            const artistId = sourceTrack.artist_id || 
                             (sourceTrack.artists && sourceTrack.artists[0]?.artist_id) ||
                             (sourceTrack.artists && sourceTrack.artists[0]?.id);
            
            console.log('🎯 Artist data check:', {
                source_artist_id: sourceTrack.artist_id,
                artists_array: sourceTrack.artists,
                first_artist: sourceTrack.artists?.[0],
                resolved_artist_id: artistId
            });
            
            if (artistId) {
                try {
                    console.log('📡 Fetching complete artist discography for artist ID:', artistId);
                    const artistTracksResponse = await getArtistTopTracks(artistId);
                    console.log('📡 Artist tracks response:', artistTracksResponse);
                    
                    // Handle both direct array and {status, data} format
                    let artistTracks = [];
                    if (Array.isArray(artistTracksResponse)) {
                        artistTracks = artistTracksResponse;
                    } else if (artistTracksResponse && artistTracksResponse.status === 'success' && Array.isArray(artistTracksResponse.data)) {
                        artistTracks = artistTracksResponse.data;
                    }
                    
                    if (artistTracks.length >= 3) { // Need at least 3 tracks including current one
                        // Filter out current track and take ALL remaining tracks for complete album experience
                        const filteredTracks = artistTracks
                            .filter(track => track.track_id !== sourceTrack.track_id);
                        
                        relatedTracks = [...filteredTracks]; // Take ALL tracks from artist
                        console.log(`✅ Got complete artist album: ${filteredTracks.length} tracks (${artistTracks.length} total, 1 current filtered out)`);
                    } else {
                        console.log(`⚠️ Not enough artist tracks for album experience (${artistTracks.length} total, need ≥3)`);
                    }
                } catch (error) {
                    console.warn('⚠️ Failed to get artist tracks:', error);
                }
            } else {
                console.log('⚠️ No artist ID found for source track');
            }

            // Strategy 2: If artist album strategy failed, try to get a random complete album/playlist
            if (relatedTracks.length < 3) {
                try {
                    console.log('📡 Fetching random complete album/playlist as fallback...');
                    const albumResponse = await getAllTracks(1, 50); // Get more tracks to have better album selection
                    console.log('📡 Available tracks response:', albumResponse);
                    
                    if (albumResponse && albumResponse.data && Array.isArray(albumResponse.data) && albumResponse.data.length >= 5) {
                        // Group tracks by artist to create album-like experience
                        const tracksByArtist = {};
                        albumResponse.data.forEach(track => {
                            if (track.track_id !== sourceTrack.track_id) { // Exclude current track
                                const artist = track.artist_name || 'Unknown';
                                if (!tracksByArtist[artist]) {
                                    tracksByArtist[artist] = [];
                                }
                                tracksByArtist[artist].push(track);
                            }
                        });
                        
                        // Find an artist with at least 4 tracks for album-like experience
                        const artists = Object.keys(tracksByArtist);
                        const albumCandidate = artists.find(artist => tracksByArtist[artist].length >= 4);
                        
                        if (albumCandidate) {
                            relatedTracks = tracksByArtist[albumCandidate];
                            console.log(`✅ Found complete album from ${albumCandidate}: ${relatedTracks.length} tracks`);
                        } else {
                            // If no artist has enough tracks, pick the artist with most tracks
                            const bestArtist = artists.reduce((best, current) => 
                                tracksByArtist[current].length > tracksByArtist[best]?.length ? current : best
                            , artists[0]);
                            
                            if (bestArtist && tracksByArtist[bestArtist].length >= 3) {
                                relatedTracks = tracksByArtist[bestArtist];
                                console.log(`✅ Found partial album from ${bestArtist}: ${relatedTracks.length} tracks`);
                            } else {
                                console.log('⚠️ No suitable album found in available tracks');
                            }
                        }
                    } else {
                        console.log('⚠️ Not enough tracks available for album selection');
                    }
                } catch (error) {
                    console.warn('⚠️ Failed to get fallback album tracks:', error);
                }
            }

            // Add tracks to queue if we found a complete album/playlist (minimum 3 tracks)
            if (relatedTracks.length >= 3) {
                // Final check: make sure queue is still empty right before adding
                const finalQueueCheck = await new Promise(resolve => {
                    setQueue(currentQueue => {
                        resolve(currentQueue.length);
                        return currentQueue;
                    });
                });
                
                if (finalQueueCheck > 0) {
                    console.log(`🚫 Queue no longer empty, cancelling auto-add operation (${finalQueueCheck} tracks now in queue)`);
                    return false;
                }
                
                console.log(`🎵 Adding complete album/playlist: ${relatedTracks.length} tracks`);
                console.log('🎵 Album tracks to add:', relatedTracks.map(t => ({ title: t.title, artist: t.artist_name })));
                console.log('🎵 First track sample:', relatedTracks[0]);
                
                const result = await addMultipleToQueue(
                    relatedTracks,
                    'album', // Use 'album' as source_type since we're adding complete albums
                    artistId || 'unknown',
                    `${relatedTracks.length} tracks from ${relatedTracks[0]?.artist_name || 'Various Artists'}`
                );

                if (result.success) {
                    console.log('✅ Successfully auto-added complete album/playlist');
                    return true;
                } else {
                    console.error('❌ Failed to add album/playlist:', result.message);
                }
            } else {
                console.log(`📭 Not enough tracks for complete album experience (${relatedTracks.length}/3 minimum) - skipping auto-add`);
            }

            return false;
        } catch (error) {
            console.error('❌ Error in autoAddRelatedTracks:', error);
            return false;
        } finally {
            autoAddInProgressRef.current = false;
            setIsAutoAddingTracks(false);
        }
    }, [addMultipleToQueue, autoAddEnabled]);

    // Return the context provider
    return (
        <AudioContext.Provider
            value={{
                currentTrack,
                isPlaying,
                duration,
                currentTime,
                volume,
                repeatMode,
                isShuffleOn,
                trackType,
                playbackRate,
                queue,
                queueHistory,
                sessionHistory,
                isLoaded,
                isAddingToQueue,
                isAutoAddingTracks,
                autoAddEnabled,
                userSeekPosition,                
                togglePlay,
                seek,
                setVolume: setNewVolume,
                cycleRepeatMode,
                toggleShuffle,
                skipForward,
                skipBackward,
                rewindToStart,
                skipToEnd,
                setPlaybackRate,
                play,                playNextTrack,                
                playPreviousTrack,
                playTrackFromQueue,
                addToQueue,
                addMultipleToQueue,
                removeFromQueue,
                moveQueueItem,
                clearQueue,
                stopPlayback,
                setUserSeekPosition,
                getRecentlyPlayed,                
                addToRecentlyPlayed,
                autoAddRelatedTracks,
                setAutoAddEnabled,
                getQueueAnimationCallbacks,
                setShuffleAnimationCallbacks,
                registerShuffleAnimationCallback,
                unregisterShuffleAnimationCallback,
                getPreviousTrack,
                playNextFromQueue,
            }}
        >
            {children}
        </AudioContext.Provider>
    );
}

export function useAudio() {
    const context = useContext(AudioContext);
    if (!context) {
        throw new Error('useAudio must be used within an AudioProvider');
    }
    return context;
}
