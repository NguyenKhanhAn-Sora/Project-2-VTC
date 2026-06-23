import React from 'react';
import styles from './LoadingSection.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

const LoadingSection = ({ title, type = 'cards', count = 6 }) => {
    return (
        <div className={cx('loading-section')}>
            <div className={cx('section-header')}>
                <div className={cx('title-skeleton')}></div>
                <div className={cx('see-all-skeleton')}></div>
            </div>
            <div className={cx('section-content', type)}>
                {Array(count).fill(0).map((_, index) => (
                    <div key={index} className={cx('skeleton-item')}>
                        <div className={cx('skeleton-image')}></div>
                        <div className={cx('skeleton-info')}>
                            <div className={cx('skeleton-title')}></div>
                            <div className={cx('skeleton-subtitle')}></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LoadingSection;
