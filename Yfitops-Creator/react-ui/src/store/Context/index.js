import { useState, createContext, useEffect, useRef } from 'react';
import { Howl } from 'howler';

const Context = createContext();

export const Provider = ({ children }) => {
    const [isLogin, setIsLogin] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [showAside, setShowAside] = useState(true);
    const [showLyricView, setShowLyricView] = useState(false);
    const [showQueueView, setShowQueueView] = useState(false);
    const [volumnValue, setVolumnValue] = useState(0.5);
    const [songPlaying, setSongPlaying] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);    const [audioPlayer, setAudioPlayer] = useState(null);
    const [playbackRate, setPlaybackRate] = useState(1.0); // Tốc độ phát mặc định là 1.0
      // Playlist update callback
    const [playlistUpdateCallback, setPlaylistUpdateCallback] = useState(null);
    
    // Library refresh callback for manual refresh of all libraries
    const [libraryRefreshCallback, setLibraryRefreshCallback] = useState(null);useEffect(() => {
        const updateLoginState = () => {
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('user');
            const isLoggedIn = !!(token && user);
            setIsLogin(isLoggedIn);
            
            // Update current user state
            if (isLoggedIn && user) {
                try {
                    const userData = JSON.parse(user);
                    setCurrentUser(userData);
                } catch (error) {
                    console.error('Error parsing user data from localStorage:', error);
                    setCurrentUser(null);
                }
            } else {
                setCurrentUser(null);
            }
        };

        updateLoginState();

        const handleStorageChange = (event) => {
            if (event.key === 'token' || event.key === 'user' || event.key === null) {
                updateLoginState();
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    useEffect(() => {
        if (songPlaying && songPlaying.preview_url) {

            // Dừng instance trước đó nếu có
            if (audioPlayer) {
                audioPlayer.stop();
            }

            // Tạo instance mới
            const sound = new Howl({
                src: [songPlaying.preview_url],
                html5: true,
                volume: volumnValue,
                playbackRate: playbackRate, // Thiết lập tốc độ phát nhạc
                onload: () => {
                    setDuration(sound.duration());
                },
                onplay: () => {
                    setIsPlaying(true);
                    requestAnimationFrame(updateProgress);
                },
                onpause: () => {
                    setIsPlaying(false);
                },
                onloaderror: (id, error) => {
                    console.error('Lỗi khi load track:', error);
                    setIsPlaying(false);
                },
                onplayerror: (id, error) => {
                    console.error('Lỗi khi phát track:', error);
                    setIsPlaying(false);
                },
                onstop: () => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                },
                onend: () => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                },
            });

            setAudioPlayer(sound);

            // Phát nhạc và bắt lỗi
            try {
                sound.play();
            } catch (error) {
                console.error('Lỗi khi phát nhạc:', error);
            }
        } else {
            console.warn('Không thể phát nhạc: Bài hát không có preview_url', songPlaying);
        }

        return () => {
            if (audioPlayer) {
                audioPlayer.stop();
            }
        };
    }, [songPlaying]);

    // Cập nhật volume
    useEffect(() => {
        if (audioPlayer) {
            audioPlayer.volume(volumnValue);
        }
    }, [volumnValue, audioPlayer]);

    // Cập nhật tốc độ phát
    useEffect(() => {
        if (audioPlayer) {
            audioPlayer.rate(playbackRate);
        }
    }, [playbackRate, audioPlayer]);

    // Cập nhật progress
    const updateProgress = () => {
        if (audioPlayer && isPlaying) {
            setCurrentTime(audioPlayer.seek());
            requestAnimationFrame(updateProgress);
        }
    };    const togglePlay = () => {
        if (!audioPlayer) return;

        if (isPlaying) {
            audioPlayer.pause();
        } else {
            audioPlayer.play();
        }
    };

    // Function to update current user data
    const updateUser = (userData) => {
        try {
            // Update state
            setCurrentUser(userData);
            
            // Update localStorage
            localStorage.setItem('user', JSON.stringify(userData));
        } catch (error) {
            console.error('Error updating user data:', error);
        }
    };    return (
        <Context.Provider
            value={{
                isLogin,
                setIsLogin,
                currentUser,
                setCurrentUser,
                updateUser,
                showAside,
                setShowAside,
                showLyricView,
                showQueueView,
                setShowLyricView,
                setShowQueueView,
                volumnValue,
                setVolumnValue,
                songPlaying,
                setSongPlaying,
                isPlaying,
                setIsPlaying,
                duration,
                setDuration,
                currentTime,
                setCurrentTime,                audioPlayer,
                togglePlay,
                playbackRate,                setPlaybackRate, // Thêm setPlaybackRate vào context
                playlistUpdateCallback,
                setPlaylistUpdateCallback, // Thêm playlist update callback
                libraryRefreshCallback,
                setLibraryRefreshCallback, // Thêm library refresh callback
            }}
        >
            {children}
        </Context.Provider>
    );
};

export default Context;
