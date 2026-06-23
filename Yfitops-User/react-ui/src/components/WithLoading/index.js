import { useState, useEffect } from 'react';
import LoadingAnimation from '../LoadingAnimation';

/**
 * WithLoading is a higher-order component that wraps any component with loading functionality
 * 
 * @param {React.Component} Component - The component to wrap
 * @param {Object} loadingProps - Props for the LoadingAnimation component
 * @param {number} delay - Optional delay before rendering the wrapped component (simulates loading)
 * @returns {React.Component} - The wrapped component with loading functionality
 */
const WithLoading = ({ 
    Component, 
    isLoading, 
    loadingText = "Loading content...",
    children,
    ...props 
}) => {
    return (
        <>
            {isLoading ? (
                <LoadingAnimation text={loadingText} />
            ) : (
                Component ? <Component {...props}>{children}</Component> : children
            )}
        </>
    );
};

export default WithLoading;
