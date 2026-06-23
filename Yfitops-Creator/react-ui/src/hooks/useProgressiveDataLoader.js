import { useState, useEffect, useCallback } from 'react';

export const useProgressiveDataLoader = () => {
    const [loadingStates, setLoadingStates] = useState({});
    const [loadedData, setLoadedData] = useState({});

    const registerLoader = useCallback((key, loaderFunction, delay = 0) => {
        const loadData = async () => {
            try {
                setLoadingStates(prev => ({ ...prev, [key]: true }));
                
                // Add delay for progressive loading
                if (delay > 0) {
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
                
                const data = await loaderFunction();
                setLoadedData(prev => ({ ...prev, [key]: data }));
            } catch (error) {
                console.error(`Error loading ${key}:`, error);
                setLoadedData(prev => ({ ...prev, [key]: null }));
            } finally {
                setLoadingStates(prev => ({ ...prev, [key]: false }));
            }
        };

        loadData();
    }, []);

    const isLoading = useCallback((key) => {
        return loadingStates[key] || false;
    }, [loadingStates]);

    const getData = useCallback((key) => {
        return loadedData[key];
    }, [loadedData]);

    const hasData = useCallback((key) => {
        const data = loadedData[key];
        return data && (Array.isArray(data) ? data.length > 0 : true);
    }, [loadedData]);

    return {
        registerLoader,
        isLoading,
        getData,
        hasData,
        loadingStates,
        loadedData
    };
};

export default useProgressiveDataLoader;
