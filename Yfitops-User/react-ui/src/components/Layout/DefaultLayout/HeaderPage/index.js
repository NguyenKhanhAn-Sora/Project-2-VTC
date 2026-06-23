import styles from './HeaderPage.module.scss';
import classNames from 'classnames/bind';
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { searchItems, getSearchHistory, clearSearchHistory, deleteSearchHistoryItem } from '../../../../services/api';

function HeaderPage() {
    const cx = classNames.bind(styles);
    const navigate = useNavigate();
    const [searchValue, setSearchValue] = useState('');
    const [searchHistory, setSearchHistory] = useState([]);
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [showSearchResult, setShowSearchResult] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [isAnimating, setIsAnimating] = useState(false);
    const inputRef = useRef(null);
    const searchTimeoutRef = useRef(null);
    const suggestionRefs = useRef([]);

    
    useEffect(() => {
        fetchSearchHistory();
    }, []);    const fetchSearchHistory = async () => {
        try {
            const response = await getSearchHistory(7); 
            if (response.success === true) { 
                setSearchHistory(response.history || []); 
            }
        } catch (error) {
            console.error('Error fetching search history:', error);
        }
    };const handleSearchSubmit = (query = searchValue) => {
        if (!query.trim()) return;
        
        
        navigate(`/search?q=${encodeURIComponent(query.trim())}&type=all`);
        setShowSearchResult(false);
        setSearchValue('');
    };    
    const handleSuggestionClick = (item) => {
        console.log('🎯 handleSuggestionClick called with:', item);
        setIsAnimating(true);
        
        if (!item.title.trim()) {
            console.log('❌ No title found');
            return;
        }
        
        
        setTimeout(() => {
              const typeMapping = {
                'track': 'track',
                'artist': 'artist', 
                'podcast': 'podcast',
                'creator': 'creator',
                'album': 'album',
                'playlist': 'playlist',
                'playlist_artist': 'playlist_artist',
                'profile': 'profile'
            };
            
            const searchType = typeMapping[item.type] || 'all';
            const navigateUrl = `/search?q=${encodeURIComponent(item.title.trim())}&type=${searchType}`;
            
            console.log('🚀 Navigating to:', navigateUrl);
            
            
            navigate(navigateUrl);
            setShowSearchResult(false);
            setSearchValue('');
            setSelectedIndex(-1);
            setIsAnimating(false);
        }, 200);
    };
    const handleHistoryClick = (historyItem) => {
        if (!historyItem.query.trim()) return; 
        
        
        const searchType = historyItem.type || 'all'; 
        
        
        navigate(`/search?q=${encodeURIComponent(historyItem.query.trim())}&type=${searchType}`);
        setShowSearchResult(false);
        setSearchValue('');
    };

    const handleKeyPress = (e) => {
        const allItems = [...searchSuggestions, ...searchHistory];
        
        if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && allItems[selectedIndex]) {
                const item = allItems[selectedIndex];
                if (item.title) {
                    handleSuggestionClick(item);
                } else if (item.query) {
                    handleHistoryClick(item);
                }
            } else {
                handleSearchSubmit();
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, allItems.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, -1));
        } else if (e.key === 'Escape') {
            setShowSearchResult(false);
            setSelectedIndex(-1);
        }
    };

    const handleSearchInputChange = (e) => {
        const value = e.target.value;
        setSearchValue(value);
        setSelectedIndex(-1); 
        setIsAnimating(true);

        
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        
        if (value.trim().length >= 2) {
            searchTimeoutRef.current = setTimeout(() => {
                fetchSearchSuggestions(value.trim());
                setIsAnimating(false);
            }, 300);
        } else {
            setSearchSuggestions([]);
            setIsAnimating(false);
        }
    };    const fetchSearchSuggestions = async (query) => {
        console.log('🔍 fetchSearchSuggestions called with:', query);
        setLoading(true);
        try {
            const response = await searchItems(query, 'all', 5);
            console.log('📨 fetchSearchSuggestions response:', response);
            
            if (response.success === true) { 
                console.log('✅ Suggestions successful, processing data:', response.data);
                const suggestions = [];
                
                
                if (response.data.tracks && response.data.tracks.length > 0) {
                    suggestions.push(...response.data.tracks.slice(0, 3).map(track => ({
                        type: 'track',
                        id: track.track_id,
                        title: track.title,
                        subtitle: track.artist_name,
                        image: track.cover_image
                    })));
                }                
                if (response.data.artists && response.data.artists.length > 0) {
                    suggestions.push(...response.data.artists.slice(0, 2).map(artist => ({
                        type: 'artist',
                        id: artist.artist_id,
                        title: artist.name,
                        subtitle: 'Artist',
                        image: artist.profile_image_url
                    })));
                }

                
                if (response.data.albums && response.data.albums.length > 0) {
                    suggestions.push(...response.data.albums.slice(0, 1).map(album => ({
                        type: 'album',
                        id: album.album_id,
                        title: album.title,
                        subtitle: `Album • ${album.artist_name || 'Unknown Artist'}`,
                        image: album.image_url
                    })));
                }                
                if (response.data.playlists && response.data.playlists.length > 0) {
                    suggestions.push(...response.data.playlists.slice(0, 1).map(playlist => ({
                        type: 'playlist',
                        id: playlist.playlist_id,
                        title: playlist.title,
                        subtitle: `Playlist • ${playlist.owner?.name || 'Unknown Creator'}`,
                        image: playlist.image_url
                    })));
                }

                // Playlist Artists
                if (response.data.playlist_artists && response.data.playlist_artists.length > 0) {
                    suggestions.push(...response.data.playlist_artists.slice(0, 1).map(playlistArtist => ({
                        type: 'playlist_artist',
                        id: playlistArtist.playlist_id,
                        title: playlistArtist.title,
                        subtitle: `Artist Playlist • ${playlistArtist.artist?.name || 'Unknown Artist'}`,
                        image: playlistArtist.image_url
                    })));
                }

                
                if (response.data.podcasts && response.data.podcasts.length > 0) {
                    suggestions.push(...response.data.podcasts.slice(0, 1).map(podcast => ({
                        type: 'podcast',
                        id: podcast.podcast_id,
                        title: podcast.title,
                        subtitle: `Podcast • ${podcast.publisher_name || podcast.creator_name || 'Unknown Publisher'}`,
                        image: podcast.cover_image
                    })));
                }                
                if (response.data.creators && response.data.creators.length > 0) {
                    suggestions.push(...response.data.creators.slice(0, 1).map(creator => ({
                        type: 'creator',
                        id: creator.creator_id,
                        title: creator.publisher_name || creator.creator_name,
                        subtitle: `Publisher • ${creator.category || 'Unknown Category'}`,
                        image: creator.avatar_url
                    })));
                }

                
                if (response.data.profiles && response.data.profiles.length > 0) {
                    suggestions.push(...response.data.profiles.slice(0, 1).map(profile => ({
                        type: 'profile',
                        id: profile.user_id,
                        title: profile.display_name,
                        subtitle: 'Profile',
                        image: profile.profile_image_url
                    })));
                }

                console.log('📋 Setting suggestions:', suggestions);
                setSearchSuggestions(suggestions);
            } else {
                console.log('❌ Suggestions failed:', response);
            }
        } catch (error) {
            console.error('💥 Error fetching search suggestions:', error);
        } finally {
            setLoading(false);
        }
    };    const handleClearSearchHistory = async () => {
        try {
            await clearSearchHistory();
            setSearchHistory([]);
        } catch (error) {
            console.error('Error clearing search history:', error);
        }
    };

    const handleDeleteHistoryItem = async (query, event) => {
        event.stopPropagation(); 
        try {
            const response = await deleteSearchHistoryItem(query);
            if (response.success) {
                
                setSearchHistory(prev => prev.filter(item => item.search_query !== query));
            }
        } catch (error) {
            console.error('Error deleting search history item:', error);
        }
    };

    const handleOnClickBtnDeleteValue = () => {
        setSearchValue('');
        setSearchSuggestions([]);
        setShowSearchResult(false);
    };

    useEffect(() => {
        const inputElement = inputRef.current;
        if (inputElement) {
            const handleInputFocus = () => {
                setShowSearchResult(true);
            };            const handleInputBlur = () => {
                
                setTimeout(() => {
                    setShowSearchResult(false);
                }, 200);
            };

            inputElement.addEventListener('focus', handleInputFocus);
            inputElement.addEventListener('blur', handleInputBlur);

            return () => {
                inputElement.removeEventListener('focus', handleInputFocus);
                inputElement.removeEventListener('blur', handleInputBlur);
            };
        }
    }, []);

    
    useEffect(() => {
        if (selectedIndex >= 0 && suggestionRefs.current[selectedIndex]) {
            suggestionRefs.current[selectedIndex].scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }
    }, [selectedIndex]);

    
    useEffect(() => {
        setSelectedIndex(-1);
    }, [searchSuggestions, searchHistory]);

    // Format type display text
    const formatTypeDisplay = (type) => {
        const typeMapping = {
            'track': 'Track',
            'artist': 'Artist',
            'album': 'Album',
            'playlist': 'Playlist',
            'playlist_artist': 'Artist Playlist',
            'podcast': 'Podcast',
            'creator': 'Creator',
            'profile': 'Profile'
        };
        
        return typeMapping[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    return (
        <div className={cx('header-page--root')}>
            <div className={cx('header-wrapper')}>
                <div className={cx('header--main')}>
                    <ul className={cx('nav-list--main')}>
                        <li className={cx('nav-item--main')}>
                            <Link to="/">
                                <a href="" className={cx('nav-item-link--main')}>
                                    All
                                </a>
                            </Link>
                        </li>
                        <li className={cx('nav-item--main')}>
                            <Link to="/musicpage">
                                <a href="" className={cx('nav-item-link--main')}>
                                    Music
                                </a>
                            </Link>
                        </li>
                        <li className={cx('nav-item--main')}>
                            <Link to="/podcastpage">
                                <a href="" className={cx('nav-item-link--main')}>
                                    Podcast
                                </a>
                            </Link>
                        </li>
                    </ul>
                    <div className={cx('search-tool')}>
                        <div className={cx('search-tool-wrapper')}>
                            <button className={cx('btn-search-icon')}>
                                <span>
                                    <svg
                                        data-encore-id="icon"
                                        role="img"
                                        aria-hidden="true"
                                        data-testid="search-icon"
                                        viewBox="0 0 24 24"
                                    >
                                        <path d="M10.533 1.27893C5.35215 1.27893 1.12598 5.41887 1.12598 10.5579C1.12598 15.697 5.35215 19.8369 10.533 19.8369C12.767 19.8369 14.8235 19.0671 16.4402 17.7794L20.7929 22.132C21.1834 22.5226 21.8166 22.5226 22.2071 22.132C22.5976 21.7415 22.5976 21.1083 22.2071 20.7178L17.8634 16.3741C19.1616 14.7849 19.94 12.7634 19.94 10.5579C19.94 5.41887 15.7138 1.27893 10.533 1.27893ZM3.12598 10.5579C3.12598 6.55226 6.42768 3.27893 10.533 3.27893C14.6383 3.27893 17.94 6.55226 17.94 10.5579C17.94 14.5636 14.6383 17.8369 10.533 17.8369C6.42768 17.8369 3.12598 14.5636 3.12598 10.5579Z"></path>
                                    </svg>
                                </span>
                            </button>                            <input
                                type="text"
                                placeholder="What do you want to search for?"
                                onChange={handleSearchInputChange}
                                onKeyPress={handleKeyPress}
                                value={searchValue}
                                ref={inputRef}
                            />
                            {searchValue !== '' && (
                                <button
                                    className={cx('btn-delete-value')}
                                    onClick={() => {
                                        handleOnClickBtnDeleteValue();
                                    }}
                                >
                                    <span>
                                        <svg data-encore-id="icon" role="img" aria-hidden="true" viewBox="0 0 24 24">
                                            <path d="M3.293 3.293a1 1 0 0 1 1.414 0L12 10.586l7.293-7.293a1 1 0 1 1 1.414 1.414L13.414 12l7.293 7.293a1 1 0 0 1-1.414 1.414L12 13.414l-7.293 7.293a1 1 0 0 1-1.414-1.414L10.586 12 3.293 4.707a1 1 0 0 1 0-1.414z"></path>
                                        </svg>
                                    </span>
                                </button>
                            )}
                        </div>                          {(showSearchResult && (searchHistory.length > 0 || searchSuggestions.length > 0 || loading)) && (
                            <div 
                                className={cx('search-tool-result')}
                                onMouseLeave={() => setSelectedIndex(-1)}
                            >
                                <div className={cx('search-tool-result-wrapper')}>
                                    {loading && (
                                        <div className={cx('search-loading')}>
                                            <div className={cx('loading-spinner')}></div>
                                            <span>Searching...</span>
                                        </div>
                                    )}
                                    
                                    {!loading && searchSuggestions.length > 0 && (
                                        <div className={cx('search-suggestions')}>
                                            <div className={cx('search-tool-result-header')}>
                                                <h4 className={cx('search-tool-result-header-title')}>Search results</h4>
                                            </div>                                            
                                            <div className={cx('search-tool-result-list')}>
                                                {searchSuggestions.map((item, index) => (
                                                    <div 
                                                        key={`${item.type}-${item.id}`} 
                                                        className={cx('search-tool-result-item', 'suggestion-item', {
                                                            'active': selectedIndex === index
                                                        })}
                                                        onMouseDown={() => handleSuggestionClick(item)}                                                        onMouseEnter={() => setSelectedIndex(index)}
                                                        ref={el => suggestionRefs.current[index] = el}
                                                        tabIndex={0}
                                                        role="option"
                                                        aria-selected={selectedIndex === index}
                                                    >
                                                        <div className={cx('suggestion-image')}>
                                                            <img 
                                                                src={item.image || '/assets/images/default-track.png'} 
                                                                alt={item.title}
                                                                onError={(e) => {
                                                                    e.target.src = '/assets/images/default-track.png';
                                                                }}
                                                            />
                                                        </div>
                                                        <div className={cx('suggestion-info')}>
                                                            <span className={cx('suggestion-title')}>{item.title}</span>
                                                            <span className={cx('suggestion-subtitle')}>{item.subtitle}</span>
                                                        </div>                                                        <div className={cx('suggestion-type')}>
                                                            <span>{formatTypeDisplay(item.type)}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    
                                    {!loading && searchSuggestions.length === 0 && searchHistory.length > 0 && (
                                        <div className={cx('search-history')}>
                                            <div className={cx('search-tool-result-header')}>
                                                <h4 className={cx('search-tool-result-header-title')}>Recent searches</h4>
                                                <button 
                                                    className={cx('search-tool-result-header-clear')}
                                                    onClick={handleClearSearchHistory}
                                                >
                                                    Clear all
                                                </button>
                                            </div>                                            
                                            <div className={cx('search-tool-result-list')}>
                                                {searchHistory.map((item, index) => {
                                                    const historyIndex = searchSuggestions.length + index;
                                                    return (
                                                        <div 
                                                            key={`history-${index}`} 
                                                            className={cx('search-tool-result-item', 'history-item', {
                                                                'active': selectedIndex === historyIndex
                                                            })}
                                                            onMouseDown={() => handleHistoryClick(item)}                                                            onMouseEnter={() => setSelectedIndex(historyIndex)}
                                                            ref={el => suggestionRefs.current[historyIndex] = el}
                                                            tabIndex={0}
                                                            role="option"
                                                            aria-selected={selectedIndex === historyIndex}
                                                        >
                                                        <div className={cx('history-icon')}>
                                                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                                                <path d="M7 1.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM.25 7a6.75 6.75 0 1 1 13.5 0A6.75 6.75 0 0 1 .25 7z"/>
                                                                <path d="M7.25 3.5V7L9.5 9.25l-.75.75L6.5 7.75V3.5h.75z"/>
                                                            </svg>
                                                        </div>                                                        
                                                        <div className={cx('history-info')}>
                                                            <span className={cx('history-query')}>{item.query}</span>
                                                            <span className={cx('history-type')}>{item.type}</span>                                                        </div>
                                                        <button 
                                                            className={cx('history-delete-btn')}
                                                            onClick={(e) => handleDeleteHistoryItem(item.query, e)}
                                                            title="Remove from search history"
                                                        >
                                                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                                                <path d="M3.293 3.293a1 1 0 0 1 1.414 0L8 6.586l3.293-3.293a1 1 0 1 1 1.414 1.414L9.414 8l3.293 3.293a1 1 0 0 1-1.414 1.414L8 9.414l-3.293 3.293a1 1 0 0 1-1.414-1.414L6.586 8 3.293 4.707a1 1 0 0 1 0-1.414z"/>
                                                            </svg>
                                                        </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default HeaderPage;
