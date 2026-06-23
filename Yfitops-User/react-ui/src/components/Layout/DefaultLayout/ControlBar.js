import { useAudio } from '../../../store/AudioContext';
import MusicPlayer from '../../MusicPlayer';
import classNames from 'classnames/bind';
import styles from './ControlBar.module.scss';

function ControlBar() {
    const cx = classNames.bind(styles);
    const { currentTrack } = useAudio();

    return (
        <div className={cx('control-bar')}>
            {currentTrack ? (
                <MusicPlayer />
            ) : (
                <div className={cx('player-placeholder')}>
                    <div className={cx('track-info-placeholder')}>
                        <div className={cx('album-art-placeholder')}></div>
                        <div className={cx('track-details-placeholder')}>
                            <div className={cx('track-title-placeholder')}>No track selected</div>
                            <div className={cx('artist-placeholder')}>--:--</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ControlBar;
