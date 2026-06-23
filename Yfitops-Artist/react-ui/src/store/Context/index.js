import { useState, createContext, useEffect, useRef } from 'react';
import { Howl } from 'howler';
import { updateListeningStatus } from '../../services/musicService';

const Context = createContext();

export const Provider = ({ children }) => {
    const [isLogin, setIsLogin] = useState(false);
    const [showAside, setShowAside] = useState(true);
    const [showLyricView, setShowLyricView] = useState(false);
    const [showQueueView, setShowQueueView] = useState(false);
    const [volumnValue, setVolumnValue] = useState(0.5);
    const [songPlaying, setSongPlaying] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [audioPlayer, setAudioPlayer] = useState(null);
    const [previousTrackId, setPreviousTrackId] = useState(null); // Track bài trước đó

    // Hàm cập nhật trạng thái listening
    const updateUserListeningStatus = async (trackId, playing) => {
        try {
            if (trackId) {
                console.log(`🎵 Updating listening status:`, {
                    track_id: trackId,
                    is_playing: playing,
                    song_info: songPlaying ? {
                        title: songPlaying.title,
                        artist: songPlaying.artist_name || songPlaying.artists?.[0]?.name
                    } : 'No song info'
                });
                
                await updateListeningStatus(trackId, playing);
                console.log(`✅ Listening status updated successfully`);
            } else {
                console.warn('❌ No track ID provided for listening status update');
            }
        } catch (error) {
            console.error('❌ Failed to update listening status:', error);
        }
    };



    // Cleanup function để đảm bảo cập nhật trạng thái khi component unmount
    useEffect(() => {
        // Cleanup khi đóng tab/browser
        const handleBeforeUnload = async () => {
            if (songPlaying?.track_id) {
                // Sử dụng sendBeacon để đảm bảo request được gửi khi đóng tab
                const token = localStorage.getItem('token');
                if (token) {
                    navigator.sendBeacon(
                        'http://localhost:8000/api/user/listening-status',
                        new URLSearchParams({
                            track_id: 'cleanup',
                            is_playing: 'false',
                            _token: token
                        })
                    );
                }
            }
        };

        // Cleanup khi page visibility thay đổi (tab bị ẩn)
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden' && songPlaying?.track_id && isPlaying) {
                updateUserListeningStatus(songPlaying.track_id, false);
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            // Khi component unmount, cập nhật trạng thái listening thành false
            if (songPlaying?.track_id) {
                updateUserListeningStatus(songPlaying.track_id, false);
            }
            if (audioPlayer) {
                audioPlayer.stop();
                audioPlayer.unload();
            }

            // Remove event listeners
            window.removeEventListener('beforeunload', handleBeforeUnload);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [songPlaying, isPlaying]);

    // Xử lý phát nhạc khi bài hát thay đổi
    useEffect(() => {
        // Nếu có bài trước đó và đang chuyển sang bài mới, cập nhật trạng thái bài cũ thành false
        if (previousTrackId && songPlaying?.track_id !== previousTrackId) {
            console.log(`Stopping previous track: ${previousTrackId}`);
            updateUserListeningStatus(previousTrackId, false);
        }

        if (songPlaying && songPlaying.preview_url) {
            console.log('Đang cố gắng phát nhạc với preview_url:', songPlaying.preview_url);

            // Dừng instance trước đó nếu có
            if (audioPlayer) {
                audioPlayer.stop();
                audioPlayer.unload();
            }

            // Cập nhật previousTrackId
            setPreviousTrackId(songPlaying.track_id);

            // Tạo instance mới
            const sound = new Howl({
                src: [songPlaying.preview_url],
                html5: true,
                volume: volumnValue,
                onload: () => {
                    console.log('Track đã load thành công, duration:', sound.duration());
                    setDuration(sound.duration());
                },
                onplay: () => {
                    console.log('Track đang phát');
                    setIsPlaying(true);
                    // Cập nhật trạng thái listening khi bắt đầu phát
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, true);
                    }
                    requestAnimationFrame(updateProgress);
                },
                onpause: () => {
                    console.log('Track bị tạm dừng');
                    setIsPlaying(false);
                    // Cập nhật trạng thái listening khi pause
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, false);
                    }
                },
                onloaderror: (id, error) => {
                    console.error('Lỗi khi load track:', error);
                    setIsPlaying(false);
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, false);
                    }
                },
                onplayerror: (id, error) => {
                    console.error('Lỗi khi phát track:', error);
                    setIsPlaying(false);
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, false);
                    }
                },
                onstop: () => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                    // Cập nhật trạng thái listening khi stop
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, false);
                    }
                },
                onend: () => {
                    console.log('Track đã kết thúc');
                    setIsPlaying(false);
                    setCurrentTime(0);
                    // Cập nhật trạng thái listening khi kết thúc
                    if (songPlaying?.track_id) {
                        updateUserListeningStatus(songPlaying.track_id, false);
                    }
                },
            });

            setAudioPlayer(sound);

            // Phát nhạc và bắt lỗi
            try {
                sound.play();
            } catch (error) {
                console.error('Lỗi khi phát nhạc:', error);
            }
        } else if (songPlaying === null && previousTrackId) {
            // Nếu không có bài nào được chọn nhưng trước đó có bài, cập nhật trạng thái thành false
            console.log(`No song playing, stopping previous track: ${previousTrackId}`);
            updateUserListeningStatus(previousTrackId, false);
            setPreviousTrackId(null);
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

    // Cập nhật progress
    const updateProgress = () => {
        if (audioPlayer && isPlaying) {
            setCurrentTime(audioPlayer.seek());
            requestAnimationFrame(updateProgress);
        }
    };

    const togglePlay = () => {
        if (!audioPlayer) return;

        if (isPlaying) {
            audioPlayer.pause();
        } else {
            audioPlayer.play();
        }
    };

    return (
        <Context.Provider
            value={{
                isLogin,
                setIsLogin,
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
                setCurrentTime,
                audioPlayer,
                togglePlay,
            }}
        >
            {children}
        </Context.Provider>
    );
};

export default Context; 