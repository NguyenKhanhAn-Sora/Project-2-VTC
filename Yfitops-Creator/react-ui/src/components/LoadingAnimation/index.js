import styles from './LoadingAnimation.module.scss';
import classNames from 'classnames/bind';

function LoadingAnimation({ text = 'Loading' }) {
    const cx = classNames.bind(styles);

    return (
        <div className={cx('loading-container')}>
            <div className={cx('ripple')}></div>
            <div className={cx('ripple')}></div>
            
            <svg className={cx('logo')} width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="80" cy="80" r="56" stroke="var(--spotify-primary-color)" fill='none' strokeWidth="10"/>
                <circle cx="80" cy="80" r="20" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                <circle cx="80" cy="80" r="9" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                <path d="M138 80 
                        A58 58 0 0 0 117 118
                        L110 111
                        M110 111 
                        L94 95
                        M110 111
                        L110 117
                        " stroke="var(--spotify-primary-color)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="110" cy="111" r="4" fill="none" stroke="var(--spotify-primary-color)" strokeWidth="5"/>
            </svg>
              <div className={cx('spinner')}>
                <div className={cx('dot')}></div>
                <div className={cx('dot')}></div>
                <div className={cx('dot')}></div>
            </div>
            
            <div className={cx('text')}>
                {text}
                <span className={cx('loading-dots')}>
                    <span>.</span><span>.</span><span>.</span>
                </span>
            </div>
        </div>
    );
}

export default LoadingAnimation;
