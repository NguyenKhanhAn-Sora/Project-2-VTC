// Service to handle premium status checking with caching
class PremiumStatusService {
    constructor() {
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
    }

    async checkPremiumStatus(forceRefresh = false) {
        const cacheKey = 'premium_status';
        const cached = this.cache.get(cacheKey);
        
        // Return cached result if available and not expired
        if (!forceRefresh && cached && (Date.now() - cached.timestamp < this.cacheTimeout)) {
            return cached.data;
        }

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                return { is_premium: false, error: 'No token' };
            }

            const baseUrl = process.env.NODE_ENV === 'production' 
                ? window.location.origin 
                : 'http://localhost:8000';
            
            const response = await fetch(`${baseUrl}/api/user-status/premium`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                
                // Cache the result
                this.cache.set(cacheKey, {
                    data: data,
                    timestamp: Date.now()
                });
                
                return data;
            } else {
                return { is_premium: false, error: 'API error' };
            }
        } catch (error) {
            console.error('Error checking premium status:', error);
            return { is_premium: false, error: error.message };
        }
    }

    // Clear cache when user logs out or premium status changes
    clearCache() {
        this.cache.clear();
    }

    // Quick check from localStorage as fallback
    quickCheck() {
        try {
            const userFromStorage = localStorage.getItem('user');
            if (userFromStorage) {
                const userData = JSON.parse(userFromStorage);
                return userData.account_type === 'premium';
            }
        } catch (error) {
            console.error('Error parsing user data from localStorage:', error);
        }
        return false;
    }
}

// Export singleton instance
export const premiumStatusService = new PremiumStatusService();
