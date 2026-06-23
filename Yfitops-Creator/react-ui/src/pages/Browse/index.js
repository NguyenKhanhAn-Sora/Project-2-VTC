import styles from './Browse.module.scss';
import classNames from 'classnames/bind';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getGenresByType } from '../../services/api';
import LoadingAnimation from '../../components/LoadingAnimation';

function Browse() {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();

    // State for genres
    const [trackGenres, setTrackGenres] = useState([]);
    const [podcastGenres, setPodcastGenres] = useState([]);
    const [loadingTracks, setLoadingTracks] = useState(true);
    const [loadingPodcasts, setLoadingPodcasts] = useState(true);
    const [errorTracks, setErrorTracks] = useState(null);
    const [errorPodcasts, setErrorPodcasts] = useState(null);

    // Fetch genres on component mount
    useEffect(() => {
        fetchTrackGenres();
        fetchPodcastGenres();
    }, []);

    const fetchTrackGenres = async () => {
        try {
            setLoadingTracks(true);
            const response = await getGenresByType('track');
            if (response.success && response.data) {
                setTrackGenres(response.data);
            } else {
                setErrorTracks('Failed to load track genres');
            }
        } catch (error) {
            console.error('Error fetching track genres:', error);
            setErrorTracks('Failed to load track genres');
        } finally {
            setLoadingTracks(false);
        }
    };

    const fetchPodcastGenres = async () => {
        try {
            setLoadingPodcasts(true);
            const response = await getGenresByType('podcast');
            if (response.success && response.data) {
                setPodcastGenres(response.data);
            } else {
                setErrorPodcasts('Failed to load podcast genres');
            }
        } catch (error) {
            console.error('Error fetching podcast genres:', error);
            setErrorPodcasts('Failed to load podcast genres');
        } finally {
            setLoadingPodcasts(false);
        }
    };

    // Handle genre click navigation
    const handleGenreClick = (genre, type) => {
        if (type === 'track') {
            navigate(`/browse/tracks/${genre.genre_id}`);
        } else if (type === 'podcast') {
            navigate(`/browse/podcasts/${genre.genre_id}`);
        }
    };

    return (
        <div className={cx('browse--root')}>
            <div className={cx('browse-container')}>
                <div className={cx('browse-header')}>
                    <h1 className={cx('browse-title')}>Browse</h1>
                    <p className={cx('browse-subtitle')}>Discover music and podcasts by genre</p>
                </div>

                {/* Browse Tracks Section */}
                <section className={cx('browse-section')}>
                    <div className={cx('section-header')}>
                        <h2 className={cx('section-title')}>Browse Tracks</h2>
                        <p className={cx('section-subtitle')}>Explore music by genre</p>
                    </div>

                    {loadingTracks ? (
                        <div className={cx('loading-container')}>
                            <LoadingAnimation />
                        </div>
                    ) : errorTracks ? (
                        <div className={cx('error-container')}>
                            <p className={cx('error-message')}>{errorTracks}</p>
                            <button 
                                className={cx('retry-button')} 
                                onClick={fetchTrackGenres}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : (
                        <div className={cx('genres-grid')}>
                            {trackGenres.map((genre) => (
                                <div 
                                    key={genre.genre_id} 
                                    className={cx('genre-card')}
                                    onClick={() => handleGenreClick(genre, 'track')}
                                >
                                    <div className={cx('genre-image')}>
                                        <img 
                                            src={genre.genre_image_url || 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb'} 
                                            alt={genre.name}
                                            onError={(e) => {
                                                e.target.src = 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb';
                                            }}
                                        />
                                        <div className={cx('genre-overlay')}>
                                            <svg 
                                                className={cx('play-icon')} 
                                                viewBox="0 0 24 24" 
                                                fill="currentColor"
                                            >
                                                <path d="M8 5v14l11-7z"/>
                                            </svg>
                                        </div>
                                    </div>
                                    <div className={cx('genre-info')}>
                                        <h3 className={cx('genre-name')}>{genre.name}</h3>
                                        <span className={cx('genre-type')}>Music</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Browse Podcasts Section */}
                <section className={cx('browse-section')}>
                    <div className={cx('section-header')}>
                        <h2 className={cx('section-title')}>Browse Podcasts</h2>
                        <p className={cx('section-subtitle')}>Discover podcasts by topic</p>
                    </div>

                    {loadingPodcasts ? (
                        <div className={cx('loading-container')}>
                            <LoadingAnimation />
                        </div>
                    ) : errorPodcasts ? (
                        <div className={cx('error-container')}>
                            <p className={cx('error-message')}>{errorPodcasts}</p>
                            <button 
                                className={cx('retry-button')} 
                                onClick={fetchPodcastGenres}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : (
                        <div className={cx('genres-grid')}>
                            {podcastGenres.map((genre) => (
                                <div 
                                    key={genre.genre_id} 
                                    className={cx('genre-card')}
                                    onClick={() => handleGenreClick(genre, 'podcast')}
                                >
                                    <div className={cx('genre-image')}>
                                        <img 
                                            src={genre.genre_image_url || 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb'} 
                                            alt={genre.name}
                                            onError={(e) => {
                                                e.target.src = 'https://i.scdn.co/image/ab67fb8200005caf474a477debc822a3a45c5acb';
                                            }}
                                        />
                                        <div className={cx('genre-overlay')}>
                                            <svg 
                                                className={cx('play-icon')} 
                                                viewBox="0 0 24 24" 
                                                fill="currentColor"
                                            >
                                                <path d="M8 5v14l11-7z"/>
                                            </svg>
                                        </div>
                                    </div>
                                    <div className={cx('genre-info')}>
                                        <h3 className={cx('genre-name')}>{genre.name}</h3>
                                        <span className={cx('genre-type')}>Podcast</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Browse;
