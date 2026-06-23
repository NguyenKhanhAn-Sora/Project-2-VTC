// Service to track download completion
class DownloadTracker {
    constructor() {
        this.pendingDownloads = new Map();
        this.completionTimeout = 30000; // 30 seconds timeout
    }

    /**
     * Track a download using multiple detection methods
     */
    async trackDownload(downloadToken, trackInfo) {
        if (!downloadToken) {
            console.warn('No download token provided for tracking');
            return;
        }

        
        const downloadInfo = {
            token: downloadToken,
            startTime: Date.now(),
            trackInfo: trackInfo,
            confirmed: false
        };

        this.pendingDownloads.set(downloadToken, downloadInfo);

        // Method 1: Use Page Visibility API to detect when user returns to tab
        this.setupVisibilityDetection(downloadToken);

        // Method 2: Use Focus events to detect user interaction after download
        this.setupFocusDetection(downloadToken);

        // Method 3: Set up a delayed confirmation (fallback)
        this.setupDelayedConfirmation(downloadToken);

        // Method 4: Try to detect download completion via service worker (if available)
        this.setupServiceWorkerDetection(downloadToken);
    }

    /**
     * Method 1: Detect when user returns to tab (likely after download dialog)
     */
    setupVisibilityDetection(downloadToken) {
        const handleVisibilityChange = () => {
            if (!document.hidden && this.pendingDownloads.has(downloadToken)) {
                const downloadInfo = this.pendingDownloads.get(downloadToken);
                const timeSinceStart = Date.now() - downloadInfo.startTime;
                
                // If user returns to tab after 2+ seconds, likely downloaded
                if (timeSinceStart > 2000 && !downloadInfo.confirmed) {
                    this.confirmDownload(downloadToken);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        
        // Clean up listener after timeout
        setTimeout(() => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        }, this.completionTimeout);
    }

    /**
     * Method 2: Detect focus events that might indicate download completion
     */
    setupFocusDetection(downloadToken) {
        const handleFocus = () => {
            if (this.pendingDownloads.has(downloadToken)) {
                const downloadInfo = this.pendingDownloads.get(downloadToken);
                const timeSinceStart = Date.now() - downloadInfo.startTime;
                
                // If focus returns after 1+ seconds, might be from download dialog
                if (timeSinceStart > 1000 && !downloadInfo.confirmed) {
                    this.confirmDownload(downloadToken);
                }
            }
        };

        window.addEventListener('focus', handleFocus);
        
        // Clean up listener after timeout
        setTimeout(() => {
            window.removeEventListener('focus', handleFocus);
        }, this.completionTimeout);
    }

    /**
     * Method 3: Delayed confirmation as fallback
     */
    setupDelayedConfirmation(downloadToken) {
        setTimeout(() => {
            if (this.pendingDownloads.has(downloadToken)) {
                const downloadInfo = this.pendingDownloads.get(downloadToken);
                if (!downloadInfo.confirmed) {
                    this.confirmDownload(downloadToken);
                }
            }
        }, 10000); // 10 seconds delay
    }

    /**
     * Method 4: Service Worker detection (advanced)
     */
    setupServiceWorkerDetection(downloadToken) {
        if ('serviceWorker' in navigator) {
            // Could implement service worker to detect downloads
            // This is more complex and optional
        }
    }

    /**
     * Confirm download completion with backend
     */
    async confirmDownload(downloadToken) {
        if (!this.pendingDownloads.has(downloadToken)) {
            return;
        }

        const downloadInfo = this.pendingDownloads.get(downloadToken);
        if (downloadInfo.confirmed) {
            return; // Already confirmed
        }

        downloadInfo.confirmed = true;

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.error('No auth token for download confirmation');
                return;
            }

            const baseUrl = process.env.NODE_ENV === 'production' 
                ? window.location.origin 
                : 'http://localhost:8000';

            const response = await fetch(`${baseUrl}/api/download/confirm`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    download_token: downloadToken
                })
            });

            if (response.ok) {
                const result = await response.json();
                
                // Dispatch custom event for other components
                window.dispatchEvent(new CustomEvent('downloadCompleted', {
                    detail: {
                        downloadToken: downloadToken,
                        trackInfo: downloadInfo.trackInfo
                    }
                }));
            } else {
                console.error('Failed to confirm download:', response.status);
            }

        } catch (error) {
            console.error('Error confirming download:', error);
        } finally {
            // Clean up
            this.pendingDownloads.delete(downloadToken);
        }
    }

    /**
     * Manual confirmation method for user-triggered events
     */
    manualConfirm(downloadToken) {
        this.confirmDownload(downloadToken);
    }

    /**
     * Get pending downloads count
     */
    getPendingCount() {
        return this.pendingDownloads.size;
    }

    /**
     * Clear all pending downloads
     */
    clearAll() {
        this.pendingDownloads.clear();
    }
}

// Export singleton instance
export const downloadTracker = new DownloadTracker();
