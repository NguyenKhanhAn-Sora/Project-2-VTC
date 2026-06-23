import React, { useState, useRef, useCallback } from 'react';
import classNames from 'classnames/bind';
import styles from './MobilePullToRefresh.module.scss';

const cx = classNames.bind(styles);

function MobilePullToRefresh({ 
    onRefresh, 
    children, 
    refreshThreshold = 80,
    loadingHeight = 60 
}) {
    const [isPulling, setIsPulling] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [pullDistance, setPullDistance] = useState(0);
    const [canPull, setCanPull] = useState(false);
    
    const containerRef = useRef(null);
    const startY = useRef(0);
    const currentY = useRef(0);

    const handleTouchStart = useCallback((e) => {
        if (containerRef.current && containerRef.current.scrollTop === 0) {
            setCanPull(true);
            startY.current = e.touches[0].clientY;
        }
    }, []);

    const handleTouchMove = useCallback((e) => {
        if (!canPull || isRefreshing) return;

        currentY.current = e.touches[0].clientY;
        const deltaY = currentY.current - startY.current;

        if (deltaY > 0 && containerRef.current.scrollTop === 0) {
            e.preventDefault();
            setIsPulling(true);
            
            // Apply resistance to pull distance for natural feel
            const resistance = Math.min(deltaY * 0.6, refreshThreshold * 1.5);
            setPullDistance(resistance);
        }
    }, [canPull, isRefreshing, refreshThreshold]);

    const handleTouchEnd = useCallback(async () => {
        if (!isPulling || isRefreshing) {
            resetPull();
            return;
        }

        if (pullDistance >= refreshThreshold) {
            setIsRefreshing(true);
            setPullDistance(loadingHeight);
            
            try {
                await onRefresh();
            } catch (error) {
                console.error('Refresh failed:', error);
            } finally {
                setTimeout(() => {
                    resetPull();
                }, 500); // Small delay to show completion
            }
        } else {
            resetPull();
        }
    }, [isPulling, isRefreshing, pullDistance, refreshThreshold, loadingHeight, onRefresh]);

    const resetPull = () => {
        setIsPulling(false);
        setIsRefreshing(false);
        setPullDistance(0);
        setCanPull(false);
    };

    const pullProgress = Math.min(pullDistance / refreshThreshold, 1);
    const shouldShowRefresh = pullDistance >= refreshThreshold;

    return (
        <div 
            className={cx('pull-to-refresh-container')}
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
                transform: isPulling ? `translateY(${pullDistance}px)` : 'translateY(0)',
                transition: isPulling ? 'none' : 'transform 0.3s ease-out'
            }}
        >
            {/* Pull indicator */}
            {(isPulling || isRefreshing) && (
                <div 
                    className={cx('pull-indicator', {
                        'ready': shouldShowRefresh,
                        'refreshing': isRefreshing
                    })}
                    style={{
                        height: `${Math.max(pullDistance, isRefreshing ? loadingHeight : 0)}px`,
                        opacity: pullProgress
                    }}
                >
                    <div className={cx('indicator-content')}>
                        {isRefreshing ? (
                            <div className={cx('loading-spinner')}>
                                <svg className={cx('spinner')} viewBox="0 0 24 24">
                                    <circle 
                                        cx="12" 
                                        cy="12" 
                                        r="10" 
                                        stroke="currentColor" 
                                        strokeWidth="2" 
                                        fill="none"
                                        strokeLinecap="round"
                                        strokeDasharray="60"
                                        strokeDashoffset="60"
                                    />
                                </svg>
                            </div>
                        ) : shouldShowRefresh ? (
                            <div className={cx('release-icon')}>
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2L8 6h3v8h2V6h3l-4-4z"/>
                                </svg>
                            </div>
                        ) : (
                            <div 
                                className={cx('pull-icon')}
                                style={{
                                    transform: `rotate(${pullProgress * 180}deg)`
                                }}
                            >
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 22L16 18h-3V2h-2v16H8l4 4z"/>
                                </svg>
                            </div>
                        )}
                        <div className={cx('indicator-text')}>
                            {isRefreshing 
                                ? 'Refreshing...' 
                                : shouldShowRefresh 
                                    ? 'Release to refresh' 
                                    : 'Pull to refresh'
                            }
                        </div>
                    </div>
                </div>
            )}
            
            {/* Main content */}
            <div className={cx('content')}>
                {children}
            </div>
        </div>
    );
}

export default MobilePullToRefresh;
