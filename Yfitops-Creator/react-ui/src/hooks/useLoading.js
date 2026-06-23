import { useState, useEffect } from 'react';

/**
 * Custom hook to handle loading states with a delay option to prevent flashing
 * 
 * @param {boolean} initialState - Initial loading state
 * @param {number} delay - Optional delay in milliseconds before changing from loading to not loading
 * @returns {Array} - [loading, setLoading, error, setError]
 */
const useLoading = (initialState = true, delay = 300) => {
    const [loading, setLoading] = useState(initialState);
    const [error, setError] = useState(null);
    const [internalLoading, setInternalLoading] = useState(initialState);
    
    useEffect(() => {
        let timer;
        
        
        if (internalLoading === false && loading === true) {
            timer = setTimeout(() => {
                setLoading(false);
            }, delay);
        } else {
            setLoading(internalLoading);
        }
        
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [internalLoading, delay]);
    
    return [loading, setInternalLoading, error, setError];
};

export default useLoading;
