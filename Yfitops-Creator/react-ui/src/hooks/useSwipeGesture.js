import { useState, useEffect } from 'react';

const useSwipeGesture = (onSwipeUp, onSwipeDown, onSwipeLeft, onSwipeRight) => {
    const [touchStart, setTouchStart] = useState({ x: 0, y: 0 });
    const [touchEnd, setTouchEnd] = useState({ x: 0, y: 0 });

    const minSwipeDistance = 50;

    const onTouchStart = (e) => {
        setTouchEnd({ x: 0, y: 0 }); // Reset end position
        setTouchStart({
            x: e.targetTouches[0].clientX,
            y: e.targetTouches[0].clientY,
        });
    };

    const onTouchMove = (e) => {
        setTouchEnd({
            x: e.targetTouches[0].clientX,
            y: e.targetTouches[0].clientY,
        });
    };

    const onTouchEnd = () => {
        if (!touchStart.x || !touchStart.y || !touchEnd.x || !touchEnd.y) return;

        const distanceX = touchStart.x - touchEnd.x;
        const distanceY = touchStart.y - touchEnd.y;
        const isLeftSwipe = distanceX > minSwipeDistance;
        const isRightSwipe = distanceX < -minSwipeDistance;
        const isUpSwipe = distanceY > minSwipeDistance;
        const isDownSwipe = distanceY < -minSwipeDistance;

        // Determine if swipe is more horizontal or vertical
        const isHorizontal = Math.abs(distanceX) > Math.abs(distanceY);

        if (isHorizontal) {
            if (isLeftSwipe && onSwipeLeft) {
                onSwipeLeft();
            } else if (isRightSwipe && onSwipeRight) {
                onSwipeRight();
            }
        } else {
            if (isUpSwipe && onSwipeUp) {
                onSwipeUp();
            } else if (isDownSwipe && onSwipeDown) {
                onSwipeDown();
            }
        }
    };

    return {
        onTouchStart,
        onTouchMove,
        onTouchEnd,
    };
};

export default useSwipeGesture;
