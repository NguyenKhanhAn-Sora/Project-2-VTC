import React from 'react';
import classNames from 'classnames/bind';
import styles from './MobilePageWrapper.module.scss';
import MobilePullToRefresh from './MobilePullToRefresh';

const cx = classNames.bind(styles);

function MobilePageWrapper({ 
    children, 
    onRefresh, 
    enablePullToRefresh = true,
    className,
    padding = true 
}) {
    const content = (
        <div className={cx('page-content', { 'with-padding': padding }, className)}>
            {children}
        </div>
    );

    if (enablePullToRefresh && onRefresh) {
        return (
            <MobilePullToRefresh onRefresh={onRefresh}>
                {content}
            </MobilePullToRefresh>
        );
    }

    return (
        <div className={cx('page-wrapper')}>
            {content}
        </div>
    );
}

export default MobilePageWrapper;
