import styles from './ArtistsHome.module.scss';
import classNames from 'classnames/bind';
import { useEffect, useState, useRef, useContext } from 'react';
import { Link } from 'react-router-dom';
import ReactPlayer from 'react-player';
import { getArtistsWithVideos } from '../../../../services/artistsService';
import Context from '../../../../store/Context';
import { logout, isAuthenticated } from '../../../../services/authService';
// import spotifyLogo from '../../../../assets/artists/spotify-logo.png';
// import arrowLeftIcon from '../../../../assets/artists/arrow-left-icon.svg';
// import arrowRightIcon from '../../../../assets/artists/arrow-right-icon.svg';
// import xIcon from '../../../../assets/artists/x-icon.png';
// import instaIcon from '../../../../assets/artists/insta-icon.png';
// import socialBg from '../../../../assets/artists/social-bg.png';

// Logo Yfitops SVG
const yfitopsLogo = (
    <svg width="120" height="40" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="80" cy="80" r="56" stroke="#a78bfa" fill='none' strokeWidth="10"/>
        <circle cx="80" cy="80" r="20" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
        <circle cx="80" cy="80" r="9" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
        <path d="M138 80 
                A58 58 0 0 0 117 118
                L110 111
                M110 111 
                L94 95
                M110 111
                L110 117
                " stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="110" cy="111" r="4" fill="none" stroke="#a78bfa" strokeWidth="5"/>
    </svg>
);
const arrowLeftIcon = 'https://cdn0.iconfinder.com/data/icons/navigation-set-arrows-part-one/32/ChevronLeft-512.png';
const arrowRightIcon = 'https://cdn0.iconfinder.com/data/icons/navigation-set-arrows-part-one/32/ChevronRight-512.png';
const xIcon = 'https://upload.wikimedia.org/wikipedia/commons/5/57/X_logo_2023_%28white%29.png';
const instaIcon = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Instagram_icon.png/2048px-Instagram_icon.png';
const bannerVideoUrl = 'https://stream.mux.com/TXITBJlLBE0100HhsnSUxPcOvsD46JrJ00YaDtmcyn2M8Y.m3u8?t=0.001&max_resolution=720p';
const appStoresImage = 'https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg';
const googlePlayImage = 'https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg';
const videoUrl = 'https://stream.mux.com/TXITBJlLBE0100HhsnSUxPcOvsD46JrJ00YaDtmcyn2M8Y.m3u8?t=0.001&max_resolution=720p';
const languageIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="2"/>
    <path d="M12 1C12 1 16.8 6 16.8 12C16.8 18 12 23 12 23" stroke="white" strokeWidth="2"/>
    <path d="M12 1C12 1 7.2 6 7.2 12C7.2 18 12 23 12 23" stroke="white" strokeWidth="2"/>
    <path d="M2 12H22" stroke="white" strokeWidth="2"/>
    <path d="M1 8H23" stroke="white" strokeWidth="2"/>
    <path d="M1 16H23" stroke="white" strokeWidth="2"/>
  </svg>
);

function ArtistsHome() {
    const cx = classNames.bind(styles);
    const { isLogin } = useContext(Context);
    const [currentSlide, setCurrentSlide] = useState(0);
    const sliderRef = useRef(null);
    const [visibleSlides, setVisibleSlides] = useState(4); // Mặc định hiển thị 4 slide
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(true);
    const [showVideo, setShowVideo] = useState(false);
    const [showAudio, setShowAudio] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [currentVideoId, setCurrentVideoId] = useState(null);
    const [currentArtist, setCurrentArtist] = useState(null);
    const [artistsData, setArtistsData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Fetch dữ liệu nghệ sĩ khi component mount
    useEffect(() => {
        const fetchArtists = async () => {
            setIsLoading(true);
            try {
                const data = await getArtistsWithVideos();
                setArtistsData(data);
            } catch (error) {
                console.error('Không thể lấy dữ liệu nghệ sĩ:', error);
            } finally {
                setIsLoading(false);
            }
        };
        
        fetchArtists();
    }, []);
    
    useEffect(() => {
        // Theo dõi cuộn trang để thay đổi style của header
        const handleScroll = () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            setIsScrolled(scrollTop > 50);
        };
        
        window.addEventListener('scroll', handleScroll);
        
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);
    
    useEffect(() => {
        // Cập nhật số lượng slide hiển thị dựa vào kích thước màn hình
        const updateVisibleSlides = () => {
            if (window.innerWidth <= 768) {
                setVisibleSlides(2);
            } else if (window.innerWidth <= 1200) {
                setVisibleSlides(3);
            } else {
                setVisibleSlides(4);
            }
        };
        
        updateVisibleSlides();
        window.addEventListener('resize', updateVisibleSlides);
        
        return () => {
            window.removeEventListener('resize', updateVisibleSlides);
        };
    }, []);
    
    // Kiểm tra khả năng scroll
    useEffect(() => {
        if (artistsData.length > 0) {
            setCanScrollPrev(currentSlide > 0);
            setCanScrollNext(currentSlide < artistsData.length - visibleSlides);
        }
    }, [currentSlide, visibleSlides, artistsData]);
    
    // Xử lý cuộn ngang bằng wheel hoặc trackpad
    const handleWheel = (e) => {
        if (sliderRef.current) {
            e.preventDefault();
            if (e.deltaY > 0 && canScrollNext) {
                handleNextSlide();
            } else if (e.deltaY < 0 && canScrollPrev) {
                handlePrevSlide();
            }
        }
    };
    
    // Thêm event listener cho wheel event
    useEffect(() => {
        const sliderElement = sliderRef.current;
        if (sliderElement) {
            sliderElement.addEventListener('wheel', handleWheel, { passive: false });
            
            return () => {
                sliderElement.removeEventListener('wheel', handleWheel);
            };
        }
    }, [canScrollNext, canScrollPrev]);
    
    const handlePrevSlide = () => {
        if (sliderRef.current && currentSlide > 0) {
            // Chuyển đúng 1 slide mỗi lần
            const itemWidth = sliderRef.current.querySelector('.' + styles['video-item']).offsetWidth;
            const gap = 24; // Khoảng cách giữa các item - đồng bộ với giá trị gap trong CSS
            
            // Chuyển chính xác 1 slide
            sliderRef.current.scrollBy({
                left: -(itemWidth + gap),
                behavior: 'smooth'
            });
            
            setCurrentSlide(prev => prev - 1);
        }
    };
    
    const handleNextSlide = () => {
        if (sliderRef.current && currentSlide < artistsData.length - visibleSlides) {
            // Chuyển đúng 1 slide mỗi lần
            const itemWidth = sliderRef.current.querySelector('.' + styles['video-item']).offsetWidth;
            const gap = 24; // Khoảng cách giữa các item - đồng bộ với giá trị gap trong CSS
            
            // Chuyển chính xác 1 slide
            sliderRef.current.scrollBy({
                left: itemWidth + gap,
                behavior: 'smooth'
            });
            
            setCurrentSlide(prev => prev + 1);
        }
    };

    // Xử lý phím mũi tên để điều hướng slider
    const handleKeyDown = (e) => {
        if (e.key === 'ArrowLeft' && canScrollPrev) {
            handlePrevSlide();
        } else if (e.key === 'ArrowRight' && canScrollNext) {
            handleNextSlide();
        }
    };
    
    // Thêm event listener cho keyboard navigation
    useEffect(() => {
        if (artistsData.length > 0) {
            window.addEventListener('keydown', handleKeyDown);
            return () => {
                window.removeEventListener('keydown', handleKeyDown);
            };
        }
    }, [canScrollPrev, canScrollNext, artistsData]);

    // Đảm bảo chỉ hiển thị số lượng slide phù hợp
    useEffect(() => {
        if (sliderRef.current) {
            // Thiết lập vị trí scroll ban đầu
            sliderRef.current.scrollLeft = 0;
            setCurrentSlide(0);
        }
    }, [visibleSlides]);
    
    const handleArtistClick = (artist) => {
        if (artist.preview_url) {
            // Dùng preview_url của Spotify thay vì YouTube video
            setCurrentArtist(artist);
            setShowAudio(true);
        } else if (artist.videoId) {
            // Fallback to YouTube nếu không có preview_url
            setCurrentVideoId(artist.videoId);
            setShowVideo(true);
        }
    };
    
    const handleCloseAudio = () => {
        setShowAudio(false);
    };
    
    const handleCloseVideo = () => {
        setShowVideo(false);
    };
    
    const handleLogout = async () => {
        await logout();
    };

    return (
        <div className={cx('artists-home')}>
            {/* Header */}
            <header className={cx('header', { scrolled: isScrolled })}>
                <div className={cx('logo-container')}>
                    <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg" className={cx('logo')}>
                        <circle cx="80" cy="80" r="56" stroke="#a78bfa" fill='none' strokeWidth="10"/>
                        <circle cx="80" cy="80" r="20" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
                        <circle cx="80" cy="80" r="9" stroke="#a78bfa" fill='none'  strokeWidth="10"/>
                        <path d="M138 80 
                                A58 58 0 0 0 117 118
                                L110 111
                                M110 111 
                                L94 95
                                M110 111
                                L110 117
                                " stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        <circle cx="110" cy="111" r="4" fill="none" stroke="#a78bfa" strokeWidth="5"/>
                    </svg>
                    <span className={cx('logo-text')}>for Artists</span>
                </div>
                
                <nav className={cx('navigation')}>
                    <a href="#" className={cx('nav-link')}>Get started</a>
                    <a href="#" className={cx('nav-link')}>Features</a>
                    <a href="#" className={cx('nav-link')}>Resources</a>
                    <a href="#" className={cx('nav-link')}>Help</a>
                </nav>
                
                <div className={cx('buttons-container')}>
                    <div className={cx('language-icon')}>
                        {languageIcon}
                    </div>
                    {isLogin || isAuthenticated() ? (
                        <button onClick={handleLogout} className={cx('button', 'secondary')}>Logout</button>
                    ) : (
                        <Link to="/login" className={cx('button', 'secondary')}>Login</Link>
                    )}
                                                <Link to="/artists.Yfitops/claim" className={cx('button', 'primary')}>Get access</Link>
                </div>
            </header>

            {/* Banner */}
            <div className={cx('banner')}>
                <div className={cx('banner-video')}>
                    <ReactPlayer
                        url={bannerVideoUrl}
                        playing
                        loop
                        muted
                        width="100%"
                        height="100%"
                        playsinline
                        config={{
                            file: {
                                attributes: {
                                    crossOrigin: "anonymous"
                                }
                            }
                        }}
                        className={cx('react-player')}
                    />
                </div>
                <div className={cx('banner-overlay')}></div>
                <div className={cx('banner-content')}>
                    <h1 className={cx('banner-title')}>Where your music</h1>
                    <h1 className={cx('banner-title')}>is everything</h1>
                    <p className={cx('banner-description')}>
                        Create your sound, touch hearts, and let the world feel what you feel.
                    </p>
                </div>
            </div>

            {/* Features */}
            <div className={cx('features')}>
                <div className={cx('features-content')}>
                    <div className={cx('feature-content-container')}>
                        <span className={cx('feature-tag')}>FEATURES</span>
                        <h2 className={cx('feature-title')}>
                            Tools built for <br />
                            your music
                        </h2>
                        <p className={cx('feature-description')}>
                            Grow your career while keeping your music at the center. With
                            Yfitops for Artists, you can amplify your reach, serve up
                            videos, build pre-release hype, and sell merch and tickets –
                            right where streaming happens.
                        </p>
                        
                        <div className={cx('features-grid')}>
                            <div className={cx('feature-item')}>
                                <div className={cx('feature-icon')}>📈</div>
                                <div className={cx('feature-text')}>
                                    <h3>Real-time Analytics</h3>
                                    <p>Track your performance and understand your audience with detailed insights and streaming data.</p>
                                </div>
                            </div>
                            
                            <div className={cx('feature-item')}>
                                <div className={cx('feature-icon')}>🎵</div>
                                <div className={cx('feature-text')}>
                                    <h3>Music Promotion</h3>
                                    <p>Submit your unreleased tracks to playlist editors and build anticipation for new releases.</p>
                                </div>
                            </div>
                            
                            <div className={cx('feature-item')}>
                                <div className={cx('feature-icon')}>🌟</div>
                                <div className={cx('feature-text')}>
                                    <h3>Artist Profile</h3>
                                    <p>Customize your profile, add photos, and tell your story to connect with fans worldwide.</p>
                                </div>
                            </div>
                            
                            <div className={cx('feature-item')}>
                                <div className={cx('feature-icon')}>🛍️</div>
                                <div className={cx('feature-text')}>
                                    <h3>Merch & Tickets</h3>
                                    <p>Sell merchandise and concert tickets directly through your Yfitops profile to monetize your fanbase.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* New Analytics Section */}
            <div className={cx('analytics-section')}>
                <div className={cx('analytics-container')}>
                    <div className={cx('analytics-content')}>
                        <div className={cx('analytics-text')}>
                            <span className={cx('analytics-tag')}>ANALYTICS</span>
                            <h2 className={cx('analytics-title')}>
                                Understand your fans like never before
                            </h2>
                            <p className={cx('analytics-description')}>
                                Get deep insights into who's listening, where they're from, 
                                and how they discover your music. Use real-time data to make 
                                informed decisions about your next release.
                            </p>
                            <div className={cx('analytics-features')}>
                                <div className={cx('feature-item')}>
                                    <div className={cx('feature-icon')}>📊</div>
                                    <div className={cx('feature-text')}>
                                        <h4>Real-time streaming data</h4>
                                        <p>Track your plays as they happen</p>
                                    </div>
                                </div>
                                <div className={cx('feature-item')}>
                                    <div className={cx('feature-icon')}>🌍</div>
                                    <div className={cx('feature-text')}>
                                        <h4>Global audience insights</h4>
                                        <p>See where your fans are listening</p>
                                    </div>
                                </div>
                                <div className={cx('feature-item')}>
                                    <div className={cx('feature-icon')}>🎯</div>
                                    <div className={cx('feature-text')}>
                                        <h4>Demographic breakdown</h4>
                                        <p>Know your audience better</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className={cx('analytics-visual')}>
                            <div className={cx('analytics-chart')}>
                                <div className={cx('chart-header')}>
                                    <h3>Monthly Listeners</h3>
                                    <span className={cx('chart-growth')}>+24.5%</span>
                                </div>
                                <div className={cx('chart-bars')}>
                                    <div className={cx('bar')} style={{height: '40%'}}></div>
                                    <div className={cx('bar')} style={{height: '60%'}}></div>
                                    <div className={cx('bar')} style={{height: '80%'}}></div>
                                    <div className={cx('bar')} style={{height: '95%'}}></div>
                                    <div className={cx('bar')} style={{height: '70%'}}></div>
                                    <div className={cx('bar')} style={{height: '100%'}}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Success Stories Section */}
            <div className={cx('success-stories')}>
                <div className={cx('success-container')}>
                    <div className={cx('success-header')}>
                        <span className={cx('success-tag')}>SUCCESS STORIES</span>
                        <h2 className={cx('success-title')}>
                            Artists making it happen
                        </h2>
                        <p className={cx('success-subtitle')}>
                            Real stories from artists who've grown their careers with Yfitops for Artists
                        </p>
                    </div>
                    
                    <div className={cx('stories-grid')}>
                        <div className={cx('story-card')}>
                            <div className={cx('story-image')}>
                                <img src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop" alt="Artist 1" />
                                <div className={cx('play-overlay')}>
                                    <div className={cx('play-btn')}>▶</div>
                                </div>
                            </div>
                            <div className={cx('story-content')}>
                                <h3>Luna Martinez</h3>
                                <p>"Yfitops for Artists helped me understand my audience and grow from 1K to 100K monthly listeners in just 6 months."</p>
                                <div className={cx('story-stats')}>
                                    <span>100K+ monthly listeners</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className={cx('story-card')}>
                            <div className={cx('story-image')}>
                                <img src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop" alt="Artist 2" />
                                <div className={cx('play-overlay')}>
                                    <div className={cx('play-btn')}>▶</div>
                                </div>
                            </div>
                            <div className={cx('story-content')}>
                                <h3>The Midnight Collective</h3>
                                <p>"The real-time data helped us plan our tour and connect with fans in cities we never knew were listening."</p>
                                <div className={cx('story-stats')}>
                                    <span>500K+ monthly listeners</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className={cx('story-card')}>
                            <div className={cx('story-image')}>
                                <img src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=400&h=400&fit=crop" alt="Artist 3" />
                                <div className={cx('play-overlay')}>
                                    <div className={cx('play-btn')}>▶</div>
                                </div>
                            </div>
                            <div className={cx('story-content')}>
                                <h3>Jake Rivers</h3>
                                <p>"From bedroom producer to playlist features - Yfitops for Artists showed me exactly what my fans wanted to hear."</p>
                                <div className={cx('story-stats')}>
                                    <span>250K+ monthly listeners</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tools Showcase */}
            <div className={cx('tools-showcase')}>
                <div className={cx('tools-container')}>
                    <div className={cx('tools-header')}>
                        <span className={cx('tools-tag')}>TOOLS & FEATURES</span>
                        <h2 className={cx('tools-title')}>
                            Everything you need to succeed
                        </h2>
                    </div>
                    
                    <div className={cx('tools-grid')}>
                        <div className={cx('tool-card', 'large')}>
                            <div className={cx('tool-icon')}>🎵</div>
                            <h3>Canvas & Video Content</h3>
                            <p>Add visual loops and videos to your tracks to make them stand out in playlists and catch listeners' attention.</p>
                            <div className={cx('tool-preview')}>
                                <div className={cx('canvas-demo')}></div>
                            </div>
                        </div>
                        
                        <div className={cx('tool-card')}>
                            <div className={cx('tool-icon')}>📅</div>
                            <h3>Release Radar</h3>
                            <p>Schedule and promote your releases with built-in marketing tools.</p>
                        </div>
                        
                        <div className={cx('tool-card')}>
                            <div className={cx('tool-icon')}>🎯</div>
                            <h3>Playlist Pitching</h3>
                            <p>Submit unreleased music directly to Yfitops's editorial team.</p>
                        </div>
                        
                        <div className={cx('tool-card')}>
                            <div className={cx('tool-icon')}>👥</div>
                            <h3>Fan Insights</h3>
                            <p>Understand your audience demographics and listening habits.</p>
                        </div>
                        
                        <div className={cx('tool-card')}>
                            <div className={cx('tool-icon')}>🛍️</div>
                            <h3>Merch & Tickets</h3>
                            <p>Sell merchandise and event tickets directly on your artist profile.</p>
                        </div>
                        
                        <div className={cx('tool-card')}>
                            <div className={cx('tool-icon')}>📱</div>
                            <h3>Mobile App</h3>
                            <p>Manage your music career on the go with real-time notifications.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Section */}
            <div className={cx('stats-section')}>
                <div className={cx('stats-container')}>
                    <div className={cx('stats-content')}>
                        <h2 className={cx('stats-title')}>
                            Join millions of artists worldwide
                        </h2>
                        <div className={cx('stats-grid')}>
                            <div className={cx('stat-item')}>
                                <div className={cx('stat-number')}>8M+</div>
                                <div className={cx('stat-label')}>Artists using our platform</div>
                            </div>
                            <div className={cx('stat-item')}>
                                <div className={cx('stat-number')}>100+</div>
                                <div className={cx('stat-label')}>Countries reached</div>
                            </div>
                            <div className={cx('stat-item')}>
                                <div className={cx('stat-number')}>4B+</div>
                                <div className={cx('stat-label')}>Hours streamed daily</div>
                            </div>
                            <div className={cx('stat-item')}>
                                <div className={cx('stat-number')}>500M+</div>
                                <div className={cx('stat-label')}>Active listeners</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Optional: Commented out the original "Hear from artists" section */}
            {/* 
            <div className={cx('slider')}>
                <div className={cx('slider-header')}>
                    <h2 className={cx('slider-title')}>Hear from artists</h2>
                </div>
                // ... rest of slider content ...
            </div>
            */}

            {/* Call to Action */}
            <div className={cx('cta')}>
                <h2 className={cx('cta-title')}>
                    Ready to claim your Yfitops for Artists account?
                </h2>
                                            <Link to="/artists.Yfitops/claim" className={cx('cta-button')}>Get started</Link>
            </div>

            {/* Footer */}
            <footer className={cx('footer')}>
                <div className={cx('footer-up')}>
                    <div className={cx('footer-logo')}>
                        {yfitopsLogo}
                    </div>
                    
                    <div className={cx('footer-links')}>
                        <div className={cx('footer-column')}>
                            <h3 className={cx('footer-heading')}>Helpful Links</h3>
                            <a href="#" className={cx('footer-link')}>About</a>
                            <a href="#" className={cx('footer-link')}>Press & Media</a>
                            <a href="#" className={cx('footer-link')}>Providers</a>
                            <a href="#" className={cx('footer-link')}>Loud & Clear</a>
                            <a href="#" className={cx('footer-link')}>Contact Us</a>
                        </div>
                        
                        <div className={cx('footer-column')}>
                            <h3 className={cx('footer-heading')}>Artist Tools</h3>
                            <a href="#" className={cx('footer-link')}>About</a>
                            <a href="#" className={cx('footer-link')}>Press & Media</a>
                        </div>
                        
                        <div className={cx('footer-column')}>
                            <h3 className={cx('footer-heading')}>Get The App</h3>
                            <div className={cx('download-buttons')}>
                                <a href="#" target="_blank" rel="noopener noreferrer">
                                    <img src={appStoresImage} alt="Download on App Store" />
                                </a>
                                <a href="#" target="_blank" rel="noopener noreferrer">
                                    <img src={googlePlayImage} alt="Get it on Google Play" />
                                </a>
                            </div>
                        </div>
                    </div>
                    
                    <div className={cx('social-media')}>
                        <div className={cx('social-icons')}>
                            <a href="#" className={cx('social-icon')}>
                                <img src={xIcon} alt="X" />
                            </a>
                            <a href="#" className={cx('social-icon')}>
                                <img src={instaIcon} alt="Instagram" />
                            </a>
                        </div>
                    </div>
                </div>
                
                <div className={cx('divider')}></div>
                
                <div className={cx('footer-down')}>
                    <span className={cx('copyright')}>©2025 Yfitops Inc</span>
                    <a href="#" className={cx('legal-link')}>Legal</a>
                    <a href="#" className={cx('legal-link')}>Privacy</a>
                    <a href="#" className={cx('legal-link')}>Cookies</a>
                </div>
            </footer>
        </div>
    );
}

export default ArtistsHome; 