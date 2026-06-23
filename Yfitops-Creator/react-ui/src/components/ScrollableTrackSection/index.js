import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import classNames from 'classnames/bind';
import styles from './ScrollableTrackSection.module.scss';

/**
 * ScrollableTrackSection component allows horizontal scrolling of content
 * with navigation buttons that appear only when necessary.
 * 
 * Features:
 * - Horizontal scrolling with navigation buttons
 * - Responsive design adapting to screen size
 * - Touch/mouse drag support
 * - Visual indicators (gradients) showing more content
 * - Keyboard navigation with left/right arrows (when focused)
 * * @param {Object} props
 * @param {ReactNode} props.children - The content to be scrolled horizontally
 * @param {string} props.className - Additional CSS class for styling
 * @param {string} props.title - Section title
 * @param {function} props.onSeeAll - Function to call when "See All" is clicked
 * @param {boolean} props.showSeeAll - Whether to show the "See All" button
 * @param {string} props.seeAllLink - Link to navigate to when "See All" is clicked
 * @returns {JSX.Element}
 */
const ScrollableTrackSection = ({ children, className, title, onSeeAll, showSeeAll, seeAllLink }) => {
  const cx = classNames.bind(styles);
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [maxScroll, setMaxScroll] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [canScroll, setCanScroll] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Calculate dimensions and determine if scrolling is needed
  const calculateDimensions = () => {
    if (containerRef.current && contentRef.current) {
      const containerWidth = containerRef.current.offsetWidth;
      const contentWidth = contentRef.current.scrollWidth;
      
      setContainerWidth(containerWidth);
      setContentWidth(contentWidth);
      setCanScroll(contentWidth > containerWidth);
      setMaxScroll(contentWidth - containerWidth);
    }
  };

  // Initialize dimensions and recalculate on window resize
  useEffect(() => {
    calculateDimensions();
    
    const handleResize = () => {
      calculateDimensions();
      // Ensure scroll position is still valid after resize
      if (scrollPosition > maxScroll) {
        setScrollPosition(Math.max(0, maxScroll));
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Update when content changes
  useEffect(() => {
    calculateDimensions();
  }, [children]);

  // Handle scroll buttons
  const handlePrevClick = () => {
    // Scroll by container width (showing a full new "page" of content)
    const newPosition = Math.max(0, scrollPosition - containerWidth);
    setScrollPosition(newPosition);
  };

  const handleNextClick = () => {
    // Scroll by container width (showing a full new "page" of content)
    const newPosition = Math.min(maxScroll, scrollPosition + containerWidth);
    setScrollPosition(newPosition);
  };

  // Handle mouse drag for scrolling
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX - containerRef.current.offsetLeft);
    setScrollLeft(scrollPosition);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    
    const x = e.pageX - containerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5; // Scroll speed multiplier
    const newPosition = Math.max(0, Math.min(maxScroll, scrollLeft - walk));
    setScrollPosition(newPosition);
  };

  // Handle touch events for mobile scrolling
  const handleTouchStart = (e) => {
    setIsDragging(true);
    setStartX(e.touches[0].pageX - containerRef.current.offsetLeft);
    setScrollLeft(scrollPosition);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    
    const x = e.touches[0].pageX - containerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    const newPosition = Math.max(0, Math.min(maxScroll, scrollLeft - walk));
    setScrollPosition(newPosition);
  };
  
  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!canScroll) return;
    
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrevClick();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNextClick();
    }
  };

  // Determine CSS classes for container based on scroll state
  const containerClasses = cx(
    'scrollable-section-wrapper',
    {
      'can-scroll': canScroll,
      'scrolled-left': scrollPosition > 0,
      'at-start': scrollPosition === 0,
      'at-end': scrollPosition >= maxScroll
    },
    className
  );

  return (
    <section className={containerClasses}>      <div className={cx('section-header')}>
        <h2 className={cx('section-title')}>{title}</h2>
        {showSeeAll && seeAllLink && (
          <Link to={seeAllLink} className={cx('see-all-button')}>
            <span>Show all</span>
          </Link>
        )}
        {showSeeAll && !seeAllLink && onSeeAll && (
          <button onClick={onSeeAll} className={cx('see-all-button')}>
            <span>Show all</span>
          </button>
        )}
      </div>

      {/* Gradient overlays to indicate more content */}
      <div className={cx('gradient-overlay', 'gradient-overlay-left')}></div>
      <div className={cx('gradient-overlay', 'gradient-overlay-right')}></div>

      {/* Navigation buttons */}
      <button 
        onClick={handlePrevClick} 
        className={cx('scroll-button', 'prev-button')}
        aria-label="Previous tracks"
      >
        <svg viewBox="0 0 24 24">
          <path d="M15.54 21.15L5.095 12.23 15.54 3.31l.65.76-9.555 8.16 9.555 8.16-.65.76z"></path>
        </svg>
      </button>

      <button 
        onClick={handleNextClick} 
        className={cx('scroll-button', 'next-button')}
        aria-label="Next tracks"
      >
        <svg viewBox="0 0 24 24">
          <path d="M7.96 21.15l-.65-.76 9.555-8.16L7.31 4.07l.65-.76 10.445 8.92z"></path>
        </svg>
      </button>      {/* Scrollable container */}
      <div
        ref={containerRef}
        className={cx('scrollable-container')}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        onKeyDown={handleKeyDown}
        tabIndex="0"
        aria-label={`${title} scrollable section`}
      >
        <div 
          ref={contentRef}
          className={cx('scrollable-list')}
          style={{ transform: `translateX(-${scrollPosition}px)` }}
        >
          {/* Apply the track-item class to children */}
          {React.Children.map(children, (child) => 
            React.cloneElement(child, {
              className: cx('track-item', child.props.className)
            })
          )}
        </div>
      </div>
    </section>
  );
};

export default ScrollableTrackSection;
