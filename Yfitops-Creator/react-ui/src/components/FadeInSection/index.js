import React, { useEffect, useState, useRef } from 'react';
import styles from './FadeInSection.module.scss';
import classNames from 'classnames/bind';

const cx = classNames.bind(styles);

const FadeInSection = ({ children, delay = 0, className = '', threshold = 0.1 }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [hasAnimated, setHasAnimated] = useState(false);
    const ref = useRef();

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !hasAnimated) {
                    setTimeout(() => {
                        setIsVisible(true);
                        setHasAnimated(true);
                    }, delay);
                }
            },
            { threshold }
        );

        const currentRef = ref.current;
        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) {
                observer.unobserve(currentRef);
            }
        };
    }, [delay, threshold, hasAnimated]);

    return (
        <div
            ref={ref}
            className={cx('fade-in-section', {
                'is-visible': isVisible
            }, className)}
        >
            {children}
        </div>
    );
};

export default FadeInSection;
