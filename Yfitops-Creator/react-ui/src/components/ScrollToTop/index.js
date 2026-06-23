import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        
        // Force scroll to top with multiple methods to ensure it works
        const forceScrollToTop = () => {
            // Method 1: Scroll window (backup)
            window.scrollTo(0, 0);
            
            // Method 2: Find and scroll the main content container
            const mainContent = document.querySelector('.main--default');
            if (mainContent) {
                mainContent.scrollTop = 0;
                mainContent.scrollTo({
                    top: 0,
                    left: 0,
                    behavior: 'auto'
                });
            }
            
            // Method 3: Also handle any other scrollable containers
            const scrollableElements = document.querySelectorAll('[class*="main"]');
            scrollableElements.forEach(element => {
                if (element.scrollTop > 0) {
                    element.scrollTop = 0;
                }
            });
            
            // Method 4: Override any smooth behavior temporarily and scroll body/html
            const originalBehavior = document.documentElement.style.scrollBehavior;
            document.documentElement.style.scrollBehavior = 'auto';
            
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
            
            // Restore original scroll behavior after a brief moment
            setTimeout(() => {
                document.documentElement.style.scrollBehavior = originalBehavior;
            }, 50);
        };

        // Execute immediately
        forceScrollToTop();
        
        // Execute again after a very short delay to override any competing scroll
        const timeoutId = setTimeout(() => {
            forceScrollToTop();
        }, 10);

        // Execute once more after component is fully rendered
        const finalTimeoutId = setTimeout(() => {
            forceScrollToTop();
        }, 100);

        // Cleanup timeouts
        return () => {
            clearTimeout(timeoutId);
            clearTimeout(finalTimeoutId);
        };
        
    }, [pathname]);

    return null;
}

export default ScrollToTop;
