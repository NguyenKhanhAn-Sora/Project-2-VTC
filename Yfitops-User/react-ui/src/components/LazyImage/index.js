import React, { useState, useRef, useEffect } from 'react';
import styles from './LazyImage.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

const LazyImage = ({ 
    src, 
    alt, 
    placeholder = 'https://via.placeholder.com/300?text=Loading...', 
    className = '',
    onLoad,
    onError,
    ...props 
}) => {
    const [imageSrc, setImageSrc] = useState(placeholder);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isError, setIsError] = useState(false);
    const imgRef = useRef();

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setImageSrc(src);
                    observer.disconnect();
                }
            },
            { threshold: 0.1 }
        );

        if (imgRef.current) {
            observer.observe(imgRef.current);
        }

        return () => observer.disconnect();
    }, [src]);

    const handleLoad = (e) => {
        setIsLoaded(true);
        if (onLoad) onLoad(e);
    };

    const handleError = (e) => {
        setIsError(true);
        setImageSrc(placeholder);
        if (onError) onError(e);
    };

    return (
        <div 
            ref={imgRef}
            className={cx('lazy-image-wrapper', className, {
                'is-loaded': isLoaded,
                'is-error': isError
            })}
        >
            <img
                src={imageSrc}
                alt={alt}
                onLoad={handleLoad}
                onError={handleError}
                className={cx('lazy-image')}
                {...props}
            />
            {!isLoaded && (
                <div className={cx('loading-overlay')}>
                    <div className={cx('loading-spinner')}></div>
                </div>
            )}
        </div>
    );
};

export default LazyImage;
