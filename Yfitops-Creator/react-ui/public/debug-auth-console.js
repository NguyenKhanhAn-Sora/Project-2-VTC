// Paste this code in the browser console to debug authentication issues

// Function to test authentication in the browser
async function testAuth() {
    const API_URL = 'http://localhost:8000';

    // Test 1: Get CSRF token
    console.log('Testing CSRF cookie...');
    try {
        const csrfResponse = await fetch(`${API_URL}/sanctum/csrf-cookie`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
        });
        console.log('CSRF cookie fetched successfully', csrfResponse.status);
    } catch (error) {
        console.error('Failed to fetch CSRF cookie', error);
    }

    // Test 2: Check localStorage token
    const token = localStorage.getItem('token');
    if (token) {
        console.log('Found token in localStorage:', token.substring(0, 20) + '...');

        // Test 3: Try to access /api/user with token
        console.log('Testing access to /api/user with token...');
        try {
            const userResponse = await fetch(`${API_URL}/api/user`, {
                method: 'GET',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    Authorization: `Bearer ${token}`,
                },
            });

            if (userResponse.ok) {
                const userData = await userResponse.json();
                console.log('Successfully accessed /api/user:', userData);
                return { success: true, userData };
            } else {
                console.error('Failed to access /api/user. Status:', userResponse.status);
                return { success: false, status: userResponse.status };
            }
        } catch (error) {
            console.error('Error accessing /api/user:', error);
            return { success: false, error: error.message };
        }
    } else {
        console.error('No token found in localStorage');
        return { success: false, error: 'No token' };
    }
}

// Execute the test
console.log('Starting authentication test...');
testAuth().then((result) => {
    console.log('Test completed. Result:', result);
    if (result.success) {
        console.log('✅ Authentication is working correctly');
    } else {
        console.log('❌ Authentication failed. See above for details.');
    }
});
