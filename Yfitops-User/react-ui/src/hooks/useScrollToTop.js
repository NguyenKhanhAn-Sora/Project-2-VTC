import { useEffect } from 'react';

/**
 * Custom hook to scroll to top of the page
 * @param {Object} options - Configuration options
 * @param {boolean} options.smooth - Whether to use smooth scrolling (default: true)
 * @param {number} options.top - Scroll position from top (default: 0)
 * @param {number} options.left - Scroll position from left (default: 0)
 * @param {Array} options.deps - Dependencies array to trigger scroll (default: [])
 */
function useScrollToTop(options = {}) {
    const {
        smooth = true,
        top = 0,
        left = 0,
        deps = []
    } = options;

    const scrollToTop = () => {
        window.scrollTo({
            top,
            left,
            behavior: smooth ? 'smooth' : 'auto'
        });
    };

    useEffect(() => {
        scrollToTop();
    }, deps);

    return scrollToTop;
}

export default useScrollToTop;
