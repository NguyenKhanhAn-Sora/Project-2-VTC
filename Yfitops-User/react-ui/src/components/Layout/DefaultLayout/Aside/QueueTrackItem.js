import styles from './Aside.module.scss';
import skeletonStyles from './SkeletonLoading.module.scss';
import classNames from 'classnames/bind';
import DefaultAlbumCover from '../../../../assets/img/Music-Image/Life.jfif';

const cx = classNames.bind(styles);
const skelCx = classNames.bind(skeletonStyles);

const QueueTrackItem = ({ track, isLoading, onRemove, onClick, animationClass }) => {
    if (isLoading) {
        return (
            <div className={cx('queue-track', animationClass)}>
                <div className={skelCx('skeleton-album')} />
                <div className={cx('track-info')}>
                    <div className={skelCx('skeleton-text')} />
                    <div className={skelCx('skeleton-text', 'short')} />
                </div>
                <div className={cx('track-actions')}>
                    <button className={cx('track-action-btn', 'disabled')} disabled>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={cx('queue-track', animationClass)} onClick={onClick}>
            <img
                src={track.trackimage_url || track.album_image_url || DefaultAlbumCover}
                alt={track.title}
                className={cx('track-image')}
            />
            <div className={cx('track-info')}>
                <h4 className={cx('track-name')}>{track.title || track.name}</h4>
                <p className={cx('track-artist')}>{track.artist_name}</p>
            </div>
            <div className={cx('track-actions')}>
                <button className={cx('track-action-btn')} onClick={(e) => {
                    e.stopPropagation();
                    onRemove(track);
                }}>
                    <i className="bi bi-x-lg"></i>
                </button>
            </div>
        </div>
    );
};

export default QueueTrackItem;
