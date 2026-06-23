import classNames from 'classnames/bind';
import styles from './Footer.module.scss';
import { Link } from 'react-router-dom';

function Footer() {
    const cx = classNames.bind(styles);

    return (
        <div className={cx('footer--root')}>
            <div className={cx('footer-wrapper')}>
                <div className={cx('footer-nav')}>
                    <div className={cx('footer-nav-main')}>
                        <ul>
                            <p>Pages</p>
                            <a href="">
                                <Link to="/">
                                    <span>All Page</span>
                                </Link>
                            </a>
                            <a href="">
                                <Link to="/musicpage">
                                    <span>Music Page</span>
                                </Link>
                            </a>
                            <a href="">
                                <Link to="/podcastpage">
                                    <span>Podcast Page</span>
                                </Link>
                            </a>
                        </ul>
                        <ul>
                            <p>Communities</p>
                            <a href=""
                                onClick={() => window.open('https://artist.yfitops.online', '_blank')}
                            >
                                <span>Become an Artists</span>
                            </a>
                            <a href=""
                                onClick={() => window.open('https://creator.yfitops.online', '_blank')}
                            >
                                <span>Become an Creator</span>
                            </a>
                        </ul>
                        <ul>
                            <p>Spotify Plans</p>
                            <a href="">
                                <span>Yfitops Premium</span>
                            </a>
                            <a href="">
                                <span>Yfitops Free</span>
                            </a>
                        </ul>
                    </div>
                </div>
                <hr />
                <div className={cx('footer-about')}>
                    <div className={cx('footer-about-main')}>
                        <div>
                            <a href="">
                                <span>Project 2 - Chill group</span>
                            </a>
                        </div>
                        
                    </div>
                    <p>© 2025 Yfitops - VTCAcademy</p>
                </div>
            </div>
        </div>
    );
}

export default Footer;
