import React from 'react';
import styles from './SkeletonLoading.module.scss';
import classNames from 'classnames/bind';

// Component cho phần Now Playing
export const NowPlayingSkeletonLoading = () => {
    const cx = classNames.bind(styles);
    
    // Create a style with animation delay
    const getDelayStyle = (index) => {
        return { animationDelay: `${index * 0.15}s` };
    };

    return (
        <div className={cx('now-playing-skeleton')}>
            <div className={cx('skeleton-header', 'skeleton-pulse')} style={getDelayStyle(0)}></div>
            <div className={cx('skeleton-album-large', 'skeleton-pulse')} style={getDelayStyle(1)}></div>
            <div className={cx('skeleton-now-playing-info')}>
                <div className={cx('skeleton-text', 'skeleton-pulse')} style={getDelayStyle(2)}></div>
                <div className={cx('skeleton-text', 'short', 'skeleton-pulse')} style={getDelayStyle(3)}></div>
                <div className={cx('skeleton-controls')}>
                    <div className={cx('skeleton-button', 'skeleton-pulse')} style={getDelayStyle(4)}></div>
                    <div className={cx('skeleton-button', 'skeleton-pulse')} style={getDelayStyle(5)}></div>
                </div>
            </div>
        </div>
    );
};

const SkeletonLoading = () => {
    const cx = classNames.bind(styles);

    // Create a style with animation delay
    const getDelayStyle = (index) => {
        return { animationDelay: `${index * 0.15}s` };
    };

    return (
        <div className={cx('skeleton-container')}>
            {/* Now Playing Section */}
            <div className={cx('skeleton-section')}>
                <div className={cx('skeleton-header', 'skeleton-pulse')} style={getDelayStyle(0)}></div>
                <div className={cx('skeleton-wrapper')}>
                    <div className={cx('skeleton-album', 'skeleton-pulse')} style={getDelayStyle(1)}></div>
                    <div className={cx('skeleton-content')}>
                        <div className={cx('skeleton-text', 'skeleton-pulse')} style={getDelayStyle(2)}></div>
                        <div className={cx('skeleton-text', 'short', 'skeleton-pulse')} style={getDelayStyle(3)}></div>
                    </div>
                </div>
            </div>

            {/* Next in queue Section */}
            <div className={cx('skeleton-section')}>
                <div className={cx('skeleton-header', 'skeleton-pulse')} style={getDelayStyle(4)}></div>
                {[1, 2, 3].map((item, index) => (
                    <div key={item} className={cx('skeleton-wrapper')}>
                        <div 
                            className={cx('skeleton-album', 'skeleton-pulse')} 
                            style={getDelayStyle(index + 5)}
                        ></div>
                        <div className={cx('skeleton-content')}>
                            <div 
                                className={cx('skeleton-text', 'skeleton-pulse')} 
                                style={getDelayStyle(index + 8)}
                            ></div>
                            <div 
                                className={cx('skeleton-text', 'short', 'skeleton-pulse')}
                                style={getDelayStyle(index + 11)} 
                            ></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SkeletonLoading;
